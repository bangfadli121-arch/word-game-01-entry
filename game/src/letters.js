// letters.js — letter values, energy-tile kinds, and rack dealing.
// Tile kinds: normal (obsidian), flame (doubles the whole word score),
// gold (+coins and bonus points), prism (rainbow wildcard, any letter).
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4,
  X: 8, Y: 4, Z: 10,
};

// English-frequency letter bag (Scrabble-style distribution, vowels heavy).
const BAG_STRING =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const TILE_KINDS = {
  NORMAL: 'normal',
  FLAME: 'flame',
  GOLD: 'gold',
  PRISM: 'prism',
};

let tileIdCounter = 0;

export function makeTile(letter, kind = TILE_KINDS.NORMAL) {
  return {
    id: ++tileIdCounter,
    letter,
    value: kind === TILE_KINDS.PRISM ? 1 : (LETTER_VALUES[letter] || 1),
    kind,
    used: false, // currently sitting in the word tray
  };
}

export function resetTileIds() { tileIdCounter = 0; }

// Roll a special kind for a freshly drawn tile (relics can force guarantees).
export function rollTileKind(rng) {
  const r = rng.next();
  if (r < 0.07) return TILE_KINDS.FLAME;
  if (r < 0.15) return TILE_KINDS.GOLD;
  if (r < 0.20) return TILE_KINDS.PRISM;
  return TILE_KINDS.NORMAL;
}

export function drawLetter(rng) {
  return BAG_STRING[Math.floor(rng.next() * BAG_STRING.length)];
}

// Deal a full rack of `size` tiles, honouring relic guarantees:
// Ember Core keeps a Flame tile in the rack; Prism Pouch keeps a Prism.
export function dealRack(rng, size, relics) {
  const tiles = [];
  for (let i = 0; i < size; i++) {
    const kind = rollTileKind(rng);
    const letter = kind === TILE_KINDS.PRISM ? '★' : drawLetter(rng);
    tiles.push(makeTile(letter, kind));
  }
  if (relics.has('ember-core') && !tiles.some((t) => t.kind === TILE_KINDS.FLAME)) {
    tiles[0] = makeTile(drawLetter(rng), TILE_KINDS.FLAME);
  }
  if (relics.has('prism-pouch') && !tiles.some((t) => t.kind === TILE_KINDS.PRISM)) {
    tiles[tiles.length - 1] = makeTile('★', TILE_KINDS.PRISM);
  }
  return tiles;
}

// Draw one replacement tile (same guarantees apply per draw for Ember Core
// only through dealRack; replacements use the plain roll).
export function drawTile(rng) {
  const kind = rollTileKind(rng);
  const letter = kind === TILE_KINDS.PRISM ? '★' : drawLetter(rng);
  return makeTile(letter, kind);
}
