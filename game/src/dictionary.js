// WORDCLIMB — the dictionary.
// dictionary.js owns the word set and the two questions the game asks it:
// "is this a real word?" and "what is the next rung toward the goal?"
// Words come from WORDS_BLOB in words.js (data, one space-separated string).

import { WORDS_BLOB } from './words.js';

const WORDS = new Set(WORDS_BLOB.split(' '));

/** True when `word` (any case) is a word of the game's lengths. */
export function isWord(word) {
  if (typeof word !== 'string') return false;
  const w = word.toLowerCase();
  return w.length >= 3 && w.length <= 5 && WORDS.has(w);
}

/** How many positions differ between two same-length words. */
export function letterDiff(a, b) {
  if (a.length !== b.length) return Infinity;
  let diff = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff += 1;
  return diff;
}

/** Every word one letter away from `word` (same length, in the set). */
export function oneLetterNeighbors(word) {
  const w = word.toLowerCase();
  const out = [];
  for (let i = 0; i < w.length; i++) {
    for (let c = 97; c <= 122; c++) {
      const ch = String.fromCharCode(c);
      if (ch === w[i]) continue;
      const cand = w.slice(0, i) + ch + w.slice(i + 1);
      if (WORDS.has(cand)) out.push(cand);
    }
  }
  return out;
}

/**
 * The next rung on a shortest path from `from` to `goal`, or null when no
 * path exists. Breadth-first search over the dictionary; the hint button
 * and the screenshot autopilot both call this, never a stored answer.
 */
export function nextRungToward(from, goal) {
  const start = from.toLowerCase();
  const target = goal.toLowerCase();
  if (start === target) return null;
  if (start.length !== target.length) return null;
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nb of oneLetterNeighbors(cur)) {
      if (prev.has(nb)) continue;
      prev.set(nb, cur);
      if (nb === target) {
        // Walk back from the goal: the first step out of `start` is the hint.
        let node = target;
        while (prev.get(node) !== start) node = prev.get(node);
        return node.toUpperCase();
      }
      queue.push(nb);
    }
  }
  return null;
}

/** How many words the dictionary holds (shown on the title screen). */
export function dictionarySize() {
  return WORDS.size;
}
