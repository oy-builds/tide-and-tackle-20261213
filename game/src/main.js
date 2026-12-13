// Tide & Tackle — boot, render loop, input, sound and screenshot staging.
// Open game/index.html in a desktop browser; no network, no build step.

import { SPECIES, SPOTS } from './data.js';
import {
  W, H, PANEL_X, WATER_Y, drawSky, drawSea, drawPier, drawAngler,
  drawFish, drawBobber, drawLine,
} from './art.js';
import {
  drawPanel, drawPrompt, drawPowerMeter, drawReelMeters, drawBiteMark,
  drawCatchCard, drawToast, drawDaySummary, BUTTONS,
} from './ui.js';
import { newGame, update, pressDown, pressUp, setSpot, buyGear, nextDay, toast, stockWater } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const s = newGame(seed);

// ---- tiny WebAudio bleeps (created on first input; silent in screenshots) --
let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  if (s.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* no audio in this browser — fine */ }
}
let lastPhase = s.phase;
function phaseSounds() {
  if (s.phase === lastPhase) return;
  if (s.phase === 'bite') { beep(880, 0.1, 'square', 0.04); setTimeout(() => beep(1174, 0.14, 'square', 0.04), 90); }
  if (s.phase === 'casting') beep(520, 0.16, 'sine', 0.03);
  if (s.phase === 'caught') [659, 880, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.05), i * 110));
  if (s.phase === 'escaped') beep(220, 0.3, 'sawtooth', 0.03);
  lastPhase = s.phase;
}

// ---- render ---------------------------------------------------------------
function render() {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, s);
  drawSea(ctx, s);

  // underwater fish (hooked one drawn last, bigger presence)
  for (const f of s.fish) {
    if (f.state === 'hooked') continue;
    const nibbleBob = f.state === 'nibble' ? Math.sin(s.time * 14) * 5 : 0;
    drawFish(ctx, SPECIES[f.id], f.x, f.y + nibbleBob, f.size, f.dir, f.wag);
  }

  drawPier(ctx, s);

  const bend = s.phase === 'reeling' ? 0.35 + s.tension * 0.6
    : s.phase === 'bite' ? 0.55
    : s.phase === 'charging' ? 0.12 + s.power * 0.2 : 0.06;
  const castAngle = s.phase === 'charging' ? -0.55 - s.power * 0.75
    : s.phase === 'casting' && s.phaseT < 0.3 ? -0.25 : -0.92;
  const rod = drawAngler(ctx, s, bend, castAngle);

  // line + bobber / hooked fish
  if (s.phase === 'casting') {
    drawLine(ctx, rod.tipX, rod.tipY, s.bobber.x, s.bobber.y, 26, false);
    drawBobber(ctx, s.bobber.x, s.bobber.y, 0);
  } else if (s.phase === 'waiting' || s.phase === 'bite') {
    const dip = s.phase === 'bite' ? 13 : Math.sin(s.time * 3.1) * 2.6 +
      (s.nibbler && s.nibbler.state === 'nibble' ? Math.abs(Math.sin(s.time * 9)) * 6 : 0);
    drawLine(ctx, rod.tipX, rod.tipY, s.bobber.x, WATER_Y + dip, 34, s.phase === 'bite');
    // leader down to the bait, where the nibbler hovers
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(s.bobber.x, WATER_Y + dip); ctx.lineTo(s.bobber.x, WATER_Y + 46); ctx.stroke();
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath(); ctx.ellipse(s.bobber.x, WATER_Y + 50, 5, 8, 0.4, 0, 7); ctx.fill();
    drawBobber(ctx, s.bobber.x, WATER_Y, dip);
  } else if (s.phase === 'reeling' && s.hooked) {
    const f = s.hooked;
    drawLine(ctx, rod.tipX, rod.tipY, f.x - f.size * 0.4, f.y - 6, 10, true);
    drawFish(ctx, SPECIES[f.id], f.x, f.y, f.size * 1.12, -1, f.wag,
      { tilt: Math.sin(s.time * 6) * 0.16 });
  } else if (s.phase === 'idle' || s.phase === 'charging') {
    const lureX = rod.tipX + 6, lureY = rod.tipY + 74 + Math.sin(s.time * 2.2) * 5;
    drawLine(ctx, rod.tipX, rod.tipY, lureX, lureY, 2, false);
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath(); ctx.ellipse(lureX, lureY + 5, 5, 9, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(lureX, lureY - 3, 4, 0, 7); ctx.fill();
  }

  // splash particles
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawPanel(ctx, s);
  drawPrompt(ctx, s);
  if (s.phase === 'charging') drawPowerMeter(ctx, s);
  if (s.phase === 'reeling' && s.hooked) drawReelMeters(ctx, s);
  if (s.phase === 'bite') drawBiteMark(ctx, s);
  if (s.phase === 'caught') drawCatchCard(ctx, s);
  drawToast(ctx, s);
  if (s.summary) drawDaySummary(ctx, s);
}

// ---- input ----------------------------------------------------------------
let pointerHeld = false;
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointerdown', (ev) => {
  const { x, y } = canvasPos(ev);
  const btn = BUTTONS.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (btn) {
    if (btn.action === 'spot') { setSpot(s, btn.arg); beep(660, 0.08); }
    if (btn.action === 'tab') { s.tab = btn.arg; beep(740, 0.06); }
    if (btn.action === 'buy') { buyGear(s, btn.arg); beep(990, 0.12, 'triangle'); }
    if (btn.action === 'nextday') nextDay(s);
    return;
  }
  if (x < PANEL_X) { pointerHeld = true; pressDown(s); }
});
window.addEventListener('pointerup', () => {
  if (pointerHeld) { pointerHeld = false; pressUp(s); }
});
let spaceHeld = false;
window.addEventListener('keydown', (ev) => {
  if (ev.repeat) return;
  if (ev.code === 'Space') { ev.preventDefault(); spaceHeld = true; pressDown(s); }
  if (ev.key === '1' || ev.key === '2' || ev.key === '3') setSpot(s, Number(ev.key) - 1);
  if (ev.key === 'l' || ev.key === 'L') s.tab = 0;
  if (ev.key === 'b' || ev.key === 'B') s.tab = 1;
  if (ev.key === 'm' || ev.key === 'M') { s.muted = !s.muted; toast(s, s.muted ? 'Sound off' : 'Sound on'); }
  if (ev.key === 'Enter' && s.summary) nextDay(s);
});
window.addEventListener('keyup', (ev) => {
  if (ev.code === 'Space' && spaceHeld) { spaceHeld = false; pressUp(s); }
});

// ---- screenshot staging (?shot=cover|bite|catch|shop) ---------------------
// Deterministic scenes of the real game state, for the entry screenshots.
function stage(shot) {
  const seedLog = (entries) => {
    s.log = entries;
    s.catchesToday = entries.length;
    s.earnedToday = entries.reduce((a, e) => a + e.coins, 0);
    s.bestRarityToday = Math.max(...entries.map((e) => SPECIES[e.id].rarity));
    s.biggestToday = Math.max(...entries.map((e) => e.kg));
    entries.forEach((e) => s.seen.add(e.id));
  };
  if (shot === 'cover') {
    // Golden hour at the reef, a Yellowfin Tuna mid-fight, log filling up.
    s.spot = SPOTS[2]; s.hour = 17.9; s.day = 2; s.coins = 386;
    s.gear = { rod: 1, line: 1, bait: 1 };
    stockWater(s);
    for (const f of s.fish) if (f.id === 'golden') f.id = 'grouper';
    seedLog([
      { id: 'mackerel', kg: 0.94, coins: 16 },
      { id: 'snapper', kg: 3.41, coins: 104 },
      { id: 'grouper', kg: 5.87, coins: 188 },
      { id: 'mackerel', kg: 1.12, coins: 19 },
    ]);
    const tuna = { id: 'tuna', x: 618, y: WATER_Y + 58, dir: -1, size: 150, wag: 2, state: 'hooked', speed: 0 };
    s.fish.push(tuna);
    s.hooked = tuna;
    s.phase = 'reeling'; s.reelProgress = 0.58; s.tension = 0.66; s.reeling = true;
    s.goal = { text: 'Earn 300 coins today', kind: 'coins', target: 300 };
    toast(s, 'Golden hour — the big ones are feeding!');
  } else if (shot === 'bite') {
    s.spot = SPOTS[0]; s.hour = 9.4; s.coins = 128;
    stockWater(s);
    seedLog([
      { id: 'sardine', kg: 0.31, coins: 7 },
      { id: 'seabream', kg: 1.44, coins: 34 },
      { id: 'mackerel', kg: 0.87, coins: 15 },
    ]);
    s.bobber = { x: 688, y: WATER_Y, vx: 0, vy: 0, landed: true, sweet: true };
    const bass = { id: 'seabass', x: 664, y: WATER_Y + 58, dir: 1, size: 96, wag: 1, state: 'nibble', speed: 0 };
    s.fish.push(bass);
    s.nibbler = bass;
    s.phase = 'bite'; s.phaseT = 0.1;
  } else if (shot === 'catch') {
    s.spot = SPOTS[1]; s.hour = 18.6; s.day = 3; s.coins = 512;
    s.gear = { rod: 2, line: 1, bait: 2 };
    stockWater(s);
    seedLog([
      { id: 'mudskipper', kg: 0.22, coins: 10 },
      { id: 'catfish', kg: 2.96, coins: 52 },
      { id: 'snapper', kg: 2.71, coins: 88 },
      { id: 'barramundi', kg: 5.42, coins: 156 },
    ]);
    s.lastCatch = { id: 'barramundi', kg: 5.42, coins: 156, isNew: true };
    s.phase = 'caught'; s.phaseT = 0.6;
    s.goal = { text: 'Catch a Rare (or better) fish', kind: 'rare', target: 1 };
  } else if (shot === 'shop') {
    s.spot = SPOTS[1]; s.hour = 16.8; s.day = 2; s.coins = 264;
    s.gear = { rod: 1, line: 0, bait: 1 };
    s.tab = 1;
    stockWater(s);
    seedLog([
      { id: 'catfish', kg: 3.18, coins: 55 },
      { id: 'puffer', kg: 0.64, coins: 36 },
      { id: 'snapper', kg: 3.02, coins: 96 },
    ]);
    s.phase = 'charging'; s.power = 0.8;
    toast(s, 'Spend the day’s earnings, cast farther tomorrow');
  }
}

const shot = params.get('shot');
if (shot) {
  document.body.classList.add('shot');
  stage(shot);
}

// Freeze simulation drift in shot mode so screenshots are stable renders,
// but keep gentle animation (water, wag) by advancing visual time only.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    s.time += dt;
    for (const f of s.fish) f.wag += dt * 7;
    if (s.toastT > 0) s.toastT -= dt * 0.25;
  } else {
    update(s, dt);
    phaseSounds();
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
