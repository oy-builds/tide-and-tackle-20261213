// Tide & Tackle — scene painting: sky, sea, pier, angler, fish and effects.
// Pure drawing helpers; all state lives in game.js and is passed in.

export const W = 1280;
export const H = 720;
export const PANEL_X = 948;
export const WATER_Y = 312;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

// Sky keyframes through the day: [hour, top, horizon]
const SKY = [
  [0, '#0b1030', '#27355e'], [4.5, '#0b1030', '#33406e'], [6, '#5b7fb8', '#ffb98a'],
  [8, '#4aa3e8', '#cdeffd'], [15, '#3f9be0', '#d8f4ff'], [17.5, '#5b7fd4', '#ffd9a0'],
  [18.8, '#7a4a8c', '#ff9e6b'], [20, '#1c2450', '#5b4a7a'], [24, '#0b1030', '#27355e'],
];

export function skyAt(hour) {
  for (let i = 1; i < SKY.length; i++) {
    if (hour <= SKY[i][0]) {
      const [h0, t0, b0] = SKY[i - 1], [h1, t1, b1] = SKY[i];
      const t = (hour - h0) / (h1 - h0);
      return [mix(t0, t1, t), mix(b0, b1, t)];
    }
  }
  return [SKY[0][1], SKY[0][2]];
}

export function darkness(hour) {
  if (hour >= 8 && hour <= 16.5) return 0;
  if (hour >= 20 || hour <= 4.5) return 0.55;
  if (hour < 8) return lerp(0.55, 0, (hour - 4.5) / 3.5);
  return lerp(0, 0.55, (hour - 16.5) / 3.5);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSky(ctx, s) {
  const [top, horizon] = skyAt(s.hour);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, top); g.addColorStop(1, horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_X, WATER_Y);

  const dark = darkness(s.hour);
  if (dark > 0.25) { // stars
    ctx.fillStyle = `rgba(255,255,255,${(dark - 0.2) * 1.4})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % PANEL_X, y = (i * 89.3) % 220;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // sun or moon travelling an arc
  const dayT = (s.hour - 6) / 12.5;
  if (dayT > 0 && dayT < 1) {
    const sx = 90 + dayT * 780, sy = 250 - Math.sin(dayT * Math.PI) * 185;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
    glow.addColorStop(0, 'rgba(255,214,120,0.85)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 90, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe3a3'; ctx.beginPath(); ctx.arc(sx, sy, 24, 0, 7); ctx.fill();
  } else {
    const mx = 800, my = 78;
    ctx.fillStyle = '#f4f1de'; ctx.beginPath(); ctx.arc(mx, my, 24, 0, 7); ctx.fill();
    ctx.fillStyle = top; ctx.beginPath(); ctx.arc(mx + 11, my - 6, 20, 0, 7); ctx.fill();
  }
  // clouds drifting
  ctx.fillStyle = `rgba(255,255,255,${0.88 - dark * 0.9})`;
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 263 + s.time * (6 + i * 2)) % (PANEL_X + 240)) - 120;
    const cy = 46 + (i % 3) * 42, sc = 0.8 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * sc, 17 * sc, 0, 0, 7);
    ctx.ellipse(cx - 34 * sc, cy + 6, 34 * sc, 13 * sc, 0, 0, 7);
    ctx.ellipse(cx + 36 * sc, cy + 5, 38 * sc, 14 * sc, 0, 0, 7);
    ctx.fill();
  }
  // distant islands + lighthouse on the reef horizon
  ctx.fillStyle = mix('#3d7ea6', '#141c3a', dark);
  ctx.beginPath();
  ctx.moveTo(430, WATER_Y); ctx.quadraticCurveTo(540, WATER_Y - 64, 660, WATER_Y);
  ctx.quadraticCurveTo(760, WATER_Y - 40, 880, WATER_Y); ctx.lineTo(430, WATER_Y); ctx.fill();
  ctx.fillStyle = mix('#2e6b8f', '#10162e', dark);
  ctx.beginPath();
  ctx.moveTo(600, WATER_Y); ctx.quadraticCurveTo(700, WATER_Y - 88, 800, WATER_Y); ctx.lineTo(600, WATER_Y); ctx.fill();
  // lighthouse
  const lx = 706, ly = WATER_Y - 78;
  ctx.fillStyle = '#e63946'; ctx.fillRect(lx - 7, ly, 14, 44);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(lx - 7, ly + 10, 14, 9); ctx.fillRect(lx - 7, ly + 28, 14, 9);
  ctx.fillStyle = '#22223b'; ctx.fillRect(lx - 9, ly - 9, 18, 10);
  ctx.fillStyle = dark > 0.2 ? '#ffe66d' : '#cfd8dc';
  ctx.beginPath(); ctx.arc(lx, ly - 4, 4, 0, 7); ctx.fill();
  if (dark > 0.2) {
    ctx.fillStyle = `rgba(255,230,109,${0.16 + 0.05 * Math.sin(s.time * 2)})`;
    ctx.beginPath(); ctx.moveTo(lx, ly - 4); ctx.lineTo(lx - 240, WATER_Y - 6); ctx.lineTo(lx - 240, WATER_Y - 52); ctx.fill();
  }
  // birds
  ctx.strokeStyle = `rgba(30,45,70,${0.75 - dark})`;
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 211 + s.time * 22) % (PANEL_X + 80)) - 40;
    const by = 84 + (i % 3) * 30 + Math.sin(s.time * 2 + i) * 5;
    const flap = Math.sin(s.time * 9 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap); ctx.stroke();
  }
}

export function drawSea(ctx, s) {
  const spot = s.spot;
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, spot.sea[0]); g.addColorStop(0.55, spot.sea[1]); g.addColorStop(1, spot.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);

  // sun rays under the surface
  const dark = darkness(s.hour);
  if (dark < 0.45) {
    ctx.fillStyle = `rgba(255,255,220,${0.10 - dark * 0.16})`;
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 150 + Math.sin(s.time * 0.4 + i) * 22;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
      ctx.fill();
    }
  }
  // sandy floor with dunes
  ctx.fillStyle = spot.sand;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= PANEL_X; x += 40) ctx.lineTo(x, H - 34 - Math.sin(x * 0.011 + 2) * 14);
  ctx.lineTo(PANEL_X, H); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % PANEL_X;
    ctx.beginPath(); ctx.ellipse(x, H - 18 - ((i * 37) % 26), 16, 4, 0, 0, 7); ctx.fill();
  }
  drawFloorDecor(ctx, s);
  // surface sparkle line
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= PANEL_X; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.045 + s.time * 2.4) * 2.6;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    for (let x = 0; x <= PANEL_X; x += 18) {
      const y = WATER_Y + 16 + r * 22 + Math.sin(x * 0.03 + s.time * 1.7 + r * 2) * 3;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // bubbles rising
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const bx = (i * 149 + Math.sin(s.time + i) * 8) % PANEL_X;
    const by = H - 50 - ((s.time * (14 + (i % 5) * 5) + i * 61) % 300);
    ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 4), 0, 7); ctx.stroke();
  }
}

function drawFloorDecor(ctx, s) {
  const t = s.time;
  if (s.spot.id === 'mangrove') { // roots + reeds
    ctx.strokeStyle = 'rgba(78,56,32,0.72)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = 600 + i * 130;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y - 6);
      ctx.quadraticCurveTo(x - 26, WATER_Y + 130, x - 54, H - 46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, WATER_Y - 6);
      ctx.quadraticCurveTo(x + 30, WATER_Y + 120, x + 62, H - 50); ctx.stroke();
    }
  }
  // seaweed fronds everywhere
  for (let i = 0; i < 12; i++) {
    const x = 60 + i * 78 + ((i * 53) % 30);
    const hgt = 56 + ((i * 37) % 60);
    ctx.strokeStyle = i % 2 ? '#2a9d5c' : '#1f7a45';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, H - 30);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.3 + i) * 13, H - 30 - hgt * 0.6,
      x + Math.sin(t * 1.3 + i + 0.8) * 20, H - 30 - hgt);
    ctx.stroke();
  }
  if (s.spot.id === 'reef') { // coral heads
    const cols = ['#ff7b9c', '#ffa552', '#c77dff', '#ff5d8f'];
    for (let i = 0; i < 7; i++) {
      const x = 110 + i * 128, y = H - 44 - ((i * 29) % 18);
      ctx.fillStyle = cols[i % cols.length];
      for (let b = 0; b < 6; b++) {
        ctx.beginPath();
        ctx.arc(x + Math.cos(b * 1.05) * 20, y - Math.abs(Math.sin(b * 1.05)) * 20 - 4, 11 - (b % 3) * 2, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(x - 6, y - 18, 4, 0, 7); ctx.fill();
    }
  }
  // rocks + shells + starfish
  ctx.fillStyle = '#6c7a89';
  for (let i = 0; i < 5; i++) {
    const x = 150 + i * 190;
    ctx.beginPath(); ctx.ellipse(x, H - 36, 34, 16, 0, Math.PI, 7); ctx.fill();
    ctx.fillStyle = '#8796a5';
    ctx.beginPath(); ctx.ellipse(x - 8, H - 46, 18, 9, -0.3, Math.PI, 7); ctx.fill();
    ctx.fillStyle = '#6c7a89';
  }
  ctx.fillStyle = '#ff9f68';
  for (let i = 0; i < 3; i++) drawStar(ctx, 240 + i * 300, H - 26, 13, 5, i);
  ctx.fillStyle = '#ffd6e0';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(180 + i * 230, H - 20, 10, 6, 0.4, 0, 7); ctx.fill();
  }
}

export function drawStar(ctx, x, y, r, points, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = rot + (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

// One fish, facing +x when dir=1. size = body length in px.
export function drawFish(ctx, sp, x, y, size, dir, wag, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  const L = size, Hh = sp.round ? L * 0.72 : L * 0.42;
  if (sp.glow) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.95);
    g.addColorStop(0, 'rgba(255,183,3,0.55)'); g.addColorStop(1, 'rgba(255,183,3,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L * 0.95, 0, 7); ctx.fill();
  }
  const tailWag = Math.sin(wag) * L * 0.13;
  // tail fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.62, -Hh * 0.72 + tailWag, -L * 0.66, -Hh * 0.78 + tailWag);
  ctx.quadraticCurveTo(-L * 0.52, tailWag * 0.6, -L * 0.66, Hh * 0.78 + tailWag);
  ctx.quadraticCurveTo(-L * 0.6, Hh * 0.66 + tailWag, -L * 0.38, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.95, L * 0.2, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.18, -Hh * 0.42);
  ctx.fill();
  // body
  const bg = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  bg.addColorStop(0, sp.body); bg.addColorStop(0.62, sp.body); bg.addColorStop(1, sp.stripe);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.58, L * 0.3, -Hh * 0.34);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.08, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.1, L * 0.3, Hh * 0.36);
  ctx.quadraticCurveTo(-L * 0.1, Hh * 0.58, -L * 0.44, 0);
  ctx.fill();
  // stripes / spots
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 3; i++) {
    const sx = -L * 0.22 + i * L * 0.2;
    ctx.beginPath();
    ctx.ellipse(sx, 0, L * 0.045, Hh * 0.52, 0.25, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(L * 0.05, -Hh * 0.26, L * 0.3, Hh * 0.13, -0.08, 0, 7); ctx.fill();
  ctx.restore();
  // pectoral fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.08, Hh * 0.16);
  ctx.quadraticCurveTo(-L * 0.08, Hh * 0.52 + Math.sin(wag * 1.4) * 3, L * 0.2, Hh * 0.42);
  ctx.fill();
  // gill + mouth + eye
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1.4, L * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.08, L * 0.045, 0.4, 2.4); ctx.stroke();
  if (sp.whiskers) {
    ctx.strokeStyle = sp.stripe; ctx.lineWidth = 2;
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.48, Hh * 0.1);
      ctx.quadraticCurveTo(L * 0.68, Hh * 0.1 + sgn * Hh * 0.3, L * 0.8, sgn * Hh * 0.42);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.14, Math.max(2.6, L * 0.055), 0, 7); ctx.fill();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.arc(L * 0.375, -Hh * 0.14, Math.max(1.5, L * 0.032), 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.39, -Hh * 0.19, Math.max(0.8, L * 0.013), 0, 7); ctx.fill();
  ctx.restore();
}

export function drawPier(ctx, s) {
  const deckY = WATER_Y - 14;
  // posts
  ctx.fillStyle = '#6e4f2a';
  for (const x of [36, 150, 264]) ctx.fillRect(x, deckY, 16, 190);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const x of [36, 150, 264]) ctx.fillRect(x + 11, deckY, 5, 190);
  // deck planks
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#a97c50' : '#96693f';
    ctx.fillRect(i * 42, deckY - 12, 40, 14);
  }
  ctx.fillStyle = '#7c5527';
  ctx.fillRect(0, deckY + 2, 336, 7);
  // bucket + tackle box + lantern
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(58, deckY - 12); ctx.lineTo(64, deckY - 40); ctx.lineTo(96, deckY - 40); ctx.lineTo(102, deckY - 12);
  ctx.fill();
  ctx.fillStyle = '#b8d4e8';
  ctx.beginPath(); ctx.ellipse(80, deckY - 40, 16, 4.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8d99ae'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(80, deckY - 40, 17, Math.PI, 7); ctx.stroke();
  ctx.fillStyle = '#2a9d8f'; roundRect(ctx, 112, deckY - 34, 46, 22, 4); ctx.fill();
  ctx.fillStyle = '#1f7a6d'; roundRect(ctx, 112, deckY - 34, 46, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(129, deckY - 29, 12, 7);
  const dark = darkness(s.hour);
  if (dark > 0.15) {
    const g = ctx.createRadialGradient(310, deckY - 58, 4, 310, deckY - 58, 95);
    g.addColorStop(0, 'rgba(255,209,102,0.55)'); g.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(310, deckY - 58, 95, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#5c4322'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(310, deckY - 12); ctx.lineTo(310, deckY - 74); ctx.stroke();
  ctx.fillStyle = '#ffd166'; roundRect(ctx, 301, deckY - 72, 18, 24, 4); ctx.fill();
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = 2.4; roundRect(ctx, 301, deckY - 72, 18, 24, 4); ctx.stroke();
  // sign
  ctx.fillStyle = '#7c5527'; ctx.fillRect(66, deckY - 96, 7, 84);
  ctx.fillStyle = '#a97c50'; roundRect(ctx, 4, deckY - 124, 140, 32, 5); ctx.fill();
  ctx.strokeStyle = '#6e4f2a'; ctx.lineWidth = 2.4; roundRect(ctx, 4, deckY - 124, 140, 32, 5); ctx.stroke();
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.spot.name.toUpperCase(), 74, deckY - 103);
}

// Angler + rod. Returns rod tip position. bend 0..1 pulls the tip down/left.
export function drawAngler(ctx, s, bend, castAngle) {
  const deckY = WATER_Y - 14;
  const ax = 212, ay = deckY - 12; // feet
  const lean = bend * 7 + (s.phase === 'charging' ? -4 : 0);
  // legs + boots
  ctx.strokeStyle = '#33506e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 44); ctx.lineTo(ax - 13, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 44); ctx.lineTo(ax + 17, ay - 4); ctx.stroke();
  ctx.fillStyle = '#264653';
  roundRect(ctx, ax - 26, ay - 9, 24, 9, 4); ctx.fill();
  roundRect(ctx, ax + 8, ay - 9, 24, 9, 4); ctx.fill();
  // torso (teal jacket)
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, ax - 17 + lean * 0.4, ay - 96, 36, 56, 12); ctx.fill();
  ctx.fillStyle = '#21867a';
  roundRect(ctx, ax - 17 + lean * 0.4, ay - 52, 36, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(ax - 2 + lean * 0.4, ay - 96, 4, 54);
  // head + cap
  const hx = ax + 3 + lean, hy = ay - 112;
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(hx, hy, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(hx, hy - 4, 16.5, Math.PI * 0.95, Math.PI * 2.02); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 17, hy - 7, 13, 4, 0.12, 0, 7); ctx.fill();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.arc(hx + 8, hy + 1, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx + 8, hy + 6, 5, 0.2, 1.9); ctx.stroke();
  ctx.fillStyle = 'rgba(244,114,182,0.55)';
  ctx.beginPath(); ctx.arc(hx + 12, hy + 6, 4, 0, 7); ctx.fill();
  // rod: butt at hands, tip up-right, bending under load
  const handX = ax + 26 + lean, handY = ay - 74;
  const ang = castAngle; // radians, negative = raised
  const rodLen = 196;
  const tipX = handX + Math.cos(ang) * rodLen - bend * 46;
  const tipY = handY + Math.sin(ang) * rodLen + bend * 58;
  const midX = handX + Math.cos(ang) * rodLen * 0.55 - bend * 12;
  const midY = handY + Math.sin(ang) * rodLen * 0.55 + bend * 12;
  ctx.strokeStyle = '#5c4322'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX - Math.cos(ang) * 26, handY - Math.sin(ang) * 26); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#c98d4b'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(midX, midY); ctx.quadraticCurveTo((midX + tipX) / 2, (midY + tipY) / 2, tipX, tipY); ctx.stroke();
  // reel
  ctx.fillStyle = '#343a40';
  ctx.beginPath(); ctx.arc(handX + 4, handY + 11, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#adb5bd';
  ctx.beginPath(); ctx.arc(handX + 4, handY + 11, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = 3;
  const spin = s.reeling ? s.time * 14 : 0.7;
  ctx.beginPath(); ctx.moveTo(handX + 4, handY + 11);
  ctx.lineTo(handX + 4 + Math.cos(spin) * 13, handY + 11 + Math.sin(spin) * 13); ctx.stroke();
  // arms to the rod
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 12 + lean * 0.5, ay - 86); ctx.lineTo(handX - 2, handY + 2); ctx.stroke();
  ctx.strokeStyle = '#21867a';
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean * 0.5, ay - 80); ctx.lineTo(handX + 12, handY + 12); ctx.stroke();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(handX, handY + 2, 6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(handX + 13, handY + 13, 5.5, 0, 7); ctx.fill();
  return { tipX, tipY, handX, handY };
}

export function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,33,61,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#343a40'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -17); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -19, 3.4, 0, 7); ctx.fill();
  ctx.restore();
  // ripple rings
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const r = 16 + ((performance.now() / 28 + i * 22) % 44);
    ctx.globalAlpha = Math.max(0, 0.55 - r / 110);
    ctx.beginPath(); ctx.ellipse(x, WATER_Y + 3, r, r * 0.26, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawLine(ctx, x1, y1, x2, y2, sag, taut) {
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.7)';
  ctx.lineWidth = taut ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  ctx.stroke();
}
