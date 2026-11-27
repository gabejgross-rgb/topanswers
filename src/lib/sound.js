// Tiny synthesized sound effects (no audio files needed).
let ctx;
let muted = false;

export const setMuted = (m) => { muted = m; };
export const isMuted = () => muted;

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ freq, type = 'sine', start = 0, dur = 0.2, gain = 0.25, slideTo }) {
  const ac = audio();
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const SOUNDS = {
  reveal: () => {
    tone({ freq: 784, dur: 0.18, type: 'triangle' });
    tone({ freq: 1175, start: 0.12, dur: 0.4, type: 'triangle' });
  },
  strike: () => {
    tone({ freq: 140, type: 'sawtooth', dur: 0.7, gain: 0.3 });
    tone({ freq: 147, type: 'square', dur: 0.7, gain: 0.12 });
  },
  buzz: () => tone({ freq: 520, type: 'square', dur: 0.25, gain: 0.15, slideTo: 620 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, start: i * 0.12, dur: 0.35, type: 'triangle', gain: 0.22 })),
  tick: () => tone({ freq: 1400, dur: 0.05, gain: 0.08 }),
  timeup: () => tone({ freq: 300, type: 'sawtooth', dur: 0.9, gain: 0.25, slideTo: 180 }),
};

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
  if (muted || !SOUNDS[name]) return;
  try { SOUNDS[name](); } catch { /* audio unavailable */ }
}
