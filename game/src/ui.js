// Tide & Tackle — HUD: side panel (day, coins, spots, log/shop tabs),
// meters for casting and reeling, and the catch / summary cards.

import { SPOTS, SPECIES, RARITY, GEAR, clockLabel, phaseLabel } from './data.js';
import { W, H, PANEL_X, WATER_Y, roundRect, drawFish, drawStar } from './art.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';
export const BUTTONS = []; // rebuilt each frame: {x,y,w,h,action,arg}

function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(255,255,255,0.16)') {
  ctx.fillStyle = bg; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill();
  }
}

export function drawPanel(ctx, s) {
  BUTTONS.length = 0;
  const x = PANEL_X;
  const g = ctx.createLinearGradient(x, 0, W, 0);
  g.addColorStop(0, '#12263f'); g.addColorStop(1, '#0b1a2e');
  ctx.fillStyle = g; ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = '#ffb703'; ctx.fillRect(x, 0, 4, H);

  const px = x + 22, pw = W - x - 44;
  text(ctx, '≋ TIDE & TACKLE', px, 42, 25, '#ffffff');
  text(ctx, 'one bay, three spots, a whole day of fish', px, 64, 13, '#9fc5e8', 'left', false);

  // day / clock / phase chips
  chip(ctx, px, 78, 92, `DAY ${s.day}`, '#1d4e79', '#cdeffd');
  chip(ctx, px + 100, 78, 92, `◷ ${clockLabel(s.hour)}`, '#1d4e79', '#cdeffd');
  chip(ctx, px + 196, 78, 92, phaseLabel(s.hour), '#5b4a8c', '#e6defc');

  // coins + catches
  ctx.fillStyle = '#173656'; roundRect(ctx, px, 122, pw, 56, 12); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(px + 30, 150, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8a812'; ctx.beginPath(); ctx.arc(px + 30, 150, 11, 0, 7); ctx.fill();
  text(ctx, '¢', px + 30, 157, 17, '#7a5200', 'center');
  text(ctx, `${s.coins}`, px + 54, 152, 27, '#ffd166');
  text(ctx, 'coins', px + 54, 170, 12, '#9fc5e8', 'left', false);
  text(ctx, `${s.catchesToday}`, px + pw - 12, 152, 27, '#ffffff', 'right');
  text(ctx, 'fish caught today', px + pw - 12, 170, 12, '#9fc5e8', 'right', false);

  // daily goal
  const goal = s.goal;
  text(ctx, `◎ Goal: ${goal.text}`, px, 202, 14.5, '#ffe3a3');
  const gf = goalProgress(s);
  bar(ctx, px, 210, pw, 13, gf, gf >= 1 ? '#80ed99' : '#ffb703');
  text(ctx, goalValueLabel(s), px + pw, 240, 13, '#cdeffd', 'right');
  if (gf >= 1) text(ctx, '✓ goal met — bonus at dusk!', px, 240, 12.5, '#80ed99');

  // spot picker
  text(ctx, 'FISHING SPOT', px, 266, 12, '#7fa8cc');
  SPOTS.forEach((spot, i) => {
    const bx = px + i * ((pw + 8) / 3), bw = (pw - 16) / 3;
    const active = s.spot.id === spot.id;
    ctx.fillStyle = active ? spot.accent : '#173656';
    roundRect(ctx, bx, 274, bw, 52, 10); ctx.fill();
    if (active) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; roundRect(ctx, bx, 274, bw, 52, 10); ctx.stroke(); }
    text(ctx, spot.name.replace(' ', '\n').split('\n')[0], bx + bw / 2, 296, 14.5, active ? '#14213d' : '#eaf6ff', 'center');
    text(ctx, spot.name.split(' ').slice(1).join(' ') || ' ', bx + bw / 2, 314, 13, active ? '#14213d' : '#9fc5e8', 'center');
    BUTTONS.push({ x: bx, y: 274, w: bw, h: 52, action: 'spot', arg: i });
  });
  text(ctx, s.spot.blurb, px, 344, 12.5, '#9fc5e8', 'left', false);

  // tabs
  const tabY = 356;
  for (const [i, label] of ['≡ Catch Log', '⚒ Tackle Shop'].entries()) {
    const bx = px + i * (pw / 2), bw = pw / 2 - 4;
    const active = s.tab === i;
    ctx.fillStyle = active ? '#ffb703' : '#173656';
    roundRect(ctx, bx, tabY, bw, 34, 9); ctx.fill();
    text(ctx, label, bx + bw / 2, tabY + 23, 15, active ? '#14213d' : '#cdeffd', 'center');
    BUTTONS.push({ x: bx, y: tabY, w: bw, h: 34, action: 'tab', arg: i });
  }

  if (s.tab === 0) drawLog(ctx, s, px, tabY + 46, pw);
  else drawShop(ctx, s, px, tabY + 46, pw);

  // controls footer
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(ctx, px, H - 64, pw, 52, 10); ctx.fill();
  text(ctx, 'HOLD Space/mouse: charge, release to throw', px + 12, H - 40, 12.5, '#cdeffd', 'left', false);
  text(ctx, 'Tap on “!” to hook · HOLD to reel, ease off in red', px + 12, H - 20, 12.5, '#cdeffd', 'left', false);
}

function chip(ctx, x, y, w, label, bg, fg) {
  ctx.fillStyle = bg; roundRect(ctx, x, y, w, 32, 9); ctx.fill();
  text(ctx, label, x + w / 2, y + 22, label.length > 10 ? 12.5 : 14.5, fg, 'center');
}

export function goalProgress(s) {
  const g = s.goal;
  if (g.kind === 'coins') return s.earnedToday / g.target;
  if (g.kind === 'count') return s.catchesToday / g.target;
  if (g.kind === 'rare') return s.bestRarityToday >= 2 ? 1 : 0;
  if (g.kind === 'big') return Math.min(1, s.biggestToday / g.target);
  return 0;
}

function goalValueLabel(s) {
  const g = s.goal;
  if (g.kind === 'coins') return `${s.earnedToday} / ${g.target}¢`;
  if (g.kind === 'count') return `${s.catchesToday} / ${g.target}`;
  if (g.kind === 'rare') return s.bestRarityToday >= 2 ? 'done!' : 'not yet';
  return `${s.biggestToday.toFixed(1)} / ${g.target} kg`;
}

function drawLog(ctx, s, px, y, pw) {
  if (s.log.length === 0) {
    text(ctx, 'No fish yet today.', px, y + 26, 15, '#9fc5e8');
    text(ctx, 'Charge a cast and watch the water —', px, y + 50, 13, '#7fa8cc', 'left', false);
    text(ctx, 'the fish you can see are the fish you can hook.', px, y + 70, 13, '#7fa8cc', 'left', false);
    return;
  }
  const rows = s.log.slice(-5).reverse();
  rows.forEach((entry, i) => {
    const ry = y + i * 47;
    const sp = SPECIES[entry.id];
    ctx.fillStyle = i === 0 ? 'rgba(255,183,3,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, px, ry, pw, 41, 9); ctx.fill();
    drawFish(ctx, sp, px + 36, ry + 21, 52, 1, s.time * 6 + i);
    text(ctx, sp.name, px + 72, ry + 19, 14.5, '#ffffff');
    text(ctx, `${entry.kg.toFixed(2)} kg · ${RARITY[sp.rarity].label}`, px + 72, ry + 36, 12, RARITY[sp.rarity].color, 'left', false);
    text(ctx, `+${entry.coins}¢`, px + pw - 10, ry + 27, 16, '#ffd166', 'right');
  });
  const totalKg = s.log.reduce((a, e) => a + e.kg, 0);
  text(ctx, `Day total: ${s.log.length} fish · ${totalKg.toFixed(1)} kg · ${s.earnedToday}¢ earned`,
    px, y + 5 * 47 + 14, 12.5, '#9fc5e8', 'left', false);
}

function drawShop(ctx, s, px, y, pw) {
  text(ctx, 'Better gear = longer casts, tougher fights won.', px, y + 4, 12.5, '#9fc5e8', 'left', false);
  Object.entries(GEAR).forEach(([track, gear], i) => {
    const ry = y + 14 + i * 76;
    const level = s.gear[track];
    const next = gear.tiers[level + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, px, ry, pw, 68, 10); ctx.fill();
    text(ctx, `${gear.icon} ${gear.name}`, px + 12, ry + 24, 15, '#ffffff');
    // tier pips
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= level ? '#ffb703' : 'rgba(255,255,255,0.2)';
      roundRect(ctx, px + 12 + p * 26, ry + 34, 20, 8, 4); ctx.fill();
    }
    text(ctx, gear.tiers[level].name, px + 118, ry + 24, 12, '#cdeffd', 'left', false);
    text(ctx, gear.note, px + 12, ry + 60, 11, '#7fa8cc', 'left', false);
    if (next) {
      const afford = s.coins >= next.cost;
      const bx = px + pw - 112, bw = 100;
      ctx.fillStyle = afford ? '#2a9d5c' : '#3a4a5e';
      roundRect(ctx, bx, ry + 10, bw, 46, 9); ctx.fill();
      text(ctx, `▲ ${next.name.split(' ')[0]}`, bx + bw / 2, ry + 30, 13, '#ffffff', 'center');
      text(ctx, `${next.cost}¢`, bx + bw / 2, ry + 49, 14, afford ? '#ffe3a3' : '#9fc5e8', 'center');
      BUTTONS.push({ x: bx, y: ry + 10, w: bw, h: 46, action: 'buy', arg: track });
    } else {
      text(ctx, 'MAX ★', px + pw - 14, ry + 38, 15, '#ffb703', 'right');
    }
  });
}

// ---- scene overlays -------------------------------------------------------

export function drawPrompt(ctx, s) {
  const msgs = {
    idle: 'Hold SPACE or mouse to charge your cast',
    charging: 'Release to cast — farther reaches deeper fish!',
    casting: '',
    waiting: 'Watch the bobber… tap SPACE the instant it plunges!',
    bite: '',
    reeling: '',
    caught: '',
    escaped: '',
  };
  const msg = msgs[s.phase];
  if (!msg) return;
  ctx.font = `bold 19px ${FONT}`;
  const w = ctx.measureText(msg).width + 44;
  const x = (PANEL_X - w) / 2, y = 18;
  ctx.fillStyle = 'rgba(11,26,46,0.82)';
  roundRect(ctx, x, y, w, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, 40, 20); ctx.stroke();
  text(ctx, msg, PANEL_X / 2, y + 27, 19, '#ffffff', 'center');
}

export function drawPowerMeter(ctx, s) {
  const x = 300, y = 250, w = 340, h = 26;
  ctx.fillStyle = 'rgba(11,26,46,0.85)';
  roundRect(ctx, x - 14, y - 40, w + 28, h + 56, 14); ctx.fill();
  text(ctx, 'CAST POWER', x, y - 14, 14, '#cdeffd');
  text(ctx, `${Math.round(s.power * 100)}%`, x + w, y - 14, 14, '#ffd166', 'right');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#80ed99'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#e63946');
  bar(ctx, x, y, w, h, s.power, grad);
  // sweet-spot marker
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.82 - 2, y - 5, 4, h + 10);
  text(ctx, 'sweet spot', x + w * 0.82, y + h + 20, 11.5, '#ffffff', 'center', false);
}

export function drawReelMeters(ctx, s) {
  const x = 250, y = 64, w = 450;
  ctx.fillStyle = 'rgba(11,26,46,0.86)';
  roundRect(ctx, x - 18, y - 16, w + 36, 118, 16); ctx.fill();
  const sp = SPECIES[s.hooked.id];
  text(ctx, `${sp.name} on the line!`, x, y + 12, 19, '#ffffff');
  text(ctx, RARITY[sp.rarity].label, x + w, y + 12, 15, RARITY[sp.rarity].color, 'right');
  text(ctx, 'REEL IN', x, y + 40, 12.5, '#9fc5e8');
  bar(ctx, x + 86, y + 28, w - 86, 16, s.reelProgress, '#4cc9f0');
  text(ctx, 'TENSION', x, y + 70, 12.5, '#9fc5e8');
  const tx = x + 86, tw = w - 86;
  // green / amber / red zones
  ctx.fillStyle = '#2a9d5c'; roundRect(ctx, tx, y + 58, tw * 0.62, 16, 8); ctx.fill();
  ctx.fillStyle = '#e8a812'; ctx.fillRect(tx + tw * 0.62, y + 58, tw * 0.2, 16);
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.roundRect(tx + tw * 0.82, y + 58, tw * 0.18, 16, [0, 8, 8, 0]); ctx.fill();
  const mx = tx + tw * Math.min(1, s.tension);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, y + 52); ctx.lineTo(mx - 8, y + 40); ctx.lineTo(mx + 8, y + 40);
  ctx.fill();
  ctx.fillRect(mx - 2, y + 52, 4, 28);
  if (s.tension > 0.82) text(ctx, '⚠ LINE STRAINING — ease off!', x + w, y + 96, 14, '#ff8fa3', 'right');
  else text(ctx, s.surge ? '⚠ IT SURGES — ease off!' : s.reeling ? 'reeling…' : 'hold to reel', x + w, y + 96, 13.5, s.surge ? '#ffd166' : '#cdeffd', 'right');
}

export function drawBiteMark(ctx, s) {
  const bob = Math.sin(s.time * 16) * 4;
  const x = s.bobber.x, y = WATER_Y - 64 + bob;
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.stroke();
  text(ctx, '!', x, y + 13, 36, '#ffffff', 'center');
  text(ctx, 'HOOK IT!', x, y - 36, 17, '#ffffff', 'center');
}

export function drawCatchCard(ctx, s) {
  const c = s.lastCatch;
  if (!c) return;
  const sp = SPECIES[c.id];
  const w = 430, h = 268, x = (PANEL_X - w) / 2, y = 120;
  const pop = Math.min(1, s.phaseT * 5);
  ctx.save();
  ctx.translate(PANEL_X / 2, y + h / 2);
  ctx.scale(0.85 + 0.15 * pop, 0.85 + 0.15 * pop);
  ctx.translate(-PANEL_X / 2, -(y + h / 2));
  ctx.fillStyle = 'rgba(11,26,46,0.94)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY[sp.rarity].color; ctx.lineWidth = 3.4;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  text(ctx, c.isNew ? '★ NEW SPECIES! ★' : 'CAUGHT!', PANEL_X / 2, y + 40, 21, RARITY[sp.rarity].color, 'center');
  // sparkles
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + s.time * 0.7;
    drawStar(ctx, PANEL_X / 2 + Math.cos(a) * 168, y + 108 + Math.sin(a) * 52, 8, 4, a);
  }
  drawFish(ctx, sp, PANEL_X / 2, y + 108, 210, 1, s.time * 7);
  text(ctx, sp.name, PANEL_X / 2, y + 176, 27, '#ffffff', 'center');
  text(ctx, `${RARITY[sp.rarity].label} · ${c.kg.toFixed(2)} kg · worth ${c.coins} coins`,
    PANEL_X / 2, y + 204, 16, '#cdeffd', 'center', false);
  text(ctx, sp.flavour, PANEL_X / 2, y + 228, 13.5, '#9fc5e8', 'center', false);
  text(ctx, `Catch #${s.catchesToday} today — added to your log`, PANEL_X / 2, y + 248, 13, '#80ed99', 'center');
  ctx.restore();
}

export function drawToast(ctx, s) {
  if (!s.toast || s.toastT <= 0) return;
  ctx.font = `bold 18px ${FONT}`;
  const w = ctx.measureText(s.toast).width + 48;
  const x = (PANEL_X - w) / 2, y = H - 66;
  ctx.globalAlpha = Math.min(1, s.toastT);
  ctx.fillStyle = 'rgba(11,26,46,0.88)';
  roundRect(ctx, x, y, w, 42, 21); ctx.fill();
  text(ctx, s.toast, PANEL_X / 2, y + 28, 18, '#ffe3a3', 'center');
  ctx.globalAlpha = 1;
}

export function drawDaySummary(ctx, s) {
  ctx.fillStyle = 'rgba(5,12,24,0.72)';
  ctx.fillRect(0, 0, PANEL_X, H);
  const w = 520, h = 400, x = (PANEL_X - w) / 2, y = 130;
  ctx.fillStyle = '#10233c'; roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 22); ctx.stroke();
  text(ctx, `Day ${s.day} complete!`, PANEL_X / 2, y + 58, 32, '#ffffff', 'center');
  const rows = [
    ['Fish landed', `${s.catchesToday}`],
    ['Total weight', `${s.log.reduce((a, e) => a + e.kg, 0).toFixed(1)} kg`],
    ['Coins earned', `${s.earnedToday}¢`],
    ['Goal', goalProgress(s) >= 1 ? '✓ met (+75¢ bonus)' : 'missed — try tomorrow'],
    ['Species in your book', `${s.seen.size} / ${Object.keys(SPECIES).length}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 116 + i * 44;
    text(ctx, k, x + 56, ry, 18, '#9fc5e8', 'left', false);
    text(ctx, v, x + w - 56, ry, 18, '#ffffff', 'right');
  });
  ctx.fillStyle = '#ffb703';
  roundRect(ctx, PANEL_X / 2 - 150, y + h - 72, 300, 48, 24); ctx.fill();
  text(ctx, `Start Day ${s.day + 1}  (Enter)`, PANEL_X / 2, y + h - 40, 19, '#14213d', 'center');
  BUTTONS.push({ x: PANEL_X / 2 - 150, y: y + h - 72, w: 300, h: 48, action: 'nextday' });
}
