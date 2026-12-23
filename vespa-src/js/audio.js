// Procedural Web Audio exhaust rev synthesizer + subtle UI ticks + safe haptics.

let audioCtx = null;
let noiseBuffer = null;
let muted = false;

export function setMuted(val) {
  muted = Boolean(val);
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.6);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

export function unlockAudio() {
  if (!muted) ensureContext();
}

export function haptic(type = 'tap') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (type === 'rev') navigator.vibrate([18, 22, 32, 18, 45]);
    else if (type === 'heavy') navigator.vibrate(24);
    else navigator.vibrate(8);
  } catch {
    // Ignore unsupported vibration failures
  }
}

export function playTick() {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(640, t);
  osc.frequency.exponentialRampToValueAtTime(220, t + 0.032);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.038, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.042);
}

function playBackfirePop(ctx, master, startTime, freq = 140, level = 0.24) {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, startTime);
  filter.Q.setValueAtTime(1.4, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(level, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.095);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(startTime);
  src.stop(startTime + 0.11);
}

export function playRev(exhaustId = 'akrapovic') {
  haptic('rev');
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.28, t);
  master.connect(ctx.destination);

  const profiles = {
    stock: {
      baseFreq: 56, peakFreq: 132, endFreq: 52, dur: 1.05,
      type1: 'triangle', type2: 'sine', detune: 3, lpFreq: 420,
      pulseRate: 14, noiseLevel: 0.04, pops: 0
    },
    akrapovic: {
      baseFreq: 48, peakFreq: 162, endFreq: 46, dur: 1.28,
      type1: 'sawtooth', type2: 'square', detune: 7, lpFreq: 680,
      pulseRate: 18, noiseLevel: 0.11, pops: 1
    },
    polini: {
      baseFreq: 68, peakFreq: 245, endFreq: 62, dur: 1.18,
      type1: 'sawtooth', type2: 'triangle', detune: 11, lpFreq: 1200,
      pulseRate: 24, noiseLevel: 0.14, pops: 2
    },
    ti: {
      baseFreq: 62, peakFreq: 278, endFreq: 58, dur: 1.38,
      type1: 'sawtooth', type2: 'sawtooth', detune: 14, lpFreq: 1650,
      pulseRate: 28, noiseLevel: 0.16, pops: 4
    }
  };

  const p = profiles[exhaustId] || profiles.akrapovic;

  // Dual engine oscillators
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = p.type1;
  osc2.type = p.type2;
  osc2.detune.setValueAtTime(p.detune, t);

  const peakT = t + p.dur * 0.36;
  const endT = t + p.dur;

  for (const osc of [osc1, osc2]) {
    osc.frequency.setValueAtTime(p.baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(p.peakFreq, peakT);
    osc.frequency.exponentialRampToValueAtTime(p.peakFreq * 0.78, peakT + 0.14);
    osc.frequency.exponentialRampToValueAtTime(p.endFreq, endT);
  }

  // Single-cylinder chug modulation
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(p.pulseRate * 0.55, t);
  lfo.frequency.linearRampToValueAtTime(p.pulseRate * 1.45, peakT);
  lfo.frequency.linearRampToValueAtTime(p.pulseRate * 0.65, endT);
  lfoGain.gain.setValueAtTime(0.32, t);

  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.001, t);
  oscGain.gain.linearRampToValueAtTime(0.55, t + 0.08);
  oscGain.gain.exponentialRampToValueAtTime(0.68, peakT);
  oscGain.gain.exponentialRampToValueAtTime(0.001, endT);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(p.lpFreq * 0.55, t);
  lp.frequency.exponentialRampToValueAtTime(p.lpFreq * 1.45, peakT);
  lp.frequency.exponentialRampToValueAtTime(p.lpFreq * 0.45, endT);
  lp.Q.setValueAtTime(2.6, t);

  // Air/exhaust rasp noise
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  noise.loop = true;
  const nFilter = ctx.createBiquadFilter();
  nFilter.type = 'bandpass';
  nFilter.frequency.setValueAtTime(p.lpFreq * 0.85, t);
  nFilter.frequency.exponentialRampToValueAtTime(p.lpFreq * 1.5, peakT);
  nFilter.Q.setValueAtTime(1.1, t);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, t);
  nGain.gain.linearRampToValueAtTime(p.noiseLevel, peakT);
  nGain.gain.exponentialRampToValueAtTime(0.001, endT);

  osc1.connect(lp);
  osc2.connect(lp);
  lp.connect(oscGain);
  lfo.connect(lfoGain);
  lfoGain.connect(oscGain.gain);
  oscGain.connect(master);

  noise.connect(nFilter);
  nFilter.connect(nGain);
  nGain.connect(master);

  osc1.start(t);
  osc2.start(t);
  lfo.start(t);
  noise.start(t);

  const stopAt = endT + 0.08;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  lfo.stop(stopAt);
  noise.stop(stopAt);

  // Decel crackle & backfire pops
  if (p.pops > 0) {
    const popStart = peakT + 0.14;
    for (let i = 0; i < p.pops; i++) {
      const when = popStart + i * (0.11 + Math.random() * 0.07);
      playBackfirePop(
        ctx,
        master,
        when,
        exhaustId === 'ti' ? 190 + Math.random() * 240 : 120 + Math.random() * 90,
        exhaustId === 'ti' ? 0.34 - i * 0.04 : 0.2
      );
    }
  }
}
