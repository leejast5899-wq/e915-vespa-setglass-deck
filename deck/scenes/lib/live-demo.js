// Interactive Live Demo Controller for 《街頭與片場》 (Vespa Pride 3D × SetGlass)
// Single-file offline compatible:
//  - Scene-matched HUD panels (Vespa Neon Garage vs SetGlass Apple VisionOS Frosted Glass)
//  - Smooth 3D Orbit Drag + Wheel Zoom without conflicting with slide click-to-advance
//  - Procedural Web Audio Studio Foley (Vespa engine rev, clapperboard clap, CNC click, paint mist, glass check, LUT switch)
//  - Offline ISO/IEC 18004 QR Code SVG Generator for Finale live play cards

import { SAFEPRIDE_SPOTS, SAFEPRIDE_5D, SAFEPRIDE_SCENARIOS } from './safepride-kit.js';

export const LIVE_SCENES = new Set(['vespashape', 'vespacustom', 'vespastage', 'pridemap', 'prideshield']);

export const SAFEPRIDE_CAM_PRESETS = [
  { id: 'hero', label: '全區', yaw: 0, pitch: 0, zoom: 1.0 },
  { id: 'main', label: '主街', yaw: -0.45, pitch: -0.06, zoom: 0.84 },
  { id: 'alley', label: '暗巷', yaw: 0.58, pitch: -0.04, zoom: 0.86 },
  { id: 'top', label: '俯視', yaw: 0.04, pitch: 0.42, zoom: 0.96 },
];

export const SHIELD_CAM_PRESETS = [
  { id: 'hero', label: '正面', yaw: 0, pitch: 0, zoom: 1.0 },
  { id: 'phone', label: '手機', yaw: -0.28, pitch: -0.02, zoom: 0.78 },
  { id: 'cards', label: '5D牌', yaw: 0.16, pitch: 0.08, zoom: 1.06 },
  { id: 'side', label: '側面', yaw: 0.62, pitch: 0.02, zoom: 0.98 },
];

export const PREVIS_FOCALS = [18, 35, 50, 85];
const PREVIS_FOCAL_LABELS = { 18: '廣角', 35: '中景', 50: '近景', 85: '特寫' };
export const PREVIS_PRESETS_META = [
  { id: 'scout', label: '勘景柔光', sub: '開窗＋日光燈' },
  { id: 'threepoint', label: '標準三點', sub: '主燈＋補光＋輪廓' },
  { id: 'dusk', label: '黃昏窗光', sub: '夕陽暖橘光線' },
  { id: 'night', label: '夜戲冷藍', sub: '夜晚冷藍氣氛' },
];

export const VARIANT_META = [
  { id: 'sprint', label: 'Sprint 150', sub: '六角頭燈・運動窄身' },
  { id: 'primavera', label: 'Primavera', sub: '經典圓燈・義式流線' },
  { id: 'gts', label: 'GTS 300', sub: '寬體鋼骨・巡航旗艦' },
  { id: '946', label: 'Vespa 946', sub: '懸浮單座・極簡雕塑' },
  { id: 'px', label: 'PX 150', sub: '老鐵殼手排・側掛備胎' },
];

export const PAINT_META = [
  { id: 'rainbow', label: '經典六色彩虹', short: '彩虹', hex: '#5b4ee6', grad: 'linear-gradient(135deg,#e40303,#ff8c00,#ffed00,#008026,#24408e,#732982)', price: 0 },
  { id: 'sunset', label: '日落粉橘紫', short: '日落', hex: '#d85b6a', grad: 'linear-gradient(135deg,#d52d00,#ff9a56,#fff,#d162a4,#a30262)', price: 0 },
  { id: 'neon', label: '粉紫藍霓虹', short: '霓虹', hex: '#4962c8', grad: 'linear-gradient(135deg,#d60270,#9b4f96,#0038a8)', price: 0 },
  { id: 'pastel', label: '糖果粉藍白', short: '粉藍', hex: '#88b4d8', grad: 'linear-gradient(135deg,#5bcefa,#f5a9b8,#ffffff)', price: 0 },
  { id: 'chameleon', label: '極光變色龍', short: '極光', hex: '#2da89c', grad: 'linear-gradient(135deg,#22d3ee,#c084fc,#f472b6,#fde047)', price: 0 },
  { id: 'mint', label: '義式薄荷綠', short: '薄荷', hex: '#4ea889', grad: 'linear-gradient(135deg,#34d399,#6ee7b7,#0f766e)', price: 0 },
];

export const BASE_KIT_PRICE = 17900; // 金心浪花碟 4,500 + 黑化鍛造框 5,600 + 端子鏡 3,200 + 紅金拉桿 1,800 + 燻黑風鏡 2,800

export const CALIPER_META = [
  { id: 'red', label: 'Brembo 紅', hex: '#dc2626', price: 6800 },
  { id: 'gold', label: 'Brembo 金', hex: '#eab308', price: 7200 },
  { id: 'ti', label: 'CNC 彩鈦', hex: '#a855f7', price: 11800 },
];

export const SHOCK_META = [
  { id: 'ohlins', label: 'Öhlins 金瓶', hex: '#facc15', price: 18500 },
  { id: 'rpm', label: 'RPM 紫紅', hex: '#e11d48', price: 9800 },
  { id: 'ti', label: '彩鈦掛瓶', hex: '#22d3ee', price: 13600 },
];

export const EXHAUST_META = [
  { id: 'carbon', label: '蠍子碳纖管', price: 13000 },
  { id: 'titanium', label: '手工燒鈦管', price: 16800 },
];

export const MODEL_DEFAULT_BUILD = {
  sprint:    { caliper: 'red',  shock: 'ohlins', exhaust: 'carbon'   }, // 56,200 (match app DEFAULT_STATE)
  primavera: { caliper: 'red',  shock: 'rpm',    exhaust: 'carbon'   }, // 47,500
  gts:       { caliper: 'gold', shock: 'ohlins', exhaust: 'titanium' }, // 60,400
  '946':     { caliper: 'red',  shock: 'ti',     exhaust: 'titanium' }, // 55,100
  px:        { caliper: 'gold', shock: 'ti',     exhaust: 'carbon'   }, // 51,700
};

export const STAGE_META = [
  { id: 'ximen', label: '西門紅樓夜', sub: '6 號彩虹地景 × 紅磚八角樓' },
  { id: 'cityhall', label: '市府彩虹斑馬線', sub: '台北 101 × 濕地倒影' },
  { id: 'sunset', label: '粉紫海濱', sub: '黃金暮色 × 暖橘側光' },
  { id: 'studio', label: '潮流白棚', sub: '高對比柔光 × 材質鑑賞' },
];

export const VESPA_CAM_PRESETS = [
  { id: 'hero', label: '45°', yaw: 0, pitch: 0, zoom: 1.0 },
  { id: 'front', label: '車頭', yaw: -0.68, pitch: 0.04, zoom: 0.88 },
  { id: 'brake', label: '底盤', yaw: 0.56, pitch: -0.10, zoom: 0.78 },
  { id: 'rear', label: '車尾', yaw: 1.92, pitch: 0.06, zoom: 0.86 },
  { id: 'top', label: '俯視', yaw: 0.15, pitch: 0.44, zoom: 1.08 },
];

export const SETGLASS_CAM_PRESETS = [
  { id: 'hero', label: '預設', yaw: 0, pitch: 0, zoom: 1.0 },
  { id: 'rig', label: '機身', yaw: 0.42, pitch: -0.06, zoom: 0.78 },
  { id: 'panels', label: '面板', yaw: -0.34, pitch: 0.05, zoom: 0.90 },
  { id: 'top', label: '俯視', yaw: 0.12, pitch: 0.40, zoom: 1.08 },
];

export const SHOTS_INIT = [
  { id: 'S1-01', label: '拱廊雨景全景', lens: 'WS · 35mm · 15m', time: '09:30', status: 'DONE' },
  { id: 'S1-02', label: '雨中對峙中景', lens: 'MS · 50mm · 25m', time: '09:45', status: 'DONE' },
  { id: 'S1-03', label: '走廊眼神特寫', lens: 'CU · 50mm · 20m', time: '10:10', status: 'LIVE' },
  { id: 'S1-04', label: '夜雨石階過肩', lens: 'OTS · 35mm · 30m', time: '10:30', status: 'NEXT' },
];

export const GEAR_INIT = [
  { id: 'aputure', group: 'ccu', label: 'Aputure 300d II', checked: true },
  { id: 'dome', group: 'ccu', label: 'Light Dome II', checked: true },
  { id: 'mkh416', group: 'ccu', label: 'MKH416 Boom', checked: true },
  { id: 'zoomf6', group: 'ccu', label: 'Zoom F6 錄音機', checked: false },
  { id: 'zve1', group: 'self', label: 'Sony ZV-E1 籠機', checked: true },
  { id: 'lenses', group: 'self', label: 'FE 35 / 50mm 鏡', checked: true },
  { id: 'bat14', group: 'self', label: 'NP-FZ100 #1–#4', checked: true },
  { id: 'vnd', group: 'self', label: 'VND 2–5 減光鏡', checked: false },
];

export const LUT_META = [
  { id: 'dusk', label: 'Warm Dusk', temp: '機身 WB 4600K +6M · 暖金夕陽', k: 0.0, tint: '#f5a14e', grad: 'linear-gradient(90deg,#3d2216,#c87c42,#ffd79c)' },
  { id: 'rain', label: 'Rainy Night', temp: 'WB 3800K · 5600K燈+1/2CTB 冷藍', k: 1.0, tint: '#5cd8ee', grad: 'linear-gradient(90deg,#0c1c2e,#256384,#82e6ff)' },
  { id: 'day', label: 'JP Daylight', temp: '機身 WB 5500K +2M · 陰天柔光', k: 0.45, tint: '#8ed6c6', grad: 'linear-gradient(90deg,#1e3236,#568e8a,#cfe8df)' },
];

// Shared reactive state read by Acts 2–6 every frame
export const LIVE = {
  vespa: {
    manual: false,
    variant: 'sprint',
    paint: 'rainbow',
    caliper: 'red',
    shock: 'ohlins',
    exhaust: 'carbon',
    stage: 'ximen',
    plateText: 'PRIDE-946',
    flag: true,
    headBeam: true,
    spin: true,
    revUntil: 0,
    specDirty: true,
  },
  vespashape: { manual: false, variant: 'sprint', paint: 'rainbow', caliper: 'red', shock: 'ohlins', exhaust: 'carbon', spin: true },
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
    shock: 'ti',
    exhaust: 'titanium',
    plateText: 'PRIDE-946',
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
  setprevis: {
    manual: false,
    focal: 35,
    preset: 'threepoint',
    falseColor: false,
    dirty: true,
  },
  pridemap: {
    manual: false,
    filter: 'all',
    selectedId: 'seed-pccu-daen',
    showRoute: true,
    anonDrops: [],
    petitions: 14,
    coins: 120,
    gems: 3,
    dirty: true,
  },
  prideshield: {
    manual: false,
    active5d: 'distract',
    scenario: 'street',
    phoneMode: 'scenario',
    dirty: true,
  },
};

function syncVespaBuild(patch, markManual = true) {
  const v = LIVE.vespa;
  Object.assign(v, patch);
  if (markManual) {
    v.manual = true;
    LIVE.vespashape.manual = true;
    LIVE.vespacustom.manual = true;
    LIVE.vespastage.manual = true;
  }
  for (const k of ['variant', 'paint', 'spin']) {
    if (k in patch) LIVE.vespashape[k] = patch[k];
  }
  for (const k of ['paint', 'caliper', 'shock', 'exhaust']) {
    if (k in patch) LIVE.vespacustom[k] = patch[k];
  }
  for (const k of ['stage', 'variant', 'paint', 'caliper', 'shock', 'exhaust', 'plateText', 'revUntil']) {
    if (k in patch) LIVE.vespastage[k] = patch[k];
  }
  if ('paint' in patch || 'caliper' in patch || 'shock' in patch || 'exhaust' in patch || 'variant' in patch || 'stage' in patch || 'plateText' in patch) {
    LIVE.vespastage.specDirty = true;
    v.specDirty = true;
  }
}

export function calcVespaBudget(st = LIVE.vespastage) {
  const c = CALIPER_META.find((x) => x.id === st.caliper) || CALIPER_META[0];
  const s = SHOCK_META.find((x) => x.id === st.shock) || SHOCK_META[0];
  const e = EXHAUST_META.find((x) => x.id === st.exhaust) || EXHAUST_META[0];
  return {
    items: [
      ['外觀底盤套件（碟/框/鏡/桿/風鏡）', BASE_KIT_PRICE],
      [`${c.label}對四卡鉗`, c.price],
      [`${s.label}後避震器`, s.price],
      [e.label, e.price],
    ],
    total: BASE_KIT_PRICE + c.price + s.price + e.price,
  };
}

export function calcShotProgress(shots = LIVE.setcall.shots) {
  const score = shots.reduce((a, s) => a + (s.status === 'DONE' ? 1 : s.status === 'LIVE' ? 0.5 : 0), 0);
  return Math.round((score / Math.max(1, shots.length)) * 100);
}

// Matches real SetGlass Day 1 default overall progress (42%):
// timeline 2/5 + crew 4/5 + shots 2/10 (1 shooting) + gear 9/12
export function calcOverallProgress() {
  if (!LIVE.setcall.manual && !LIVE.setgear.manual) return 42;
  const sDone = LIVE.setcall.shots.filter((s) => s.status === 'DONE').length;
  const sLive = LIVE.setcall.shots.filter((s) => s.status === 'LIVE').length;
  const gDone = LIVE.setgear.gear.filter((g) => g.checked).length;
  const shotPct = Math.min(1, (sDone + sLive * 0.5) / Math.max(1, LIVE.setcall.shots.length));
  const gearPct = Math.min(1, gDone / Math.max(1, LIVE.setgear.gear.length));
  // Blend live shot/gear updates around the baseline Day 1 crew/timeline score
  return Math.round((0.40 * 0.25 + 0.80 * 0.2 + shotPct * 0.35 + gearPct * 0.2) * 100);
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

// ---------------------------------------------------------------- Native App Console Dock + Camera Presets + Full-App Modal + Finale QR
// Crisp 1.75px SF Symbols-style inline SVG icons (zero emojis)
const SF = {
  play: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style="vertical-align:-1px"><path d="M4 2.8v10.4L13 8z"/></svg>',
  pause: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style="vertical-align:-1px"><rect x="3.5" y="2.8" width="3.2" height="10.4" rx="1"/><rect x="9.3" y="2.8" width="3.2" height="10.4" rx="1"/></svg>',
  expand: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5l-4.5 4.5M2.5 13.5l4.5-4.5"/></svg>',
  reset: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><path d="M3 8a5 5 0 1 0 1.5-3.6L3 6"/><path d="M3 2.8V6h3.2"/></svg>',
  flag: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><path d="M3.5 2.5v11M3.5 3h8l-1.5 3 1.5 3h-8"/></svg>',
  beam: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" style="vertical-align:-1px"><circle cx="8" cy="8" r="2.6"/><path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1"/></svg>',
  flame: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M8.6 2c.3 2.2-.9 3.6-2 4.9C5.5 8.1 5 9.1 5 10.3a3 3 0 0 0 6 0c0-1.9-1-3.3-2.4-4.9"/><path d="M8 13.3a1.5 1.5 0 0 1-1.5-1.5c0-.8.6-1.4 1.5-2.3.9.9 1.5 1.5 1.5 2.3A1.5 1.5 0 0 1 8 13.3z"/></svg>',
  dice: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" style="vertical-align:-2px"><rect x="2.5" y="2.5" width="11" height="11" rx="2.4"/><circle cx="5.7" cy="5.7" r=".9" fill="currentColor" stroke="none"/><circle cx="10.3" cy="10.3" r=".9" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r=".9" fill="currentColor" stroke="none"/></svg>',
  slate: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><rect x="2.5" y="6" width="11" height="7.5" rx="1.6"/><path d="M2.5 6l10.2-2.6.8 2.6"/></svg>',
  cursor: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><path d="M3.5 2.5l9 4.2-4.1 1.4-1.4 4.1z"/></svg>',
  check: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>',
  collapse: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M9.5 2.5v11M6.5 6l2 2-2 2"/></svg>',
  expandPanel: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px"><path d="M2.5 4h11M2.5 8h11M2.5 12h11"/><circle cx="5.5" cy="4" r="1.4" fill="currentColor"/><circle cx="10.5" cy="8" r="1.4" fill="currentColor"/><circle cx="6.5" cy="12" r="1.4" fill="currentColor"/></svg>',
};

const CSS = `
.ld-wrap{--u:calc(var(--s,1)*1px);position:absolute;right:calc(30*var(--u));top:50%;transform:translateY(-50%);z-index:26;width:calc(372*var(--u));min-width:308px;max-width:33vw;color:#f4f6fb;font:500 max(12px,calc(14*var(--u)))/1.35 "NotoSansTC",system-ui,sans-serif;transition:opacity .32s ease,transform .35s cubic-bezier(.2,.75,.2,1);pointer-events:auto;user-select:none}
#ui .ld-wrap.off{opacity:0;pointer-events:none;visibility:hidden;transform:translateY(-50%) translateX(calc(24*var(--u)))}
.ld-wrap.collapsed{top:auto;bottom:calc(118*var(--u));transform:none;width:auto;min-width:0}
.ld-card{position:relative;overflow:hidden;border-radius:calc(22*var(--u));padding:calc(14*var(--u)) calc(15*var(--u)) calc(13*var(--u));backdrop-filter:blur(24px) saturate(175%);-webkit-backdrop-filter:blur(24px) saturate(175%);box-shadow:0 calc(20*var(--u)) calc(52*var(--u)) rgba(0,0,0,.52);transition:background .3s,border-color .3s}
.ld-wrap.theme-vespa .ld-card{background:linear-gradient(162deg,rgba(20,16,34,.88),rgba(10,10,18,.92));border:1px solid rgba(182,132,255,.38);box-shadow:0 calc(20*var(--u)) calc(52*var(--u)) rgba(0,0,0,.58),inset 0 1px 0 rgba(255,214,160,.18)}
.ld-wrap.theme-setglass .ld-card{background:linear-gradient(158deg,rgba(28,44,66,.80),rgba(13,22,36,.88));border:1px solid rgba(206,236,255,.38);box-shadow:0 calc(20*var(--u)) calc(52*var(--u)) rgba(4,12,24,.54),inset 0 1px 0 rgba(255,255,255,.36)}
.ld-wrap.theme-safepride .ld-card{background:linear-gradient(162deg,rgba(18,22,46,.90),rgba(10,12,26,.94));border:1px solid rgba(92,216,238,.42);box-shadow:0 calc(20*var(--u)) calc(52*var(--u)) rgba(4,10,28,.62),inset 0 1px 0 rgba(194,139,255,.28)}
.theme-safepride .ld-app-titles span{color:#5ef6a2}
.theme-safepride .ld-tab.on{background:linear-gradient(135deg,rgba(61,242,142,.34),rgba(92,216,238,.28));color:#fff;box-shadow:0 2px 10px rgba(61,242,142,.24)}
.theme-safepride .ld-lbl strong{color:#8ceeff}
.theme-safepride .ld-btn.on{background:linear-gradient(135deg,rgba(61,242,142,.28),rgba(92,216,238,.24));border-color:#72ffae;color:#fff;box-shadow:0 0 calc(14*var(--u)) rgba(61,242,142,.24)}
.theme-safepride .ld-btn.cta{background:linear-gradient(135deg,#20a86b,#1e84b8);border-color:rgba(130,248,196,.65);color:#fff}
.theme-safepride .ld-btn.cta:hover{filter:brightness(1.12)}
.theme-safepride .ld-row.on{background:rgba(61,242,142,.20);border-color:#72ffae;box-shadow:0 0 12px rgba(61,242,142,.22)}
.ld-sp-quote{margin-top:calc(7*var(--u));padding:calc(8*var(--u)) calc(10*var(--u));border-radius:calc(10*var(--u));background:rgba(255,255,255,.07);border-left:3px solid #3df28e;font-size:max(11px,calc(12*var(--u)));color:#f4f8ff;line-height:1.35}
.ld-sp-quote small{display:block;color:rgba(210,224,248,.78);margin-top:3px;font-size:max(10px,calc(10.8*var(--u)))}
.ld-sp-list{display:flex;flex-direction:column;gap:calc(4.5*var(--u));max-height:calc(176*var(--u));overflow-y:auto;padding-right:2px}
.ld-sp-chip-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(5*var(--u));margin-bottom:calc(6*var(--u))}
.ld-sp-coins{font:700 max(10px,calc(11*var(--u)))/1 "JetBrainsMono",monospace;color:#ffe28a;white-space:nowrap}
.ld-card.flash{box-shadow:0 0 0 2px #5ef6a2,0 calc(20*var(--u)) calc(52*var(--u)) rgba(61,242,142,.38)!important}
.ld-pride-bar{height:3px;margin:calc(-14*var(--u)) calc(-15*var(--u)) calc(11*var(--u));background:linear-gradient(90deg,#e4394b,#f5862e,#f4d03f,#32b868,#2c82ff,#8d52ff)}
.ld-head{display:flex;align-items:center;justify-content:space-between;gap:calc(8*var(--u));margin-bottom:calc(10*var(--u))}
.ld-app-id{display:flex;align-items:center;gap:calc(9*var(--u));min-width:0;flex:1;overflow:hidden}
.ld-app-titles{display:flex;flex-direction:column;gap:1px;min-width:0}
.ld-app-titles b{font:800 max(12.5px,calc(14.5*var(--u)))/1.15 "NotoSansTC",system-ui,sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.02em}
.ld-app-titles span{font:600 max(10px,calc(11*var(--u)))/1.1 "JetBrainsMono",monospace;color:#ffd696;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.theme-setglass .ld-app-titles span{color:#8ceeff}
.ld-ring{position:relative;width:calc(36*var(--u));height:calc(36*var(--u));min-width:30px;min-height:30px;flex:none;display:grid;place-items:center}
.ld-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.ld-ring em{position:absolute;font:800 max(9px,calc(10*var(--u)))/1 "JetBrainsMono",monospace;font-style:normal;color:#fff}
.ld-dot{width:calc(8*var(--u));height:calc(8*var(--u));border-radius:50%;background:#3df28e;box-shadow:0 0 8px #3df28e;flex:none}
.ld-hbtns{display:flex;align-items:center;gap:calc(5*var(--u));flex:none}
.ld-iconbtn{all:unset;cursor:pointer;padding:calc(5*var(--u)) calc(8*var(--u));border-radius:999px;font-size:max(10.5px,calc(11.5*var(--u)));font-weight:600;color:rgba(240,244,252,.84);background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.15);transition:background .16s,color .16s,border-color .16s;white-space:nowrap}
.ld-iconbtn:hover{background:rgba(255,255,255,.20);color:#fff}
.ld-iconbtn.app-launch{background:linear-gradient(135deg,rgba(158,98,255,.32),rgba(92,216,238,.24));border-color:rgba(200,224,255,.45);color:#fff}
.ld-iconbtn.app-launch:hover{filter:brightness(1.16)}
.ld-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(4*var(--u));padding:calc(3.5*var(--u));border-radius:calc(12*var(--u));background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.10);margin-bottom:calc(10*var(--u))}
.ld-tab{all:unset;cursor:pointer;text-align:center;padding:calc(6.5*var(--u)) calc(4*var(--u));border-radius:calc(9*var(--u));font-size:max(10.5px,calc(12*var(--u)));font-weight:600;color:rgba(220,228,244,.68);transition:background .18s,color .18s,box-shadow .18s;white-space:nowrap}
.ld-tab:hover{color:#fff}
.theme-vespa .ld-tab.on{background:linear-gradient(135deg,rgba(158,98,255,.45),rgba(240,84,158,.32));color:#fff;box-shadow:0 2px 10px rgba(158,98,255,.35)}
.theme-setglass .ld-tab.on{background:rgba(92,216,238,.28);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.32),0 2px 10px rgba(92,216,238,.22)}
.ld-sec{margin-top:calc(9*var(--u))}
.ld-sec:first-of-type{margin-top:0}
.ld-lbl{display:flex;justify-content:space-between;align-items:center;font-size:max(10.5px,calc(11.5*var(--u)));letter-spacing:.06em;color:rgba(240,246,255,.92);margin-bottom:calc(5*var(--u))}
.ld-lbl strong{color:#ffd696;font-family:"JetBrainsMono",monospace;font-weight:700}
.theme-setglass .ld-lbl strong{color:#8ceeff}
.ld-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(6*var(--u))}
.ld-grid.c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.ld-grid.c1{grid-template-columns:1fr}
.ld-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:calc(5*var(--u));padding:calc(7*var(--u)) calc(8*var(--u));border-radius:calc(10*var(--u));background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#eef2fa;font-size:max(12px,calc(13*var(--u)));text-align:center;transition:transform .12s,background .18s,border-color .18s,box-shadow .18s}
.ld-btn:hover{background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.28)}
.ld-btn:active{transform:scale(.96)}
.ld-btn.card{flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;padding:calc(7*var(--u)) calc(9*var(--u));text-align:left}
.ld-btn.card b{font-size:max(12px,calc(13*var(--u)));font-weight:700;color:#fff;line-height:1.15}
.ld-btn.card small{font-size:max(10.5px,calc(11*var(--u)));color:rgba(220,228,244,.82);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ld-btn.span2{grid-column:span 2;flex-direction:row;justify-content:space-between;align-items:center}
.ld-cchip{width:calc(9*var(--u));height:calc(9*var(--u));border-radius:50%;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.45)}
.theme-vespa .ld-btn.on{background:linear-gradient(135deg,rgba(158,98,255,.36),rgba(240,84,158,.24));border-color:#d8a8ff;color:#fff;box-shadow:0 0 calc(14*var(--u)) rgba(158,98,255,.32)}
.theme-setglass .ld-btn.on{background:rgba(92,216,238,.26);border-color:#98ecff;color:#fff;box-shadow:0 0 calc(14*var(--u)) rgba(92,216,238,.26)}
.ld-btn.cta{font-weight:700;padding:calc(9*var(--u)) calc(11*var(--u))}
.theme-vespa .ld-btn.cta{background:linear-gradient(135deg,#e25b3d,#c63c7c);border-color:rgba(255,214,160,.6);color:#fff}
.theme-vespa .ld-btn.cta:hover{filter:brightness(1.12)}
.theme-setglass .ld-btn.cta{background:linear-gradient(135deg,rgba(78,186,226,.48),rgba(61,242,142,.32));border-color:rgba(170,245,255,.68);color:#fff}
.ld-swatches{display:grid;grid-template-columns:repeat(6,1fr);gap:calc(6*var(--u))}
.ld-sw-item{display:flex;flex-direction:column;align-items:center;gap:4px}
.ld-sw-item small{font-size:max(10.5px,calc(10.5*var(--u)));color:rgba(220,228,242,.78);line-height:1;white-space:nowrap}
.ld-sw{all:unset;cursor:pointer;width:100%;aspect-ratio:1;border-radius:50%;border:2px solid rgba(255,255,255,.28);box-shadow:inset 0 2px 6px rgba(255,255,255,.42),0 2px 8px rgba(0,0,0,.38);transition:transform .16s,border-color .16s,box-shadow .16s;box-sizing:border-box}
.ld-sw:hover{transform:scale(1.08)}
.ld-sw.on{border-color:#fff;transform:scale(1.1);box-shadow:0 0 0 2px rgba(216,168,255,.8),inset 0 2px 6px rgba(255,255,255,.55)}
.ld-note{margin-top:4px;font-size:max(10px,calc(10.5*var(--u)));color:rgba(224,232,248,.76);line-height:1.3}
.ld-toggles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(5*var(--u))}
.ld-tog{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;padding:calc(5.5*var(--u)) calc(6*var(--u));border-radius:999px;font-size:max(10px,calc(11*var(--u)));color:rgba(220,228,242,.72);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);white-space:nowrap}
.ld-tog.on{background:rgba(61,242,142,.18);border-color:rgba(94,246,162,.55);color:#bdfcd8}
.ld-plate-row{display:flex;align-items:center;gap:calc(6*var(--u))}
.ld-plate-input{flex:1;min-width:0;box-sizing:border-box;background:rgba(6,8,16,.68);border:1.5px solid rgba(253,224,71,.42);border-radius:calc(9*var(--u));padding:calc(6.5*var(--u)) calc(10*var(--u));color:#fde047;font:800 max(12px,calc(13.5*var(--u)))/1.2 "JetBrainsMono",monospace;letter-spacing:.12em;text-transform:uppercase;outline:none;user-select:text}
.ld-plate-input:focus{border-color:#fde047;box-shadow:0 0 0 2px rgba(253,224,71,.22)}
.ld-spec-mini{margin-top:calc(7*var(--u));padding:calc(7*var(--u)) calc(9*var(--u));border-radius:calc(10*var(--u));background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.09);display:flex;flex-direction:column;gap:3px;font-size:max(10px,calc(11*var(--u)))}
.ld-spec-line{display:flex;justify-content:space-between;color:rgba(224,232,246,.76)}
.ld-spec-line b{font-family:"JetBrainsMono",monospace;color:#f5eee4;font-weight:600}
.ld-spec-total{display:flex;justify-content:space-between;align-items:center;margin-top:3px;padding-top:4px;border-top:1px solid rgba(255,255,255,.12);color:#fff;font-weight:700}
.ld-spec-total b{font-family:"JetBrainsMono",monospace;color:#fde047;font-size:max(12px,calc(13.5*var(--u)))}
.ld-row{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:calc(8*var(--u));padding:calc(6.5*var(--u)) calc(9*var(--u));border-radius:calc(10*var(--u));background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.11);transition:background .16s,border-color .16s}
.ld-row:hover{background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.26)}
.theme-setglass .ld-row.on{background:rgba(92,216,238,.22);border-color:#98ecff;box-shadow:0 0 12px rgba(92,216,238,.24)}
.theme-vespa .ld-row.on{background:linear-gradient(135deg,rgba(158,98,255,.32),rgba(240,84,158,.22));border-color:#d8a8ff;box-shadow:0 0 12px rgba(158,98,255,.28)}
.ld-row .l{display:flex;align-items:center;gap:calc(7*var(--u));min-width:0}
.ld-row .meta{display:flex;flex-direction:column;min-width:0}
.ld-row .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:max(11px,calc(12.2*var(--u)));color:#f2f6fc}
.ld-row .sub{font:500 max(9.5px,calc(10*var(--u)))/1.1 "JetBrainsMono",monospace;color:rgba(202,220,242,.78)}
.ld-pill{flex:none;font:700 max(9.5px,calc(10*var(--u)))/1 "JetBrainsMono",monospace;padding:calc(4*var(--u)) calc(7*var(--u));border-radius:999px}
.ld-pill.DONE{background:rgba(61,242,142,.2);color:#5ef6a2;border:1px solid rgba(61,242,142,.5)}
.ld-pill.LIVE{background:rgba(92,216,238,.24);color:#8ceeff;border:1px solid rgba(92,216,238,.55)}
.ld-pill.NEXT{background:rgba(255,255,255,.08);color:#a6b2c6;border:1px solid rgba(255,255,255,.18)}
.ld-chk{width:calc(15*var(--u));height:calc(15*var(--u));border-radius:calc(4.5*var(--u));border:1.5px solid rgba(255,255,255,.35);display:grid;place-items:center;font-size:max(9.5px,calc(10.5*var(--u)));flex:none;color:#0a1510}
.ld-chk.on{background:#3df28e;border-color:#72ffae}
.ld-pbar{height:5px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden;margin-bottom:calc(7*var(--u))}
.ld-pbar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#5cd8ee,#3df28e);transition:width .25s ease}
.ld-ghead{display:flex;align-items:center;gap:5px;font-size:max(9.5px,calc(10.5*var(--u)));font-weight:700;letter-spacing:.08em;color:rgba(218,228,244,.72);margin:calc(6*var(--u)) 0 calc(4*var(--u))}
.ld-ghead i{width:6px;height:6px;border-radius:50%;display:inline-block}
.ld-lut-card{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:flex;flex-direction:column;gap:calc(5*var(--u));padding:calc(8*var(--u)) calc(10*var(--u));border-radius:calc(11*var(--u));background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);transition:background .16s,border-color .16s}
.ld-lut-card:hover{background:rgba(255,255,255,.12)}
.ld-lut-card.on{background:rgba(92,216,238,.20);border-color:#98ecff;box-shadow:0 0 14px rgba(92,216,238,.24)}
.ld-lut-top{display:flex;justify-content:space-between;align-items:center}
.ld-lut-top b{font-size:max(11.5px,calc(13*var(--u)));color:#fff}
.ld-lut-top span{font:600 max(9.5px,calc(10.5*var(--u)))/1 "JetBrainsMono",monospace;color:rgba(210,232,250,.82)}
.ld-lut-strip{height:6px;border-radius:999px;width:100%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
.ld-cam-bar{margin-top:calc(9*var(--u));padding-top:calc(8*var(--u));border-top:1px solid rgba(255,255,255,.10);display:flex;align-items:center;gap:calc(4*var(--u))}
.ld-cam-bar span{font-size:max(9.5px,calc(10.5*var(--u)));color:rgba(205,218,238,.58);margin-right:2px;white-space:nowrap}
.ld-cam-btn{all:unset;flex:1;cursor:pointer;text-align:center;padding:calc(4.5*var(--u)) calc(3*var(--u));border-radius:calc(7*var(--u));font-size:max(10px,calc(11*var(--u)));color:rgba(224,232,248,.76);background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);white-space:nowrap;transition:background .14s,color .14s,border-color .14s}
.ld-cam-btn:hover{background:rgba(255,255,255,.16);color:#fff}
.ld-cam-btn.on{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.48);color:#fff;font-weight:700}
.ld-actions{margin-top:calc(8*var(--u));display:grid;grid-template-columns:1.25fr 1fr;gap:calc(6*var(--u))}
.ld-toast{position:absolute;left:50%;bottom:calc(100% + 9px);transform:translateX(-50%) translateY(6px);padding:5px 12px;border-radius:999px;background:rgba(10,16,28,.94);border:1px solid rgba(152,236,255,.55);box-shadow:0 8px 24px rgba(0,0,0,.55);color:#fff;font-size:max(10.5px,calc(11.5*var(--u)));font-weight:700;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;z-index:28}
.ld-toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
.ld-foot{margin-top:calc(8*var(--u));display:flex;justify-content:space-between;align-items:center;font-size:max(9.5px,calc(10.5*var(--u)));color:rgba(224,232,246,.72)}
.ld-pill-fab{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:calc(8*var(--u));padding:calc(10*var(--u)) calc(14*var(--u));border-radius:999px;background:rgba(16,20,34,.90);border:1px solid rgba(210,230,255,.42);color:#f4f7ff;font-size:max(12px,calc(13*var(--u)));font-weight:700;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 8px 28px rgba(0,0,0,.52);transition:background .16s,border-color .16s,transform .16s}
.ld-pill-fab:hover{background:rgba(28,36,58,.95);border-color:#ffd696;transform:translateY(-1px)}
.ld-pill-fab kbd{padding:1px 6px;border:1px solid rgba(255,214,150,.45);border-radius:4px;background:rgba(0,0,0,.38);font:700 .86em/1.25 "JetBrainsMono",monospace;color:#ffd696}
.ld-wrap button:focus-visible,.ld-wrap input:focus-visible,.ld-app-modal button:focus-visible,.ld-app-modal a:focus-visible{outline:2px solid #ffd696;outline-offset:2px}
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
.ld-qr-btns{display:flex;align-items:center;gap:6px;margin-top:2px}
.ld-qr-play{all:unset;align-self:flex-start;cursor:pointer;padding:calc(5*var(--u)) calc(10*var(--u));border-radius:999px;background:linear-gradient(135deg,rgba(158,98,255,.45),rgba(92,216,238,.36));border:1px solid rgba(206,234,255,.55);color:#fff;font-size:max(10.5px,calc(11.5*var(--u)));font-weight:700;white-space:nowrap}
.ld-qr-play.sec{background:rgba(31,61,52,.85);border-color:rgba(243,214,95,.55);color:#f3d65f}
.ld-qr-play:hover{filter:brightness(1.15)}
.ld-qr-modal,.ld-app-modal{--u:calc(var(--s,1)*1px);position:absolute;inset:0;z-index:48;background:rgba(5,7,14,.92);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);display:grid;place-items:center;pointer-events:auto}
.ld-app-modal{z-index:50;padding:calc(22*var(--u))}
.ld-app-win{width:100%;height:100%;border-radius:calc(20*var(--u));overflow:hidden;display:flex;flex-direction:column;background:#090b12;border:1.5px solid rgba(200,224,255,.35);box-shadow:0 28px 90px rgba(0,0,0,.8)}
.ld-app-bar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(10*var(--u)) calc(16*var(--u));background:linear-gradient(180deg,rgba(24,30,48,.96),rgba(14,18,30,.96));border-bottom:1px solid rgba(255,255,255,.12)}
.ld-app-left{display:flex;align-items:center;gap:10px}
.ld-traffic{display:flex;gap:6px}
.ld-traffic i{width:11px;height:11px;border-radius:50%;display:block}
.ld-app-switch{display:flex;gap:4px;padding:3px;border-radius:999px;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.12)}
.ld-app-switch button{all:unset;cursor:pointer;padding:5px 12px;border-radius:999px;font-size:max(11.5px,calc(13*var(--u)));font-weight:700;color:rgba(220,230,248,.72)}
.ld-app-switch button.on{background:linear-gradient(135deg,rgba(158,98,255,.45),rgba(92,216,238,.38));color:#fff}
.ld-app-right{display:flex;align-items:center;gap:8px}
.ld-app-right a,.ld-app-right button{all:unset;cursor:pointer;padding:6px 13px;border-radius:999px;font-size:max(11.5px,calc(13*var(--u)));font-weight:700;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.24)}
.ld-app-right button.close{background:rgba(226,75,75,.28);border-color:rgba(255,140,140,.5)}
.ld-app-frame{flex:1;width:100%;height:100%;border:0;background:#0a0b12}
.ld-qr-modal-inner{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(48*var(--u));padding:calc(44*var(--u));border-radius:calc(32*var(--u));background:rgba(14,18,32,.96);border:1.5px solid rgba(244,184,106,.55);box-shadow:0 28px 90px rgba(0,0,0,.75);max-width:92vw}
.ld-qr-big{display:flex;flex-direction:column;align-items:center;gap:calc(16*var(--u));text-align:center;color:#f7f2e8}
.ld-qr-big .pic{width:calc(400*var(--u));height:calc(400*var(--u));min-width:240px;min-height:240px;border-radius:calc(22*var(--u));background:#fff;padding:calc(14*var(--u));box-sizing:border-box;box-shadow:0 12px 36px rgba(0,0,0,.45)}
.ld-qr-big .pic svg{width:100%;height:100%;display:block}
.ld-qr-big b{font:800 max(18px,calc(30*var(--u)))/1.2 "NotoSerifTC",serif;color:#fff}
.ld-qr-big span{font-size:max(12px,calc(15*var(--u)));color:rgba(232,238,250,.85);word-break:break-all;max-width:38ch}
.ld-qr-close{position:absolute;top:calc(32*var(--u));right:calc(36*var(--u));all:unset;cursor:pointer;padding:calc(12*var(--u)) calc(22*var(--u));border-radius:999px;background:rgba(255,255,255,.16);border:1.5px solid rgba(255,255,255,.42);color:#fff;font-weight:700;font-size:max(14px,calc(18*var(--u)))}
.ld-gear-grid .ld-row{padding:calc(5.5*var(--u)) calc(8*var(--u))}
body.idle .ld-wrap{cursor:default}
body.touch .ld-wrap{right:max(12px,env(safe-area-inset-right));width:min(316px,56vw);min-width:268px;max-width:min(326px,86vw);max-height:calc(100% - 76px);display:flex;flex-direction:column}
body.touch .ld-wrap.collapsed{width:auto;min-width:0;max-height:none}
body.touch .ld-card{max-height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;backdrop-filter:none;-webkit-backdrop-filter:none;padding:12px;border-radius:14px}
body.touch .ld-pride-bar{margin:-12px -12px 10px}
body.touch .ld-wrap.theme-vespa .ld-card{background:linear-gradient(160deg,rgba(20,16,32,.94),rgba(11,11,18,.96))}
body.touch .ld-wrap.theme-setglass .ld-card{background:linear-gradient(155deg,rgba(24,36,54,.94),rgba(14,22,36,.96))}
body.touch .ld-wrap.theme-safepride .ld-card{background:linear-gradient(160deg,rgba(18,22,46,.95),rgba(10,12,26,.97))}
body.touch .ld-head{gap:6px;margin-bottom:8px}
body.touch .ld-iconbtn{min-height:32px;padding:0 9px;display:inline-flex;align-items:center;justify-content:center;font-size:11px}
body.touch .ld-tab{min-height:32px;display:grid;place-items:center;font-size:11.5px;padding:4px}
body.touch .ld-sec{margin-top:9px}
body.touch .ld-lbl{font-size:11px;margin-bottom:5px}
body.touch .ld-grid{gap:6px}
body.touch .ld-gear-grid{grid-template-columns:1fr}
body.touch .ld-btn{min-height:34px;padding:6px 8px;border-radius:10px;font-size:12px;line-height:1.2}
body.touch .ld-btn.cta{min-height:36px;padding:7px 12px}
body.touch .ld-row{min-height:34px;padding:6px 10px;border-radius:10px;gap:8px}
body.touch .ld-chk{width:16px;height:16px;min-width:16px;min-height:16px;border-radius:5px;font-size:11px}
body.touch .ld-pill{padding:4px 8px;font-size:10px}
body.touch .ld-swatches{gap:7px}
body.touch .ld-sw{min-width:32px;min-height:32px}
body.touch .ld-cam-btn{min-height:30px;display:grid;place-items:center;font-size:11px}
body.touch .ld-tog{min-height:30px;font-size:11px}
body.touch .ld-plate-input{min-height:34px;font-size:13px}
body.touch .ld-foot{margin-top:8px;font-size:10.5px}
body.touch .ld-pill-fab{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(16,20,34,.92);min-height:40px;padding:8px 14px;font-size:13px}
body.touch .ld-btn,body.touch .ld-row,body.touch .ld-sw,body.touch .ld-iconbtn,body.touch .ld-tab,body.touch .ld-cam-btn,body.touch .ld-tog,body.touch .ld-pill-fab,body.touch .ld-qr-card,body.touch .ld-qr-play{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
body.touch .ld-qr-dock{right:max(14px,env(safe-area-inset-right));bottom:max(44px,calc(env(safe-area-inset-bottom) + 36px));gap:10px}
body.touch .ld-qr-card{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(16,20,34,.92);padding:8px 10px 8px 8px;gap:8px}
body.touch .ld-qr-box{width:54px;height:54px;min-width:54px;min-height:54px;padding:3px}
body.touch .ld-qr-meta{white-space:normal;max-width:128px}
body.touch .ld-qr-meta em,body.touch .ld-qr-meta b{white-space:nowrap}
body.touch .ld-qr-meta small,body.touch .ld-qr-play{display:none}
body.touch .ld-qr-modal,body.touch .ld-app-modal{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(5,7,14,.95);padding:10px}
body.touch .ld-qr-modal-inner{gap:18px;padding:18px;max-width:92vw;max-height:86vh;overflow:auto}
body.touch .ld-qr-big .pic{width:min(34vw,180px);height:min(34vw,180px);min-width:120px;min-height:120px;padding:8px}
body.touch .ld-qr-big span{font-size:11px}
@media (orientation:portrait){
  body.touch .ld-wrap{width:min(316px,84vw);max-height:calc(100% - 14px)}
  body.touch .ld-wrap.collapsed{width:auto;max-height:none}
  body.touch .ld-card{padding:10px}
  body.touch .ld-pride-bar{margin:-10px -10px 8px}
  body.touch .ld-qr-dock{left:50%;right:auto;transform:translateX(-50%);bottom:16px;gap:12px;justify-content:center}
  body.touch .ld-qr-card{flex-direction:column;align-items:center;padding:8px;gap:6px;text-align:center}
  body.touch .ld-qr-meta{max-width:110px;align-items:center}
  body.touch .ld-qr-meta em{font-size:9px}
  body.touch .ld-qr-meta b{font-size:12px}
  body.touch .ld-qr-box{width:84px;height:84px;min-width:84px;min-height:84px;padding:4px}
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
  if (changed && sceneId.startsWith('vespa')) {
    Object.assign(LIVE.vespa, patch);
  }
  if (changed && _syncRender && _activeScene === sceneId) {
    // Avoid re-rendering while user is actively typing in the license plate input
    const ae = typeof document !== 'undefined' ? document.activeElement : null;
    if (!ae || !ae.classList || !ae.classList.contains('ld-plate-input')) _syncRender();
  }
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
  const SAFEPRIDE_URL = apps.safepride || 'https://leejast5899-wq.github.io/coming-out-app/';
  const SETGLASS_URL = apps.setglass || 'https://leejast5899-wq.github.io/e915-vespa-setglass-deck/setglass/';
  const localAppSrc = (which) => {
    const isFile = typeof location !== 'undefined' && location.protocol === 'file:';
    if (which === 'safepride') return SAFEPRIDE_URL;
    if (which === 'previs') return isFile ? `${SETGLASS_URL}?tab=previs` : './setglass/?tab=previs';
    if (isFile) return which === 'vespa' ? VESPA_URL : SETGLASS_URL;
    return which === 'vespa' ? './vespa/' : './setglass/';
  };
  const qrDock = document.createElement('div');
  qrDock.className = 'ld-qr-dock off';
  qrDock.innerHTML = `
    <div class="ld-qr-card" data-open-qr="1" title="點擊放大全螢幕 QR 供台下掃描">
      <div class="ld-qr-box">${qrSvg(VESPA_URL)}</div>
      <div class="ld-qr-meta"><em>APP 01 · 掃碼試玩</em><b>Vespa Pride 3D</b><small>點 QR 放大全螢幕</small><button class="ld-qr-play" type="button" data-open-app="vespa">${SF.play} 簡報內直接試玩</button></div>
    </div>
    <div class="ld-qr-card" data-open-qr="1" title="點擊放大全螢幕 QR 供台下掃描">
      <div class="ld-qr-box">${qrSvg(SAFEPRIDE_URL)}</div>
      <div class="ld-qr-meta"><em>APP 02 · 掃碼試玩</em><b>SafePride 同志友善安全地圖</b><small>點 QR 放大全螢幕</small><div class="ld-qr-btns"><button class="ld-qr-play" type="button" data-open-app="safepride">${SF.play} 打開 SafePride 實機</button></div></div>
    </div>`;
  for (const ev of ['pointerdown', 'pointerup', 'click']) qrDock.addEventListener(ev, stop);
  qrDock.addEventListener('click', (e) => {
    const playBtn = e.target.closest('[data-open-app]');
    if (playBtn) {
      e.stopPropagation();
      openAppModal(ui, deck, playBtn.dataset.openApp, localAppSrc, VESPA_URL, SAFEPRIDE_URL);
      return;
    }
    openQrModal(ui, VESPA_URL, SAFEPRIDE_URL);
  });
  ui.append(qrDock);

  const isTouch = document.body.classList.contains('touch') || matchMedia('(pointer:coarse)').matches;
  let collapsed = isTouch;
  let curScene = '';
  let lastPhone = false;
  let vespaTab = 'model';
  let setTab = 'shots';
  let prideTab = 'map';
  let activeCam = 'hero';
  let toastTimer = null;

  const showToast = (msg) => {
    const el = wrap.querySelector('.ld-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 1400);
  };

  // Isolate keyboard typing inside plate input from slide navigation shortcuts
  for (const kev of ['keydown', 'keyup', 'keypress']) {
    wrap.addEventListener(kev, (e) => {
      if (e.target && e.target.tagName === 'INPUT') {
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
      }
    });
  }
  wrap.addEventListener('input', (e) => {
    const inp = e.target.closest('.ld-plate-input');
    if (!inp) return;
    const cleaned = inp.value.toUpperCase().replace(/[^A-Z0-9\-\s]/g, '').slice(0, 10);
    if (inp.value !== cleaned) inp.value = cleaned;
    syncVespaBuild({ plateText: cleaned || 'PRIDE-946' }, true);
  });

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
  let lastWheelStep = 0;
  canvas.addEventListener('wheel', (e) => {
    // Plain wheel behaves like a normal presentation deck (advance / back);
    // Shift/Ctrl/Meta + wheel zooms the 3D showcase inside tight, safe limits.
    if (ORBIT.enabled && (e.shiftKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      ORBIT.tzoom = Math.max(0.82, Math.min(1.22, ORBIT.tzoom + e.deltaY * 0.0006));
      return;
    }
    if (Math.abs(e.deltaY) < 12) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheelStep < 420) return;
    lastWheelStep = now;
    deck.audio && deck.audio.unlock && deck.audio.unlock();
    if (e.deltaY > 0) deck.advance();
    else deck.back();
  }, { passive: false });

  function renderPanel() {
    const isVespa = curScene.startsWith('vespa');
    const isPride = curScene.startsWith('pride');
    const themeCls = isVespa ? 'theme-vespa' : isPride ? 'theme-safepride' : 'theme-setglass';
    wrap.className = `ld-wrap ${themeCls}${collapsed ? ' collapsed' : ''}${(!LIVE_SCENES.has(curScene) || lastPhone) ? ' off' : ''}`;
    if (!LIVE_SCENES.has(curScene) || lastPhone) return;

    if (collapsed) {
      const lbl = isVespa ? '展開 Vespa 控制台' : isPride ? '展開 SafePride 控制台' : '展開 SetGlass 控制台';
      wrap.innerHTML = `<button class="ld-pill-fab" data-act="toggle" title="展開控制台 (C)">${SF.expandPanel} ${lbl} <kbd>C</kbd></button>`;
      return;
    }

    let headHtml = '';
    let tabsHtml = '';
    let bodyHtml = '';
    let camBarHtml = '';
    let actionsHtml = '';

    if (isVespa) {
      const v = LIVE.vespa;
      const activeVariant = v.manual ? v.variant : (LIVE[curScene]?.variant || v.variant);
      const activePaint = v.manual ? v.paint : (LIVE[curScene]?.paint || v.paint);
      const activeCal = v.manual ? v.caliper : (LIVE[curScene]?.caliper || v.caliper);
      const activeShk = v.manual ? v.shock : (LIVE[curScene]?.shock || v.shock);
      const activeExh = v.manual ? v.exhaust : (LIVE[curScene]?.exhaust || v.exhaust);
      const activeStage = LIVE.vespastage.stage || v.stage;
      const budget = calcVespaBudget({ paint: activePaint, caliper: activeCal, shock: activeShk, exhaust: activeExh });
      const vMeta = VARIANT_META.find((x) => x.id === activeVariant) || VARIANT_META[0];
      const pMeta = PAINT_META.find((x) => x.id === activePaint) || PAINT_META[0];

      headHtml = `
        <div class="ld-pride-bar"></div>
        <div class="ld-head">
          <div class="ld-app-id">
            <span class="ld-dot"></span>
            <div class="ld-app-titles">
              <b>Vespa Pride 3D</b>
              <span>示意 NT$ ${budget.total.toLocaleString()}</span>
            </div>
          </div>
          <div class="ld-hbtns">
            <button class="ld-iconbtn app-launch" data-act="openApp" data-val="vespa" title="在簡報內開啟完整版 Vespa 線上改車">${SF.expand} 打開完整實機</button>
            <button class="ld-iconbtn" data-act="resetCam" title="重置 3D 視角">${SF.reset}</button>
            <button class="ld-iconbtn" data-act="toggle" title="收合面板 (C)" aria-label="收合面板">${SF.collapse}</button>
          </div>
        </div>`;

      tabsHtml = `
        <div class="ld-tabs">
          <button class="ld-tab${vespaTab === 'model' ? ' on' : ''}" data-act="vtab" data-val="model">01 挑車換色</button>
          <button class="ld-tab${vespaTab === 'chassis' ? ' on' : ''}" data-act="vtab" data-val="chassis">02 換零件</button>
          <button class="ld-tab${vespaTab === 'stage' ? ' on' : ''}" data-act="vtab" data-val="stage">03 場景車牌</button>
        </div>`;

      if (vespaTab === 'model') {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>選擇車型</span><strong>${vMeta.label}</strong></div>
            <div class="ld-grid">${VARIANT_META.map((m, i) => `
              <button class="ld-btn card${i === 4 ? ' span2' : ''}${activeVariant === m.id ? ' on' : ''}" data-act="variant" data-val="${m.id}">
                <b>${m.label}</b><small>${m.sub}</small>
              </button>`).join('')}
            </div>
          </div>
          <div class="ld-sec">
            <div class="ld-lbl"><span>選擇車身顏色（免費）</span><strong>${pMeta.label}</strong></div>
            <div class="ld-swatches">${PAINT_META.map((p) => `<div class="ld-sw-item"><button class="ld-sw${activePaint === p.id ? ' on' : ''}" style="background:${p.grad}" title="${p.label}" aria-label="${p.label}" data-act="paint" data-val="${p.id}"></button><small>${p.short}</small></div>`).join('')}</div>
          </div>
          <div class="ld-sec">
            <div class="ld-toggles">
              <button class="ld-tog${v.spin ? ' on' : ''}" data-act="spin">${v.spin ? `${SF.pause} 旋轉中` : `${SF.play} 展台轉`}</button>
              <button class="ld-tog${v.flag ? ' on' : ''}" data-act="flag">${SF.flag} 彩虹旗</button>
              <button class="ld-tog${v.headBeam ? ' on' : ''}" data-act="beam">${SF.beam} 頭燈束</button>
            </div>
          </div>`;
      } else if (vespaTab === 'chassis') {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>前煞車（卡鉗）</span><strong>${(CALIPER_META.find((c) => c.id === activeCal) || CALIPER_META[0]).label}</strong></div>
            <div class="ld-grid c3">${CALIPER_META.map((c) => `<button class="ld-btn${activeCal === c.id ? ' on' : ''}" data-act="caliper" data-val="${c.id}"><i class="ld-cchip" style="background:${c.hex}"></i>${c.label.replace('Brembo ', '')}</button>`).join('')}</div>
          </div>
          <div class="ld-sec">
            <div class="ld-lbl"><span>後避震</span><strong>${(SHOCK_META.find((s) => s.id === activeShk) || SHOCK_META[0]).label}</strong></div>
            <div class="ld-grid c3">${SHOCK_META.map((s) => `<button class="ld-btn${activeShk === s.id ? ' on' : ''}" data-act="shock" data-val="${s.id}"><i class="ld-cchip" style="background:${s.hex}"></i>${s.label.replace('Öhlins ', '')}</button>`).join('')}</div>
          </div>
          <div class="ld-sec">
            <div class="ld-lbl"><span>排氣管（換聲浪）</span><strong>${(EXHAUST_META.find((e) => e.id === activeExh) || EXHAUST_META[0]).label}</strong></div>
            <div class="ld-grid">${EXHAUST_META.map((e) => `<button class="ld-btn${activeExh === e.id ? ' on' : ''}" data-act="exhaust" data-val="${e.id}">${e.label}</button>`).join('')}</div>
          </div>
          <div class="ld-spec-mini">
            <div class="ld-spec-total"><span>參考總額（含基礎套件 $17,900）</span><b>NT$ ${budget.total.toLocaleString()}</b></div>
            <div class="ld-note">※ 僅供零件價格參考，不含車價、工資與驗車</div>
          </div>`;
      } else {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>切換背景場景</span><strong>${(STAGE_META.find((g) => g.id === activeStage) || STAGE_META[0]).label}</strong></div>
            <div class="ld-grid">${STAGE_META.map((g) => `
              <button class="ld-btn card${activeStage === g.id ? ' on' : ''}" data-act="stage" data-val="${g.id}">
                <b>${g.label}</b><small>${g.sub.split(' × ')[0]}</small>
              </button>`).join('')}
            </div>
          </div>
          <div class="ld-sec">
            <div class="ld-lbl"><span>輸入專屬車牌（3D 立刻改）</span><strong>${v.plateText}</strong></div>
            <div class="ld-plate-row">
              <input class="ld-plate-input" type="text" maxlength="10" value="${v.plateText}" placeholder="PRIDE-946" aria-label="專屬車牌" />
            </div>
          </div>
          <div class="ld-spec-mini">
            ${budget.items.map(([k, pr]) => `<div class="ld-spec-line"><span>${k}</span><b>$${pr.toLocaleString()}</b></div>`).join('')}
            <div class="ld-spec-total"><span>參考零件總額</span><b>NT$ ${budget.total.toLocaleString()}</b></div>
            <div class="ld-note">※ 僅供零件價格參考，不含車價、工資與驗車</div>
          </div>`;
      }

      camBarHtml = `
        <div class="ld-cam-bar">
          <span>視角</span>
          ${VESPA_CAM_PRESETS.map((p) => `<button class="ld-cam-btn${activeCam === p.id ? ' on' : ''}" data-act="cam" data-val="${p.id}">${p.label}</button>`).join('')}
        </div>`;

      actionsHtml = `
        <div class="ld-actions">
          <button class="ld-btn cta" data-act="rev">${SF.flame} 催油門試聽</button>
          <button class="ld-btn" data-act="random">${SF.dice} 隨機幫我配</button>
        </div>`;
    } else if (curScene === 'pridemap') {
      const pm = LIVE.pridemap;
      const list = SAFEPRIDE_SPOTS.filter((s) => pm.filter === 'all' || s.type === pm.filter);
      const sel = SAFEPRIDE_SPOTS.find((s) => s.id === pm.selectedId) || SAFEPRIDE_SPOTS[0];
      headHtml = `
        <div class="ld-pride-bar"></div>
        <div class="ld-head">
          <div class="ld-app-id">
            <span class="ld-dot"></span>
            <div class="ld-app-titles">
              <b>SafePride 安全地圖</b>
              <span>⭐ ${pm.coins}　💎 ${pm.gems}　·　文大華岡</span>
            </div>
          </div>
          <div class="ld-hbtns">
            <button class="ld-iconbtn app-launch" data-act="openApp" data-val="safepride" title="開啟 SafePride 線上實機">${SF.expand} 實機</button>
            <button class="ld-iconbtn" data-act="resetCam" title="重置 3D 視角">${SF.reset}</button>
            <button class="ld-iconbtn" data-act="toggle" title="收合面板 (C)" aria-label="收合面板">${SF.collapse}</button>
          </div>
        </div>`;

      tabsHtml = `
        <div class="ld-tabs">
          <button class="ld-tab${prideTab === 'map' ? ' on' : ''}" data-act="prtab" data-val="map">01 安全地圖</button>
          <button class="ld-tab${prideTab === 'report' ? ' on' : ''}" data-act="prtab" data-val="report">02 匿名回報</button>
          <button class="ld-tab${prideTab === 'stats' ? ' on' : ''}" data-act="prtab" data-val="stats">03 改善數據</button>
        </div>`;

      if (prideTab === 'map') {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-sp-chip-row">
              <button class="ld-btn${pm.filter === 'all' ? ' on' : ''}" data-act="pfilter" data-val="all">全部 10</button>
              <button class="ld-btn${pm.filter === 'friendly' ? ' on' : ''}" data-act="pfilter" data-val="friendly">友善 7</button>
              <button class="ld-btn${pm.filter === 'warning' ? ' on' : ''}" data-act="pfilter" data-val="warning">提醒 3</button>
            </div>
            <div class="ld-sp-list">
              ${list.map((sp) => `
                <button class="ld-row${sp.id === sel.id ? ' on' : ''}" data-act="pspot" data-val="${sp.id}">
                  <span class="l">
                    <i class="ld-cchip" style="background:${sp.color}"></i>
                    <span class="meta"><span class="t">${sp.short}</span><span class="sub">${sp.zone}</span></span>
                  </span>
                  <span class="ld-pill ${sp.type === 'friendly' ? 'DONE' : 'NEXT'}">+${sp.confirmations}</span>
                </button>`).join('')}
            </div>
          </div>
          <div class="ld-sec">
            <button class="ld-btn cta" style="width:100%" data-act="proute">${pm.showRoute ? '🛡️ 隱藏綠色安全路線' : '🛡️ 規劃安全路線'}</button>
          </div>`;
      } else if (prideTab === 'report') {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>匿名回報演練</span><strong>已投 ${pm.anonDrops.length} / 6</strong></div>
            <button class="ld-btn cta" style="width:100%;margin-bottom:6px" data-act="pdrop">📍 模擬匿名回報（模糊 30–50m）</button>
            <button class="ld-btn" style="width:100%" data-act="pclear">清空模擬標記</button>
            <div class="ld-sp-quote">
              自動模糊 30–50 公尺保護通報者
              <small>滿 3 人核實才轉正式提醒 · 60 秒冷卻防洗版 · 30 天自動到期</small>
            </div>
          </div>`;
      } else {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>文大暗巷照明改善連署</span><strong>${pm.petitions} 票</strong></div>
            <button class="ld-btn cta" style="width:100%;margin-bottom:6px" data-act="ppetition">🔥 支持文大暗巷連署 (+15⭐)</button>
            <div class="ld-spec-mini">
              <div class="ld-spec-line"><span>友善亮燈據點</span><b>7 處</b></div>
              <div class="ld-spec-line"><span>待核實／已確認提醒</span><b>1 / 2 處</b></div>
              <div class="ld-spec-line"><span>目前累積守護金幣</span><b>⭐ ${pm.coins} · 💎 ${pm.gems}</b></div>
              <div class="ld-note">※ 本機暫存示範，跨裝置雲端同步預計二期接 Supabase</div>
            </div>
          </div>`;
      }

      camBarHtml = `
        <div class="ld-cam-bar">
          <span>視角</span>
          ${SAFEPRIDE_CAM_PRESETS.map((p) => `<button class="ld-cam-btn${activeCam === p.id ? ' on' : ''}" data-act="cam" data-val="${p.id}">${p.label}</button>`).join('')}
        </div>`;
      actionsHtml = `
        <div class="ld-actions">
          <button class="ld-btn" data-act="openApp" data-val="safepride">${SF.expand} 打開 SafePride 實機</button>
          <button class="ld-btn" data-act="proute">${pm.showRoute ? '路線：開' : '路線：關'}</button>
        </div>`;
    } else if (curScene === 'prideshield') {
      const ps = LIVE.prideshield;
      const act5 = SAFEPRIDE_5D.find((x) => x.id === ps.active5d) || SAFEPRIDE_5D[0];
      headHtml = `
        <div class="ld-pride-bar"></div>
        <div class="ld-head">
          <div class="ld-app-id">
            <span class="ld-dot"></span>
            <div class="ld-app-titles">
              <b>5D 守護與脫身</b>
              <span>實境應變 · 假來電 · 氣象局偽裝</span>
            </div>
          </div>
          <div class="ld-hbtns">
            <button class="ld-iconbtn app-launch" data-act="openApp" data-val="safepride" title="開啟 SafePride 線上實機">${SF.expand} 實機</button>
            <button class="ld-iconbtn" data-act="resetCam" title="重置 3D 視角">${SF.reset}</button>
            <button class="ld-iconbtn" data-act="toggle" title="收合面板 (C)" aria-label="收合面板">${SF.collapse}</button>
          </div>
        </div>`;

      bodyHtml = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>4 大校園／通勤情境</span><strong>3D 手機同步</strong></div>
          <div class="ld-grid">${SAFEPRIDE_SCENARIOS.map((sc) => `
            <button class="ld-btn${ps.scenario === sc.id && ps.phoneMode === 'scenario' ? ' on' : ''}" style="font-size:max(10.8px,calc(11.6*var(--u)));padding:6px" data-act="pscenario" data-val="${sc.id}">${sc.label.split('／')[0]}</button>`).join('')}
          </div>
        </div>
        <div class="ld-sec">
          <div class="ld-lbl"><span>5D 旁觀者介入卡</span><strong>${act5.en}</strong></div>
          <div class="ld-grid" style="grid-template-columns:repeat(5,minmax(0,1fr));gap:4px">
            ${SAFEPRIDE_5D.map((st) => `<button class="ld-btn${ps.active5d === st.id ? ' on' : ''}" style="padding:6px 2px;font-size:max(10px,calc(11*var(--u)))" data-act="p5d" data-val="${st.id}">${st.zh.slice(0, 2)}</button>`).join('')}
          </div>
          <div class="ld-sp-quote">
            ${act5.bubble}
            <small>${act5.tip}</small>
          </div>
        </div>`;

      camBarHtml = `
        <div class="ld-cam-bar">
          <span>視角</span>
          ${SHIELD_CAM_PRESETS.map((p) => `<button class="ld-cam-btn${activeCam === p.id ? ' on' : ''}" data-act="cam" data-val="${p.id}">${p.label}</button>`).join('')}
        </div>`;
      actionsHtml = `
        <div class="ld-actions">
          <button class="ld-btn cta" data-act="pfakecall">📞 模擬 5 秒假來電</button>
          <button class="ld-btn" data-act="pdisguise">👁️ 一鍵偽裝氣象局</button>
        </div>`;
    } else if (curScene === 'setprevis') {
      const pv = LIVE.setprevis;
      const prMeta = PREVIS_PRESETS_META.find((p) => p.id === pv.preset) || PREVIS_PRESETS_META[1];
      headHtml = `
        <div class="ld-head">
          <div class="ld-app-id">
            <div class="ld-ring" style="background:rgba(31,61,52,0.85);border-radius:10px;border:1px solid rgba(243,214,95,0.45);display:grid;place-items:center">
              <em style="position:static;font-size:11px;color:#f3d65f">204</em>
            </div>
            <div class="ld-app-titles">
              <b>204 教室排燈</b>
              <span>點按鈕看 3D 即時變化</span>
            </div>
          </div>
          <div class="ld-hbtns">
            <button class="ld-iconbtn app-launch" data-act="openApp" data-val="previs" title="打開 204 教室 3D 排燈實機操作">${SF.expand} 打開實機</button>
            <button class="ld-iconbtn" data-act="resetCam" title="重置 3D 視角">${SF.reset}</button>
            <button class="ld-iconbtn" data-act="toggle" title="收合面板 (C)" aria-label="收合面板">${SF.collapse}</button>
          </div>
        </div>`;

      bodyHtml = `
        <div class="ld-sec">
          <div class="ld-lbl"><span>鏡頭遠近（藍框即時變化）</span><strong style="color:#93cfe9">${pv.focal}mm ${PREVIS_FOCAL_LABELS[pv.focal] || ''}</strong></div>
          <div class="ld-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">
            ${PREVIS_FOCALS.map((f) => `<button class="ld-tab${pv.focal === f ? ' on' : ''}" style="padding:7px 2px;line-height:1.2" data-act="pfocal" data-val="${f}"><b style="display:block;font-family:JetBrainsMono,monospace;font-size:11.5px">${f}mm</b><small style="font-size:10px;opacity:.88">${PREVIS_FOCAL_LABELS[f] || ''}</small></button>`).join('')}
          </div>
        </div>
        <div class="ld-sec">
          <div class="ld-lbl"><span>切換光線氣氛</span><strong style="color:#f3d65f">${prMeta.label}</strong></div>
          <div class="ld-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
            ${PREVIS_PRESETS_META.map((p) => `
              <button class="ld-row${pv.preset === p.id ? ' on' : ''}" style="padding:8px 10px" data-act="ppreset" data-val="${p.id}">
                <span class="l"><span class="meta"><span class="t">${p.label}</span><span class="sub">${p.sub}</span></span></span>
              </button>`).join('')}
          </div>
        </div>
        <div class="ld-sec">
          <button class="ld-row${pv.falseColor ? ' on' : ''}" style="width:100%" data-act="pfc">
            <span class="l"><span class="ld-chk${pv.falseColor ? ' on' : ''}">${pv.falseColor ? SF.check : ''}</span><span class="t">亮暗分色檢查（看過亮或太暗）</span></span>
          </button>
          <div class="ld-note">※ 可擺 8 盞燈、即時看反光，也能一鍵存成鏡位圖</div>
        </div>
        <div class="ld-sec">
          <button class="ld-btn cta" style="width:100%" data-act="openApp" data-val="previs">${SF.expand} 打開 204 教室實機操作</button>
        </div>`;

      camBarHtml = `
        <div class="ld-cam-bar">
          <span>視角</span>
          ${SETGLASS_CAM_PRESETS.map((p) => `<button class="ld-cam-btn${activeCam === p.id ? ' on' : ''}" data-act="cam" data-val="${p.id}">${p.label}</button>`).join('')}
        </div>`;
    } else {
      const shots = LIVE.setcall.shots;
      const pct = calcShotProgress(shots);
      const overallPct = calcOverallProgress();
      const gear = LIVE.setgear.gear;
      const doneGear = gear.filter((g) => g.checked).length;
      const circ = 94.25;
      const dashOff = (circ * (1 - overallPct / 100)).toFixed(1);

      headHtml = `
        <div class="ld-head">
          <div class="ld-app-id">
            <div class="ld-ring" title="今日《夜雨》整體拍攝進度（通告/到場/分鏡/器材）">
              <svg viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="3.2"/>
                <circle cx="18" cy="18" r="15" fill="none" stroke="#5cd8ee" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOff}"/>
              </svg>
              <em>${overallPct}%</em>
            </div>
            <div class="ld-app-titles">
              <b>SetGlass 助手</b>
              <span>《夜雨》大仁館 · 單機</span>
            </div>
          </div>
          <div class="ld-hbtns">
            <button class="ld-iconbtn app-launch" data-act="openApp" data-val="setglass" title="在簡報內開啟完整版 SetGlass App">${SF.expand} 實機 App</button>
            <button class="ld-iconbtn" data-act="resetCam" title="重置 3D 視角">${SF.reset}</button>
            <button class="ld-iconbtn" data-act="toggle" title="收合面板 (C)" aria-label="收合面板">${SF.collapse}</button>
          </div>
        </div>`;

      tabsHtml = `
        <div class="ld-tabs">
          <button class="ld-tab${setTab === 'shots' ? ' on' : ''}" data-act="stab" data-val="shots">通告分鏡</button>
          <button class="ld-tab${setTab === 'gear' ? ' on' : ''}" data-act="stab" data-val="gear">器材點交</button>
          <button class="ld-tab${setTab === 'lut' ? ' on' : ''}" data-act="stab" data-val="lut">實景 LUT</button>
        </div>`;

      if (setTab === 'shots') {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>S1 場示範（4 鏡進度）</span><strong>${pct}%</strong></div>
            <div class="ld-grid c1">${shots.map((sh, i) => `
              <button class="ld-row" data-act="shot" data-val="${i}">
                <span class="l">
                  <b style="font-family:JetBrainsMono,monospace;color:#8ceeff">${sh.id}</b>
                  <span class="meta"><span class="t">${sh.label}</span><span class="sub">${sh.time} · ${sh.lens}</span></span>
                </span>
                <span class="ld-pill ${sh.status}">${sh.status}</span>
              </button>`).join('')}
            </div>
            <div class="ld-note">※ 本機 localStorage 紀錄，完成後可複製摘要貼回群組</div>
          </div>
          <div class="ld-sec">
            <button class="ld-btn cta" style="width:100%" data-act="clap">${SF.slate} 現場打板（Action!）</button>
          </div>`;
      } else if (setTab === 'gear') {
        const ccuRows = gear.map((g, i) => ({ g, i })).filter(({ g }) => g.group === 'ccu');
        const selfRows = gear.map((g, i) => ({ g, i })).filter(({ g }) => g.group === 'self');
        const gPct = Math.round((doneGear / Math.max(1, gear.length)) * 100);
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>開拍點交進度</span><strong>${doneGear} / ${gear.length} (${gPct}%)</strong></div>
            <div class="ld-pbar"><i style="width:${gPct}%"></i></div>
            <div class="ld-ghead"><i style="background:#ffaf5a"></i>文大免費借用</div>
            <div class="ld-grid ld-gear-grid">${ccuRows.map(({ g, i }) => `
              <button class="ld-row" data-act="gear" data-val="${i}">
                <span class="l"><span class="ld-chk${g.checked ? ' on' : ''}">${g.checked ? SF.check : ''}</span><span class="t">${g.label}</span></span>
              </button>`).join('')}
            </div>
            <div class="ld-ghead"><i style="background:#3df28e"></i>自備 ZV-E1 與電池</div>
            <div class="ld-grid ld-gear-grid">${selfRows.map(({ g, i }) => `
              <button class="ld-row" data-act="gear" data-val="${i}">
                <span class="l"><span class="ld-chk${g.checked ? ' on' : ''}">${g.checked ? SF.check : ''}</span><span class="t">${g.label}</span></span>
              </button>`).join('')}
            </div>
          </div>`;
      } else {
        bodyHtml = `
          <div class="ld-sec">
            <div class="ld-lbl"><span>大仁館實景切燈與色調參考</span><strong>${(LUT_META.find((l) => l.id === LIVE.setgear.lut) || LUT_META[0]).label}</strong></div>
            <div class="ld-grid c1">${LUT_META.map((l) => `
              <button class="ld-lut-card${LIVE.setgear.lut === l.id ? ' on' : ''}" data-act="lut" data-val="${l.id}">
                <div class="ld-lut-top"><b>${l.label}</b><span>${l.temp}</span></div>
                <div class="ld-lut-strip" style="background:${l.grad}"></div>
              </button>`).join('')}
            </div>
          </div>`;
      }

      camBarHtml = `
        <div class="ld-cam-bar">
          <span>視角</span>
          ${SETGLASS_CAM_PRESETS.map((p) => `<button class="ld-cam-btn${activeCam === p.id ? ' on' : ''}" data-act="cam" data-val="${p.id}">${p.label}</button>`).join('')}
        </div>`;
    }

    wrap.innerHTML = `
      <div class="ld-toast"></div>
      <div class="ld-card">
        ${headHtml}
        ${tabsHtml}
        ${bodyHtml}
        ${camBarHtml}
        ${actionsHtml}
        <div class="ld-foot"><span>${SF.cursor} ${isTouch ? '拖曳轉 3D・雙指縮放' : '按 C 收合面板 · 拖曳旋轉 · 滾輪翻頁'}</span><span>離線預演</span></div>
      </div>`;
  }

  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    deck.audio && deck.audio.unlock && deck.audio.unlock();
    const act = btn.dataset.act, val = btn.dataset.val;
    if (act === 'toggle') { collapsed = !collapsed; playFoley('mech'); renderPanel(); return; }
    if (act === 'resetCam') { activeCam = 'hero'; ORBIT.reset(); playFoley('mech'); renderPanel(); showToast('視角已重置'); return; }
    if (act === 'openApp') { openAppModal(ui, deck, val, localAppSrc, VESPA_URL, SAFEPRIDE_URL); return; }
    if (act === 'vtab') { vespaTab = val; playFoley('mech'); renderPanel(); return; }
    if (act === 'stab') { setTab = val; playFoley('mech'); renderPanel(); return; }
    if (act === 'prtab') { prideTab = val; playFoley('mech'); renderPanel(); return; }
    if (act === 'cam') {
      const list = curScene.startsWith('vespa') ? VESPA_CAM_PRESETS : curScene === 'pridemap' ? SAFEPRIDE_CAM_PRESETS : curScene === 'prideshield' ? SHIELD_CAM_PRESETS : SETGLASS_CAM_PRESETS;
      const preset = list.find((p) => p.id === val) || list[0];
      activeCam = preset.id;
      ORBIT.tyaw = preset.yaw;
      ORBIT.tpitch = preset.pitch;
      ORBIT.tzoom = preset.zoom;
      playFoley('mech');
      renderPanel();
      return;
    }

    if (curScene.startsWith('vespa')) {
      if (act === 'variant') {
        const def = MODEL_DEFAULT_BUILD[val] || {};
        syncVespaBuild({ variant: val, ...def });
        playFoley('mech');
        renderPanel();
        showToast(`已切換 ${(VARIANT_META.find((m) => m.id === val) || {}).label || val}`);
        return;
      }
      if (act === 'spin') { syncVespaBuild({ spin: !LIVE.vespa.spin }); playFoley('mech'); renderPanel(); return; }
      if (act === 'flag') { syncVespaBuild({ flag: !LIVE.vespa.flag }); playFoley('mech'); renderPanel(); return; }
      if (act === 'beam') { syncVespaBuild({ headBeam: !LIVE.vespa.headBeam }); playFoley('lut'); renderPanel(); return; }
      if (act === 'paint') { syncVespaBuild({ paint: val }); playFoley('paint'); renderPanel(); showToast(`塗裝：${(PAINT_META.find((p) => p.id === val) || {}).label || val}`); return; }
      if (act === 'caliper') { syncVespaBuild({ caliper: val }); playFoley('mech'); renderPanel(); return; }
      if (act === 'shock') { syncVespaBuild({ shock: val }); playFoley('mech'); renderPanel(); return; }
      if (act === 'exhaust') { syncVespaBuild({ exhaust: val }); playFoley('mech'); renderPanel(); return; }
      if (act === 'stage') {
        syncVespaBuild({ stage: val });
        playFoley('lut');
        renderPanel();
        if (curScene !== 'vespastage') {
          const idx = deck.scenes.findIndex((s) => s.id === 'vespastage');
          if (idx >= 0) deck.jump(idx, 0);
        }
        showToast(`展台：${(STAGE_META.find((g) => g.id === val) || {}).label || val}`);
        return;
      }
      if (act === 'rev') {
        syncVespaBuild({ revUntil: performance.now() + 1450 });
        playFoley('rev');
        showToast('拉轉試車啟動');
        return;
      }
      if (act === 'random') {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
        syncVespaBuild({
          variant: pick(VARIANT_META),
          paint: pick(PAINT_META),
          caliper: pick(CALIPER_META),
          shock: pick(SHOCK_META),
          exhaust: pick(EXHAUST_META),
          revUntil: performance.now() + 900,
        });
        playFoley('paint');
        renderPanel();
        showToast('隨機神車配裝完成');
        return;
      }
    } else {
      if (act === 'shot') {
        LIVE.setcall.manual = true;
        const idx = +val;
        const order = ['NEXT', 'LIVE', 'DONE'];
        const sh = LIVE.setcall.shots[idx];
        sh.status = order[(order.indexOf(sh.status) + 1) % order.length];
        LIVE.setcall.panelDirty = true;
        playFoley(sh.status === 'DONE' ? 'check' : 'mech');
        renderPanel();
        showToast(`${sh.id} → ${sh.status}`);
        return;
      }
      if (act === 'clap') {
        LIVE.setcall.manual = true;
        LIVE.setcall.clapUntil = performance.now() + 650;
        playFoley('clap');
        const card = wrap.querySelector('.ld-card');
        if (card) { card.classList.add('flash'); setTimeout(() => card.classList.remove('flash'), 260); }
        showToast('Action! 現場打板');
        return;
      }
      if (act === 'lut') {
        LIVE.setgear.manual = true;
        LIVE.setgear.lut = val;
        LIVE.setgear.panelDirty = true;
        playFoley('lut');
        renderPanel();
        showToast(`LUT：${(LUT_META.find((l) => l.id === val) || {}).label || val}`);
        return;
      }
      if (act === 'gear') {
        LIVE.setgear.manual = true;
        const g = LIVE.setgear.gear[+val];
        g.checked = !g.checked;
        LIVE.setgear.panelDirty = true;
        playFoley(g.checked ? 'check' : 'uncheck');
        renderPanel();
        return;
      }
      if (act === 'pfocal') {
        LIVE.setprevis.manual = true;
        LIVE.setprevis.focal = +val;
        LIVE.setprevis.dirty = true;
        playFoley('mech');
        renderPanel();
        showToast(`焦段切換：${val}mm`);
        return;
      }
      if (act === 'ppreset') {
        LIVE.setprevis.manual = true;
        LIVE.setprevis.preset = val;
        LIVE.setprevis.dirty = true;
        playFoley('lut');
        renderPanel();
        showToast(`燈光：${(PREVIS_PRESETS_META.find((p) => p.id === val) || {}).label || val}`);
        return;
      }
      if (act === 'pfc') {
        LIVE.setprevis.manual = true;
        LIVE.setprevis.falseColor = !LIVE.setprevis.falseColor;
        LIVE.setprevis.dirty = true;
        playFoley('lut');
        renderPanel();
        showToast(LIVE.setprevis.falseColor ? '假色曝光已開啟' : '假色曝光已關閉');
        return;
      }
      if (act === 'pfilter') {
        LIVE.pridemap.manual = true;
        LIVE.pridemap.filter = val;
        const first = SAFEPRIDE_SPOTS.find((x) => val === 'all' || x.type === val);
        if (first) LIVE.pridemap.selectedId = first.id;
        LIVE.pridemap.dirty = true;
        playFoley('mech');
        renderPanel();
        return;
      }
      if (act === 'pspot') {
        LIVE.pridemap.manual = true;
        LIVE.pridemap.selectedId = val;
        LIVE.pridemap.dirty = true;
        playFoley('check');
        renderPanel();
        return;
      }
      if (act === 'proute') {
        LIVE.pridemap.manual = true;
        LIVE.pridemap.showRoute = !LIVE.pridemap.showRoute;
        playFoley('lut');
        renderPanel();
        showToast(LIVE.pridemap.showRoute ? '已顯示綠色安全路線' : '已隱藏安全路線');
        return;
      }
      if (act === 'pdrop') {
        LIVE.pridemap.manual = true;
        const drops = LIVE.pridemap.anonDrops;
        if (drops.length >= 6) drops.shift();
        const ang = Math.random() * Math.PI * 2;
        const rx = -0.8 + Math.random() * 1.8;
        const rz = -0.7 + Math.random() * 1.4;
        drops.push({ x: rx + Math.cos(ang) * 0.14, z: rz + Math.sin(ang) * 0.14 });
        LIVE.pridemap.coins += 10;
        playFoley('paint');
        renderPanel();
        showToast('已匿名投放標記（自動偏移 30–50m）+10⭐');
        return;
      }
      if (act === 'pclear') {
        LIVE.pridemap.manual = true;
        LIVE.pridemap.anonDrops = [];
        playFoley('mech');
        renderPanel();
        showToast('已清空模擬標記');
        return;
      }
      if (act === 'ppetition') {
        LIVE.pridemap.manual = true;
        LIVE.pridemap.petitions += 1;
        LIVE.pridemap.coins += 15;
        LIVE.pridemap.dirty = true;
        playFoley('check');
        renderPanel();
        showToast('感謝連署文大暗巷改善！+15⭐');
        return;
      }
      if (act === 'pscenario') {
        LIVE.prideshield.manual = true;
        LIVE.prideshield.scenario = val;
        LIVE.prideshield.phoneMode = 'scenario';
        LIVE.prideshield.dirty = true;
        playFoley('mech');
        renderPanel();
        return;
      }
      if (act === 'p5d') {
        LIVE.prideshield.manual = true;
        LIVE.prideshield.active5d = val;
        playFoley('check');
        renderPanel();
        return;
      }
      if (act === 'pfakecall') {
        LIVE.prideshield.manual = true;
        LIVE.prideshield.phoneMode = 'fakecall';
        LIVE.prideshield.dirty = true;
        playFoley('check');
        renderPanel();
        showToast('室友小安 5 秒假來電啟動！');
        return;
      }
      if (act === 'pdisguise') {
        LIVE.prideshield.manual = true;
        LIVE.prideshield.phoneMode = 'disguise';
        LIVE.prideshield.dirty = true;
        playFoley('lut');
        renderPanel();
        showToast('已偽裝為中央氣象署畫面');
        return;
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
    if (changedScene) {
      if (curScene === 'vespashape') { vespaTab = 'model'; if (!LIVE.vespa.manual) Object.assign(LIVE.vespa, { variant: 'sprint', paint: 'rainbow', ...MODEL_DEFAULT_BUILD.sprint }); }
      else if (curScene === 'vespacustom') { vespaTab = 'chassis'; if (!LIVE.vespa.manual) Object.assign(LIVE.vespa, { variant: 'sprint', paint: 'rainbow', caliper: 'red', shock: 'ohlins', exhaust: 'titanium' }); }
      else if (curScene === 'vespastage') { vespaTab = 'stage'; if (!LIVE.vespa.manual) Object.assign(LIVE.vespa, { variant: '946', paint: 'chameleon', caliper: 'red', shock: 'ti', exhaust: 'titanium' }); }
      else if (curScene === 'pridemap') prideTab = 'map';
      else if (curScene === 'setcall') setTab = 'shots';
      else if (curScene === 'setgear') setTab = 'gear';
    }
    if (changedScene || ph) {
      activeCam = 'hero';
      ORBIT.reset();
    }
    qrDock.classList.toggle('off', curScene !== 'finale');
    renderPanel();
  }

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.key !== 'c' && e.key !== 'C') return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (!LIVE_SCENES.has(curScene) || lastPhone) return;
    if (document.querySelector('.ld-app-modal,.over,.help,.toc')) return;
    collapsed = !collapsed;
    playFoley('mech');
    renderPanel();
  });

  _syncRender = renderPanel;
  deck.on('move', syncScene);
  syncScene();
}

function openAppModal(ui, deck, initialApp, localAppSrc, vespaUrl, safeprideUrl) {
  playFoley('mech');
  const existing = ui.querySelector('.ld-app-modal');
  if (existing) existing.remove();
  let cur = (initialApp === 'safepride' || initialApp === 'setglass' || initialApp === 'previs') ? initialApp : 'vespa';
  const wasHeld = Boolean(deck.held);
  if (deck.auto && !wasHeld) deck.hold(true);

  const m = document.createElement('div');
  m.className = 'ld-app-modal';
  const renderModal = () => {
    const extHref = cur === 'vespa' ? vespaUrl : cur === 'safepride' ? safeprideUrl : localAppSrc(cur);
    const frameTitle = cur === 'vespa' ? 'Vespa Pride 3D' : cur === 'safepride' ? 'SafePride 驕傲同行 — 同志友善安全地圖' : 'SetGlass 華岡片場助手';
    m.innerHTML = `
      <div class="ld-app-win">
        <div class="ld-app-bar">
          <div class="ld-app-left">
            <div class="ld-traffic"><i style="background:#ff5f56"></i><i style="background:#ffbd2e"></i><i style="background:#27c93f"></i></div>
            <div class="ld-app-switch">
              <button type="button" class="${cur === 'vespa' ? 'on' : ''}" data-sw="vespa">Vespa Pride 3D</button>
              <button type="button" class="${cur === 'safepride' ? 'on' : ''}" data-sw="safepride">SafePride 同志友善安全地圖</button>
            </div>
          </div>
          <div class="ld-app-right">
            <a href="${extHref}" target="_blank" rel="noopener noreferrer">↗ 新分頁開啟</a>
            <button type="button" class="close" data-close="1">✕ 返回簡報（ESC）</button>
          </div>
        </div>
        <iframe class="ld-app-frame" src="${localAppSrc(cur)}" title="${frameTitle}" allow="fullscreen; geolocation"></iframe>
      </div>`;
  };
  renderModal();

  const stop = (e) => e.stopPropagation();
  for (const ev of ['pointerdown', 'pointerup', 'click', 'wheel', 'dblclick']) m.addEventListener(ev, stop);
  const close = () => {
    removeEventListener('keydown', onKey, true);
    m.remove();
    if (deck.auto && !wasHeld) deck.hold(false);
    playFoley('mech');
  };
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    } else {
      // Keep deck keyboard shortcuts inactive while interacting with embedded app
      e.stopImmediatePropagation();
    }
  };
  m.addEventListener('click', (e) => {
    const sw = e.target.closest('[data-sw]');
    if (sw) {
      cur = sw.dataset.sw;
      playFoley('mech');
      renderModal();
      return;
    }
    if (e.target === m || e.target.closest('[data-close]')) close();
  });
  addEventListener('keydown', onKey, true);
  ui.append(m);
}

function openQrModal(ui, vespaUrl, safeprideUrl) {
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
        <div class="pic">${qrSvg(safeprideUrl)}</div>
        <b>SafePride 文化大學同志友善安全地圖</b>
        <span>${safeprideUrl}</span>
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
