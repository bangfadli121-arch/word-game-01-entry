// sound.js — fully procedural Web Audio: no audio files, no network.
// Wooden/mechanical tile clicks, pitch-escalating chimes for valid words,
// a low buzz for invalid words, a card shimmer for relics, a win fanfare.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, { type = 'sine', dur = 0.12, vol = 0.18, when = 0, slideTo = null } = {}) {
  if (muted) return;
  try {
    const c = ac();
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (e) { /* audio unavailable — game stays silent, never crashes */ }
}

function noiseBurst({ dur = 0.05, vol = 0.12, when = 0, freq = 1800 } = {}) {
  if (muted) return;
  try {
    const c = ac();
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  } catch (e) { /* silent */ }
}

// Wooden/mechanical tile click + soft thock.
export function playTileClick() {
  noiseBurst({ dur: 0.045, vol: 0.14, freq: 2400 });
  tone(190, { type: 'triangle', dur: 0.06, vol: 0.10 });
}

export function playTilePick() {
  tone(520, { type: 'triangle', dur: 0.07, vol: 0.14 });
  tone(780, { type: 'sine', dur: 0.08, vol: 0.08, when: 0.02 });
}

export function playInvalid() {
  tone(140, { type: 'sawtooth', dur: 0.22, vol: 0.10, slideTo: 90 });
  tone(110, { type: 'square', dur: 0.18, vol: 0.05, when: 0.02 });
}

// Valid word: one rising chime per letter, pitch escalating with word length.
export function playCastChime(letterCount, bigCombo) {
  const base = 523.25; // C5
  for (let i = 0; i < letterCount; i++) {
    tone(base * Math.pow(2, i / 12), {
      type: 'sine', dur: 0.16, vol: 0.16, when: i * 0.055,
    });
  }
  if (bigCombo) {
    [659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.22, vol: 0.14, when: letterCount * 0.055 + i * 0.07 }));
    noiseBurst({ dur: 0.25, vol: 0.06, freq: 5000, when: letterCount * 0.055 });
  }
}

export function playShuffle() {
  for (let i = 0; i < 5; i++) noiseBurst({ dur: 0.03, vol: 0.08, freq: 1600 + i * 300, when: i * 0.04 });
}

// Relic card: paper flip + golden shimmer arpeggio.
export function playRelic() {
  noiseBurst({ dur: 0.09, vol: 0.10, freq: 900 });
  [880, 1108.7, 1318.5, 1760].forEach((f, i) =>
    tone(f, { type: 'sine', dur: 0.25, vol: 0.12, when: 0.08 + i * 0.09 }));
}

// Round clear / win fanfare: ascending major arpeggio + final chord.
export function playFanfare() {
  const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
  seq.forEach((f, i) => tone(f, { type: 'triangle', dur: 0.3, vol: 0.16, when: i * 0.11 }));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) =>
    tone(f, { type: 'sine', dur: 0.9, vol: 0.10, when: seq.length * 0.11 + 0.05 }));
  noiseBurst({ dur: 0.4, vol: 0.05, freq: 6000, when: 0.2 });
}

export function playTick() { tone(980, { type: 'square', dur: 0.04, vol: 0.05 }); }

// Game over: slow descending minor phrase, gentle, not punishing.
export function playGameOver() {
  [392, 349.23, 311.13, 261.63].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.4, vol: 0.12, when: i * 0.22 }));
}
