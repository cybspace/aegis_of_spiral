/**
 * Seeded deterministic PRNG (mulberry32) + Daily Seed helper.
 * Pure JS, zero browser dependencies.
 */

/**
 * Hash an arbitrary string into a 32-bit unsigned integer seed.
 * @param {string} str
 * @returns {number}
 */
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Create a deterministic PRNG function returning [0, 1).
 * @param {number | string} seed
 * @returns {() => number}
 */
export function createRng(seed) {
  let state = typeof seed === 'string' ? hashSeed(seed) : (seed >>> 0);
  if (state === 0) state = 0x6d2b79f5;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic UTC daily seed string (e.g. "AEGIS-2026-12-21").
 * @param {Date} [date]
 * @returns {string}
 */
export function getDailySeed(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `AEGIS-${y}-${m}-${d}`;
}
