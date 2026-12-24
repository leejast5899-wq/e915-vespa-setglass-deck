// Engine sound built from single exhaust pulses: one looped buffer of firing strokes per pipe,
// played faster as the revs rise, through a fixed "body" filter. Also ticks, chimes and haptics.

let audioCtx = null;
let noiseBuffer = null;
let muted = false;
const engineBuffers = new Map();

export function setMuted(val) {
  muted = Boolean(val);
  if (muted) stopEngine(0.05);
}
export const isMuted = () => muted;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function getNoise(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 1.2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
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
  // A short metallic click, like a socket seating on a bolt
  for (const [f, a, d] of [[1850, 0.030, 0.030], [610, 0.045, 0.050]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.55, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(a, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + d + 0.01);
  }
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export function playChime(n) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const t = ctx.currentTime;
  const f = 523.25 * Math.pow(2, SCALE[n % SCALE.length] / 12);
  for (const [k, a] of [[1, 0.11], [2, 0.045], [3.01, 0.018]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f * k;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(a, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55 / k);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.6);
  }
}

// thump/body: resonances of the pulse (Hz). rasp: noise share. low: filter opening at idle and at full revs.
const PIPES = {
  stock: { thump: 72, body: 190, rasp: 0.10, decay: 34, low: [420, 1300], drive: 1.2, gain: 0.62, pops: 0 },
  akrapovic: { thump: 58, body: 148, rasp: 0.22, decay: 26, low: [620, 2300], drive: 2.0, gain: 0.78, pops: 1 },
  polini: { thump: 84, body: 262, rasp: 0.34, decay: 38, low: [900, 3600], drive: 2.6, gain: 0.66, pops: 2 },
  ti: { thump: 70, body: 226, rasp: 0.42, decay: 32, low: [1000, 4600], drive: 3.0, gain: 0.70, pops: 5 }
};
const IDLE_HZ = 13; // firing strokes per second at playbackRate 1

function engineBuffer(ctx, id) {
  const key = `${id}@${ctx.sampleRate}`;
  if (engineBuffers.has(key)) return engineBuffers.get(key);
  const p = PIPES[id] || PIPES.akrapovic;
  const sr = ctx.sampleRate;
  const period = Math.round(sr / IDLE_HZ);
  const strokes = 12;
  const N = period * strokes;
  const buf = ctx.createBuffer(1, N, sr);
  const d = buf.getChannelData(0);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let s = 0; s < strokes; s++) {
    // No two strokes of a real single are alike
    const at = s * period + Math.round((rnd() - 0.5) * period * 0.035);
    const amp = 0.82 + rnd() * 0.18;
    const len = Math.round(period * 1.7);
    let lp = 0;
    for (let n = 0; n < len; n++) {
      const t = n / sr;
      const env = Math.exp(-t * p.decay) * Math.min(1, n / (sr * 0.0012));
      lp += ((rnd() * 2 - 1) - lp) * 0.45;
      const v = Math.sin(TAU * p.thump * t * (1 + 0.5 * Math.exp(-t * 60))) * 0.72 +
        Math.sin(TAU * p.body * t) * 0.34 * Math.exp(-t * 22) +
        lp * p.rasp * 2.4 * Math.exp(-t * 46);
      const i = (((at + n) % N) + N) % N;
      d[i] += v * env * amp;
    }
  }
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(d[i]));
  for (let i = 0; i < N; i++) d[i] *= 0.9 / peak;
  engineBuffers.set(key, buf);
  return buf;
}
const TAU = Math.PI * 2;

function driveCurve(k) {
  const c = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = (i / 511.5) - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); }
  return c;
}

function engineVoice(ctx, id, dest) {
  const p = PIPES[id] || PIPES.akrapovic;
  const src = ctx.createBufferSource();
  src.buffer = engineBuffer(ctx, id);
  src.loop = true;
  const shaper = ctx.createWaveShaper();
  shaper.curve = driveCurve(p.drive);
  const body = ctx.createBiquadFilter();
  body.type = 'peaking';
  body.frequency.value = p.body * 1.4;
  body.Q.value = 1.1;
  body.gain.value = 5;
  // Phone speakers have no bass: this band is what carries the engine there.
  const bite = ctx.createBiquadFilter();
  bite.type = 'peaking';
  bite.frequency.value = 880;
  bite.Q.value = 0.7;
  bite.gain.value = 8;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 38;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = p.low[0];
  lp.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(shaper).connect(body).connect(bite).connect(hp).connect(lp).connect(gain).connect(dest);
  return { p, src, lp, gain };
}

function backfire(ctx, dest, when, level) {
  const s = ctx.createBufferSource();
  s.buffer = getNoise(ctx);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 180 + Math.random() * 420;
  f.Q.value = 0.9;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(level, when + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07 + Math.random() * 0.05);
  s.connect(f).connect(g).connect(dest);
  s.start(when, Math.random() * 0.8, 0.14);
}

// Schedules one blip of the throttle. Works on any BaseAudioContext, so it can be rendered offline too.
export function scheduleRev(ctx, dest, id, t) {
  const v = engineVoice(ctx, id, dest);
  const { p } = v;
  const r = v.src.playbackRate;
  const peak = t + 0.42;
  const end = t + 1.75;
  r.setValueAtTime(1.0, t);
  r.exponentialRampToValueAtTime(4.6, peak);
  r.linearRampToValueAtTime(4.9, peak + 0.10);
  r.exponentialRampToValueAtTime(1.15, end - 0.25);
  v.lp.frequency.setValueAtTime(p.low[0], t);
  v.lp.frequency.exponentialRampToValueAtTime(p.low[1], peak);
  v.lp.frequency.exponentialRampToValueAtTime(p.low[0], end - 0.2);
  v.gain.gain.setValueAtTime(0.0001, t);
  v.gain.gain.linearRampToValueAtTime(0.42 * p.gain, t + 0.05);
  v.gain.gain.linearRampToValueAtTime(0.62 * p.gain, peak);
  v.gain.gain.linearRampToValueAtTime(0.34 * p.gain, end - 0.35);
  v.gain.gain.linearRampToValueAtTime(0.0001, end);
  v.src.start(t);
  v.src.stop(end + 0.05);
  for (let i = 0; i < p.pops; i++) backfire(ctx, dest, peak + 0.22 + i * (0.09 + Math.random() * 0.07), 0.42 - i * 0.05);
  return end;
}

export function playRev(id = 'akrapovic') {
  haptic('rev');
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  scheduleRev(ctx, ctx.destination, id, ctx.currentTime + 0.01);
}

/* Continuous engine for the test ride */
let engine = null;
export function startEngine(id) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  stopEngine(0.05);
  const v = engineVoice(ctx, id, ctx.destination);
  const wind = ctx.createBufferSource();
  wind.buffer = getNoise(ctx);
  wind.loop = true;
  const wf = ctx.createBiquadFilter();
  wf.type = 'bandpass';
  wf.frequency.value = 500;
  wf.Q.value = 0.5;
  const wg = ctx.createGain();
  wg.gain.value = 0;
  wind.connect(wf).connect(wg).connect(ctx.destination);
  v.src.start();
  wind.start();
  v.gain.gain.setTargetAtTime(0.26 * v.p.gain, ctx.currentTime, 0.12);
  engine = { ctx, v, wind, wf, wg };
}
export function setEngine(rpm, throttle, speedShare) {
  if (!engine) return;
  const { ctx, v, wf, wg } = engine;
  const t = ctx.currentTime;
  v.src.playbackRate.setTargetAtTime(0.75 + rpm * 4.1, t, 0.05);
  v.lp.frequency.setTargetAtTime(v.p.low[0] + (v.p.low[1] - v.p.low[0]) * (rpm * 0.55 + throttle * 0.35), t, 0.07);
  v.gain.gain.setTargetAtTime((0.24 + throttle * 0.16 + rpm * 0.08) * v.p.gain, t, 0.08);
  wf.frequency.setTargetAtTime(380 + speedShare * 900, t, 0.2);
  wg.gain.setTargetAtTime(speedShare * speedShare * 0.10, t, 0.2);
}
export function stopEngine(fade = 0.35) {
  if (!engine) return;
  const { ctx, v, wind, wg } = engine;
  engine = null;
  const t = ctx.currentTime;
  v.gain.gain.setTargetAtTime(0, t, fade / 3);
  wg.gain.setTargetAtTime(0, t, fade / 3);
  v.src.stop(t + fade + 0.1);
  wind.stop(t + fade + 0.1);
}
