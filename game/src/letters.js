// The rain: which letter falls next. Letters are drawn with English
// frequencies, so common letters show up most and rare ones feel special,
// and the draw keeps vowels near two in five tiles so words stay findable.
// A small share of drops are wild stars, worth spelling around.

import { STAR_CHANCE } from './config.js';
import { pick } from './random.js';

// Letter weights, roughly English frequency, vowels lifted so the board
// keeps making words. The total is 100, so a draw is a roll of 0-99.
const BAG = [
  ['E', 11], ['A', 8], ['I', 7], ['O', 7], ['T', 7], ['N', 6], ['R', 6],
  ['S', 6], ['L', 5], ['U', 4], ['D', 4], ['C', 3], ['M', 3], ['P', 3],
  ['H', 3], ['G', 2], ['B', 2], ['F', 2], ['Y', 2], ['W', 2], ['K', 1],
  ['V', 1], ['X', 1], ['Z', 1], ['J', 1], ['Q', 1],
];

const TOTAL = BAG.reduce((sum, [, weight]) => sum + weight, 0);

/** Draw one falling tile: `{ letter, star }`. A star is wild. */
export function drawLetter(rng) {
  if (rng() < STAR_CHANCE) return { letter: '★', star: true };
  let roll = Math.floor(rng() * TOTAL);
  for (const [letter, weight] of BAG) {
    roll -= weight;
    if (roll < 0) return { letter, star: false };
  }
  return { letter: 'E', star: false };
}

/** A random vowel, used to seed the opening board with makeable words. */
export function drawVowel(rng) {
  return pick(rng, ['A', 'E', 'I', 'O', 'U']);
}
