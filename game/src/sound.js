// Tiny WebAudio synth for card and Bell sounds; no audio files and no network.
let audioCtx = null;

function ensureAudio() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function unlockAudio() {
  ensureAudio();
}

function tone(freq, duration, { type = 'sine', gain = 0.05, delay = 0, slideTo = null } = {}) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function sfx(name) {
  if (name === 'select') tone(520, 0.08, { type: 'triangle', gain: 0.035 });
  else if (name === 'deal') {
    for (let i = 0; i < 4; i += 1) tone(280 + i * 45, 0.07, { type: 'triangle', gain: 0.025, delay: i * 0.055 });
  } else if (name === 'flip') {
    tone(440, 0.1, { type: 'triangle', gain: 0.045, slideTo: 760 });
  } else if (name === 'play') {
    tone(330, 0.1, { type: 'triangle', gain: 0.05, slideTo: 520 });
    tone(660, 0.08, { type: 'sine', gain: 0.03, delay: 0.05 });
  } else if (name === 'chain') {
    tone(392, 0.1, { type: 'triangle', gain: 0.05 });
    tone(523, 0.12, { type: 'triangle', gain: 0.045, delay: 0.06 });
    tone(659, 0.14, { type: 'sine', gain: 0.04, delay: 0.12 });
  } else if (name === 'ward') {
    tone(300, 0.18, { type: 'sine', gain: 0.05, slideTo: 420 });
  } else if (name === 'mend') {
    tone(440, 0.12, { type: 'sine', gain: 0.04, slideTo: 660 });
  } else if (name === 'ring') {
    tone(880, 0.5, { type: 'sine', gain: 0.07 });
    tone(1320, 0.4, { type: 'sine', gain: 0.045, delay: 0.02 });
    tone(1760, 0.3, { type: 'sine', gain: 0.025, delay: 0.04 });
  } else if (name === 'overburn') {
    tone(160, 0.25, { type: 'sawtooth', gain: 0.06, slideTo: 70 });
  } else if (name === 'end') {
    tone(240, 0.12, { type: 'triangle', gain: 0.035, slideTo: 180 });
  } else if (name === 'win') {
    [523, 659, 784, 1047].forEach((freq, index) => tone(freq, 0.22, { type: 'triangle', gain: 0.055, delay: index * 0.09 }));
  } else if (name === 'lose') {
    [392, 330, 262, 196].forEach((freq, index) => tone(freq, 0.24, { type: 'sine', gain: 0.05, delay: index * 0.11 }));
  }
}
