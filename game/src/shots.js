// The screenshot scenes behind ?shot=title|play|combo|over&seed=1. Each one
// plays the real rules forward from a fresh board for a fixed number of
// steps, steered by a simple autopilot (find the longest word on the board,
// spell it, repeat), so every frame is what a short game really looks like
// and the same seed always gives the same frame. The autopilot thinks at a
// human pace — one word every few seconds — so the rain builds the tower
// between words instead of the board standing empty.

import { findWord } from './board.js';

const STEP = 1 / 30;
/** Seconds the autopilot waits between words, like a player scanning. */
const THINK_SECONDS = 4.5;

/** Advance the simulation `seconds` forward, spelling a word when one is open. */
function simulate(game, seconds, thinkSeconds = THINK_SECONDS) {
  const steps = Math.round(seconds / STEP);
  let think = 0.5;
  for (let index = 0; index < steps; index += 1) {
    if (game.screen !== 'play') break;
    think -= STEP;
    if (think <= 0 && game.board.selection.length === 0) {
      // Short words only: a casual player takes the first word they spot,
      // and short words never blast, so the tower keeps growing.
      const found = findWord(game.board.grid, 4);
      if (found) game.playWord(found.path);
      think = thinkSeconds;
    }
    game.step(STEP);
  }
}

/**
 * Set `game` to the named scene and freeze it there for the screenshot.
 * Returns nothing; the caller sets window.__shotReady after one frame.
 */
export function stageShot(name, game) {
  game.resetWithSeed(game.seed);
  game.best = 0;
  if (name !== 'play' && name !== 'combo' && name !== 'over') {
    // Title: a few seconds of rain, then the how-to-play card on top.
    // The simulated points are cleared so the title shows a fresh round.
    game.screen = 'play';
    simulate(game, 5);
    game.score = 0;
    game.wordsFound = [];
    game.comboStreak = 0;
    game.screen = 'title';
    return;
  }
  game.screen = 'play';
  if (name === 'play') {
    // A casual pace (a word every 7s, inside the 8s combo window) so the
    // tower stands several rows tall and the combo stays alive.
    simulate(game, 50, 7);
    // Leave a valid word selected, so the shot shows the live feedback.
    let found = findWord(game.board.grid);
    if (!found) {
      for (let i = 0; i < 4; i += 1) game.board.drop();
      found = findWord(game.board.grid);
    }
    if (found) game.forceSelect(found.path);
  } else if (name === 'combo') {
    simulate(game, 60, 7);
    // One more short word right before the freeze, so its +points popup and
    // the combo meter are fresh and visible in the frame.
    const found = findWord(game.board.grid, 4);
    if (found) game.playWord(found.path);
  } else {
    // Results: a fast pace, so the round ends on the clock with a big score.
    simulate(game, 175, 4.5);
    game.timeLeft = 0.4;
    game.step(0.5);
  }
}
