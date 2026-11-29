// Synthesized sound effects for Ember Clash — WebAudio only, no audio files.
// Every sound is built from oscillators and filtered noise at play time.
// The context is created lazily on the first user gesture; if the browser has
// no audio (headless screenshots), every call is a safe no-op.

let ctx = null;
let master = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  } catch {
    return false;
  }
}

function tone(freq, dur, type, vol, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration — never break the game */ }
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  } catch { /* audio is decoration — never break the game */ }
}

/** A hit landing: thud + snap. strength 0 (light) to 1 (super). */
export function playHit(strength = 0.5) {
  tone(160 + strength * 60, 0.12, 'sine', 0.5 + strength * 0.4, 55);
  noise(0.09, 0.35 + strength * 0.3, 900 + strength * 1200);
}

/** A blocked hit: dull metallic tick. */
export function playBlock() {
  tone(320, 0.07, 'square', 0.18, 240);
  noise(0.05, 0.2, 2400);
}

/** A swing whoosh. */
export function playWhoosh() {
  noise(0.12, 0.22, 1400);
}

/** A fireball leaving the hands. */
export function playFireball() {
  tone(420, 0.28, 'sawtooth', 0.16, 140);
  noise(0.25, 0.18, 800);
}

/** The super: rising charge then a boom. */
export function playSuper() {
  tone(180, 0.5, 'sawtooth', 0.2, 720);
  tone(90, 0.6, 'sine', 0.5, 40, 0.45);
  noise(0.5, 0.4, 500, 0.45);
}

/** Round end: the K.O. boom. */
export function playKO() {
  tone(70, 0.8, 'sine', 0.7, 28);
  noise(0.7, 0.5, 300);
  tone(880, 0.12, 'square', 0.12, 880, 0.05);
}

/** Round start bell. */
export function playBell() {
  tone(1046, 0.5, 'sine', 0.3, 1040);
  tone(1568, 0.4, 'sine', 0.15, 1560, 0.02);
}
