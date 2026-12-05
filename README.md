# SPELLCRAFT: Tactical Word Deck

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bangfadli121-arch/word-game-01-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/bangfadli121-arch/word-game-01-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Forge words from a rack of energy tiles. Ignite combos. Draft relics. Beat the clock.**

A tactical arcade-roguelike word game: nine energy tiles per rack, eight rounds against rising score targets, and a draft of one illustrated relic after every cleared round. Every word you forge scores letter points × a length combo (5–6 letters ×2, 7 letters ×3, 8 letters ×5) × a streak bonus — and the rack itself fights with you.

## The tiles

| Tile | Effect |
|------|--------|
| Obsidian | Letter points, plain and reliable |
| Flame | Doubles the whole word score (×2) |
| Gold | +5 points and +10 coins |
| Prism Wildcard | Becomes any letter you type |

## Combos and streaks

- **5–6 letters** ×2 · **7 letters** ×3 · **8 letters** ×5
- **3-word streak: ON FIRE** — every word scores ×2 while the streak holds
- **Coins:** every 10 coins cash in for +15 points at round clear

## Relics

Clear a round, then draft 1 of 3 illustrated relic cards — they stay for the whole run. Nine relics in the pool: Vowel Charm (+15 per vowel), Multiplier Blast, Prism Pouch (a Prism always in your rack), Ember Core, Extra Time, Golden Quill, Coin Purse, Longword Lore, and Grand Rack (10 tiles).

## The dictionary

23,898 effective words, built in: 7,307 hand-written base words plus programmatic inflections (-S, -ED, -ING, -ER, -EST, -LY, -NESS, -MENT). Common words always validate — WORDS, GAMES, PLAYED, RUNNING — and made-up forms (SHEEPS, RUNNED, WORDSES) are rejected. Fully offline, instant, no word list downloaded.

## How to play

- **Type** A–Z or tap rack tiles to build a 3–8 letter word in the tray.
- **Enter / CAST** locks the word in. Valid words score; invalid words break the streak.
- **SHUFFLE** reorders the rack, **CLEAR** empties the tray, **Backspace** takes the last tile back.
- Beat the round target before the 90-second clock runs out, draft a relic, and face a higher target next round. Survive all 8 rounds.

## Tech

- Plain static site: `game/index.html` + CSS + ES modules, zero dependencies, zero network requests. Procedural Web Audio chimes, canvas fire/gold particles, keyboard and touch.
- `?seed=<number>` in the URL makes the opening rack deterministic (used by the automated playtest in `tests/playtest.mjs`, 64 checks, all passing).
- `main.ts` hands the game in for the make.fun grader: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored library. Play locally with `node serve.ts`.
