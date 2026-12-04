// WORDCLIMB — the entry point.
// main.js owns the Game: a Climb (ladder.js) on a canvas, plus the frame
// loop. It also owns the ?shot= scenes' plumbing: in shot mode the game
// is staged by shots.js, frozen, and drawn once, so the same seed always
// gives the same frame.

import { VIEW_H, VIEW_W } from './config.js';
import { Climb } from './ladder.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

export class Game extends Climb {
  constructor(canvas) {
    super();
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');
    this.shotMode = false;
  }

  /** One frame: advance the clock (unless frozen) and draw. */
  frame() {
    this.step(1 / 60);
    draw(this.ctx, this);
  }

  /** Advance the simulation `seconds` in fixed steps, without drawing. */
  advance(seconds) {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) this.step(1 / 60);
  }
}

/** Boot the game on `canvas`. Exported for the page and the playtests. */
export function boot(canvas) {
  const game = new Game(canvas);
  attachInput(canvas, game);
  window.__wordclimb = game;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    // A screenshot scene: stage it through the real rules (unfrozen, so
    // the verbs work), then freeze and draw once.
    game.shotMode = true;
    stageShot(shot, game);
    game.frozen = true;
    game.frame();
    window.__shotReady = true;
    return game;
  }
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.step(dt);
    draw(game.ctx, game);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.__shotReady = true;
  return game;
}
