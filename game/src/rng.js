// rng.js - deterministic seeded randomness (mulberry32) + seed parsing.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function readSeed(params) {
  const raw = Number.parseInt(params.get('seed') ?? '', 10);
  return Number.isFinite(raw) ? Math.abs(raw) % 100000 : 7;
}
export function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }
export function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
