// Tide & Tackle — catalogue data: spots, species, gear and daily goals.
// Everything the simulation needs to know about the bay lives here so the
// logic in game.js and the painting in art.js stay free of magic tables.

export const SPOTS = [
  {
    id: 'pier', name: 'Sunny Pier', key: '1',
    blurb: 'Warm shallows off the old boards',
    sky: ['#7ec8f7', '#cdeffd'], sea: ['#2fa8c9', '#0b5e7e'], deep: '#083f57',
    sand: '#e8d29a', accent: '#ffb703',
    fish: ['sardine', 'mackerel', 'seabream', 'puffer', 'seabass'],
  },
  {
    id: 'mangrove', name: 'Mangrove Shade', key: '2',
    blurb: 'Green water, roots and ambush hunters',
    sky: ['#8fd0b2', '#e4f6d8'], sea: ['#2e9e7b', '#0d5c46'], deep: '#07392b',
    sand: '#cbb98a', accent: '#80ed99',
    fish: ['mudskipper', 'catfish', 'snapper', 'puffer', 'barramundi'],
  },
  {
    id: 'reef', name: 'Deep Reef', key: '3',
    blurb: 'Cold blue drop-off, big shadows below',
    sky: ['#5b7fd4', '#b8c9f2'], sea: ['#1d6fb8', '#082f5e'], deep: '#041e3d',
    sand: '#9db8c9', accent: '#f72585',
    fish: ['mackerel', 'tuna', 'snapper', 'grouper', 'golden'],
  },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary. hours: [from,to) active window (24h clock, wraps).
export const SPECIES = {
  sardine:    { name: 'Silver Sardine',  rarity: 0, kg: [0.1, 0.4],  coins: 6,   fight: 0.35, body: '#b8d4e8', fin: '#5b8db8', stripe: '#eaf6ff', hours: [5, 20], flavour: 'A silver flash — the bay’s pocket change.' },
  mackerel:   { name: 'Blue Mackerel',   rarity: 0, kg: [0.4, 1.2],  coins: 14,  fight: 0.55, body: '#3a86c8', fin: '#1d4e79', stripe: '#bfe3ff', hours: [5, 22], flavour: 'Striped, speedy, and always hungry.' },
  seabream:   { name: 'Pink Seabream',   rarity: 1, kg: [0.6, 1.8],  coins: 26,  fight: 0.6,  body: '#f2a7bb', fin: '#c95d7e', stripe: '#ffe3ec', hours: [6, 19], flavour: 'Blush-pink and proud of it.' },
  puffer:     { name: 'Round Puffer',    rarity: 1, kg: [0.3, 0.9],  coins: 30,  fight: 0.45, body: '#f4d35e', fin: '#d9a441', stripe: '#fff3c4', hours: [8, 18], round: true, flavour: 'Round as a lantern, twice as smug.' },
  seabass:    { name: 'Harbour Seabass', rarity: 1, kg: [1.0, 3.2],  coins: 44,  fight: 0.8,  body: '#8fa8b8', fin: '#4c6575', stripe: '#dfeaf0', hours: [5, 11], flavour: 'The harbour’s morning patrol.' },
  mudskipper: { name: 'Mudskipper',      rarity: 0, kg: [0.1, 0.3],  coins: 9,   fight: 0.3,  body: '#a98a5b', fin: '#6e5732', stripe: '#e6d3ae', hours: [6, 18], flavour: 'A fish that walks. Nobody told it not to.' },
  catfish:    { name: 'Whisker Catfish', rarity: 1, kg: [1.2, 4.0],  coins: 38,  fight: 0.75, body: '#5d6d7e', fin: '#34495e', stripe: '#aebfd0', hours: [17, 6], whiskers: true, flavour: 'Whiskers first into every dark corner.' },
  snapper:    { name: 'Red Snapper',     rarity: 2, kg: [1.5, 4.5],  coins: 78,  fight: 0.95, body: '#e4572e', fin: '#a8321b', stripe: '#ffd9c9', hours: [6, 21], flavour: 'Red as sunset, fights like it too.' },
  barramundi: { name: 'Barramundi',      rarity: 2, kg: [2.5, 7.0],  coins: 120, fight: 1.15, body: '#c9b458', fin: '#8a7a2e', stripe: '#f5ecc8', hours: [16, 7], flavour: 'A dusk hunter from the mangrove shadows.' },
  tuna:       { name: 'Yellowfin Tuna',  rarity: 2, kg: [4.0, 12.0], coins: 165, fight: 1.35, body: '#274690', fin: '#f4d35e', stripe: '#cfe0ff', hours: [5, 18], flavour: 'A torpedo with a yellow tail.' },
  grouper:    { name: 'Reef Grouper',    rarity: 2, kg: [3.0, 9.0],  coins: 150, fight: 1.25, body: '#7a5c3e', fin: '#4e3820', stripe: '#d9c39a', hours: [7, 20], flavour: 'Old reef royalty, heavy as a toolbox.' },
  golden:     { name: 'Golden Arowana',  rarity: 3, kg: [1.8, 3.6],  coins: 500, fight: 1.5,  body: '#ffb703', fin: '#fb8500', stripe: '#fff3c4', hours: [17, 20], glow: true, flavour: 'They say it glows because it knows.' },
};

export const RARITY = [
  { label: 'Common', color: '#a8dadc' },
  { label: 'Uncommon', color: '#80ed99' },
  { label: 'Rare', color: '#4cc9f0' },
  { label: 'LEGENDARY', color: '#ffb703' },
];

// Gear tiers: each track has 4 levels, level 0 is what you start with.
export const GEAR = {
  rod: {
    name: 'Rod', icon: '↗',
    tiers: [
      { name: 'Bamboo Rod', cost: 0 },
      { name: 'Fibreglass Rod', cost: 90 },
      { name: 'Carbon Rod', cost: 240 },
      { name: 'Tournament Rod', cost: 520 },
    ],
    note: 'Reel speed +18% per tier',
  },
  line: {
    name: 'Line', icon: '∿',
    tiers: [
      { name: 'Cotton Line', cost: 0 },
      { name: 'Nylon Line', cost: 70 },
      { name: 'Braided Line', cost: 200 },
      { name: 'Titanium Line', cost: 450 },
    ],
    note: 'Tension limit +25% per tier',
  },
  bait: {
    name: 'Bait', icon: '§',
    tiers: [
      { name: 'Bread Crumbs', cost: 0 },
      { name: 'Live Worms', cost: 60 },
      { name: 'Shrimp Paste', cost: 180 },
      { name: 'Golden Lure', cost: 420 },
    ],
    note: 'Bites sooner, rarer fish',
  },
};

export const GOALS = [
  { text: 'Earn 150 coins today', kind: 'coins', target: 150 },
  { text: 'Land 8 fish today', kind: 'count', target: 8 },
  { text: 'Catch a Rare (or better) fish', kind: 'rare', target: 1 },
  { text: 'Land a fish over 3 kg', kind: 'big', target: 3 },
  { text: 'Earn 300 coins today', kind: 'coins', target: 300 },
];

export function activeAt(species, hour) {
  const [from, to] = species.hours;
  return from <= to ? (hour >= from && hour < to) : (hour >= from || hour < to);
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function phaseLabel(hour) {
  if (hour < 5) return 'Night';
  if (hour < 7.5) return 'Dawn';
  if (hour < 16.5) return 'Daytime';
  if (hour < 19) return 'Golden hour';
  if (hour < 20.5) return 'Dusk';
  return 'Night';
}
