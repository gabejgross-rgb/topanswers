// Original game-show sound pack, synthesized live with the Web Audio API (no audio files).
//
//   reveal     board tile flips: whoosh + bright bell ding with sparkle
//   strike     harsh wrong-answer buzzer (+ crowd "ohh")
//   buzz       face-off buzz-in lockout ("brrrt")
//   question   brass "ta-daa" stinger when the face-off question appears
//   win        round won: brass fanfare + applause
//   steal      successful steal: bigger fanfare, applause and cheering
//   stealFail  failed steal: buzzer + crowd "aww"
//   zero       Lightning Round answer worth 0: short dull buzz
//   tick       Lightning Round clock (last seconds)
//   timeup     Lightning Round time-up horn
//   fanfare    final scores / Lightning Round target hit: long fanfare + big applause
//
// Settings (volume, crowd on/off, mute) are remembered in localStorage.

const SETTINGS_KEY = 'top-answers.sound.v1';
const DEFAULTS = { volume: 0.8, crowd: true, muted: false };

let ctx;
let master;
let noiseBuffer;
let settings = loadSettings();
const listeners = new Set();

function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export const getSoundSettings = () => settings;

export function setSoundSettings(patch) {
  settings = { ...settings, ...patch };
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage full/blocked */ }
  if (master) master.gain.setTargetAtTime(settings.muted ? 0 : settings.volume, ctx.currentTime, 0.02);
  listeners.forEach((fn) => fn(settings));
}

/** Subscribe to settings changes (returns an unsubscribe function). */
export function onSoundSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Kept for older callers.
export const isMuted = () => settings.muted;
export const setMuted = (muted) => setSoundSettings({ muted });

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = settings.muted ? 0 : settings.volume;
    // Gentle compression keeps the big moments loud without clipping.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    master.connect(comp).connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/* ---------------- building blocks ---------------- */

const rand = (min, max) => min + Math.random() * (max - min);
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

/** Gain node with an attack / hold / release envelope, connected to `dest`. */
function envelope(t, { gain, attack = 0.005, hold = 0, release = 0.2, dest = master, curve = 'exp' }) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + attack + hold);
  if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  else g.gain.linearRampToValueAtTime(0.0001, t + attack + hold + release);
  g.connect(dest);
  return { node: g, end: t + attack + hold + release };
}

function osc(t, { type = 'sine', freq, slideTo, detune = 0, ...env }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.detune.value = detune;
  const { node, end } = envelope(t, env);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, end);
  o.connect(node);
  o.start(t);
  o.stop(end + 0.05);
  return o;
}

function noise(t, { filter = 'bandpass', freq = 1000, Q = 1, sweepTo, ...env }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t);
  f.Q.value = Q;
  const { node, end } = envelope(t, env);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, end);
  src.connect(f).connect(node);
  src.start(t, Math.random() * 1.5);
  src.stop(end + 0.05);
}

function distortion(amount) {
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  const ws = ctx.createWaveShaper();
  ws.curve = curve;
  ws.oversample = '2x';
  return ws;
}

/** Struck bell: inharmonic partials with individual decays. */
function bell(t, freq, gain = 0.22) {
  const partials = [[1, 1, 1.4], [2.0, 0.55, 0.9], [2.76, 0.35, 0.65], [4.07, 0.22, 0.45], [5.43, 0.12, 0.3]];
  partials.forEach(([ratio, amp, decay]) => osc(t, { freq: freq * ratio, gain: gain * amp, attack: 0.002, release: decay }));
}

/** Brass-like chord: detuned sawtooths through a filter that opens then settles. */
function brass(t, notes, { dur = 0.5, gain = 0.09, bright = 3200 } = {}) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 2;
  f.frequency.setValueAtTime(500, t);
  f.frequency.linearRampToValueAtTime(bright, t + 0.06);
  f.frequency.exponentialRampToValueAtTime(bright * 0.45, t + dur);
  const { node, end } = envelope(t, { gain, attack: 0.025, hold: dur * 0.6, release: dur * 0.5 + 0.15 });
  f.connect(node);
  notes.forEach((n) => {
    [-7, 7].forEach((cents) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(n);
      o.detune.value = cents;
      o.connect(f);
      o.start(t);
      o.stop(end + 0.05);
    });
  });
}

/** Snare-style hit to give fanfares some punch. */
function hit(t, gain = 0.18) {
  noise(t, { filter: 'highpass', freq: 1500, gain, attack: 0.001, release: 0.16 });
  osc(t, { type: 'triangle', freq: 190, slideTo: 120, gain: gain * 0.9, attack: 0.001, release: 0.12 });
}

/* ---------------- crowd ---------------- */

/** Applause: a noise bed plus many individual claps that swell and thin out. */
function applause(t, dur, intensity = 1) {
  if (!settings.crowd) return;
  noise(t, { filter: 'bandpass', freq: 2200, Q: 0.6, gain: 0.05 * intensity, attack: 0.35, hold: dur * 0.45, release: dur * 0.55 });
  const claps = Math.round(dur * 70 * intensity);
  for (let i = 0; i < claps; i++) {
    const at = t + dur * Math.random() ** 1.5;
    const fade = 1 - (at - t) / dur;
    noise(at, {
      filter: 'bandpass', freq: rand(900, 2800), Q: rand(1, 2.5),
      gain: rand(0.04, 0.12) * intensity * (0.3 + 0.7 * fade), attack: 0.001, release: rand(0.02, 0.06),
    });
  }
}

/** Crowd roar with a few "woo!" whistles. */
function cheer(t, dur, intensity = 1) {
  if (!settings.crowd) return;
  noise(t, { filter: 'bandpass', freq: 1100, Q: 0.7, gain: 0.07 * intensity, attack: 0.25, hold: dur * 0.3, release: dur * 0.7 });
  for (let i = 0; i < 3; i++) {
    const at = t + rand(0.05, dur * 0.5);
    const f0 = rand(650, 900);
    osc(at, { type: 'sine', freq: f0, slideTo: f0 * rand(1.5, 1.9), gain: 0.025 * intensity, attack: 0.05, hold: 0.15, release: 0.35 });
  }
}

/** Crowd groan: many voices sliding down through vowel formants ("ohh" / "aww"). */
function groan(t, { dur = 1.1, vowel = 'aw', gain = 0.06 } = {}) {
  if (!settings.crowd) return;
  const [f1, f2] = vowel === 'oh' ? [480, 820] : [700, 1150];
  const { node, end } = envelope(t, { gain, attack: 0.18, hold: dur * 0.25, release: dur * 0.75 });
  [f1, f2].forEach((fc, i) => {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = fc;
    bp.Q.value = 5;
    const g = ctx.createGain();
    g.gain.value = i === 0 ? 1 : 0.6;
    bp.connect(g).connect(node);
    for (let v = 0; v < 7; v++) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      const f = rand(115, 250);
      o.frequency.setValueAtTime(f * rand(1.02, 1.08), t);
      o.frequency.exponentialRampToValueAtTime(f * 0.78, end);
      o.connect(bp);
      o.start(t);
      o.stop(end + 0.05);
    }
  });
  noise(t, { filter: 'lowpass', freq: 900, gain: gain * 0.5, attack: 0.15, hold: dur * 0.2, release: dur * 0.6 });
}

/* ---------------- the sounds ---------------- */

function buzzer(t, dur = 0.8, gain = 0.32) {
  const ws = distortion(18);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2600;
  const { node, end } = envelope(t, { gain, attack: 0.004, hold: dur, release: 0.05, curve: 'lin' });
  ws.connect(lp).connect(node);
  [[92, 'sawtooth'], [138, 'sawtooth'], [93.5, 'square']].forEach(([f, type]) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(ws);
    o.start(t);
    o.stop(end + 0.05);
  });
}

let tickToggle = false;

const SOUNDS = {
  reveal(t) {
    noise(t, { filter: 'bandpass', freq: 500, sweepTo: 4000, Q: 1.2, gain: 0.06, attack: 0.03, release: 0.14 });
    const d = t + 0.1;
    noise(d, { filter: 'highpass', freq: 4000, gain: 0.08, attack: 0.001, release: 0.03 });
    bell(d, midi(88), 0.32); // E6
    bell(d + 0.004, midi(76), 0.16); // E5 for body
    [100, 104, 107, 112].forEach((n, i) => osc(d + 0.05 + i * 0.035, { freq: midi(n), gain: 0.035, attack: 0.002, release: 0.25 }));
  },
  strike(t) {
    buzzer(t);
    groan(t + 0.12, { vowel: 'oh', dur: 0.9, gain: 0.045 });
  },
  buzz(t) {
    const g = ctx.createGain();
    g.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 32;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(g.gain);
    const { node, end } = envelope(t, { gain: 0.22, attack: 0.003, hold: 0.32, release: 0.06, curve: 'lin' });
    const ws = distortion(6);
    g.connect(ws).connect(node);
    [440, 660].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      o.connect(g);
      o.start(t);
      o.stop(end + 0.05);
    });
    const bias = ctx.createConstantSource ? ctx.createConstantSource() : null;
    if (bias) { bias.offset.value = 0.5; bias.connect(g.gain); bias.start(t); bias.stop(end + 0.05); }
    lfo.start(t);
    lfo.stop(end + 0.05);
  },
  question(t) {
    hit(t, 0.12);
    brass(t, [55, 59, 62], { dur: 0.13, gain: 0.08 }); // G major pickup
    hit(t + 0.16, 0.16);
    brass(t + 0.16, [48, 60, 64, 67, 72], { dur: 0.7, gain: 0.09 }); // C major "daa"
    bell(t + 0.16, midi(84), 0.06);
  },
  win(t) {
    [[60, 0], [64, 0.11], [67, 0.22]].forEach(([n, dt]) => brass(t + dt, [n, n + 12], { dur: 0.12, gain: 0.08 }));
    hit(t + 0.33, 0.18);
    brass(t + 0.33, [48, 60, 64, 67, 72], { dur: 0.9, gain: 0.1 });
    applause(t + 0.25, 2.6, 0.9);
  },
  steal(t) {
    [[62, 0], [66, 0.1], [69, 0.2], [74, 0.3]].forEach(([n, dt]) => brass(t + dt, [n, n + 12], { dur: 0.1, gain: 0.08 }));
    hit(t + 0.42, 0.2);
    brass(t + 0.42, [50, 62, 66, 69, 74], { dur: 1.1, gain: 0.11, bright: 3800 });
    applause(t + 0.3, 3.2, 1.2);
    cheer(t + 0.35, 2.2, 1);
  },
  stealFail(t) {
    buzzer(t, 0.75);
    groan(t + 0.1, { vowel: 'aw', dur: 1.3, gain: 0.06 });
  },
  zero(t) {
    buzzer(t, 0.4, 0.2);
  },
  tick(t) {
    tickToggle = !tickToggle;
    osc(t, { type: 'sine', freq: tickToggle ? 1750 : 1300, gain: 0.12, attack: 0.001, release: 0.06 });
    noise(t, { filter: 'highpass', freq: 3000, gain: 0.04, attack: 0.001, release: 0.015 });
  },
  timeup(t) {
    const vib = ctx.createOscillator();
    vib.frequency.value = 6;
    const vibDepth = ctx.createGain();
    vibDepth.gain.value = 8;
    vib.connect(vibDepth);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    const { node, end } = envelope(t, { gain: 0.16, attack: 0.03, hold: 0.9, release: 0.25 });
    lp.connect(node);
    [45, 52, 57].forEach((n) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(n);
      vibDepth.connect(o.frequency);
      o.connect(lp);
      o.start(t);
      o.stop(end + 0.05);
    });
    vib.start(t);
    vib.stop(end + 0.05);
  },
  fanfare(t) {
    const seq = [[[60, 64, 67], 0, 0.22], [[60, 65, 69], 0.26, 0.22], [[62, 67, 71], 0.52, 0.22]];
    seq.forEach(([notes, dt, dur]) => { hit(t + dt, 0.14); brass(t + dt, notes.map((n) => n + 12).concat(notes[0]), { dur, gain: 0.09 }); });
    hit(t + 0.8, 0.22);
    brass(t + 0.8, [48, 60, 64, 67, 72, 76], { dur: 1.6, gain: 0.11, bright: 4000 });
    bell(t + 0.8, midi(84), 0.08);
    applause(t + 0.5, 4.2, 1.3);
    cheer(t + 0.6, 3, 1.1);
  },
};

export const SOUND_NAMES = Object.keys(SOUNDS);

/**
 * iPhone/iPad Safari (and some Mac Safari setups) only allow audio that was started during a
 * tap or keypress. Call this from a pointer/key handler to create and wake up the audio context.
 */
export function unlockAudio() {
  try {
    const ac = audio();
    if (!ac.__unlocked) {
      const src = ac.createBufferSource();
      src.buffer = ac.createBuffer(1, 1, 22050);
      src.connect(ac.destination);
      src.start(0);
      ac.__unlocked = true;
    }
  } catch { /* audio unavailable */ }
}

export function play(name) {
  if (settings.muted || !SOUNDS[name]) return;
  try {
    const ac = audio();
    SOUNDS[name](ac.currentTime + 0.01);
  } catch (err) {
    console.warn(`Sound "${name}" could not play:`, err); // audio unavailable or blocked
  }
}
