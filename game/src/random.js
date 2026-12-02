// A small seeded random generator (mulberry32) and its helpers, so a round
// played from a seed always rains the same letters in the same order. The
// screenshot scenes and the playtests both lean on that determinism.

/** A seeded generator: returns a float in [0, 1) on every call. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number in [0, n). */
export function intBelow(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one element of `items`, uniformly. */
export function pick(rng, items) {
  return items[intBelow(rng, items.length)];
}

/** Fisher-Yates shuffle, in place, driven by `rng`. */
export function shuffleInPlace(rng, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = intBelow(rng, i + 1);
    const held = items[i];
    items[i] = items[j];
    items[j] = held;
  }
  return items;
}
