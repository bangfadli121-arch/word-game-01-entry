// WORDCLIMB — the screenshot scenes behind ?shot=title|play|combo|over.
// Each scene plays the real rules forward — typing and locking rungs the
// way a player does — then freezes, so the same scene always gives the
// same frame. No scene writes a state a player could not reach.

import { MOUNTAINS } from './mountains.js';

/** Type a whole word and lock it, exactly as a player would. */
function lockWord(game, word) {
  game.typeWord(word);
  game.lockRung();
}

/**
 * Set `game` to the named scene and freeze it there for the screenshot.
 * Returns nothing; the caller draws one frame after this.
 */
export function stageShot(name, game) {
  // Shots must not depend on the viewer's saved best score.
  game.best = 0;
  game.startGame();
  if (name === 'play') {
    // Mid-climb on the first mountain: one rung locked, the next half
    // typed, the clock halfway down, the feedback line fresh.
    game.advance(43);
    lockWord(game, 'MAY');
    game.typeWord('BA');
    return;
  }
  if (name === 'combo') {
    // A chain on the third mountain: two quick locks, the +15 CHAIN popup
    // and the combo line live, a third rung half typed.
    game.startMountain(2);
    game.advance(40);
    lockWord(game, 'SAVE');
    game.advance(3);
    lockWord(game, 'SAME');
    game.typeWord('SO');
    return;
  }
  if (name === 'over') {
    // A finished game: every mountain climbed at par along its hint path,
    // so the results screen shows a big score and full stars.
    for (let i = 0; i < MOUNTAINS.length; i++) {
      const path = MOUNTAINS[i].hintPath;
      for (let j = 1; j < path.length; j++) lockWord(game, path[j]);
      game.advance(2.2);
    }
    return;
  }
  // Title (and anything unknown): a fresh game under the how-to-play card.
  game.screen = 'title';
}
