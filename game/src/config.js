// Every tuning number, colour and layout constant in one place. The playfield
// is a fixed 1280x480 logical area; the renderer scales it to the window, so
// no rule below depends on the screen size. The wide shape fits the 1280x480
// screenshots the entry is judged from: board in the middle, score on the
// left, the word you are spelling on the right.

export const FIELD = { width: 1280, height: 480 };

export const GRID = { cols: 8, rows: 8 };

/** A round lasts three minutes; the game also ends if any column fills. */
export const ROUND_SECONDS = 180;

/** A word needs at least this many letters. */
export const MIN_WORD = 3;

/** Seconds between raindrops at the start and at full speed. */
export const DROP = { start: 1.7, end: 0.85 };

/** Seconds a word chain stays alive after a word is cleared. */
export const COMBO_WINDOW = 8;

/** How many hints and shuffles a round gives you. */
export const HINTS = 3;
export const SHUFFLES = 2;

/** Chance a falling tile is a wild star (counts as any letter). */
export const STAR_CHANCE = 0.05;

/** A word of this length or more also clears the tiles touching it. */
export const BLAST_LENGTH = 5;

/** Scrabble-style letter values, shown in each tile's corner. */
export const VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
  L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
  W: 4, X: 8, Y: 4, Z: 10,
};

/** Length bonus on top of the letters, like the classic scoring table. */
export const LENGTH_BONUS = { 5: 5, 6: 12, 7: 20, 8: 30 };

/** A wild star is worth this many points when it is used in a word. */
export const STAR_VALUE = 5;

/** Rank titles for the results screen, by final score. */
export const RANKS = [
  { min: 500, title: 'Spellfall Sage' },
  { min: 350, title: 'Lexicon Knight' },
  { min: 200, title: 'Spell Slinger' },
  { min: 100, title: 'Word Wanderer' },
  { min: 0, title: 'Letter Sprout' },
];

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'spellfall.best';

/** Board geometry: 8 columns of 52px tiles with 6px gutters. */
export const BOARD = {
  x: 318, y: 11, tile: 52, gap: 6,
  get width() { return GRID.cols * this.tile + (GRID.cols - 1) * this.gap; },
  get height() { return GRID.rows * this.tile + (GRID.rows - 1) * this.gap; },
};

/** Left panel (score, clock, combo) and right panel (word, found words). */
export const PANEL = {
  left: { x: 16, width: 282 },
  right: { x: 800, width: 464 },
};

export const PALETTE = {
  backdrop: '#14162e',
  backdropEdge: '#0e1023',
  board: '#1d2044',
  boardEdge: '#2c3060',
  tile: '#f2e7c9',
  tileEdge: '#cbbd93',
  tileText: '#23264a',
  tileValue: '#8a7d55',
  star: '#8b7cf6',
  starEdge: '#6a5ae0',
  selected: '#ffb020',
  selectedEdge: '#e08e00',
  valid: '#2fbf71',
  invalid: '#e5534b',
  panel: '#1a1d3d',
  panelEdge: '#2c3060',
  text: '#f2f1e8',
  muted: '#9aa0c3',
  faint: '#6b7099',
  danger: '#ff5a4e',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
