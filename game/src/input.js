// Input: pointer drags across the board and the keyboard. A drag selects a
// path of touching tiles; releasing submits the word. Buttons live on the
// right panel; their rectangles come from render.js so input and drawing can
// never disagree about where a button is.

import { BOARD, GRID } from './config.js';
import { tileRect } from './render.js';

/** Which tile, if any, sits under point (x, y) in logical coordinates. */
export function tileAtPoint(x, y) {
  for (let col = 0; col < GRID.cols; col += 1) {
    for (let row = 0; row < GRID.rows; row += 1) {
      const r = tileRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

/**
 * Wire the canvas to a game. `game` supplies the actions; this file only
 * translates events into them. Returns a cleanup function.
 */
export function attachInput(canvas, game) {
  let dragging = false;

  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 480,
    };
  };

  const onPointerDown = (event) => {
    event.preventDefault();
    const { x, y } = toLogical(event);
    if (game.clickAt(x, y)) return;
    const tile = tileAtPoint(x, y);
    if (tile) {
      dragging = true;
      game.pressTile(tile.col, tile.row);
    }
  };

  const onPointerMove = (event) => {
    if (!dragging) return;
    const { x, y } = toLogical(event);
    const tile = tileAtPoint(x, y);
    if (tile) game.dragTile(tile.col, tile.row);
  };

  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    game.releaseSelection();
  };

  const onKeyDown = (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      game.primaryAction();
    } else if (key === 'escape') {
      game.clearSelection();
    } else if (key === 'h') {
      game.useHint();
    } else if (key === 's') {
      game.useShuffle();
    } else if (key === 'm') {
      game.toggleMute();
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
  };
}

// Keep the BOARD import used: the board's screen box, for click tests.
export const BOARD_BOX = { x: BOARD.x, y: BOARD.y, w: BOARD.width, h: BOARD.height };
