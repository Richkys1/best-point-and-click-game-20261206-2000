// audio.js — one job: every sound the game makes, synthesized live.
// No audio files: small WebAudio tones, so the game stays offline and
// self-contained. Sound starts only after a user gesture (browser rule).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  if (muted || !ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playClick() {
  tone(620, 0.07, 'triangle', 0.05);
}

export function playPickup() {
  tone(523, 0.1, 'sine', 0.07);
  tone(784, 0.14, 'sine', 0.07, 0.08);
}

export function playChime() {
  tone(392, 0.18, 'sine', 0.07);
  tone(523, 0.18, 'sine', 0.07, 0.12);
  tone(659, 0.28, 'sine', 0.07, 0.24);
}

export function playThunk() {
  tone(140, 0.16, 'square', 0.05);
}

// The foghorn that answers when the light goes on: two low swells.
export function playFoghorn() {
  tone(98, 1.6, 'sawtooth', 0.05);
  tone(147, 1.6, 'sawtooth', 0.04, 0.15);
  tone(98, 1.6, 'sawtooth', 0.05, 1.8);
  tone(147, 1.6, 'sawtooth', 0.04, 1.95);
}
