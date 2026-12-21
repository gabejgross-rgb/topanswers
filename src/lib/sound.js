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

import { getHoliday } from './holiday.js';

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

/* ---------------- Holiday Edition sounds ---------------- */

/** Celesta / glockenspiel: a soft, pure bell. */
function celesta(t, freq, gain = 0.14, decay = 0.9) {
  osc(t, { freq, gain, attack: 0.002, release: decay });
  osc(t, { freq: freq * 2, gain: gain * 0.35, attack: 0.002, release: decay * 0.5 });
  osc(t, { freq: freq * 4.2, gain: gain * 0.08, attack: 0.001, release: 0.12 });
  osc(t, { type: 'triangle', freq: freq * 0.5, gain: gain * 0.18, attack: 0.004, release: decay * 0.6 });
}

/** One shake of sleigh bells: a burst of tiny, bright jingles. */
function jingle(t, gain = 1) {
  noise(t, { filter: 'highpass', freq: 6500, gain: 0.05 * gain, attack: 0.002, release: 0.07 });
  for (let i = 0; i < 7; i++) {
    const at = t + rand(0, 0.035);
    const f = rand(4200, 7800);
    osc(at, { freq: f, gain: rand(0.012, 0.03) * gain, attack: 0.001, release: rand(0.06, 0.16) });
    osc(at, { freq: f * 1.51, gain: 0.008 * gain, attack: 0.001, release: 0.05 });
  }
}

/** Sleigh bells shaken in rhythm. */
function sleigh(t, count = 4, gap = 0.12, gain = 1) {
  for (let i = 0; i < count; i++) jingle(t + i * gap, gain * (i % 2 ? 0.7 : 1));
}

/** An icicle snapping: a sharp crack and a few falling tinkles. */
function icicle(t, gain = 1) {
  noise(t, { filter: 'highpass', freq: 2500, gain: 0.16 * gain, attack: 0.001, release: 0.05 });
  noise(t, { filter: 'bandpass', freq: 1200, Q: 3, gain: 0.08 * gain, attack: 0.001, release: 0.09 });
  [0.07, 0.13, 0.2, 0.3].forEach((dt, i) => osc(t + dt, { freq: rand(2600, 4200) / (1 + i * 0.15), gain: 0.03 * gain, attack: 0.001, release: 0.12 }));
}

/** A firework: whistle up, boom, then crackle. */
function firework(t, gain = 1) {
  osc(t, { freq: rand(700, 900), slideTo: rand(2200, 2800), gain: 0.025 * gain, attack: 0.05, hold: 0.35, release: 0.1 });
  const b = t + 0.55;
  noise(b, { filter: 'lowpass', freq: 700, gain: 0.3 * gain, attack: 0.002, release: 0.6 });
  osc(b, { type: 'sine', freq: 70, slideTo: 38, gain: 0.25 * gain, attack: 0.002, release: 0.5 });
  for (let i = 0; i < 24; i++) {
    noise(b + 0.15 + Math.random() ** 1.4 * 0.9, { filter: 'highpass', freq: 3000, gain: rand(0.03, 0.08) * gain, attack: 0.001, release: 0.02 });
  }
}

// Public-domain melodies, played by the game itself. notes: [midi note, beats]; chords: [start beat, notes, beats]
const C = [48, 60, 64, 67];
const G7 = [43, 55, 59, 65];
const G = [43, 55, 59, 62];
const F = [41, 53, 57, 65];
const TUNES = {
  // "Jingle Bells" (chorus: "jingle bells, jingle bells, jingle all the way")
  jingle: { beat: 0.17, bellEvery: 1,
    notes: [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 3]],
    chords: [[0, C, 8], [8, C, 7]] },
  // "Deck the Halls" (first line)
  deck: { beat: 0.17, bellEvery: 2,
    notes: [[79, 1.5], [77, 0.5], [76, 1], [74, 1], [72, 1], [74, 1], [76, 1], [72, 2]],
    chords: [[0, C, 5], [5, G7, 1], [6, C, 3]] },
  // "Deck the Halls" (first line and "fa la la la la, la la la la")
  deckFull: { beat: 0.15, bellEvery: 2,
    notes: [[79, 1.5], [77, 0.5], [76, 1], [74, 1], [72, 1], [74, 1], [76, 1], [72, 1],
      [74, 0.5], [76, 0.5], [77, 0.5], [74, 0.5], [76, 1.5], [74, 0.5], [72, 1], [71, 1], [72, 3]],
    chords: [[0, C, 5], [5, G7, 1], [6, C, 2], [8, G7, 2], [10, C, 2], [12, G7, 2], [14, C, 3]] },
  // "O Christmas Tree" (first phrase)
  tree: { beat: 0.26, bellEvery: 1,
    notes: [[67, 1], [72, 0.75], [72, 0.25], [72, 1.5], [74, 0.5], [76, 0.75], [76, 0.25], [76, 1.5], [76, 0.5],
      [74, 0.5], [76, 0.5], [77, 1], [71, 1], [74, 1], [72, 3]],
    chords: [[1, C, 6], [7, G7, 3], [10, G, 1], [11, C, 3]] },
  // "Auld Lang Syne" (first phrase)
  auld: { beat: 0.27, bellEvery: 2,
    notes: [[67, 1], [72, 1.5], [72, 0.5], [72, 1], [76, 1], [74, 1.5], [72, 0.5], [74, 1], [76, 1],
      [72, 1.5], [72, 0.5], [76, 1], [79, 1], [81, 3]],
    chords: [[1, C, 4], [5, G, 4], [9, C, 4], [13, F, 3]] },
};

/** Melody on celesta over a soft brass pad, with sleigh bells on the beat. Returns the end time. */
function playTune(t, tune, { gain = 0.13 } = {}) {
  let at = t;
  tune.notes.forEach(([n, len]) => {
    celesta(at, midi(n), gain, Math.min(1.6, 0.35 + len * tune.beat * 1.4));
    at += len * tune.beat;
  });
  tune.chords.forEach(([b, notes, len]) => brass(t + b * tune.beat, notes, { dur: len * tune.beat, gain: 0.035, bright: 1500 }));
  const beats = Math.round((at - t) / tune.beat);
  for (let i = 0; i < beats; i += tune.bellEvery) jingle(t + i * tune.beat, i % 2 ? 0.45 : 0.8);
  return at;
}

// With "All of them", round wins alternate between a Christmas carol and a winter song.
let altTune = false;
const pickTune = (focus, christmas, winter) => {
  if (focus === 'christmas') return christmas;
  if (focus === 'winter') return winter;
  altTune = !altTune;
  return altTune ? christmas : winter;
};

const HOLIDAY_SOUNDS = {
  reveal(t) {
    noise(t, { filter: 'bandpass', freq: 600, sweepTo: 5000, Q: 1.2, gain: 0.05, attack: 0.03, release: 0.14 });
    const d = t + 0.1;
    sleigh(d - 0.02, 2, 0.07, 0.9);
    bell(d, midi(88), 0.22);
    celesta(d, midi(88), 0.2, 1.2);
    celesta(d + 0.09, midi(95), 0.16, 1.1);
    [100, 103, 107, 112].forEach((n, i) => osc(d + 0.14 + i * 0.04, { freq: midi(n), gain: 0.03, attack: 0.002, release: 0.3 }));
  },
  strike(t) {
    buzzer(t, 0.65);
    icicle(t + 0.02, 1);
    groan(t + 0.15, { vowel: 'oh', dur: 0.9, gain: 0.045 });
  },
  buzz(t) {
    SOUNDS.buzz(t);
    sleigh(t, 3, 0.06, 1.3);
  },
  question(t) {
    sleigh(t, 3, 0.08, 1);
    [72, 76, 79, 84].forEach((n, i) => celesta(t + i * 0.07, midi(n), 0.12, 0.9));
    hit(t + 0.24, 0.12);
    brass(t + 0.24, [48, 60, 64, 67, 72], { dur: 0.6, gain: 0.06, bright: 2200 });
  },
  win(t, focus) {
    const end = playTune(t, pickTune(focus, TUNES.deck, TUNES.jingle));
    applause(end - 0.6, 2.4, 0.9);
  },
  steal(t, focus) {
    hit(t, 0.16);
    const end = playTune(t, pickTune(focus, TUNES.deckFull, TUNES.jingle), { gain: 0.15 });
    applause(t + 0.8, end - t + 1.5, 1.2);
    cheer(end - 0.4, 2, 1);
  },
  stealFail(t) {
    buzzer(t, 0.6);
    icicle(t + 0.05, 1.2);
    [79, 76, 72, 67].forEach((n, i) => celesta(t + 0.35 + i * 0.16, midi(n), 0.1, 0.6));
    groan(t + 0.1, { vowel: 'aw', dur: 1.3, gain: 0.06 });
  },
  zero(t) {
    buzzer(t, 0.32, 0.18);
    icicle(t, 0.6);
  },
  fanfare(t, focus) {
    if (focus === 'christmas') {
      const end = playTune(t, TUNES.tree, { gain: 0.15 });
      sleigh(end - 0.2, 6, 0.1, 1);
      applause(t + 1.5, end - t + 1.5, 1.2);
      cheer(end - 0.3, 2.4, 1);
    } else {
      // New Year's finale: "Auld Lang Syne", then fireworks.
      const end = playTune(t, TUNES.auld, { gain: 0.15 });
      [0, 0.45, 0.8, 1.4, 1.9].forEach((dt) => firework(end - 0.6 + dt, rand(0.7, 1)));
      applause(t + 2, end - t + 2, 1.2);
      cheer(end, 2.6, 1.1);
    }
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
    const h = getHoliday(); // Holiday Edition swaps in its own versions where it has them
    const fn = (h.active && h.sounds && HOLIDAY_SOUNDS[name]) || SOUNDS[name];
    fn(ac.currentTime + 0.01, h.focus);
  } catch (err) {
    console.warn(`Sound "${name}" could not play:`, err); // audio unavailable or blocked
  }
}
