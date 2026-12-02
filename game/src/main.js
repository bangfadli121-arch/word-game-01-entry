// The game: a three-minute round of Spellfall. Letters rain into the tower,
// the player spells words out of touching tiles, spelled words vanish and
// the tower settles, and the round ends when the clock runs out or a column
// fills. This file owns the state machine; board.js owns the grid, render.js
// owns the drawing, input.js owns the events.

import { BOARD, COMBO_WINDOW, DROP, FIELD, GRID, HINTS, MIN_WORD, ROUND_SECONDS, SHUFFLES } from './config.js';
import { Board, findWord } from './board.js';
import { mulberry32 } from './random.js';
import { draw, hitButton } from './render.js';
import { scoreWord, rankTitle } from './scoring.js';
import { resolvePattern } from './words.js';

const BEST_KEY = 'spellfall.best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shotMode = false;
    this.frozen = false;
    this.screen = 'title';
    this.overReason = null;
    this.muted = false;
    this.audio = null;
    this.resetWithSeed((Math.random() * 0x7fffffff) | 0);
    this.best = this.loadBest();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    if (this.shotMode) return;
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // A browser that refuses storage just forgets the best score.
    }
  }

  resetWithSeed(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.board = new Board(this.rng);
    this.score = 0;
    this.wordsFound = [];
    this.comboStreak = 0;
    this.comboTimeLeft = 0;
    this.timeLeft = ROUND_SECONDS;
    this.elapsed = 0;
    this.hintsLeft = HINTS;
    this.shufflesLeft = SHUFFLES;
    this.dropTimer = DROP.start;
    this.popups = [];
    this.toast = null;
    this.toastTime = 0;
    this.hintPath = null;
    this.hintTime = 0;
    this.shake = 0;
    this.overReason = null;
    this.longestWord = '';
    this.bestWord = null;
  }

  /** Start a fresh round (a new seed every time, except in shot mode). */
  start() {
    const seed = this.shotMode ? this.seed : (Math.random() * 0x7fffffff) | 0;
    this.resetWithSeed(seed);
    this.screen = 'play';
    this.blip(520, 0.08, 'sine', 0.12);
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || FIELD.width;
    const h = this.canvas.clientHeight || FIELD.height;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.dpr = dpr;
  }

  // ---- the word being spelled, right now ----

  /** The live preview for the right panel: pattern, validity, points. */
  wordPreview() {
    const pattern = this.board.selectedWord();
    if (pattern.length === 0) return { pattern: '', resolved: '', valid: false, points: 0, multiplier: 1 };
    const resolved = resolvePattern(pattern.toLowerCase());
    const stars = (pattern.match(/★/g) || []).length;
    const letters = resolved ? resolved.toUpperCase().split('') : pattern.replace(/★/g, '').split('');
    const { points, multiplier } = scoreWord(letters, stars, this.comboStreak);
    return { pattern, resolved: resolved ?? '', valid: resolved !== null, points, multiplier };
  }

  /** Is any column one tile from full? */
  tallestDanger() {
    return this.board.tallest() >= GRID.rows - 1;
  }

  // ---- player actions (called from input.js) ----

  pressTile(col, row) {
    if (this.screen !== 'play') return;
    if (this.board.backtrack(col, row)) {
      this.blip(440, 0.03, 'sine', 0.06);
      return;
    }
    if (this.board.select(col, row)) this.blip(660, 0.03, 'sine', 0.06);
  }

  dragTile(col, row) {
    if (this.screen !== 'play') return;
    const last = this.board.selection[this.board.selection.length - 1];
    if (last && last.col === col && last.row === row) return;
    const beforeLast = this.board.selection[this.board.selection.length - 2];
    if (beforeLast && beforeLast.col === col && beforeLast.row === row) {
      this.board.selection.pop();
      return;
    }
    if (this.board.select(col, row)) this.blip(660, 0.03, 'sine', 0.06);
  }

  /** Release the drag: submit a word of 3+ letters, else clear the path. */
  releaseSelection() {
    if (this.screen !== 'play') return;
    if (this.board.selection.length >= MIN_WORD) this.submitWord();
    else this.board.clearSelection();
  }

  submitWord() {
    const preview = this.wordPreview();
    if (!preview.valid) {
      this.shake = 0.35;
      this.showToast('Not a word — keep going, or press Esc to clear.');
      this.blip(150, 0.14, 'sawtooth', 0.08);
      return;
    }
    const path = [...this.board.selection];
    const cleared = this.board.submit(preview.resolved);
    if (!cleared) return;
    const points = preview.points;
    this.score += points;
    this.comboStreak += 1;
    this.comboTimeLeft = COMBO_WINDOW;
    const word = preview.resolved;
    this.wordsFound.push({ word, points });
    if (word.length > this.longestWord.length) this.longestWord = word;
    if (!this.bestWord || points > this.bestWord.points) this.bestWord = { word, points };
    // A floating "+points" over the middle of the spelled word.
    const mid = path[Math.floor(path.length / 2)];
    const rect = { x: BOARD.x + mid.col * (BOARD.tile + 6) + BOARD.tile / 2, y: BOARD.y + (GRID.rows - 1 - mid.row) * (BOARD.tile + 6) + BOARD.tile / 2 };
    this.popups.push({ x: rect.x, y: rect.y, text: `+${points}`, color: '#f2c94c', age: 0, life: 1.1 });
    if (path.length >= 5) this.showToast('Long word! It blasted the tiles around it.');
    this.blip(523, 0.07, 'sine', 0.1);
    setTimeout(() => this.blip(784, 0.09, 'sine', 0.1), 70);
    if (!this.board.hasWord()) this.showToast('No word left on the board — press S to shuffle!');
  }

  /** Play a whole word path at once (autopilot and tests). */
  playWord(path) {
    for (const { col, row } of path) this.board.select(col, row);
    this.submitWord();
  }

  /** Select a path without submitting it (screenshot staging). */
  forceSelect(path) {
    this.board.selection = path.map((p) => ({ ...p }));
  }

  useHint() {
    if (this.screen !== 'play' || this.hintsLeft <= 0) return;
    const found = findWord(this.board.grid);
    if (!found) {
      this.showToast('No word on the board — press S to shuffle!');
      return;
    }
    this.hintsLeft -= 1;
    this.hintPath = found.path;
    this.hintTime = 2.5;
    this.showToast(`Hint: ${found.word.toUpperCase()} is on the board.`);
  }

  useShuffle() {
    if (this.screen !== 'play' || this.shufflesLeft <= 0) return;
    this.shufflesLeft -= 1;
    this.board.shuffle();
    this.showToast('Shuffled!');
  }

  clearSelection() {
    this.board.clearSelection();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.showToast(this.muted ? 'Sound off.' : 'Sound on.');
  }

  /** Enter / Space / click on a title or results screen. */
  primaryAction() {
    if (this.screen === 'title' || this.screen === 'over') this.start();
    else this.submitWord();
  }

  /**
   * A click at logical coordinates. Returns true when it was a button (or a
   * screen change), so the pointer handler knows not to start a drag.
   */
  clickAt(x, y) {
    if (this.screen === 'title') {
      this.start();
      return true;
    }
    if (this.screen === 'over') {
      this.start();
      return true;
    }
    const button = hitButton(x, y, 'play');
    if (button === 'hint') this.useHint();
    else if (button === 'shuffle') this.useShuffle();
    else if (button === 'clear') this.clearSelection();
    else return false;
    return true;
  }

  showToast(text) {
    this.toast = { text };
    this.toastTime = 2.6;
  }

  // ---- simulation ----

  /** One fixed step of the round. */
  step(dt) {
    if (this.frozen || this.screen !== 'play') return;
    this.elapsed += dt;
    this.timeLeft -= dt;
    // The rain quickens as the round goes on.
    const progress = Math.min(1, this.elapsed / ROUND_SECONDS);
    const interval = DROP.start + (DROP.end - DROP.start) * progress;
    this.dropTimer -= dt;
    if (this.dropTimer <= 0) {
      this.board.drop();
      this.dropTimer = interval;
    }
    if (this.comboTimeLeft > 0) {
      this.comboTimeLeft -= dt;
      if (this.comboTimeLeft <= 0) this.comboStreak = 0;
    }
    if (this.hintTime > 0) {
      this.hintTime -= dt;
      if (this.hintTime <= 0) this.hintPath = null;
    }
    if (this.toastTime > 0) {
      this.toastTime -= dt;
      if (this.toastTime <= 0) this.toast = null;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    for (const popup of this.popups) popup.age += dt;
    this.popups = this.popups.filter((popup) => popup.age < popup.life);
    if (this.board.tallest() >= GRID.rows) return this.gameOver('filled');
    if (this.timeLeft <= 0) return this.gameOver('time');
    return null;
  }

  gameOver(reason) {
    this.screen = 'over';
    this.overReason = reason;
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    this.blip(392, 0.16, 'sine', 0.1);
    setTimeout(() => this.blip(262, 0.22, 'sine', 0.1), 140);
  }

  get rankTitle() {
    return rankTitle(this.score);
  }

  // ---- sound (tiny synth blips; silent when muted or headless) ----

  blip(freq, dur, type, gain) {
    if (this.muted) return;
    try {
      if (!this.audio) this.audio = new (window.AudioContext || window.webkitAudioContext)();
      if (this.audio.state === 'suspended') void this.audio.resume();
      const osc = this.audio.createOscillator();
      const amp = this.audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, this.audio.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, this.audio.currentTime + dur);
      osc.connect(amp).connect(this.audio.destination);
      osc.start();
      osc.stop(this.audio.currentTime + dur);
    } catch {
      // No audio in this browser: the game plays on silently.
    }
  }

  // ---- frame ----

  frame() {
    const ctx = this.ctx;
    const cw = this.canvas.width / this.dpr;
    const ch = this.canvas.height / this.dpr;
    const scale = Math.min(cw / FIELD.width, ch / FIELD.height);
    const ox = (cw - FIELD.width * scale) / 2;
    const oy = (ch - FIELD.height * scale) / 2;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#0e1023';
    ctx.fillRect(0, 0, cw, ch);
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    draw(this, ctx);
  }
}
