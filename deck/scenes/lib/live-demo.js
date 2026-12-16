// Interactive Live Demo Controller for 《街頭與片場》 (Vespa Pride 3D × SetGlass)
// Single-file offline compatible:
//  - Scene-matched HUD panels (Vespa Neon Garage vs SetGlass Apple VisionOS Frosted Glass)
//  - Smooth 3D Orbit Drag + Wheel Zoom without conflicting with slide click-to-advance
//  - Procedural Web Audio Studio Foley (Vespa engine rev, clapperboard clap, CNC click, paint mist, glass check, LUT switch)
//  - Offline ISO/IEC 18004 QR Code SVG Generator for Finale live play cards

export const LIVE_SCENES = new Set(['vespashape', 'vespacustom', 'vespastage', 'setcall', 'setgear']);

export const VARIANT_META = [
  { id: 'sprint', label: 'Sprint 150', sub: '六角 LED 頭燈・運動窄車身' },
  { id: 'primavera', label: 'Primavera', sub: '經典圓燈・義式流線美學' },
  { id: 'gts', label: 'GTS 300', sub: '寬體鋼骨・高剛性巡航車架' },
  { id: '946', label: 'Vespa 946', sub: '懸浮單座・極簡雕塑旗艦' },
  { id: 'px', label: 'PX 150', sub: '老鐵殼手排・側掛備胎經典' },
];

export const PAINT_META = [
  { id: 'rainbow', label: '經典彩虹', hex: '#5b4ee6', price: 18000 },
  { id: 'sunset', label: '日落粉橘', hex: '#d85b6a', price: 16500 },
  { id: 'neon', label: '霓虹粉紫', hex: '#4962c8', price: 17000 },
  { id: 'pastel', label: '糖果粉藍', hex: '#88b4d8', price: 15500 },
  { id: 'chameleon', label: '極光變色龍', hex: '#2da89c', price: 22000 },
  { id: 'mint', label: '義式薄荷', hex: '#4ea889', price: 14000 },
];

export const CALIPER_META = [
  { id: 'red', label: 'Brembo 紅', hex: '#d91f26', price: 14500 },
  { id: 'gold', label: 'Brembo 金', hex: '#f0b828', price: 15800 },
  { id: 'ti', label: 'CNC 彩鈦', hex: '#6aa4ff', price: 16900 },
];

export const SHOCK_META = [
  { id: 'ohlins', label: 'Öhlins 金瓶', hex: '#f0b828', price: 21000 },
  { id: 'black', label: '黑化競技', hex: '#383d4a', price: 16800 },
  { id: 'red', label: '陽極酒紅', hex: '#c83446', price: 18200 },
];

export const EXHAUST_META = [
  { id: 'titanium', label: '手工燒鈦管', price: 15000 },
  { id: 'carbon', label: '蠍子碳纖管', price: 17500 },
];

export const STAGE_META = [
  { id: 'ximen', label: '西門紅樓夜', sub: '紅磚八角樓 × 潮濕街頭霓虹' },
  { id: 'cityhall', label: '彩虹斑馬線', sub: '台北市政府地標 × 濕地倒影' },
  { id: 'sunset', label: '粉紫海濱', sub: '黃金時刻暮色 × 暖橘側光' },
  { id: 'studio', label: '潮流白棚', sub: '高對比柔光棚 × 材質純粹鑑賞' },
];

export const SHOTS_INIT = [
  { id: 'S1-01', label: '拱廊雨景全景', lens: 'FE 35mm', time: '09:00', status: 'DONE' },
  { id: 'S1-02', label: '雨中對峙中景', lens: 'FE 50mm', time: '11:20', status: 'DONE' },
  { id: 'S1-03', label: '走廊眼神特寫', lens: 'FE 50mm', time: '13:30', status: 'LIVE' },
  { id: 'S1-04', label: '夜雨石階過肩', lens: 'FE 35mm', time: '18:00', status: 'NEXT' },
];

export const GEAR_INIT = [
  { id: 'aputure', group: 'ccu', label: 'Aputure 300d II', checked: true },
  { id: 'dome', group: 'ccu', label: 'Light Dome II', checked: true },
  { id: 'mkh416', group: 'ccu', label: 'Sennheiser MKH416', checked: true },
  { id: 'zoomf6', group: 'ccu', label: 'Zoom F6 錄音機', checked: false },
  { id: 'zve1', group: 'self', label: 'Sony ZV-E1 籠機', checked: true },
  { id: 'lenses', group: 'self', label: 'FE 35 / 50mm 鏡', checked: true },
  { id: 'bat12', group: 'self', label: 'NP-FZ100 #1–#2', checked: true },
  { id: 'bat34', group: 'self', label: 'NP-FZ100 #3–#4', checked: false },
];

export const LUT_META = [
  { id: 'dusk', label: 'Warm Dusk', temp: '5200K 暖金黃昏', k: 0.0, tint: '#f5a14e' },
  { id: 'rain', label: 'Rainy Night', temp: '3800K 冷藍雨夜', k: 1.0, tint: '#5cd8ee' },
  { id: 'day', label: 'JP Daylight', temp: '5600K 柔霧自然', k: 0.45, tint: '#8ed6c6' },
];

// Shared reactive state read by Acts 2–6 every frame
export const LIVE = {
  vespashape: { manual: false, variant: 'sprint', paint: 'kraft', spin: true },
  vespacustom: {
    manual: false,
    paint: 'rainbow',
    caliper: 'red',
    shock: 'ohlins',
    exhaust: 'titanium',
    camFocus: 'auto',
  },
  vespastage: {
    manual: false,
    stage: 'ximen',
    variant: '946',
    paint: 'chameleon',
    caliper: 'red',
    shock: 'ohlins',
    exhaust: 'titanium',
    revUntil: 0,
    specDirty: true,
  },
  setcall: {
    manual: false,
    shots: SHOTS_INIT.map((x) => ({ ...x })),
    clapUntil: 0,
    panelDirty: true,
  },
  setgear: {
    manual: false,
    gear: GEAR_INIT.map((x) => ({ ...x })),
    lut: 'dusk',
    panelDirty: true,
  },
};

export function calcVespaBudget(st = LIVE.vespastage) {
  const p = PAINT_META.find((x) => x.id === st.paint) || PAINT_META[4];
  const c = CALIPER_META.find((x) => x.id === st.caliper) || CALIPER_META[0];
  const s = SHOCK_META.find((x) => x.id === st.shock) || SHOCK_META[0];
  const e = EXHAUST_META.find((x) => x.id === st.exhaust) || EXHAUST_META[0];
  return {
    items: [
      [`${p.label}烤漆塗裝`, p.price],
      [`${c.label}對四卡鉗`, c.price],
      [`${s.label}後避震器`, s.price],
      [e.label, e.price],
    ],
    total: p.price + c.price + s.price + e.price,
  };
}

export function calcShotProgress(shots = LIVE.setcall.shots) {
  const score = shots.reduce((a, s) => a + (s.status === 'DONE' ? 1 : s.status === 'LIVE' ? 0.5 : 0), 0);
  return Math.round((score / Math.max(1, shots.length)) * 100);
}

// ---------------------------------------------------------------- Shared Smooth 3D Orbit State
export const ORBIT = {
  enabled: false,
  yaw: 0,
  pitch: 0,
  zoom: 1,
  tyaw: 0,
  tpitch: 0,
  tzoom: 1,
  dragging: false,
  reset() {
    this.tyaw = 0;
    this.tpitch = 0;
    this.tzoom = 1;
  },
  step() {
    const k = 0.14;
    this.yaw += (this.tyaw - this.yaw) * k;
    this.pitch += (this.tpitch - this.pitch) * k;
    this.zoom += (this.tzoom - this.zoom) * k;
  },
};

// ---------------------------------------------------------------- Offline Procedural Web Audio Studio Foley
let _actx = null;
function getAudioCtx(requireRunning = false) {
  if (typeof window === 'undefined') return null;
  const deck = window.__deck;
  if (deck && (deck.muted || deck.audio?.quiet)) return null;
  const shared = deck?.audio?.ctx;
  if (shared && typeof shared.createOscillator === 'function') {
    if (shared.state === 'running') return shared;
    if (requireRunning) return null;
    shared.resume().catch(() => {});
    return shared;
  }
  if (requireRunning) {
    return _actx && _actx.state === 'running' ? _actx : null;
  }
  if (!_actx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    _actx = new C({ latencyHint: 'interactive' });
  }
  if (_actx.state === 'suspended') _actx.resume().catch(() => {});
  return _actx;
}

function makeNoiseBuf(ctx, dur) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function playCueFoley(kind, gainScale = 0.68) {
  playFoley(kind, gainScale, true);
}

export function playFoley(kind, gainScale = 1.0, requireRunning = false) {
  try {
    const ctx = getAudioCtx(requireRunning);
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.52 * gainScale;
    master.connect(ctx.destination);

    if (kind === 'rev') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      const f = osc1.frequency;
      const f2 = osc2.frequency;
      f.setValueAtTime(52, now);
      f.exponentialRampToValueAtTime(168, now + 0.36);
      f.exponentialRampToValueAtTime(192, now + 0.56);
      f.exponentialRampToValueAtTime(84, now + 1.02);
      f.exponentialRampToValueAtTime(54, now + 1.35);
      f2.setValueAtTime(104, now);
      f2.exponentialRampToValueAtTime(336, now + 0.36);
      f2.exponentialRampToValueAtTime(384, now + 0.56);
      f2.exponentialRampToValueAtTime(168, now + 1.02);
      f2.exponentialRampToValueAtTime(108, now + 1.35);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(820, now + 0.48);
      bp.frequency.exponentialRampToValueAtTime(280, now + 1.3);
      bp.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.55, now + 0.08);
      g.gain.setValueAtTime(0.62, now + 0.52);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.38);

      const n = ctx.createBufferSource();
      n.buffer = makeNoiseBuf(ctx, 1.4);
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(420, now);
      nf.frequency.exponentialRampToValueAtTime(1250, now + 0.45);
      nf.frequency.exponentialRampToValueAtTime(360, now + 1.3);
      nf.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.25);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

      osc1.connect(bp); osc2.connect(bp); bp.connect(g); g.connect(master);
      n.connect(nf); nf.connect(ng); ng.connect(master);
      osc1.start(now); osc2.start(now); n.start(now);
      osc1.stop(now + 1.42); osc2.stop(now + 1.42); n.stop(now + 1.42);
    } else if (kind === 'clap') {
      const n = ctx.createBufferSource();
      n.buffer = makeNoiseBuf(ctx, 0.16);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass'; hp.frequency.value = 1850; hp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.95, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(410, now);
      body.frequency.exponentialRampToValueAtTime(140, now + 0.055);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.55, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      n.connect(hp); hp.connect(g); g.connect(master);
      body.connect(bg); bg.connect(master);
      n.start(now); body.start(now);
      n.stop(now + 0.16); body.stop(now + 0.08);
    } else if (kind === 'mech') {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(920, now);
      o.frequency.exponentialRampToValueAtTime(220, now + 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.06);
    } else if (kind === 'paint') {
      const n = ctx.createBufferSource();
      n.buffer = makeNoiseBuf(ctx, 0.18);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 2600;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(660, now + 0.02);
      chime.frequency.exponentialRampToValueAtTime(990, now + 0.14);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.14, now + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      n.connect(hp); hp.connect(ng); ng.connect(master);
      chime.connect(cg); cg.connect(master);
      n.start(now); chime.start(now + 0.02);
      n.stop(now + 0.18); chime.stop(now + 0.22);
    } else if (kind === 'check' || kind === 'uncheck') {
      const f1 = kind === 'check' ? 587 : 520;
      const f2 = kind === 'check' ? 880 : 390;
      [0, 0.045].forEach((dt, idx) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = idx === 0 ? f1 : f2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.24, now + dt);
        g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.09);
        o.connect(g); g.connect(master);
        o.start(now + dt); o.stop(now + dt + 0.1);
      });
    } else if (kind === 'lut') {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(1400, now);
      o.frequency.exponentialRampToValueAtTime(340, now + 0.028);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.05);
    }
  } catch { /* ignore audio errors */ }
}

// ---------------------------------------------------------------- Offline Zero-Dep ISO/IEC 18004 QR Encoder (ECC Level M, Byte Mode, v1–v8)
const QR_VER = [
  null,
  { size: 21, total: 26, data: 16, ecPerBlock: 10, blocks: [[1, 16]], align: [] },
  { size: 25, total: 44, data: 28, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  { size: 29, total: 70, data: 44, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  { size: 33, total: 100, data: 64, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  { size: 37, total: 134, data: 86, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  { size: 41, total: 172, data: 108, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  { size: 45, total: 196, data: 124, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  { size: 49, total: 242, data: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function rsGenPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      if (poly[j]) next[j + 1] ^= GF_EXP[GF_LOG[poly[j]] + GF_LOG[root]];
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGenPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (!factor) continue;
    const lf = GF_LOG[factor];
    for (let j = 0; j < gen.length; j++) {
      if (gen[j]) res[i + j] ^= GF_EXP[GF_LOG[gen[j]] + lf];
    }
  }
  return res.slice(data.length);
}

function bchFormat(ecBits, mask) {
  const data = (ecBits << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersion(ver) {
  let rem = ver << 12;
  for (let i = 17; i >= 12; i--) if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
  return (ver << 12) | rem;
}

export function encodeQR(text) {
  const bytes = new TextEncoder().encode(text);
  let ver = 1;
  while (ver <= 8 && bytes.length + 2 > QR_VER[ver].data) ver++;
  if (ver > 8) ver = 8;
  const spec = QR_VER[ver];
  const bits = [];
  const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(0b0100, 4);
  push(bytes.length, 8);
  for (const b of bytes) push(b, 8);
  const capBits = spec.data * 8;
  for (let i = 0; i < 4 && bits.length < capBits; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    cw.push(v);
  }
  const pads = [0xec, 0x11];
  for (let p = 0; cw.length < spec.data; p++) cw.push(pads[p & 1]);

  const dataBlocks = [], ecBlocks = [];
  let off = 0;
  for (const [count, len] of spec.blocks) {
    for (let b = 0; b < count; b++) {
      const blk = cw.slice(off, off + len);
      off += len;
      dataBlocks.push(blk);
      ecBlocks.push(Array.from(rsRemainder(blk, spec.ecPerBlock)));
    }
  }
  const finalBytes = [];
  const maxD = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxD; i++) for (const b of dataBlocks) if (i < b.length) finalBytes.push(b[i]);
  for (let i = 0; i < spec.ecPerBlock; i++) for (const b of ecBlocks) finalBytes.push(b[i]);

  const N = spec.size;
  const grid = Array.from({ length: N }, () => new Int8Array(N));
  const fixed = Array.from({ length: N }, () => new Uint8Array(N));
  const setFix = (r, c, dark) => { if (r >= 0 && r < N && c >= 0 && c < N) { grid[r][c] = dark ? 1 : -1; fixed[r][c] = 1; } };

  const finder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
      const r = r0 + dr, c = c0 + dc;
      if (r < 0 || r >= N || c < 0 || c >= N) continue;
      const inB = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const dark = inB && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      setFix(r, c, dark);
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);

  for (let i = 8; i < N - 8; i++) { setFix(6, i, i % 2 === 0); setFix(i, 6, i % 2 === 0); }
  for (const r of spec.align) for (const c of spec.align) {
    if (fixed[r][c]) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setFix(r + dr, c + dc, dark);
    }
  }
  setFix(4 * ver + 9, 8, true);

  for (let i = 0; i < 9; i++) { if (!fixed[8][i]) fixed[8][i] = 1; if (!fixed[i][8]) fixed[i][8] = 1; }
  for (let i = 0; i < 8; i++) { fixed[8][N - 1 - i] = 1; fixed[N - 1 - i][8] = 1; }
  if (ver >= 7) {
    const vb = bchVersion(ver);
    for (let i = 0; i < 18; i++) {
      const bit = (vb >> i) & 1;
      const r = Math.floor(i / 3), c = N - 11 + (i % 3);
      setFix(r, c, !!bit); setFix(c, r, !!bit);
    }
  }

  const MASK = 0;
  let bi = 0;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const up = ((right + 1) & 2) === 0;
    for (let step = 0; step < N; step++) {
      const r = up ? N - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (fixed[r][c]) continue;
        const byteIdx = bi >> 3, bitIdx = 7 - (bi & 7);
        const bit = byteIdx < finalBytes.length ? ((finalBytes[byteIdx] >> bitIdx) & 1) : 0;
        const m = ((r + c) % 2 === 0) ? 1 : 0;
        grid[r][c] = (bit ^ m) ? 1 : -1;
        bi++;
      }
    }
  }

  const fmt = bchFormat(0b00, MASK);
  for (let i = 0; i < 15; i++) {
    const dark = !!((fmt >> i) & 1);
    if (i < 6) setFix(i, 8, dark);
    else if (i < 8) setFix(i + 1, 8, dark);
    else setFix(N - 15 + i, 8, dark);
    if (i < 8) setFix(8, N - 1 - i, dark);
    else if (i < 9) setFix(8, 15 - i, dark);
    else setFix(8, 14 - i, dark);
  }
  return { size: N, grid };
}

export function qrSvg(url, { fg = '#000000', bg = '#ffffff', pad = 4 } = {}) {
  const { size, grid } = encodeQR(url);
  const full = size + pad * 2;
  let d = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 1) d += `M${c + pad},${r + pad}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges"><rect width="${full}" height="${full}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}

// ---------------------------------------------------------------- Theme-Matched Interactive Dock + Orbit Drag + Finale QR Cards
const CSS = `
.ld-wrap{--u:calc(var(--s,1)*1px);position:absolute;right:calc(38*var(--u));top:50%;transform:translateY(-50%);z-index:26;width:calc(346*var(--u));min-width:252px;max-width:36vw;color:#f4f6fb;font:500 max(12px,calc(14.5*var(--u)))/1.35 "NotoSansTC",system-ui,sans-serif;transition:opacity .32s ease,transform .35s cubic-bezier(.2,.75,.2,1);pointer-events:auto;user-select:none}
#ui .ld-wrap.off{opacity:0;pointer-events:none;visibility:hidden;transform:translateY(-50%) translateX(calc(24*var(--u)))}
.ld-wrap.collapsed{width:auto;min-width:0}
.ld-card{border-radius:calc(20*var(--u));padding:calc(16*var(--u)) calc(16*var(--u)) calc(14*var(--u));backdrop-filter:blur(22px) saturate(165%);-webkit-backdrop-filter:blur(22px) saturate(165%);box-shadow:0 calc(18*var(--u)) calc(44*var(--u)) rgba(0,0,0,.46);transition:background .3s,border-color .3s}
.ld-wrap.theme-vespa .ld-card{background:linear-gradient(160deg,rgba(20,16,32,.84),rgba(11,11,18,.88));border:1px solid rgba(176,124,255,.36);box-shadow:0 calc(18*var(--u)) calc(48*var(--u)) rgba(0,0,0,.55),inset 0 1px 0 rgba(255,214,160,.18)}
.ld-wrap.theme-setglass .ld-card{background:linear-gradient(155deg,rgba(32,46,66,.74),rgba(16,24,38,.82));border:1px solid rgba(210,236,255,.36);box-shadow:0 calc(18*var(--u)) calc(48*var(--u)) rgba(4,12,24,.5),inset 0 1px 0 rgba(255,255,255,.34)}
.ld-head{display:flex;align-items:center;justify-content:space-between;gap:calc(10*var(--u));margin-bottom:calc(12*var(--u))}
.ld-badge{display:inline-flex;align-items:center;gap:calc(7*var(--u));font:700 max(10px,calc(11.5*var(--u)))/1 "JetBrainsMono",monospace;letter-spacing:.14em;text-transform:uppercase;padding:calc(5*var(--u)) calc(10*var(--u));border-radius:999px}
.theme-vespa .ld-badge{background:rgba(158,98,255,.22);color:#e4cbff;border:1px solid rgba(176,124,255,.42)}
.theme-setglass .ld-badge{background:rgba(92,216,238,.18);color:#b8f0ff;border:1px solid rgba(150,232,255,.4)}
.ld-dot{width:calc(7*var(--u));height:calc(7*var(--u));border-radius:50%;background:#3df28e;box-shadow:0 0 8px #3df28e}
.ld-hbtns{display:flex;gap:calc(6*var(--u))}
.ld-iconbtn{all:unset;cursor:pointer;padding:calc(5*var(--u)) calc(9*var(--u));border-radius:999px;font-size:max(11px,calc(12*var(--u)));color:rgba(240,244,252,.78);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);transition:background .18s,color .18s}
.ld-iconbtn:hover{background:rgba(255,255,255,.18);color:#fff}
.ld-sec{margin-top:calc(10*var(--u))}
.ld-sec:first-of-type{margin-top:0}
.ld-lbl{display:flex;justify-content:space-between;align-items:center;font-size:max(10px,calc(11.5*var(--u)));letter-spacing:.12em;color:rgba(220,228,242,.66);margin-bottom:calc(6*var(--u))}
.ld-lbl strong{color:#ffd696;font-family:"JetBrainsMono",monospace;font-weight:700}
.ld-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(6*var(--u))}
.ld-grid.c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.ld-grid.c1{grid-template-columns:1fr}
.ld-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:calc(6*var(--u));padding:calc(8*var(--u)) calc(9*var(--u));border-radius:calc(11*var(--u));background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#eef2fa;font-size:max(11px,calc(13*var(--u)));text-align:center;transition:transform .12s,background .18s,border-color .18s,box-shadow .18s}
.ld-btn:hover{background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.28)}
.ld-btn:active{transform:scale(.96)}
.theme-vespa .ld-btn.on{background:linear-gradient(135deg,rgba(158,98,255,.36),rgba(240,84,158,.24));border-color:#d8a8ff;color:#fff;box-shadow:0 0 calc(14*var(--u)) rgba(158,98,255,.35)}
.theme-setglass .ld-btn.on{background:rgba(92,216,238,.26);border-color:#98ecff;color:#fff;box-shadow:0 0 calc(14*var(--u)) rgba(92,216,238,.28)}
.ld-btn.cta{font-weight:700;padding:calc(10*var(--u)) calc(12*var(--u))}
.theme-vespa .ld-btn.cta{background:linear-gradient(135deg,#e25b3d,#c63c7c);border-color:rgba(255,214,160,.6);color:#fff}
.theme-vespa .ld-btn.cta:hover{filter:brightness(1.12)}
.theme-setglass .ld-btn.cta{background:linear-gradient(135deg,rgba(78,186,226,.45),rgba(61,242,142,.3));border-color:rgba(170,245,255,.65);color:#fff}
.ld-swatches{display:grid;grid-template-columns:repeat(6,1fr);gap:calc(6*var(--u))}
.ld-sw{all:unset;cursor:pointer;aspect-ratio:1;border-radius:50%;border:2px solid rgba(255,255,255,.28);box-shadow:inset 0 2px 6px rgba(255,255,255,.38),0 2px 8px rgba(0,0,0,.35);transition:transform .16s,border-color .16s,box-shadow .16s}
.ld-sw:hover{transform:scale(1.1)}
.ld-sw.on{border-color:#fff;transform:scale(1.14);box-shadow:0 0 0 2px rgba(216,168,255,.75),inset 0 2px 6px rgba(255,255,255,.5)}
.ld-row{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:calc(8*var(--u));padding:calc(7.5*var(--u)) calc(10*var(--u));border-radius:calc(11*var(--u));background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.11);transition:background .16s,border-color .16s}
.ld-row:hover{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.26)}
.ld-row .l{display:flex;align-items:center;gap:calc(8*var(--u));min-width:0}
.ld-row .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:max(11px,calc(12.8*var(--u)))}
.ld-pill{flex:none;font:700 max(9.5px,calc(10.5*var(--u)))/1 "JetBrainsMono",monospace;padding:calc(4*var(--u)) calc(7*var(--u));border-radius:999px}
.ld-pill.DONE{background:rgba(61,242,142,.2);color:#5ef6a2;border:1px solid rgba(61,242,142,.5)}
.ld-pill.LIVE{background:rgba(92,216,238,.24);color:#8ceeff;border:1px solid rgba(92,216,238,.55)}
.ld-pill.NEXT{background:rgba(255,255,255,.08);color:#a6b2c6;border:1px solid rgba(255,255,255,.18)}
.ld-chk{width:calc(16*var(--u));height:calc(16*var(--u));border-radius:calc(5*var(--u));border:1.5px solid rgba(255,255,255,.35);display:grid;place-items:center;font-size:max(10px,calc(11*var(--u)));flex:none;color:#0a1510}
.ld-chk.on{background:#3df28e;border-color:#72ffae}
.ld-stat{margin-top:calc(10*var(--u));padding:calc(8*var(--u)) calc(10*var(--u));border-radius:calc(10*var(--u));background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.09);display:flex;justify-content:space-between;align-items:center;font-size:max(11px,calc(12.5*var(--u)))}
.ld-stat b{font-family:"JetBrainsMono",monospace;color:#82e8ff;font-size:max(12px,calc(14.5*var(--u)))}
.ld-foot{margin-top:calc(10*var(--u));display:flex;justify-content:space-between;align-items:center;font-size:max(10px,calc(11*var(--u)));color:rgba(218,226,240,.58)}
.ld-pill-fab{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:calc(8*var(--u));padding:calc(10*var(--u)) calc(14*var(--u));border-radius:999px;background:rgba(16,20,34,.84);border:1px solid rgba(210,230,255,.36);color:#f4f7ff;font-weight:600;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 8px 28px rgba(0,0,0,.45)}
.ld-qr-dock{--u:calc(var(--s,1)*1px);position:absolute;right:calc(48*var(--u));bottom:calc(116*var(--u));z-index:26;display:flex;align-items:flex-end;gap:calc(16*var(--u));pointer-events:auto;transition:opacity .4s ease,transform .4s ease}
#ui .ld-qr-dock.off{opacity:0;pointer-events:none;visibility:hidden;transform:translateY(calc(16*var(--u)))}
.ld-qr-card{display:flex;align-items:center;gap:calc(14*var(--u));padding:calc(13*var(--u)) calc(18*var(--u)) calc(13*var(--u)) calc(13*var(--u));border-radius:calc(20*var(--u));background:linear-gradient(155deg,rgba(20,24,38,.92),rgba(10,12,20,.96));border:1.5px solid rgba(244,196,120,.52);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);box-shadow:0 calc(18*var(--u)) calc(44*var(--u)) rgba(0,0,0,.62);color:#f5f0e6;text-decoration:none;cursor:pointer;transition:transform .18s,border-color .18s,box-shadow .18s}
.ld-qr-card:hover{transform:translateY(-3px) scale(1.02);border-color:#ffe0a3;box-shadow:0 calc(22*var(--u)) calc(52*var(--u)) rgba(0,0,0,.72)}
.ld-qr-box{width:calc(144*var(--u));height:calc(144*var(--u));min-width:102px;min-height:102px;border-radius:calc(14*var(--u));overflow:hidden;background:#fff;padding:calc(6*var(--u));box-sizing:border-box;flex:none;box-shadow:0 4px 16px rgba(0,0,0,.35)}
.ld-qr-box svg{width:100%;height:100%;display:block}
.ld-qr-meta{display:flex;flex-direction:column;gap:calc(6*var(--u));white-space:nowrap}
.ld-qr-meta em{font-style:normal;font:700 max(10.5px,calc(12*var(--u)))/1 "JetBrainsMono",monospace;letter-spacing:.10em;color:#f7c273;white-space:nowrap}
.ld-qr-meta b{font:800 max(13.5px,calc(18*var(--u)))/1.2 "NotoSerifTC",serif;color:#fff;white-space:nowrap}
.ld-qr-meta small{font-size:max(11px,calc(12*var(--u)));color:rgba(238,234,224,.84);white-space:nowrap}
.ld-qr-modal{--u:calc(var(--s,1)*1px);position:absolute;inset:0;z-index:48;background:rgba(5,7,14,.92);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);display:grid;place-items:center;pointer-events:auto}
.ld-qr-modal-inner{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(48*var(--u));padding:calc(44*var(--u));border-radius:calc(32*var(--u));background:rgba(14,18,32,.96);border:1.5px solid rgba(244,184,106,.55);box-shadow:0 28px 90px rgba(0,0,0,.75);max-width:92vw}
.ld-qr-big{display:flex;flex-direction:column;align-items:center;gap:calc(16*var(--u));text-align:center;color:#f7f2e8}
.ld-qr-big .pic{width:calc(400*var(--u));height:calc(400*var(--u));min-width:240px;min-height:240px;border-radius:calc(22*var(--u));background:#fff;padding:calc(14*var(--u));box-sizing:border-box;box-shadow:0 12px 36px rgba(0,0,0,.45)}
.ld-qr-big .pic svg{width:100%;height:100%;display:block}
.ld-qr-big b{font:800 max(18px,calc(30*var(--u)))/1.2 "NotoSerifTC",serif;color:#fff}
.ld-qr-big span{font-size:max(12px,calc(15*var(--u)));color:rgba(232,238,250,.85);word-break:break-all;max-width:38ch}
.ld-qr-close{position:absolute;top:calc(32*var(--u));right:calc(36*var(--u));all:unset;cursor:pointer;padding:calc(12*var(--u)) calc(22*var(--u));border-radius:999px;background:rgba(255,255,255,.16);border:1.5px solid rgba(255,255,255,.42);color:#fff;font-weight:700;font-size:max(14px,calc(18*var(--u)))}
.ld-gear-grid .ld-row{padding:calc(6*var(--u)) calc(8*var(--u))}
body.idle .ld-wrap{cursor:default}
body.touch .ld-wrap{right:max(12px,env(safe-area-inset-right));width:min(308px,54vw);min-width:264px;max-width:min(320px,86vw);max-height:calc(100% - 76px);display:flex;flex-direction:column}
body.touch .ld-wrap.collapsed{width:auto;min-width:0;max-height:none}
body.touch .ld-card{max-height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;backdrop-filter:none;-webkit-backdrop-filter:none;padding:12px;border-radius:14px}
body.touch .ld-wrap.theme-vespa .ld-card{background:linear-gradient(160deg,rgba(20,16,32,.93),rgba(11,11,18,.95))}
body.touch .ld-wrap.theme-setglass .ld-card{background:linear-gradient(155deg,rgba(24,36,54,.92),rgba(14,22,36,.95))}
body.touch .ld-head{gap:8px;margin-bottom:10px}
body.touch .ld-badge{padding:5px 9px;font-size:10.5px;gap:6px}
body.touch .ld-dot{width:7px;height:7px}
body.touch .ld-hbtns{gap:6px}
body.touch .ld-iconbtn{min-height:32px;padding:0 10px;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px}
body.touch .ld-sec{margin-top:10px}
body.touch .ld-lbl{font-size:11px;margin-bottom:6px}
body.touch .ld-grid{gap:6px}
body.touch .ld-gear-grid{grid-template-columns:1fr}
body.touch .ld-btn{min-height:34px;padding:6px 8px;border-radius:10px;font-size:12px;line-height:1.2}
body.touch .ld-btn.cta{min-height:36px;padding:7px 12px}
body.touch .ld-row{min-height:34px;padding:6px 10px;border-radius:10px;gap:8px}
body.touch .ld-row .l{gap:8px}
body.touch .ld-row .t{font-size:12px}
body.touch .ld-chk{width:16px;height:16px;min-width:16px;min-height:16px;border-radius:5px;font-size:11px}
body.touch .ld-pill{padding:4px 8px;font-size:10px}
body.touch .ld-swatches{gap:7px}
body.touch .ld-sw{min-width:32px;min-height:32px}
body.touch .ld-stat{margin-top:10px;padding:8px 10px;border-radius:10px;font-size:12px}
body.touch .ld-foot{margin-top:10px;font-size:10.5px}
body.touch .ld-pill-fab{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(16,20,34,.92);min-height:40px;padding:8px 14px;font-size:13px}
body.touch .ld-btn,body.touch .ld-row,body.touch .ld-sw,body.touch .ld-iconbtn,body.touch .ld-pill-fab,body.touch .ld-qr-card{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
body.touch .ld-qr-dock{right:max(14px,env(safe-area-inset-right));bottom:max(44px,calc(env(safe-area-inset-bottom) + 36px));gap:10px}
body.touch .ld-qr-card{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(16,20,34,.92);padding:8px 10px 8px 8px;gap:8px}
body.touch .ld-qr-box{width:54px;height:54px;min-width:54px;min-height:54px;padding:3px}
body.touch .ld-qr-meta{white-space:normal;max-width:128px}
body.touch .ld-qr-meta em,body.touch .ld-qr-meta b{white-space:nowrap}
body.touch .ld-qr-meta small{display:none}
body.touch .ld-qr-modal{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(5,7,14,.95)}
body.touch .ld-qr-modal-inner{gap:18px;padding:18px;max-width:92vw;max-height:86vh;overflow:auto}
body.touch .ld-qr-big .pic{width:min(34vw,180px);height:min(34vw,180px);min-width:120px;min-height:120px;padding:8px}
body.touch .ld-qr-big span{font-size:11px}
@media (orientation:portrait){
  body.touch .ld-wrap{width:min(312px,84vw);max-height:calc(100% - 14px)}
  body.touch .ld-wrap.collapsed{width:auto;max-height:none}
  body.touch .ld-card{padding:10px}
  body.touch .ld-qr-dock{bottom:10px;right:10px;gap:6px}
  body.touch .ld-qr-card{padding:6px 8px 6px 6px}
  body.touch .ld-qr-box{width:42px;height:42px;min-width:42px;min-height:42px}
}
`;

let _installed = false;
let _polling = false;
let _syncRender = null;
let _activeScene = '';

/**
 * Keep the right-hand LIVE HUD synchronized with autoplay 3D scene transitions
 * without touching manual user overrides or causing redundant DOM re-renders.
 */
export function syncAutoState(sceneId, patch) {
  const st = LIVE[sceneId];
  if (!st || st.manual || !patch) return false;
  let changed = false;
  for (const [k, v] of Object.entries(patch)) {
    if (st[k] !== v) {
      st[k] = v;
      changed = true;
    }
  }
  if (changed && _syncRender && _activeScene === sceneId) _syncRender();
  return changed;
}

export function ensureLiveUI() {
  if (_installed || _polling || typeof window === 'undefined' || typeof document === 'undefined') return;
  if (new URLSearchParams(location.search).has('headless')) return;
  _polling = true;
  const poll = () => {
    if (_installed) { _polling = false; return; }
    if (!window.__deck || window.__deck.cur < 0) { setTimeout(poll, 120); return; }
    _installed = true;
    _polling = false;
    mountLiveUI(window.__deck);
  };
  setTimeout(poll, 0);
}

function appUrl(id) {
  return ['https:/', 'ai.studio', 'apps', 'drive', id].join('/');
}

function mountLiveUI(deck) {
  const ui = document.getElementById('ui');
  const canvas = document.getElementById('stage');
  if (!ui || !canvas) return;

  const stEl = document.createElement('style');
  stEl.textContent = CSS;
  document.head.append(stEl);

  const wrap = document.createElement('div');
  wrap.className = 'ld-wrap off';
  const stop = (e) => e.stopPropagation();
  for (const ev of ['pointerdown', 'pointerup', 'click', 'wheel', 'dblclick']) wrap.addEventListener(ev, stop);
  ui.append(wrap);

  const apps = (window.__DECK && window.__DECK.apps) || {};
  const VESPA_URL = apps.vespa || 'https://leejast5899-wq.github.io/e915-vespa-setglass-deck/vespa/';
  const SETGLASS_URL = apps.setglass || 'https://leejast5899-wq.github.io/e915-vespa-setglass-deck/setglass/';
  const qrDock = document.createElement('div');
  qrDock.className = 'ld-qr-dock off';
  qrDock.innerHTML = `
    <div class="ld-qr-card" data-open-qr="1" title="點擊放大全螢幕 QR 供台下掃描">
      <div class="ld-qr-box">${qrSvg(VESPA_URL)}</div>
      <div class="ld-qr-meta"><em>APP 01 · 掃碼試玩</em><b>Vespa Pride 3D</b><small>點卡片放大全螢幕 QR</small></div>
    </div>
    <div class="ld-qr-card" data-open-qr="1" title="點擊放大全螢幕 QR 供台下掃描">
      <div class="ld-qr-box">${qrSvg(SETGLASS_URL)}</div>
      <div class="ld-qr-meta"><em>APP 02 · 掃碼試玩</em><b>SetGlass 片場助手</b><small>點卡片放大全螢幕 QR</small></div>
    </div>`;
  for (const ev of ['pointerdown', 'pointerup', 'click']) qrDock.addEventListener(ev, stop);
  qrDock.addEventListener('click', () => openQrModal(ui, VESPA_URL, SETGLASS_URL));
  ui.append(qrDock);

  const isTouch = document.body.classList.contains('touch') || matchMedia('(pointer:coarse)').matches;
  let collapsed = isTouch;
  let curScene = '';
  let lastPhone = false;

  const isPhoneBeat = () => {
    const info = deck.info();
    const rec = deck.R && deck.R[info.index];
    const b = rec && rec.def && rec.def.beats && rec.def.beats[info.beat];
    return !!(b && b.phone);
  };

  // Multi-pointer orbit drag (mouse + touch delta) & 2-finger pinch zoom
  const pts = new Map();
  let px0 = 0, py0 = 0, dragged = false, pinchDist = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (!ORBIT.enabled || e.button === 2) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      dragged = false; px0 = e.clientX; py0 = e.clientY; pinchDist = 0;
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      dragged = true;
      ORBIT.dragging = true;
      deck.orbitDragConsumed = true;
    }
  });
  addEventListener('pointermove', (e) => {
    const prev = pts.get(e.pointerId);
    if (!prev || !ORBIT.enabled) return;
    const mx = e.clientX - prev.x, my = e.clientY - prev.y;
    prev.x = e.clientX; prev.y = e.clientY;
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 10 && d > 10) {
        const ratio = pinchDist / d;
        ORBIT.tzoom = Math.max(0.68, Math.min(1.48, ORBIT.tzoom * Math.pow(ratio, 0.85)));
      }
      pinchDist = d;
      deck.orbitDragConsumed = true;
      return;
    }
    const dx = e.clientX - px0, dy = e.clientY - py0;
    if (!dragged && Math.hypot(dx, dy) > 8) {
      dragged = true;
      ORBIT.dragging = true;
      deck.orbitDragConsumed = true;
    }
    if (dragged) {
      const sens = e.pointerType === 'touch' ? 0.0095 : 0.0075;
      ORBIT.tyaw = Math.max(-2.6, Math.min(2.6, ORBIT.tyaw - mx * sens));
      ORBIT.tpitch = Math.max(-0.32, Math.min(0.58, ORBIT.tpitch + my * (sens * 0.72)));
    }
  });
  const endPtr = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinchDist = 0;
    if (pts.size === 0) ORBIT.dragging = false;
  };
  addEventListener('pointerup', endPtr);
  addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => {
    if (!ORBIT.enabled) return;
    e.preventDefault();
    ORBIT.tzoom = Math.max(0.68, Math.min(1.48, ORBIT.tzoom + e.deltaY * 0.0008));
  }, { passive: false });

  function renderPanel() {
    const isVespa = curScene.startsWith('vespa');
    wrap.className = `ld-wrap ${isVespa ? 'theme-vespa' : 'theme-setglass'}${collapsed ? ' collapsed' : ''}${(!LIVE_SCENES.has(curScene) || lastPhone) ? ' off' : ''}`;
    if (!LIVE_SCENES.has(curScene) || lastPhone) return;

    if (collapsed) {
      wrap.innerHTML = `<button class="ld-pill-fab" data-act="toggle"><span class="ld-dot"></span>展開實操面板</button>`;
      return;
    }

    let body = '';
    if (curScene === 'vespashape') {
      const st = LIVE.vespashape;
      const meta = VARIANT_META.find((v) => v.id === st.variant) || VARIANT_META[0];
      body = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>五大經典車架切換</span><strong>${meta.label}</strong></div>
          <div class="ld-grid">${VARIANT_META.map((v) => `<button class="ld-btn${st.variant === v.id ? ' on' : ''}" data-act="variant" data-val="${v.id}">${v.label}</button>`).join('')}
            <button class="ld-btn${st.spin ? ' on' : ''}" data-act="spin">${st.spin ? '⏸ 暫停旋轉' : '▶ 展台旋轉'}</button>
          </div>
        </div>
        <div class="ld-stat"><span>幾何特徵</span><b>${meta.sub.split('・')[0]}</b></div>`;
    } else if (curScene === 'vespacustom') {
      const st = LIVE.vespacustom;
      const pMeta = PAINT_META.find((p) => p.id === st.paint) || PAINT_META[0];
      body = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>六款驕傲烤漆</span><strong>${pMeta.label}</strong></div>
          <div class="ld-swatches">${PAINT_META.map((p) => `<button class="ld-sw${st.paint === p.id ? ' on' : ''}" style="background:${p.hex}" title="${p.label}" data-act="paint" data-val="${p.id}"></button>`).join('')}</div>
        </div>
        <div class="ld-sec">
          <div class="ld-lbl"><span>前輪卡鉗</span></div>
          <div class="ld-grid c3">${CALIPER_META.map((c) => `<button class="ld-btn${st.caliper === c.id ? ' on' : ''}" data-act="caliper" data-val="${c.id}">${c.label}</button>`).join('')}</div>
        </div>
        <div class="ld-sec">
          <div class="ld-lbl"><span>後避震與排氣管</span></div>
          <div class="ld-grid c3">${SHOCK_META.map((s) => `<button class="ld-btn${st.shock === s.id ? ' on' : ''}" data-act="shock" data-val="${s.id}">${s.label}</button>`).join('')}</div>
          <div class="ld-grid" style="margin-top:calc(6*var(--u))">${EXHAUST_META.map((e) => `<button class="ld-btn${st.exhaust === e.id ? ' on' : ''}" data-act="exhaust" data-val="${e.id}">${e.label}</button>`).join('')}</div>
        </div>`;
    } else if (curScene === 'vespastage') {
      const st = LIVE.vespastage;
      const budget = calcVespaBudget(st);
      body = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>台北四大展台切換</span></div>
          <div class="ld-grid">${STAGE_META.map((g) => `<button class="ld-btn${st.stage === g.id ? ' on' : ''}" data-act="stage" data-val="${g.id}">${g.label}</button>`).join('')}</div>
        </div>
        <div class="ld-sec">
          <div class="ld-grid">
            <button class="ld-btn cta" data-act="rev">🔥 拉轉試車</button>
            <button class="ld-btn" data-act="random">🎲 隨機神車</button>
          </div>
        </div>
        <div class="ld-stat"><span>即時改裝估價</span><b>NT$ ${budget.total.toLocaleString()}</b></div>`;
    } else if (curScene === 'setcall') {
      const st = LIVE.setcall;
      const pct = calcShotProgress(st.shots);
      body = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>《夜雨》分鏡狀態（點擊切換）</span><strong>${pct}%</strong></div>
          <div class="ld-grid c1">${st.shots.map((sh, i) => `
            <button class="ld-row" data-act="shot" data-val="${i}">
              <span class="l"><b style="font-family:JetBrainsMono,monospace;color:#8ceeff">${sh.id}</b><span class="t">${sh.label}</span></span>
              <span class="ld-pill ${sh.status}">${sh.status}</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="ld-sec">
          <button class="ld-btn cta" style="width:100%" data-act="clap">🎬 現場打板（Action!）</button>
        </div>`;
    } else if (curScene === 'setgear') {
      const st = LIVE.setgear;
      const done = st.gear.filter((g) => g.checked).length;
      body = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>大仁館實景 LUT 切燈</span></div>
          <div class="ld-grid c3">${LUT_META.map((l) => `<button class="ld-btn${st.lut === l.id ? ' on' : ''}" data-act="lut" data-val="${l.id}">${l.label}</button>`).join('')}</div>
        </div>
        <div class="ld-sec">
          <div class="ld-lbl"><span>器材點交清單</span><strong>${done} / ${st.gear.length}</strong></div>
          <div class="ld-grid ld-gear-grid">${st.gear.map((g, i) => `
            <button class="ld-row" data-act="gear" data-val="${i}">
              <span class="l"><span class="ld-chk${g.checked ? ' on' : ''}">${g.checked ? '✓' : ''}</span><span class="t">${g.label}</span></span>
            </button>`).join('')}
          </div>
        </div>`;
    }

    wrap.innerHTML = `
      <div class="ld-card">
        <div class="ld-head">
          <span class="ld-badge"><span class="ld-dot"></span>${isVespa ? 'VESPA LIVE' : 'SETGLASS LIVE'}</span>
          <div class="ld-hbtns">
            <button class="ld-iconbtn" data-act="resetCam" title="重置 3D 視角">↺ 視角</button>
            <button class="ld-iconbtn" data-act="toggle" title="收合面板">收合</button>
          </div>
        </div>
        ${body}
        <div class="ld-foot"><span>${isTouch ? '👆 單指旋轉 3D・雙指縮放' : '🖱 拖曳畫面可旋轉 3D・滾輪縮放'}</span><span>免切視窗</span></div>
      </div>`;
  }

  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    deck.audio && deck.audio.unlock && deck.audio.unlock();
    const act = btn.dataset.act, val = btn.dataset.val;
    if (act === 'toggle') { collapsed = !collapsed; playFoley('mech'); renderPanel(); return; }
    if (act === 'resetCam') { ORBIT.reset(); playFoley('mech'); return; }

    if (curScene === 'vespashape') {
      if (act === 'variant') { LIVE.vespashape.manual = true; LIVE.vespashape.variant = val; playFoley('mech'); }
      else if (act === 'spin') { LIVE.vespashape.spin = !LIVE.vespashape.spin; playFoley('mech'); }
    } else if (curScene === 'vespacustom') {
      LIVE.vespacustom.manual = true;
      if (act === 'paint') { LIVE.vespacustom.paint = val; playFoley('paint'); }
      else if (act === 'caliper') { LIVE.vespacustom.caliper = val; playFoley('mech'); }
      else if (act === 'shock') { LIVE.vespacustom.shock = val; playFoley('mech'); }
      else if (act === 'exhaust') { LIVE.vespacustom.exhaust = val; playFoley('mech'); }
    } else if (curScene === 'vespastage') {
      LIVE.vespastage.manual = true;
      if (act === 'stage') { LIVE.vespastage.stage = val; playFoley('lut'); }
      else if (act === 'rev') { LIVE.vespastage.revUntil = performance.now() + 1450; playFoley('rev'); }
      else if (act === 'random') {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
        LIVE.vespastage.variant = pick(VARIANT_META);
        LIVE.vespastage.paint = pick(PAINT_META);
        LIVE.vespastage.caliper = pick(CALIPER_META);
        LIVE.vespastage.shock = pick(SHOCK_META);
        LIVE.vespastage.exhaust = pick(EXHAUST_META);
        LIVE.vespastage.specDirty = true;
        LIVE.vespastage.revUntil = performance.now() + 900;
        playFoley('paint');
      }
    } else if (curScene === 'setcall') {
      LIVE.setcall.manual = true;
      if (act === 'shot') {
        const idx = +val;
        const order = ['NEXT', 'LIVE', 'DONE'];
        const sh = LIVE.setcall.shots[idx];
        sh.status = order[(order.indexOf(sh.status) + 1) % order.length];
        LIVE.setcall.panelDirty = true;
        playFoley(sh.status === 'DONE' ? 'check' : 'mech');
      } else if (act === 'clap') {
        LIVE.setcall.clapUntil = performance.now() + 650;
        playFoley('clap');
      }
    } else if (curScene === 'setgear') {
      LIVE.setgear.manual = true;
      if (act === 'lut') { LIVE.setgear.lut = val; LIVE.setgear.panelDirty = true; playFoley('lut'); }
      else if (act === 'gear') {
        const g = LIVE.setgear.gear[+val];
        g.checked = !g.checked;
        LIVE.setgear.panelDirty = true;
        playFoley(g.checked ? 'check' : 'uncheck');
      }
    }
    renderPanel();
  });

  function syncScene() {
    if (deck.cur < 0) return;
    const info = deck.info();
    const ph = isPhoneBeat();
    const changedScene = info.scene !== curScene;
    curScene = info.scene;
    _activeScene = curScene;
    lastPhone = ph;
    ORBIT.enabled = LIVE_SCENES.has(curScene) && !ph;
    if (changedScene || ph) ORBIT.reset();
    qrDock.classList.toggle('off', curScene !== 'finale');
    renderPanel();
  }

  _syncRender = renderPanel;
  deck.on('move', syncScene);
  syncScene();
}

function openQrModal(ui, vespaUrl, setglassUrl) {
  playFoley('mech');
  const m = document.createElement('div');
  m.className = 'ld-qr-modal';
  m.innerHTML = `
    <button class="ld-qr-close" type="button">✕ 關閉（ESC）</button>
    <div class="ld-qr-modal-inner">
      <div class="ld-qr-big">
        <div class="pic">${qrSvg(vespaUrl)}</div>
        <b>Vespa Pride 3D 酷兒改裝工坊</b>
        <span>${vespaUrl}</span>
      </div>
      <div class="ld-qr-big">
        <div class="pic">${qrSvg(setglassUrl)}</div>
        <b>SetGlass 華岡片場助手</b>
        <span>${setglassUrl}</span>
      </div>
    </div>`;
  const stop = (e) => e.stopPropagation();
  for (const ev of ['pointerdown', 'pointerup', 'click']) m.addEventListener(ev, stop);
  const close = () => { removeEventListener('keydown', onKey, true); m.remove(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.ld-qr-close')) close(); });
  addEventListener('keydown', onKey, true);
  ui.append(m);
}
