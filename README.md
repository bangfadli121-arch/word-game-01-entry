# Spellfall — letters rain in, spell fast

[![make.fun](https://make.fun/badge/competition/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Node 22](https://img.shields.io/badge/node-%3E%3D22.18-brightgreen)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An original word game for the [make.fun word game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

**Spellfall** is a race against falling letters. Letter tiles rain into an 8×8 tower, one every couple of seconds, faster as the round goes on. You drag across touching letters — even diagonally — to spell words. Spelled words vanish, the letters above fall, and you score. If any column fills to the top, the round ends. One round lasts three minutes.

- **The twist:** the board is never still. Unlike a static word search, every word you spell changes the tower while new letters keep raining in — you are always choosing between the long word that clears space and the quick word that keeps the combo alive.
- **Controls:** mouse drag across tiles to spell (or click tiles one by one), release to submit; H hint, S shuffle, Esc clear, M sound, Enter start / submit.
- **Scoring:** Scrabble-style letter values plus a length bonus (5 letters +5, 6 +12, 7 +20, 8+ +30). Words of 5+ letters also blast the tiles around them. Chaining words within 8 seconds builds a combo multiplier up to ×2. ★ tiles are wild — they count as any letter.
- **Word list:** 7,223 common English words (3–8 letters), checked offline.
- **Tech:** plain JavaScript Canvas 2D, no libraries, no network. Synthesised WebAudio blips.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
