// WORDCLIMB — the game itself.
// ladder.js owns the state machine: title, one mountain at a time, the
// summit card between mountains, and the results screen. render.js draws
// whatever this file holds; input.js calls its verbs; shots.js stages its
// scenes through the same public methods a player uses.

import {
  CHAIN_BONUS,
  CHAIN_WINDOW_SECONDS,
  HINTS_PER_MOUNTAIN,
  HINT_COST,
  MOUNTAIN_COUNT,
  MOUNTAIN_SECONDS,
  PAR_BONUS,
  PAR_PLUS_ONE_BONUS,
  RUNG_POINTS,
  SKIP_COST,
  TIME_BONUS_CAP,
  TIME_BONUS_PER_SECOND,
} from './config.js';
import { isWord, letterDiff, nextRungToward } from './dictionary.js';
import { MOUNTAINS } from './mountains.js';
import { playError, playHint, playLock, playSummit, playTick } from './audio.js';

const BEST_KEY = 'wordclimb.best';
/** Seconds the summit card stays up before the next mountain begins. */
const SUMMIT_PAUSE_SECONDS = 1.9;

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode is not a game error.
  }
}

/** A title for the final score, like a climbing rank. */
export function rankTitle(score) {
  if (score >= 480) return 'Wordclimb Legend';
  if (score >= 380) return 'Summit Seeker';
  if (score >= 300) return 'Peak Chaser';
  if (score >= 200) return 'Ridge Runner';
  if (score >= 100) return 'Trail Walker';
  return 'Base Camp Beginner';
}

export class Climb {
  constructor() {
    this.screen = 'title';
    this.score = 0;
    this.best = loadBest();
    this.mountainIndex = 0;
    this.mountain = MOUNTAINS[0];
    this.rungs = [];
    this.typed = '';
    this.timeLeft = MOUNTAIN_SECONDS;
    this.hintsLeft = HINTS_PER_MOUNTAIN;
    this.stars = [];
    this.wordsClimbed = 0;
    this.chain = 0;
    this.lastLockAt = -100;
    this.elapsed = 0;
    this.feedback = { text: '', kind: 'info', until: 0 };
    this.popups = [];
    this.summit = null;
    this.summitTimer = 0;
    this.frozen = false;
    this.resetMountain();
  }

  /** The word the next rung must differ from by exactly one letter. */
  get baseWord() {
    return this.rungs[this.rungs.length - 1].word;
  }

  /** How many rungs the player has locked past the start word. */
  get rungsUsed() {
    return this.rungs.length - 1;
  }

  resetMountain() {
    this.rungs = [{ word: this.mountain.start, locked: true }];
    this.typed = '';
    this.timeLeft = MOUNTAIN_SECONDS;
    this.hintsLeft = HINTS_PER_MOUNTAIN;
    this.chain = 0;
    this.lastLockAt = -100;
    this.summit = null;
    this.summitTimer = 0;
    this.setFeedback('', 'info');
  }

  startGame() {
    this.score = 0;
    this.stars = [];
    this.wordsClimbed = 0;
    this.mountainIndex = 0;
    this.mountain = MOUNTAINS[0];
    this.elapsed = 0;
    this.screen = 'play';
    this.resetMountain();
  }

  startMountain(index) {
    this.mountainIndex = index;
    this.mountain = MOUNTAINS[index];
    this.screen = 'play';
    this.resetMountain();
  }

  setFeedback(text, kind) {
    this.feedback = { text, kind, until: this.elapsed + 2.6 };
  }

  addPopup(text, kind) {
    this.popups.push({ text, kind, age: 0 });
  }

  typeLetter(ch) {
    if (this.screen !== 'play' || this.frozen) return;
    const letter = String(ch).toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;
    if (this.typed.length >= this.mountain.start.length) return;
    this.typed += letter;
    playTick();
  }

  backspace() {
    if (this.screen !== 'play') return;
    this.typed = this.typed.slice(0, -1);
  }

  clearTyped() {
    this.typed = '';
  }

  /** Type a whole word, letter by letter, as a player would. */
  typeWord(word) {
    for (const ch of String(word).toUpperCase()) this.typeLetter(ch);
  }

  lockRung() {
    if (this.screen !== 'play' || this.frozen) return;
    const len = this.mountain.start.length;
    if (this.typed.length < len) {
      this.setFeedback(`Type all ${len} letters first.`, 'bad');
      playError();
      return;
    }
    const word = this.typed;
    if (!isWord(word)) {
      this.setFeedback(`"${word}" is not a word. Try another rung.`, 'bad');
      playError();
      return;
    }
    const diff = letterDiff(word, this.baseWord);
    if (diff !== 1) {
      this.setFeedback(`Change only ONE letter from ${this.baseWord}.`, 'bad');
      playError();
      return;
    }
    const quick = this.elapsed - this.lastLockAt <= CHAIN_WINDOW_SECONDS;
    this.chain = quick ? this.chain + 1 : 1;
    this.lastLockAt = this.elapsed;
    let gained = RUNG_POINTS;
    if (this.chain >= 2) gained += CHAIN_BONUS;
    this.score += gained;
    this.wordsClimbed += 1;
    this.rungs.push({ word, locked: true });
    this.addPopup(this.chain >= 2 ? `+${gained} CHAIN x${this.chain}` : `+${gained}`, 'good');
    this.typed = '';
    playLock();
    if (word === this.mountain.goal) {
      this.summitMountain(false);
    } else {
      this.setFeedback(`Good rung — one letter closer to ${this.mountain.goal}.`, 'good');
    }
  }

  summitMountain(failed) {
    const used = this.rungsUsed;
    const par = this.mountain.par;
    let stars = 0;
    let bonus = 0;
    let timeBonus = 0;
    if (!failed) {
      if (used <= par) { stars = 3; bonus = PAR_BONUS; }
      else if (used === par + 1) { stars = 2; bonus = PAR_PLUS_ONE_BONUS; }
      else stars = 1;
      timeBonus = Math.min(TIME_BONUS_CAP, Math.floor(this.timeLeft) * TIME_BONUS_PER_SECOND);
      this.score += bonus + timeBonus;
    }
    this.stars.push(stars);
    this.summit = { failed, stars, bonus, timeBonus, used, par };
    this.screen = 'summit';
    this.summitTimer = 0;
    if (!failed) playSummit();
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.best);
    }
  }

  useHint() {
    if (this.screen !== 'play' || this.frozen) return;
    if (this.hintsLeft <= 0) {
      this.setFeedback('No hints left on this mountain.', 'bad');
      playError();
      return;
    }
    const next = nextRungToward(this.baseWord, this.mountain.goal);
    if (!next) {
      this.setFeedback('No path from here — try another rung.', 'bad');
      playError();
      return;
    }
    this.hintsLeft -= 1;
    this.score = Math.max(0, this.score - HINT_COST);
    this.typed = next;
    this.setFeedback(`Hint: ${next} fits here. Press Enter to lock it.`, 'info');
    playHint();
  }

  skipMountain() {
    if (this.screen !== 'play' || this.frozen) return;
    this.score = Math.max(0, this.score - SKIP_COST);
    this.stars.push(0);
    this.summit = { failed: true, stars: 0, bonus: 0, timeBonus: 0, used: this.rungsUsed, par: this.mountain.par, skipped: true };
    this.screen = 'summit';
    this.summitTimer = 0;
  }

  nextMountain() {
    if (this.mountainIndex + 1 >= MOUNTAIN_COUNT) {
      this.screen = 'over';
      this.setFeedback('', 'info');
      if (this.score > this.best) {
        this.best = this.score;
        saveBest(this.best);
      }
      return;
    }
    this.startMountain(this.mountainIndex + 1);
  }

  step(dt) {
    if (this.frozen) return;
    this.elapsed += dt;
    for (const p of this.popups) p.age += dt;
    this.popups = this.popups.filter((p) => p.age < 1.4);
    if (this.screen === 'play') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.summitMountain(true);
      }
    } else if (this.screen === 'summit') {
      this.summitTimer += dt;
      if (this.summitTimer >= SUMMIT_PAUSE_SECONDS) this.nextMountain();
    }
  }
}
