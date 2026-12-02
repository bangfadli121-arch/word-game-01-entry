// The board: an 8x8 grid of letter tiles that rain in from the top and fall
// down when the tiles under them are spelled away. Columns are stored bottom
// up, so gravity is just trimming a column and letting the rest settle.
// A tile is `{ letter, star, id }`; `id` is unique so the renderer can
// animate a tile without ever confusing two equal letters.

import { BLAST_LENGTH, GRID, MIN_WORD } from './config.js';
import { drawLetter, drawVowel } from './letters.js';
import { PREFIXES, WORDS, isWord } from './words.js';
import { pick, shuffleInPlace } from './random.js';

let nextId = 1;

/** A fresh tile: a drawn letter, or a fixed letter for the opening board. */
function newTile(letter, star) {
  return { letter, star, id: nextId };
}

/**
 * Find a word on the board: depth-first through neighbouring tiles (all
 * eight directions, each tile once), pruned by the dictionary's prefixes.
 * Returns `{ word, path }` for the longest word found, or null. A star is
 * tried as every letter that keeps a prefix alive. `maxLen` caps the word
 * length (the screenshot autopilot asks for short words, so the tower
 * keeps growing instead of being blasted flat). The hint button and the
 * screenshot autopilot both call this.
 */
export function findWord(grid, maxLen = 8) {
  let best = null;
  const walk = (col, row, word, path, used) => {
    const key = `${col},${row}`;
    if (used.has(key)) return;
    const tile = grid[col] ? grid[col][row] : null;
    if (!tile) return;
    const nextPath = [...path, { col, row }];
    const nextUsed = new Set(used);
    nextUsed.add(key);
    const spellings = tile.star
      ? 'abcdefghijklmnopqrstuvwxyz'.split('')
        .filter((ch) => WORDS.has(word + ch) || PREFIXES.has(word + ch))
        .map((ch) => word + ch)
      : [word + tile.letter.toLowerCase()];
    for (const spelling of spellings) {
      if (spelling.length >= MIN_WORD && spelling.length <= maxLen && WORDS.has(spelling)) {
        if (best === null || spelling.length > best.word.length) {
          best = { word: spelling, path: nextPath };
        }
      }
      if (spelling.length < maxLen && PREFIXES.has(spelling)) {
        for (let dc = -1; dc <= 1; dc += 1) {
          for (let dr = -1; dr <= 1; dr += 1) {
            if (dc === 0 && dr === 0) continue;
            const nc = col + dc;
            const nr = row + dr;
            if (nc >= 0 && nc < GRID.cols && nr >= 0 && nr < GRID.rows) {
              walk(nc, nr, spelling, nextPath, nextUsed);
            }
          }
        }
      }
    }
  };
  for (let col = 0; col < GRID.cols; col += 1) {
    for (let row = 0; row < GRID.rows; row += 1) walk(col, row, '', [], new Set());
  }
  return best;
}

export class Board {
  constructor(rng) {
    this.rng = rng;
    // grid[col][row], row 0 at the bottom. Empty cells are null.
    this.grid = Array.from({ length: GRID.cols }, () => []);
    this.selection = [];
    this.reset();
  }

  reset() {
    this.grid = Array.from({ length: GRID.cols }, () => []);
    // Seed the opening board with four rows, vowels spread so words exist.
    for (let col = 0; col < GRID.cols; col += 1) {
      for (let row = 0; row < 4; row += 1) {
        const drawn = row === 1 && col % 3 === 0
          ? { letter: drawVowel(this.rng), star: false }
          : drawLetter(this.rng);
        this.grid[col].push(newTile(drawn.letter, drawn.star));
      }
    }
    this.selection = [];
  }

  /** The tile at (col, row), or null when the cell is empty. */
  at(col, row) {
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
    return this.grid[col][row] ?? null;
  }

  /** How many tiles a column holds. */
  height(col) {
    return this.grid[col].length;
  }

  /** The tallest column: 8 means the tower has filled and the game ends. */
  tallest() {
    return Math.max(...this.grid.map((column) => column.length));
  }

  /** Rain one tile into a roomy column (never the fullest one twice running). */
  drop() {
    const heights = this.grid.map((column) => column.length);
    const min = Math.min(...heights);
    const roomy = heights.map((h, i) => (h <= min + 1 && h < GRID.rows ? i : -1)).filter((i) => i >= 0);
    if (roomy.length === 0) return -1;
    const col = pick(this.rng, roomy);
    const drawn = drawLetter(this.rng);
    this.grid[col].push(newTile(drawn.letter, drawn.star));
    return col;
  }

  /** The spelled word of the current selection, stars left as ★. */
  selectedWord() {
    return this.selection
      .map(({ col, row }) => this.at(col, row)?.letter ?? '')
      .join('');
  }

  /** Is (col, row) next to the last selected tile (or the first tile)? */
  canSelect(col, row) {
    if (this.selection.some((p) => p.col === col && p.row === row)) return false;
    if (this.at(col, row) === null) return false;
    if (this.selection.length === 0) return true;
    const last = this.selection[this.selection.length - 1];
    return Math.abs(col - last.col) <= 1 && Math.abs(row - last.row) <= 1;
  }

  /** Add a tile to the path. Returns false when it cannot join. */
  select(col, row) {
    if (!this.canSelect(col, row)) return false;
    this.selection.push({ col, row });
    return true;
  }

  /** Take the last tile back off the path (tap it again). */
  backtrack(col, row) {
    const last = this.selection[this.selection.length - 1];
    if (last && last.col === col && last.row === row && this.selection.length > 1) {
      this.selection.pop();
      return true;
    }
    return false;
  }

  clearSelection() {
    this.selection = [];
  }

  /**
   * Spell-check the selection with `spell` (the word, stars resolved by the
   * caller). Returns the cleared tiles when it is a real word, else null.
   * A word of BLAST_LENGTH or more also clears every tile touching it.
   */
  submit(spell) {
    if (this.selection.length < MIN_WORD) return null;
    if (!isWord(spell.toLowerCase())) return null;
    const cleared = new Set(this.selection.map((p) => `${p.col},${p.row}`));
    if (this.selection.length >= BLAST_LENGTH) {
      for (const { col, row } of this.selection) {
        for (let dc = -1; dc <= 1; dc += 1) {
          for (let dr = -1; dr <= 1; dr += 1) {
            const nc = col + dc;
            const nr = row + dr;
            if (this.at(nc, nr)) cleared.add(`${nc},${nr}`);
          }
        }
      }
    }
    const tiles = [];
    for (const key of cleared) {
      const [col, row] = key.split(',').map(Number);
      tiles.push({ col, row, tile: this.at(col, row) });
    }
    // Remove from the top down so column indexes stay valid while splicing.
    tiles.sort((a, b) => b.row - a.row);
    for (const { col, row } of tiles) this.grid[col].splice(row, 1);
    this.selection = [];
    return tiles;
  }

  /** Rearrange every tile, keeping each column's height (the shuffle button). */
  shuffle() {
    const counts = this.grid.map((column) => column.length);
    const tiles = [];
    for (const column of this.grid) tiles.push(...column.splice(0));
    shuffleInPlace(this.rng, tiles);
    let index = 0;
    for (let col = 0; col < GRID.cols; col += 1) {
      for (let i = 0; i < counts[col]; i += 1) {
        this.grid[col].push(tiles[index]);
        index += 1;
      }
    }
    this.selection = [];
  }

  /** True when at least one word can still be spelled. */
  hasWord() {
    return findWord(this.grid) !== null;
  }

  /** Count of tiles on the board. */
  tileCount() {
    return this.grid.reduce((sum, column) => sum + column.length, 0);
  }
}
