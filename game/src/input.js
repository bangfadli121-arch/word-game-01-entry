// WORDCLIMB — input.
// input.js owns the keyboard and the mouse: it translates keys and clicks
// into the verbs ladder.js offers, and nothing else. Button rects come
// from render.js, which records them on the game object each frame.

import { unlockAudio } from './audio.js';

function inside(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Convert a client position to the game's 1280x720 coordinates. */
function toGameCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 720,
  };
}

export function attachInput(canvas, game) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    unlockAudio();
    if (game.screen === 'title') {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        game.startGame();
      }
      return;
    }
    if (game.screen === 'over') {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        game.startGame();
      }
      return;
    }
    if (game.screen === 'summit') return;
    // Single-letter hotkeys are out on purpose: H, S and M are all letters
    // a player must be able to type (HAVE, SKIP-words, MAN...). Hint is
    // Space and skip is Delete — keys no word ever needs.
    if (key === 'Enter') {
      event.preventDefault();
      game.lockRung();
    } else if (key === 'Backspace') {
      event.preventDefault();
      game.backspace();
    } else if (key === 'Escape') {
      game.clearTyped();
    } else if (key === ' ') {
      event.preventDefault();
      game.useHint();
    } else if (key === 'Delete') {
      game.skipMountain();
    } else if (/^[a-zA-Z]$/.test(key)) {
      game.typeLetter(key);
    }
  });

  const click = (clientX, clientY) => {
    unlockAudio();
    const { x, y } = toGameCoords(canvas, clientX, clientY);
    const buttons = game.buttons ?? {};
    if (game.screen === 'title') {
      if (inside(buttons.start, x, y)) game.startGame();
      return;
    }
    if (game.screen === 'over') {
      if (inside(buttons.again, x, y)) game.startGame();
      return;
    }
    if (game.screen !== 'play') return;
    if (inside(buttons.hint, x, y)) game.useHint();
    else if (inside(buttons.skip, x, y)) game.skipMountain();
    else if (inside(buttons.sound, x, y)) toggleSound();
  };

  canvas.addEventListener('click', (event) => click(event.clientX, event.clientY));
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    if (touch) {
      event.preventDefault();
      click(touch.clientX, touch.clientY);
    }
  }, { passive: false });
}
