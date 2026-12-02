// Scoring: letter values plus a length bonus, times a combo multiplier that
// grows while the player keeps spelling inside the combo window. Stars are
// wild and worth a flat bonus for the risk of spending them.

import { LENGTH_BONUS, RANKS, STAR_VALUE, VALUES } from './config.js';

/**
 * Points for a word: the letters' values (a star counts STAR_VALUE), plus
 * the length bonus, all times the combo multiplier (1 + 0.25 per chain step,
 * capped at x2). `combo` is how many words are already in the chain.
 */
export function scoreWord(letters, starCount, combo) {
  let points = 0;
  for (const letter of letters) points += VALUES[letter] ?? 0;
  points += starCount * STAR_VALUE;
  points += LENGTH_BONUS[letters.length] ?? (letters.length > 8 ? 30 : 0);
  const multiplier = Math.min(2, 1 + 0.25 * combo);
  return { points: Math.round(points * multiplier), multiplier };
}

/** The rank title for a final score. */
export function rankTitle(score) {
  for (const rank of RANKS) {
    if (score >= rank.min) return rank.title;
  }
  return RANKS[RANKS.length - 1].title;
}
