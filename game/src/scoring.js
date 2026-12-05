// scoring.js — every point in SPELLCRAFT, computed from the word, its tiles,
// the current streak, and the relics the player owns.
// Length combo: 3-4 letters x1, 5-6 x2, 7 x3, 8 x5.
// Flame tile in the word: whole word score x2. Streak of 3+: x2 ("ON FIRE").
// Multiplier Blast relic: words of 5+ letters gain +x1 multiplier.
import { LETTER_VALUES } from './letters.js';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export function lengthMultiplier(len, relics) {
  let m = len >= 8 ? 5 : len === 7 ? 3 : len >= 5 ? 2 : 1;
  if (len >= 5 && relics.has('mult-blast')) m += 1; // Multiplier Blast
  return m;
}

export function scoreWord(word, tiles, streak, relics) {
  const letters = word.toUpperCase().split('');
  let letterPoints = 0;
  let goldTiles = 0;
  let flameUsed = false;
  let vowelCount = 0;

  tiles.forEach((tile, i) => {
    const ch = letters[i];
    let v = tile.kind === 'prism' ? 1 : (LETTER_VALUES[ch] || 1);
    letterPoints += v;
    if (tile.kind === 'flame') flameUsed = true;
    if (tile.kind === 'gold') goldTiles += 1;
    if (VOWELS.has(ch)) vowelCount += 1;
  });

  const lenMult = lengthMultiplier(letters.length, relics);
  const streakMult = streak >= 3 ? 2 : 1; // ON FIRE
  const flameMult = flameUsed ? 2 : 1;

  let total = letterPoints * lenMult * streakMult * flameMult;
  let bonus = 0;
  if (relics.has('vowel-charm')) bonus += vowelCount * 15;
  if (relics.has('longword-lore') && letters.length >= 7) bonus += 50;
  if (goldTiles > 0) bonus += goldTiles * (relics.has('coin-purse') ? 10 : 5);
  total += bonus;
  if (relics.has('golden-quill')) total = Math.round(total * 1.25);

  const coins = goldTiles * (relics.has('coin-purse') ? 20 : 10);

  return {
    word,
    letterPoints,
    lenMult,
    streakMult,
    flameMult,
    flameUsed,
    goldTiles,
    vowelBonus: relics.has('vowel-charm') ? vowelCount * 15 : 0,
    longBonus: relics.has('longword-lore') && letters.length >= 7 ? 50 : 0,
    goldBonus: goldTiles > 0 ? goldTiles * (relics.has('coin-purse') ? 10 : 5) : 0,
    coins,
    total,
    comboLabel: `x${lenMult * streakMult * flameMult}`,
    isBigCombo: lenMult * streakMult * flameMult >= 3,
  };
}

// Coins cash in at the end of a round: every 10 coins become +15 score.
export function coinCashIn(coins) {
  const tens = Math.floor(coins / 10);
  return { spent: tens * 10, bonus: tens * 15 };
}
