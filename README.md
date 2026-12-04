# Wordclimb

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bangfadli121-arch/word-game-01-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bangfadli121-arch/word-game-01-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Climb a mountain one letter at a time.** Each mountain is a word ladder:
change exactly one letter per rung, every rung a real word, from the start
word at base camp to the goal word at the summit — before the clock runs
out. Five mountains, 90 seconds each, par for every climb.

## How to play

- **Type** letters to spell your next rung.
- **Enter** locks the rung — it must be a real word, exactly one letter away
  from the rung below it.
- **Space** asks for a hint (−5 points, 3 per mountain), **Delete** skips
  a mountain (−10 points), **Backspace** erases, **Esc** clears.
- Click the on-screen buttons for the same moves; the game runs on keyboard
  and on touch. (Hint is Space and skip is Delete on purpose: H, S and M
  are letters a player must be able to type — HAVE, WHOLE, MAN.)

## The mountains

| # | Mountain | Climb | Par |
|---|----------|-------|-----|
| 1 | Hill of First Steps | MAN → BOY | 3 |
| 2 | Meadow Rise | FOR → WHY | 4 |
| 3 | Pine Ridge | HAVE → SOME | 3 |
| 4 | Echo Cliff | LIST → PARK | 4 |
| 5 | The Summit | WHOLE → WROTE | 4 |

Every par path is a chain of common words (each rung a real word, each step
one letter apart), so every mountain can be finished at par — and at par you
earn 3 stars.

## Scoring

- **+10** per locked rung; **+5** chain bonus for a rung locked within 8
  seconds of the last one (chains multiply: x2, x3…).
- **+30** for finishing at par (3 stars), **+15** for par + 1 (2 stars);
  **+1** per second left on the clock, up to **+30**.
- Hint **−5**, skip **−10**. Best score is kept in the browser.

## Why this game

The twist is visible in a single still frame: a ladder of word planks
climbing a mountain, the goal word and its flag at the summit, a climber
standing on the rung you just locked. The rules fit in one sentence —
*change one letter, climb one rung* — and the depth is in the climb: five
mountains of different word lengths, par to chase, chains to keep alive,
hints to spend wisely. Everything runs offline: the dictionary of 3,141
common English words is bundled, and the game never asks the network for
anything.

## Files

- `game/index.html` — the page; `game/src/` — the game, one module per job:
  `config.js` (tuning), `words.js` (dictionary), `dictionary.js` (word
  checks and the hint pathfinder), `mountains.js` (the five climbs),
  `ladder.js` (the state machine), `render.js` (drawing), `input.js`
  (keyboard and mouse), `audio.js` (WebAudio blips), `shots.js` (the
  screenshot scenes), `main.js` (boot and frame loop).
- `main.ts` — the entry point: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play (`node serve.ts`, then
  open http://localhost:8080).
- `shots.json` — the four screenshots: title, mid-climb, chain, results.

## Run it

```sh
node serve.ts          # play at http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # build the entry dossier locally
```

## Playtest notes

- Every mountain was solved by the same code the hint button uses, so the
  par paths are real: MAN > MAY > BAY > BOY; FOR > FAR > WAR > WAY > WHY;
  HAVE > SAVE > SAME > SOME; LIST > LAST > PAST > PART > PARK;
  WHOLE > WHILE > WHITE > WRITE > WROTE.
- The screenshot scenes (`?shot=title|play|combo|over`) play the real
  rules forward and freeze, so each shot is deterministic.
