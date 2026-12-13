// Tide & Tackle — game state and simulation.
// Phases: idle → charging → casting → waiting → bite → reeling → caught/escaped.
// The clock runs 06:00–20:00; fish you can see underwater are really there,
// and the one that bites is the one that swims up to your bobber.

import { SPOTS, SPECIES, GEAR, GOALS, activeAt } from './data.js';
import { PANEL_X, WATER_Y } from './art.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = 1) {
  const s = {
    rng: makeRng(seed),
    time: 0, day: 1, hour: 7.2,
    spot: SPOTS[0], tab: 0,
    coins: 40, gear: { rod: 0, line: 0, bait: 0 },
    log: [], seen: new Set(),
    catchesToday: 0, earnedToday: 0, bestRarityToday: -1, biggestToday: 0,
    goal: GOALS[0],
    phase: 'idle', phaseT: 0, power: 0, powerDir: 1,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, landed: false },
    fish: [], hooked: null, nibbler: null,
    biteAt: 0, biteWindow: 0, nibbleT: 0,
    reelProgress: 0, tension: 0, reeling: false, surge: false, surgeT: 0,
    strainT: 0, lastCatch: null, toast: '', toastT: 0,
    particles: [], summary: false, muted: false,
  };
  stockWater(s);
  return s;
}

export function toast(s, msg) { s.toast = msg; s.toastT = 3.2; }

// Ambient + catchable fish cruising the current spot.
export function stockWater(s) {
  s.fish = [];
  const pool = s.spot.fish.filter((id) => activeAt(SPECIES[id], s.hour));
  const ids = pool.length ? pool : s.spot.fish;
  for (let i = 0; i < 9; i++) {
    const id = ids[Math.floor(s.rng() * ids.length)];
    s.fish.push(spawnFish(s, id));
  }
}

function spawnFish(s, id) {
  const sp = SPECIES[id];
  const dir = s.rng() < 0.5 ? 1 : -1;
  return {
    id,
    x: 340 + s.rng() * 560,
    y: WATER_Y + 70 + s.rng() * 240,
    homeY: 0, dir,
    speed: 16 + s.rng() * 26,
    size: 44 + sp.kg[1] * 13 + s.rng() * 22,
    wag: s.rng() * 9,
    state: 'cruise', // cruise | approach | nibble | hooked | flee
  };
}

function pickBiter(s, castX) {
  // Deeper casts (farther right) and better bait skew toward rarer fish.
  const depthBias = Math.max(0, (castX - 420) / 480);
  const baitBias = s.gear.bait * 0.16;
  const pool = s.spot.fish.filter((id) => activeAt(SPECIES[id], s.hour));
  const ids = pool.length ? pool : s.spot.fish;
  const weights = ids.map((id) => {
    const r = SPECIES[id].rarity;
    return Math.pow(0.42, r) * (1 + (depthBias + baitBias) * r * 1.6);
  });
  let roll = s.rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ids.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ids[i];
  }
  return ids[0];
}

export function setSpot(s, index) {
  if (s.phase !== 'idle') { toast(s, 'Reel in before moving spots!'); return; }
  s.spot = SPOTS[index];
  s.hour = Math.min(19.8, s.hour + 0.35);
  stockWater(s);
  toast(s, `${s.spot.name} — ${s.spot.blurb}`);
}

export function buyGear(s, track) {
  const level = s.gear[track];
  const next = GEAR[track].tiers[level + 1];
  if (!next) return;
  if (s.coins < next.cost) { toast(s, `Need ${next.cost}¢ for the ${next.name} — keep fishing!`); return; }
  s.coins -= next.cost;
  s.gear[track] += 1;
  toast(s, `✨ ${next.name} equipped!`);
}

export function pressDown(s) {
  if (s.summary) return;
  if (s.phase === 'idle') { s.phase = 'charging'; s.phaseT = 0; s.power = 0; s.powerDir = 1; }
  else if (s.phase === 'bite') hookFish(s);
  else if (s.phase === 'reeling') s.reeling = true;
  else if (s.phase === 'waiting') {
    // impatient tap: reel the empty line back in
    s.phase = 'idle'; s.phaseT = 0;
    if (s.nibbler) { s.nibbler.state = 'cruise'; s.nibbler = null; }
    toast(s, 'Reeled in — cast again when ready.');
  }
}

export function pressUp(s) {
  if (s.phase === 'charging') castLine(s);
  if (s.phase === 'reeling') s.reeling = false;
}

function castLine(s) {
  const sweet = Math.abs(s.power - 0.82) < 0.07;
  const reach = 300 + s.power * 560 + s.gear.rod * 26;
  s.bobber = {
    x: 330, y: WATER_Y - 150,
    vx: reach * 0.92, vy: -(190 + s.power * 130),
    landed: false, targetX: Math.min(PANEL_X - 60, 330 + reach), sweet,
  };
  s.phase = 'casting'; s.phaseT = 0;
  if (sweet) toast(s, '◎ Sweet-spot cast! Rare fish notice that.');
}

function landBobber(s) {
  s.bobber.landed = true;
  s.bobber.y = WATER_Y;
  splash(s, s.bobber.x, WATER_Y, 16);
  s.phase = 'waiting'; s.phaseT = 0;
  const baitSpeed = 1 - s.gear.bait * 0.16;
  s.biteAt = (2.2 + s.rng() * 4.2) * baitSpeed * (s.bobber.sweet ? 0.65 : 1);
  s.nibbleT = s.biteAt * 0.55;
  // the biter is a real fish that swims over
  const id = pickBiter(s, s.bobber.x);
  let f = s.fish.find((c) => c.id === id && c.state === 'cruise');
  if (!f) { f = spawnFish(s, id); f.x = Math.min(PANEL_X - 70, s.bobber.x + 260); s.fish.push(f); }
  f.state = 'approach';
  s.nibbler = f;
}

function hookFish(s) {
  const f = s.nibbler;
  if (!f) return;
  f.state = 'hooked';
  s.hooked = f;
  s.nibbler = null;
  s.phase = 'reeling'; s.phaseT = 0;
  const perfect = s.phaseT >= 0 && s.biteAge !== undefined && s.biteAge < 0.28;
  s.reelProgress = perfect ? 0.3 : 0.12; s.tension = 0.3; s.strainT = 0;
  if (perfect) toast(s, '★ PERFECT HOOK! Head start on the reel.');
  s.surge = false; s.surgeT = 1.6 + s.rng() * 1.6;
  splash(s, f.x, WATER_Y, 22);
}

function landCatch(s) {
  const f = s.hooked;
  const sp = SPECIES[f.id];
  const kg = sp.kg[0] + s.rng() * (sp.kg[1] - sp.kg[0]);
  const sizeFrac = (kg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]);
  const coins = Math.round(sp.coins * (0.7 + sizeFrac * 0.9));
  const isNew = !s.seen.has(f.id);
  s.seen.add(f.id);
  s.coins += coins;
  s.catchesToday += 1;
  s.earnedToday += coins;
  s.bestRarityToday = Math.max(s.bestRarityToday, sp.rarity);
  s.biggestToday = Math.max(s.biggestToday, kg);
  const entry = { id: f.id, kg, coins, isNew };
  s.log.push(entry);
  s.lastCatch = entry;
  s.fish = s.fish.filter((c) => c !== f);
  s.hooked = null;
  s.phase = 'caught'; s.phaseT = 0;
  s.hour = Math.min(20, s.hour + 0.22);
  splash(s, 300, WATER_Y - 6, 26);
  if (s.fish.length < 7) s.fish.push(spawnFish(s, s.spot.fish[Math.floor(s.rng() * s.spot.fish.length)]));
}

function loseFish(s, why) {
  const f = s.hooked || s.nibbler;
  if (f) { f.state = 'flee'; f.dir = 1; }
  s.hooked = null; s.nibbler = null;
  s.phase = 'escaped'; s.phaseT = 0;
  toast(s, why);
}

export function nextDay(s) {
  if (s.earnedToday >= 0 && goalMet(s)) s.coins += 75;
  s.day += 1;
  s.hour = 6.4;
  s.log = []; s.catchesToday = 0; s.earnedToday = 0;
  s.bestRarityToday = -1; s.biggestToday = 0;
  s.goal = GOALS[(s.day - 1) % GOALS.length];
  s.summary = false;
  s.phase = 'idle'; s.phaseT = 0;
  stockWater(s);
  toast(s, `Day ${s.day} — goal: ${s.goal.text}`);
}

function goalMet(s) {
  const g = s.goal;
  if (g.kind === 'coins') return s.earnedToday >= g.target;
  if (g.kind === 'count') return s.catchesToday >= g.target;
  if (g.kind === 'rare') return s.bestRarityToday >= 2;
  if (g.kind === 'big') return s.biggestToday >= g.target;
  return false;
}

export function splash(s, x, y, n) {
  for (let i = 0; i < n; i++) {
    s.particles.push({
      x, y, vx: (s.rng() - 0.5) * 190, vy: -(60 + s.rng() * 170),
      life: 0.55 + s.rng() * 0.4, r: 2 + s.rng() * 3.4,
    });
  }
}

export function update(s, dt) {
  s.time += dt;
  s.phaseT += dt;
  if (s.toastT > 0) s.toastT -= dt;
  if (!s.summary) s.hour = Math.min(20, s.hour + dt * 0.011);
  if (s.hour >= 20 && !s.summary && s.phase === 'idle') s.summary = true;

  // particles
  for (const p of s.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0 && p.y < WATER_Y + 26);

  // cruising fish
  for (const f of s.fish) {
    f.wag += dt * (f.state === 'hooked' ? 17 : 7);
    if (f.state === 'cruise') {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(s.time * 1.4 + f.wag) * 9 * dt;
      if (f.x > PANEL_X - 60) f.dir = -1;
      if (f.x < 330) f.dir = 1;
      f.y = Math.max(WATER_Y + 46, Math.min(648, f.y));
    } else if (f.state === 'approach' && s.bobber.landed) {
      const tx = s.bobber.x, ty = WATER_Y + 52;
      const dx = tx - f.x, dy = ty - f.y;
      const dist = Math.hypot(dx, dy) || 1;
      const sp = Math.min(150, 46 + dist * 0.55);
      f.x += (dx / dist) * sp * dt;
      f.y += (dy / dist) * sp * dt;
      f.dir = dx >= 0 ? 1 : -1;
    } else if (f.state === 'flee') {
      f.x += 260 * dt;
      f.y += 60 * dt;
      if (f.x > PANEL_X + 90) f.state = 'gone';
    }
  }
  s.fish = s.fish.filter((f) => f.state !== 'gone');
  while (s.fish.length < 8) {
    const pool = s.spot.fish.filter((id) => activeAt(SPECIES[id], s.hour));
    const ids = pool.length ? pool : s.spot.fish;
    const f = spawnFish(s, ids[Math.floor(s.rng() * ids.length)]);
    f.x = PANEL_X - 80;
    s.fish.push(f);
  }

  switch (s.phase) {
    case 'charging': {
      s.power += s.powerDir * dt * 0.85;
      if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
      if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
      break;
    }
    case 'casting': {
      const b = s.bobber;
      b.vy += 560 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y >= WATER_Y && b.vy > 0) landBobber(s);
      break;
    }
    case 'waiting': {
      if (s.phaseT >= s.nibbleT && s.nibbler && s.nibbler.state === 'approach') {
        s.nibbler.state = 'nibble';
      }
      if (s.phaseT >= s.biteAt) {
        s.phase = 'bite'; s.phaseT = 0; s.biteAge = 0;
        s.biteWindow = 0.85 + s.gear.bait * 0.08;
        splash(s, s.bobber.x, WATER_Y, 12);
      }
      break;
    }
    case 'bite': {
      s.biteAge = (s.biteAge || 0) + dt;
      if (s.phaseT > s.biteWindow) loseFish(s, 'Too slow — it spat the hook!');
      break;
    }
    case 'reeling': {
      const f = s.hooked;
      const sp = SPECIES[f.id];
      s.surgeT -= dt;
      if (s.surgeT <= 0) {
        s.surge = !s.surge;
        s.surgeT = s.surge ? 0.9 + s.rng() * 0.9 : 1.5 + s.rng() * 1.8;
        if (s.surge) splash(s, f.x, WATER_Y, 10);
      }
      const rodPower = 1 + s.gear.rod * 0.18;
      const lineLimit = 1 + s.gear.line * 0.25;
      if (s.reeling) {
        s.reelProgress += dt * 0.16 * rodPower / (0.55 + sp.fight * 0.55);
        s.tension += dt * (0.34 + sp.fight * 0.3) * (s.surge ? 1.9 : 1) / lineLimit;
      } else {
        s.reelProgress -= dt * 0.045 * sp.fight;
        s.tension -= dt * 0.5;
      }
      if (s.surge && !s.reeling) s.tension += dt * 0.12;
      s.tension = Math.max(0.05, Math.min(1.12, s.tension));
      s.reelProgress = Math.max(0, Math.min(1, s.reelProgress));
      // the fish is dragged toward the pier as progress grows, thrashing
      const tx = 880 - s.reelProgress * 545;
      const ty = WATER_Y + 66 + Math.sin(s.time * 5.2) * 26 - s.reelProgress * 30;
      f.x += (tx - f.x) * Math.min(1, dt * 3.2);
      f.y += (ty - f.y) * Math.min(1, dt * 3.2);
      f.dir = -1;
      if (s.rng() < dt * 6) splash(s, f.x, WATER_Y, 3);
      if (s.tension >= 1) {
        s.strainT += dt;
        if (s.strainT > 0.55) { loseFish(s, 'The line snapped! Ease off in the red.'); break; }
      } else s.strainT = Math.max(0, s.strainT - dt * 2);
      if (s.reelProgress <= 0 && s.phaseT > 2.5) { loseFish(s, 'It shook free and vanished.'); break; }
      if (s.reelProgress >= 1) landCatch(s);
      break;
    }
    case 'caught':
      if (s.phaseT > 3.4) { s.phase = 'idle'; s.phaseT = 0; }
      break;
    case 'escaped':
      if (s.phaseT > 1.1) { s.phase = 'idle'; s.phaseT = 0; }
      break;
  }
}
