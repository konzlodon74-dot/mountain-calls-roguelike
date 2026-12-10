// world.js - the seeded mountain pass: nine connected regions (3x3),
// terrain that gates progress behind gear, one quest, one true clue.
import { makeRng, pick, randInt } from './rng.js';

export const W = 48, H = 24;
export const REGIONS = [
  'Pinefall Approach', 'Scree Hollow', 'Windgate Ridge',
  'Lantern Cave Mouth', 'The Long Pass', 'Glacier Teeth',
  'Chasm of Bells', 'Cursewood', 'Summit Shrine',
];
export const GEAR = {
  axe:     { glyph: 'a', name: 'Ice Axe',    opens: 'glacier (~)' },
  lantern: { glyph: 'l', name: 'Lantern',    opens: 'dark cave (%)' },
  rope:    { glyph: 'r', name: 'Rope',       opens: 'chasm (=)' },
  ward:    { glyph: 'w', name: 'Ward Charm', opens: 'cursewood (&)' },
};
export const QUESTS = [
  { id: 'relic', title: 'Recover the Sun Relic', verb: 'Take the Sun Relic from the Summit Shrine',
    clue: 'TRUE CLUE: the relic sleeps in the Summit Shrine (NE). Glacier Teeth bars the way: carry the Ice Axe from Scree Hollow.' },
  { id: 'curse', title: 'Break the Mountain Curse', verb: 'Shatter the curse-stone at the Summit Shrine',
    clue: 'TRUE CLUE: the curse-stone stands in the Summit Shrine (NE). Cursewood drains the unwarded: take the Ward Charm from the Lantern Cave Mouth.' },
  { id: 'beast', title: 'Drive Out the Pass Beast', verb: 'Defeat the Beast (B) lairing at the Summit Shrine',
    clue: 'TRUE CLUE: the Beast (B) lairs at the Summit Shrine (NE) and hits for 5. Brace its heavy blow, strike on its guard turn.' },
];
const GATE_FOR = { '~': 'axe', '%': 'lantern', '=': 'rope', '&': 'ward' };
export const gateFor = (ch) => GATE_FOR[ch] ?? null;

export function regionAt(x, y) {
  const col = Math.min(2, Math.floor(x / (W / 3)));
  const row = Math.min(2, Math.floor(y / (H / 3)));
  return (2 - row) * 3 + col; // row 0 at top = north regions 6,7,8
}

export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const grid = Array.from({ length: H }, () => Array(W).fill('^'));
  const carve = (x, y, ch = '.') => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) grid[y][x] = ch; };
  // Winding pass: south-west start, east, north through the middle, to NE shrine.
  let x = 3, y = H - 3;
  const start = { x, y };
  const route = [];
  const walk = (tx, ty) => {
    while (x !== tx || y !== ty) {
      if (x !== tx && (y === ty || rng() < 0.6)) x += Math.sign(tx - x);
      else y += Math.sign(ty - y);
      carve(x, y); carve(x + 1, y); route.push({ x, y });
    }
  };
  carve(x, y); carve(x + 1, y);
  walk(22, H - 5); walk(24, 12); walk(30, 6); walk(W - 5, 3);
  const shrine = { x: W - 5, y: 3 };
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) carve(shrine.x + dx, shrine.y + dy);
  grid[shrine.y][shrine.x] = '!';
  grid[start.y][start.x] = 'S';
  // Side pockets so each of the nine regions holds ground worth visiting.
  const pockets = [[8, 18], [22, 19], [39, 18], [7, 11], [24, 11], [40, 11], [7, 4], [23, 4], [40, 4]];
  for (const [px, py] of pockets)
    for (let i = 0; i < 26; i++) carve(px + randInt(rng, -5, 5), py + randInt(rng, -2, 2));
  // Corridors tie all nine regions into one connected pass network.
  for (const cy of [4, 11, 18]) for (let cx = 6; cx <= 43; cx++) carve(cx, cy);
  for (const cx of [8, 24, 40]) for (let cy = 4; cy <= 18; cy++) carve(cx, cy);
  for (let cy = 18; cy <= H - 3; cy++) carve(8, cy);
  // Terrain flavour on open ground: cover trees, scree, wind, high ground.
  for (let yy = 1; yy < H - 1; yy++) for (let xx = 1; xx < W - 1; xx++) {
    if (grid[yy][xx] !== '.') continue;
    const r = rng();
    if (r < 0.07) grid[yy][xx] = 'T';       // cover
    else if (r < 0.13) grid[yy][xx] = ',';  // scree
    else if (r < 0.17) grid[yy][xx] = '>';  // wind
    else if (r < 0.20) grid[yy][xx] = '+';  // high ground
  }
  // Gated bands across the route: glacier, cave dark, chasm, cursewood.
  const band = (cx, cy, ch) => { for (let dy = -2; dy <= 2; dy++) for (let dx = 0; dx <= 1; dx++) carve(cx + dx, cy + dy, ch); };
  band(33, 4, '~'); band(13, 11, '%'); band(20, 18, '='); band(36, 11, '&');
  grid[start.y][start.x] = 'S'; grid[shrine.y][shrine.x] = '!';
  // Gear placed before its gate, in named regions the clue can point to.
  const gearSpots = { axe: [22, 19], lantern: [7, 11], rope: [8, 18], ward: [7, 11] };
  const gear = Object.entries(gearSpots).map(([id, [gx, gy]], i) => {
    const pos = { x: gx + (i % 2), y: gy + (id === 'ward' ? 1 : 0) };
    grid[pos.y][pos.x] = GEAR[id].glyph;
    return { id, ...pos, taken: false };
  });
  // Ordinary foes on the pass; the Beast only for the beast quest.
  const quest = QUESTS[seed % 3];
  const foeKinds = [
    { glyph: 'g', name: 'Goat-thing', hp: 6, dmg: 2 },
    { glyph: 'k', name: 'Pass Brigand', hp: 8, dmg: 3 },
    { glyph: 'v', name: 'Snow Wraith', hp: 5, dmg: 3 },
  ];
  const enemies = [];
  for (let i = 0; i < 7; i++) {
    const spot = route[randInt(rng, 6, route.length - 8)];
    const kind = pick(rng, foeKinds);
    enemies.push({ ...kind, maxHp: kind.hp, x: spot.x, y: spot.y, intent: 'strike', turn: randInt(rng, 0, 2), alive: true });
  }
  if (quest.id === 'beast')
    enemies.push({ glyph: 'B', name: 'The Pass Beast', hp: 14, maxHp: 14, dmg: 5, x: shrine.x - 2, y: shrine.y, intent: 'heavy', turn: 0, alive: true, boss: true });
  return { grid, start, shrine, gear, enemies, quest, changed: false };
}

// After the quest: avalanche seals the middle pass, storm rakes the east,
// and a marked western path (:) opens for the walk home.
export function changePass(world) {
  const { grid } = world;
  for (let y = 8; y <= 15; y++) for (let x = 22; x <= 27; x++) if (grid[y][x] !== '!') grid[y][x] = '#';
  for (let y = 4; y <= 12; y++) for (let x = 34; x <= 42; x++) if (grid[y][x] === '.') grid[y][x] = '>';
  for (let y = 3; y < H - 2; y++) { grid[y][6] = ':'; grid[y][7] = ':'; }
  for (let x = 6; x < W - 5; x++) grid[3][x] = grid[3][x] === '!' ? '!' : ':';
  for (let x = 3; x <= 7; x++) if (grid[H - 3][x] !== 'S') grid[H - 3][x] = ':';
  world.changed = true;
}
