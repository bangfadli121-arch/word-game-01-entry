// game.js — SPELLCRAFT state machine: rounds, rack, tray, timer, scoring,
// relic drafts, and every DOM render. One class, one clear job per method.
import { makeRng } from './rng.js';
import { dealRack, drawTile, TILE_KINDS, resetTileIds, makeTile } from './letters.js';
import { isValidWord, wordCount } from './dictionary.js';
import { scoreWord, coinCashIn } from './scoring.js';
import * as sound from './sound.js';
import { burstWord, burstGold, sparkle, shakeApp, particleCount } from './particles.js';
import { pickRelicDraft, relicById } from './relics.js';

export const ROUND_TARGETS = [120, 260, 450, 700, 1000, 1400, 1900, 2600];
export const BASE_ROUND_TIME = 90;
export const DEFAULT_SEED = 20261205;

const $ = (id) => document.getElementById(id);

export class SpellcraftGame {
  constructor() {
    this.screen = 'title'; // title | play | relic | over
    this.rng = null;
    this.seed = DEFAULT_SEED;
    this.round = 1;
    this.score = 0;
    this.coins = 0;
    this.target = ROUND_TARGETS[0];
    this.timeLeft = BASE_ROUND_TIME;
    this.streak = 0;
    this.rack = [];
    this.tray = []; // picked tiles, in order
    this.relics = new Set();
    this.logEntries = [];
    this.wordsPlayed = 0;
    this.validWords = 0;
    this.invalidWords = 0;
    this.bestWord = { word: '', points: 0 };
    this.roundsCleared = 0;
    this.timerId = null;
    this.lastTickSecond = -1;
    this.dragging = false;
    this._bindDom();
  }

  // ---------- setup ----------
  _bindDom() {
    $('btn-start').addEventListener('click', () => this.startGame());
    $('btn-again').addEventListener('click', () => this.startGame());
    $('btn-cast').addEventListener('click', () => this.castWord());
    $('btn-clear').addEventListener('click', () => this.clearTray());
    $('btn-shuffle').addEventListener('click', () => this.shuffleRack());
    $('btn-mute').addEventListener('click', () => this.toggleMute());
    $('btn-howto').addEventListener('click', () => this.toggleHowto());
    document.addEventListener('keydown', (e) => this.onKey(e));
    const rack = $('rack');
    rack.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this._pickFromEvent(e);
    });
    rack.addEventListener('pointerover', (e) => {
      if (this.dragging) this._pickFromEvent(e);
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    $('tray').addEventListener('click', (e) => {
      const el = e.target.closest('.tray-tile');
      if (el) this.unpickTile(Number(el.dataset.tileId));
    });
  }

  _pickFromEvent(e) {
    const el = e.target.closest('.rack-tile');
    if (!el || el.classList.contains('used')) return;
    this.pickTile(Number(el.dataset.tileId));
    const r = el.getBoundingClientRect();
    sparkle(r.left + r.width / 2, r.top + r.height / 2);
  }

  // ---------- game flow ----------
  startGame() {
    const params = new URLSearchParams(location.search);
    const seed = Number(params.get('seed')) || DEFAULT_SEED;
    this.newGame(seed);
    $('title-screen').classList.add('hidden');
    $('over-screen').classList.add('hidden');
    $('relic-screen').classList.add('hidden');
    this.screen = 'play';
    this._startTimer();
    this.renderAll();
    this.setMessage('Forge your first word — 3+ letters, then CAST.', 'info');
    sound.playTileClick();
  }

  newGame(seed) {
    this.seed = seed;
    resetTileIds();
    this.rng = makeRng(seed);
    this.round = 1;
    this.score = 0;
    this.coins = 0;
    this.target = ROUND_TARGETS[0];
    this.timeLeft = this.roundTime();
    this.streak = 0;
    this.relics = new Set();
    this.logEntries = [];
    this.wordsPlayed = 0;
    this.validWords = 0;
    this.invalidWords = 0;
    this.bestWord = { word: '', points: 0 };
    this.roundsCleared = 0;
    this.tray = [];
    this.rack = dealRack(this.rng, this.rackSize(), this.relics);
    this.screen = 'play';
    this._stopTimer();
    this.renderAll();
  }

  rackSize() { return this.relics.has('grand-rack') ? 10 : 9; }
  roundTime() { return BASE_ROUND_TIME + (this.relics.has('extra-time') ? 20 : 0); }

  _startTimer() {
    this._stopTimer();
    this.timerId = setInterval(() => this._tick(), 200);
  }
  _stopTimer() {
    if (this.timerId) { clearInterval(this.timerId); this.timerId = null; }
  }

  _tick() {
    if (this.screen !== 'play') return;
    this.timeLeft = Math.max(0, this.timeLeft - 0.2);
    const sec = Math.ceil(this.timeLeft);
    if (sec <= 10 && sec !== this.lastTickSecond && sec > 0) {
      this.lastTickSecond = sec;
      sound.playTick();
    }
    this.renderHud();
    if (this.timeLeft <= 0) this.gameOver();
  }

  // ---------- input ----------
  onKey(e) {
    if (this.screen === 'title' && e.key === 'Enter') { this.startGame(); return; }
    if (this.screen !== 'play') return;
    if (/^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      this.typeLetter(e.key.toUpperCase());
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      this.removeLastTrayTile();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      this.castWord();
    } else if (e.key === 'Escape') {
      this.clearTray();
    }
  }

  typeLetter(ch) {
    if (this.screen !== 'play') return false;
    if (this.tray.length >= 8) { this.setMessage('A word holds at most 8 letters.', 'err'); return false; }
    // Prefer an exact-letter obsidian/flame/gold tile; fall back to a Prism.
    let tile = this.rack.find((t) => !t.used && t.kind !== TILE_KINDS.PRISM && t.letter === ch);
    if (!tile) tile = this.rack.find((t) => !t.used && t.kind === TILE_KINDS.PRISM);
    if (!tile) { sound.playTileClick(); return false; }
    tile.used = true;
    tile.chosenLetter = tile.kind === TILE_KINDS.PRISM ? ch : null;
    this.tray.push(tile);
    sound.playTilePick();
    this.renderRack();
    this.renderTray();
    return true;
  }

  pickTile(tileId) {
    const tile = this.rack.find((t) => t.id === tileId);
    if (!tile || tile.used || this.screen !== 'play') return;
    if (this.tray.length >= 8) { this.setMessage('A word holds at most 8 letters.', 'err'); return; }
    tile.used = true;
    this.tray.push(tile);
    sound.playTilePick();
    this.renderRack();
    this.renderTray();
  }

  unpickTile(tileId) {
    const i = this.tray.findIndex((t) => t.id === tileId);
    if (i < 0) return;
    const [tile] = this.tray.splice(i, 1);
    tile.used = false;
    tile.chosenLetter = null;
    sound.playTileClick();
    this.renderRack();
    this.renderTray();
  }

  removeLastTrayTile() {
    const tile = this.tray.pop();
    if (!tile) return;
    tile.used = false;
    tile.chosenLetter = null;
    sound.playTileClick();
    this.renderRack();
    this.renderTray();
  }

  clearTray() {
    if (!this.tray.length) return;
    this.tray.forEach((t) => { t.used = false; t.chosenLetter = null; });
    this.tray = [];
    sound.playTileClick();
    this.renderRack();
    this.renderTray();
    this.setMessage('Tray cleared.', 'info');
  }

  shuffleRack() {
    if (this.screen !== 'play') return;
    const free = this.rack.filter((t) => !t.used);
    const shuffled = this.rng.shuffle(free);
    let k = 0;
    this.rack = this.rack.map((t) => (t.used ? t : shuffled[k++]));
    sound.playShuffle();
    this.renderRack();
    this.setMessage('Rack shuffled.', 'info');
  }

  // ---------- casting ----------
  // Live score preview: the exact CAST total for the word in the tray,
  // computed with the same inputs castWord() will use (same tiles, same
  // streak+1, same relics) — so the preview number IS the cast number.
  previewScore() {
    const word = this.currentWord();
    if (!word || word.length < 3 || word.includes('★') || !isValidWord(word)) return null;
    const r = scoreWord(word, this.tray, this.streak + 1, this.relics);
    return { word, total: r.total, mult: r.lenMult * r.streakMult * r.flameMult, base: r.letterPoints };
  }

  currentWord() {
    return this.tray.map((t) => (t.kind === TILE_KINDS.PRISM ? (t.chosenLetter || '★') : t.letter)).join('');
  }

  castWord() {
    if (this.screen !== 'play') return null;
    const word = this.currentWord();
    if (word.length < 3) {
      this.setMessage('Too short — forge a word of 3+ letters.', 'err');
      sound.playInvalid();
      return null;
    }
    if (word.includes('★')) {
      this.setMessage('A Prism needs a letter — type one (A-Z) to set it.', 'err');
      sound.playInvalid();
      return null;
    }
    this.wordsPlayed++;
    if (!isValidWord(word)) {
      this.invalidWords++;
      this.streak = 0;
      this.addLog({ word, points: 0, valid: false });
      this.setMessage(`"${word}" is not in the spellbook. Streak lost.`, 'err');
      sound.playInvalid();
      shakeApp(0.6);
      this.renderAll();
      return null;
    }

    const result = scoreWord(word, this.tray, this.streak + 1, this.relics);
    this.streak += 1;
    this.validWords++;
    this.score += result.total;
    this.coins += result.coins;
    if (result.total > this.bestWord.points) this.bestWord = { word, points: result.total };
    this.addLog({ word, points: result.total, valid: true, combo: result.comboLabel, flame: result.flameUsed, gold: result.goldTiles });

    // Juice: tiles leap in sequence, fire+gold burst, giant score pop.
    const trayEl = $('tray');
    trayEl.querySelectorAll('.tray-tile').forEach((el, i) => {
      el.style.animationDelay = `${i * 0.07}s`;
      el.classList.add('cast-jump');
    });
    const r = trayEl.getBoundingClientRect();
    burstWord(r.left + r.width / 2, r.top + r.height / 2, result.isBigCombo);
    this.showScorePop(`+${result.total}`, result.comboLabel, result.isBigCombo);
    if (result.isBigCombo) shakeApp(1.4);
    sound.playCastChime(word.length, result.isBigCombo);

    const used = this.tray.slice();
    this.tray = [];
    // Refill used slots with fresh tiles.
    used.forEach((old) => {
      const idx = this.rack.findIndex((t) => t.id === old.id);
      if (idx >= 0) this.rack[idx] = drawTile(this.rng);
    });
    // Ember Core guarantee: keep a Flame tile present after refill.
    if (this.relics.has('ember-core') && !this.rack.some((t) => t.kind === TILE_KINDS.FLAME)) {
      this.rack[0] = makeTile('F', TILE_KINDS.FLAME);
    }

    const msg = this.streak >= 3
      ? `${word} — ${result.total} pts ${result.comboLabel} · ON FIRE x2 streak ${this.streak}!`
      : `${word} — ${result.total} pts ${result.comboLabel}${result.flameUsed ? ' · FLAME x2' : ''}${result.coins ? ` · +${result.coins} coins` : ''}`;
    this.setMessage(msg, 'ok');
    this.renderAll();

    if (this.score >= this.target) {
      setTimeout(() => this.roundClear(), 650); // let the pop land first
    }
    return result;
  }

  // ---------- rounds ----------
  roundClear() {
    if (this.screen !== 'play') return;
    this._stopTimer();
    this.roundsCleared++;
    const cash = coinCashIn(this.coins);
    if (cash.bonus > 0) {
      this.score += cash.bonus;
      this.coins -= cash.spent;
      this.addLog({ word: 'COIN CASH-IN', points: cash.bonus, valid: true, combo: `+${cash.bonus}` });
    }
    sound.playFanfare();
    const el = $('app');
    const r = el.getBoundingClientRect();
    burstGold(r.left + r.width / 2, r.top + r.height * 0.35, 60);
    this.screen = 'relic';
    this.showRelicDraft();
    this.renderAll();
  }

  showRelicDraft() {
    const draft = pickRelicDraft(this.rng, this.relics, 3);
    this._draft = draft;
    $('relic-title').textContent = `ROUND ${this.round} CLEARED — CHOOSE A RELIC`;
    $('relic-sub').textContent = `Target ${this.target} beaten with ${this.score} points. Pick 1 of 3 — it stays for the whole run.`;
    const wrap = $('relic-cards');
    wrap.innerHTML = '';
    draft.forEach((relic) => {
      const card = document.createElement('button');
      card.className = 'relic-card';
      card.innerHTML = `${relic.svg}<div class="relic-name">${relic.name}</div><div class="relic-desc">${relic.desc}</div><div class="relic-pick">CHOOSE THIS RELIC</div>`;
      card.addEventListener('click', () => this.chooseRelic(relic.id));
      wrap.appendChild(card);
    });
    $('relic-screen').classList.remove('hidden');
    this.renderAll();
  }

  chooseRelic(id) {
    const relic = relicById(id);
    if (!relic || !this._draft || !this._draft.some((d) => d.id === id)) return;
    this.relics.add(id);
    sound.playRelic();
    $('relic-screen').classList.add('hidden');
    this.nextRound();
  }

  nextRound() {
    this.round++;
    this.target = ROUND_TARGETS[this.round - 1] || Math.round(this.target * 1.4);
    this.timeLeft = this.roundTime();
    this.streak = 0;
    this.tray = [];
    this.rack = dealRack(this.rng, this.rackSize(), this.relics);
    this.screen = 'play';
    this.setMessage(`Round ${this.round} — target ${this.target} points. Forge on!`, 'info');
    this._startTimer();
    this.renderAll();
  }

  gameOver() {
    this._stopTimer();
    this.screen = 'over';
    sound.playGameOver();
    const acc = this.wordsPlayed ? Math.round((this.validWords / this.wordsPlayed) * 100) : 0;
    $('over-stats').innerHTML = `
      <div class="stat-big"><span class="stat-num">${this.score}</span><span class="stat-label">FINAL SCORE</span></div>
      <div class="stat-grid">
        <div class="stat"><b>${this.roundsCleared}</b><span>rounds cleared</span></div>
        <div class="stat"><b>${this.bestWord.word || '—'}</b><span>best word (${this.bestWord.points} pts)</span></div>
        <div class="stat"><b>${this.validWords}</b><span>words forged</span></div>
        <div class="stat"><b>${acc}%</b><span>spell accuracy</span></div>
        <div class="stat"><b>${this.coins}</b><span>coins left</span></div>
        <div class="stat"><b>${this.relics.size}</b><span>relics held</span></div>
      </div>
      <p class="over-note">Time ran out in round ${this.round} — target was ${this.target}. The forge remembers your best word.</p>`;
    $('over-screen').classList.remove('hidden');
    this.renderAll();
  }

  // ---------- helpers ----------
  toggleMute() {
    sound.setMuted(!sound.isMuted());
    $('btn-mute').textContent = sound.isMuted() ? 'SOUND OFF' : 'SOUND ON';
  }

  toggleHowto() {
    $('legend-panel').classList.toggle('open');
  }

  addLog(entry) {
    this.logEntries.unshift(entry);
    if (this.logEntries.length > 9) this.logEntries.pop();
  }

  setMessage(text, kind) {
    const el = $('message');
    el.textContent = text;
    el.className = 'msg ' + (kind || 'info');
  }

  showScorePop(text, sub, big) {
    const pop = $('score-pop');
    pop.innerHTML = `<div class="pop-num">${text}</div><div class="pop-sub">${sub}</div>`;
    pop.classList.remove('pop-anim', 'pop-big');
    void pop.offsetWidth;
    pop.classList.add('pop-anim');
    if (big) pop.classList.add('pop-big');
  }

  // ---------- render ----------
  renderAll() { this.renderHud(); this.renderRack(); this.renderTray(); this.renderLog(); this.renderRelicsOwned(); this.renderRunStats(); }

  renderRunStats() {
    $('rs-best').textContent = this.bestWord.word ? `${this.bestWord.word} (${this.bestWord.points})` : '—';
    $('rs-words').textContent = String(this.validWords);
    $('rs-acc').textContent = this.wordsPlayed ? `${Math.round((this.validWords / this.wordsPlayed) * 100)}%` : '—';
    $('rs-round').textContent = `${this.round} / 8`;
  }

  renderHud() {
    $('hud-score').textContent = this.score;
    $('hud-target').textContent = this.target;
    $('hud-round').textContent = this.round;
    $('hud-streak').textContent = this.streak >= 3 ? `ON FIRE x${this.streak}` : `STREAK ${this.streak}`;
    $('hud-streak').classList.toggle('hot', this.streak >= 3);
    $('hud-coins').textContent = this.coins;
    const sec = Math.ceil(this.timeLeft);
    $('hud-time').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    $('hud-time').classList.toggle('low', sec <= 15 && this.screen === 'play');
    const pct = Math.min(100, (this.score / this.target) * 100);
    $('hud-target-fill').style.width = pct + '%';
    $('hud-target-fill').classList.toggle('done', this.score >= this.target);
  }

  renderRack() {
    const rack = $('rack');
    rack.innerHTML = '';
    this.rack.forEach((tile) => {
      const el = document.createElement('button');
      el.className = `rack-tile kind-${tile.kind}${tile.used ? ' used' : ''}`;
      el.dataset.tileId = tile.id;
      el.setAttribute('aria-label', `Tile ${tile.letter}, ${tile.value} points, ${tile.kind}`);
      const face = tile.kind === TILE_KINDS.PRISM ? '★' : tile.letter;
      const tag = tile.kind === TILE_KINDS.FLAME ? 'FLAME x2'
        : tile.kind === TILE_KINDS.GOLD ? 'GOLD +10c'
        : tile.kind === TILE_KINDS.PRISM ? 'PRISM'
        : '';
      el.innerHTML = `<span class="tile-face">${face}</span><span class="tile-val">${tile.value}</span>${tag ? `<span class="tile-tag">${tag}</span>` : ''}<span class="tile-sheen"></span>`;
      rack.appendChild(el);
    });
  }

  renderTray() {
    const tray = $('tray');
    tray.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const slot = document.createElement('div');
      slot.className = 'tray-slot';
      const tile = this.tray[i];
      if (tile) {
        const el = document.createElement('button');
        el.className = `tray-tile kind-${tile.kind}`;
        el.dataset.tileId = tile.id;
        const face = tile.kind === TILE_KINDS.PRISM ? (tile.chosenLetter || '★') : tile.letter;
        el.innerHTML = `<span class="tile-face">${face}</span><span class="tile-val">${tile.value}</span>${tile.kind === TILE_KINDS.PRISM ? '<span class="tile-tag">PRISM</span>' : ''}`;
        slot.appendChild(el);
      }
      tray.appendChild(slot);
    }
    const word = this.currentWord();
    const infoEl = $('word-info');
    if (!word) {
      infoEl.textContent = 'Type letters (A-Z) or tap tiles to forge a word';
    } else if (word.includes('★')) {
      infoEl.textContent = `${word} · ${word.length} letters · a Prism needs a letter — type one (A-Z) to set it`;
    } else if (word.length >= 3 && isValidWord(word)) {
      const p = this.previewScore();
      infoEl.innerHTML = `${word} · ${word.length} letters · in the spellbook <span class="score-est">→ +${p.total} pts (×${p.mult})</span>`;
    } else if (word.length >= 3) {
      infoEl.innerHTML = `${word} · ${word.length} letters <span class="score-bad">· not in the spellbook</span>`;
    } else {
      infoEl.textContent = `${word} · ${word.length} letters`;
    }
  }

  renderLog() {
    const log = $('log');
    log.innerHTML = '';
    if (!this.logEntries.length) {
      log.innerHTML = '<li class="log-empty">No spells cast yet. Your forged words appear here with their points.</li>';
      return;
    }
    this.logEntries.forEach((e) => {
      const li = document.createElement('li');
      li.className = e.valid ? 'log-ok' : 'log-bad';
      const marks = [];
      if (e.flame) marks.push('FLAME x2');
      if (e.gold) marks.push(`GOLD +${e.gold * 10}c`);
      li.innerHTML = e.valid
        ? `<b>${e.word}</b><span class="log-pts">+${e.points} pts</span><span class="log-mult">${e.combo || ''}</span>${marks.length ? `<span class="log-marks">${marks.join(' · ')}</span>` : ''}`
        : `<b>${e.word}</b><span class="log-pts">not in spellbook</span>`;
      log.appendChild(li);
    });
  }

  renderRelicsOwned() {
    const wrap = $('relics-owned');
    wrap.innerHTML = '';
    if (!this.relics.size) {
      wrap.innerHTML = '<span class="relics-empty">No relics yet — clear a round to draft one.</span>';
      return;
    }
    this.relics.forEach((id) => {
      const r = relicById(id);
      const chip = document.createElement('span');
      chip.className = 'relic-chip';
      chip.textContent = r ? r.name : id;
      wrap.appendChild(chip);
    });
  }

  // ---------- debug / test hooks (used by headless playtests only) ----------
  getState() {
    return {
      screen: this.screen,
      seed: this.seed,
      round: this.round,
      score: this.score,
      coins: this.coins,
      target: this.target,
      timeLeft: Math.round(this.timeLeft * 10) / 10,
      streak: this.streak,
      rack: this.rack.map((t) => ({ id: t.id, letter: t.letter, kind: t.kind, value: t.value, used: t.used })),
      tray: this.tray.map((t) => (t.kind === TILE_KINDS.PRISM ? (t.chosenLetter || '★') : t.letter)),
      word: this.currentWord(),
      scorePreview: this.previewScore(),
      particles: particleCount(),
      relics: [...this.relics],
      log: this.logEntries.slice(),
      wordsPlayed: this.wordsPlayed,
      validWords: this.validWords,
      invalidWords: this.invalidWords,
      bestWord: this.bestWord,
      roundsCleared: this.roundsCleared,
      dictionarySize: wordCount(),
    };
  }

  // Stage a rack for screenshots / tests: spec like [{letter:'S',kind:'flame'}, ...] or 'SPELL'.
  forceRack(spec) {
    resetTileIds();
    const arr = typeof spec === 'string' ? spec.split('') : spec;
    this.rack = arr.map((s) => {
      if (typeof s === 'string') return makeTile(s.toUpperCase(), TILE_KINDS.NORMAL);
      return makeTile(s.letter.toUpperCase(), s.kind || TILE_KINDS.NORMAL);
    });
    this.tray.forEach((t) => { t.used = false; t.chosenLetter = null; });
    this.tray = [];
    this.renderRack();
    this.renderTray();
  }

  playWord(word) {
    this.clearTray();
    let ok = true;
    for (const ch of word.toUpperCase()) {
      if (!this.typeLetter(ch)) { ok = false; break; }
    }
    if (!ok) return null;
    return this.castWord();
  }

  debugSetScore(n) { this.score = n; this.renderHud(); }
  debugSetTimeLeft(s) { this.timeLeft = s; this.renderHud(); }
  debugShowRelicDraft() { this.screen = 'relic'; this._stopTimer(); this.showRelicDraft(); }
}
