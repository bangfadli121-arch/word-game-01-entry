// WORDCLIMB — sound.
// audio.js owns every sound the game makes: short synthesized WebAudio
// blips, no audio files. It never throws: with no user gesture yet there
// is no AudioContext, and every call then does nothing.

let ctx = null;
let enabled = true;

/** True when sound is on (the M key and the SOUND button flip this). */
export function soundOn() {
  return enabled;
}

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}

/** Call once from a user gesture so the browser lets audio start. */
export function unlockAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, seconds, type, gainValue, when = 0) {
  if (!enabled || !ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  } catch {
    // A blocked context is not a game error.
  }
}

/** A rung locked in: a bright two-note hop. */
export function playLock() {
  tone(660, 0.09, 'triangle', 0.12);
  tone(880, 0.12, 'triangle', 0.12, 0.07);
}

/** A rejected rung: a low buzz. */
export function playError() {
  tone(160, 0.16, 'sawtooth', 0.06);
}

/** A hint revealed: a soft chime. */
export function playHint() {
  tone(1046, 0.1, 'sine', 0.08);
}

/** A mountain summited: a little rising arpeggio. */
export function playSummit() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, i * 0.09));
}

/** A key typed: the quietest tick. */
export function playTick() {
  tone(1200, 0.03, 'sine', 0.04);
}
