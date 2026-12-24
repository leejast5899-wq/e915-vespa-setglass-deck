// Single source of truth for Vespa Pride 3D options, pricing, presets, and URL codec.

// Side-panel layout: wide windows, and phones held sideways. app.css uses the same query.
export const SIDE_PANEL_MQ = '(min-width: 901px), (min-width: 640px) and (max-height: 540px)';

export const CREATOR_CREDIT = 'Designed by 大傳 3B B3233508 徐子薇';
export const APP_TITLE = 'Vespa Pride 3D 酷兒改裝工坊';

// Lists are append-only: short share codes store the position of each option (see encodeStateToHash).
export const MODELS = [
  { id: 'sprint', label: 'Sprint 150 六角運動', short: 'Sprint 150', desc: '六角頭燈，俐落車尾' },
  { id: 'primavera', label: 'Primavera 150 春天經典', short: 'Primavera 150', desc: '圓燈，梨形大屁股' },
  { id: 'gts', label: 'GTS 300 Super 旗艦', short: 'GTS 300', desc: '寬版車體，鯊魚鰓，雙避震' },
  { id: 'v946', label: 'Vespa 946 懸浮概念', short: 'Vespa 946', desc: '單臂懸浮座，鏤空車尾' },
  { id: 'px', label: 'PX 150 老偉士鐵殼', short: 'PX 150', desc: '方正鐵殼、小輪徑，腿盾內掛備胎', wide: true }
];

// colors: gradient (fade). base + stripes: racing stripes. stage: studio backdrop. ink: text on that backdrop.
export const LIVERIES = [
  {
    id: 'rainbow',
    label: '經典六色彩虹',
    short: '經典彩虹',
    colors: ['#e5232b', '#ff8a1f', '#ffd91a', '#12964b', '#2050c8', '#7a2a94'],
    base: '#fffdf8',
    stripes: ['#e5232b', '#ff8a1f', '#ffd91a', '#12964b', '#2050c8', '#7a2a94'],
    stage: '#f5b8cf',
    ink: '#3a1a5e',
    css: 'linear-gradient(135deg,#e5232b,#ff8a1f,#ffd91a,#12964b,#2050c8,#7a2a94)'
  },
  {
    id: 'lesbian',
    label: '日落粉橘紫',
    short: '日落粉橘紫',
    colors: ['#d52d00', '#f07a2c', '#ffa566', '#fff1e8', '#d968a8', '#a30262'],
    base: '#9c1259',
    stripes: ['#d52d00', '#ff7f30', '#ffb479', '#fff4ec', '#ee9ac6'],
    stage: '#ffc99c',
    ink: '#6e0c3f',
    css: 'linear-gradient(135deg,#d52d00,#ff9a56,#fff,#d162a4,#a30262)'
  },
  {
    id: 'bi',
    label: '粉紫藍霓虹',
    short: '粉紫藍',
    colors: ['#e0107c', '#e0107c', '#9b4f96', '#1c3fc0', '#1c3fc0'],
    base: '#2a2f9e',
    stripes: ['#f01f86', '#f01f86', '#b06cc4', '#7f9bff', '#7f9bff'],
    stage: '#cfc0f4',
    ink: '#24206e',
    css: 'linear-gradient(135deg,#d60270,#9b4f96,#0038a8)'
  },
  {
    id: 'trans',
    label: '糖果粉藍白',
    short: '糖果粉藍白',
    colors: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'],
    base: '#7fd4f5',
    stripes: ['#ffffff', '#f79db4', '#ffffff', '#f79db4', '#ffffff'],
    stage: '#ffdce5',
    ink: '#0f4f70',
    css: 'linear-gradient(135deg,#5bcefa,#f5a9b8,#ffffff)'
  },
  {
    id: 'holo',
    label: '極光變色龍',
    short: '極光變色龍',
    colors: ['#22d3ee', '#a855f7', '#ec4899', '#fde047', '#34d399'],
    base: '#cfd3ea',
    stripes: ['#19c3e0', '#9a4af0', '#ea3f95', '#fdd835', '#2cc48e'],
    stage: '#bfece6',
    ink: '#3f1f86',
    iridescent: true,
    css: 'linear-gradient(135deg,#22d3ee,#c084fc,#f472b6,#fde047)'
  },
  {
    id: 'mint',
    label: '義式薄荷綠',
    short: '薄荷綠',
    colors: ['#2f9e84', '#5cc9ae', '#bfeedd'],
    base: '#4bb99e',
    stripes: ['#fff6e2', '#1f6f5d', '#fff6e2'],
    stage: '#ffe09a',
    ink: '#124c40',
    css: '#4bb99e'
  }
];

export const GRAPHICS = [
  { id: 'stripe', label: '賽車拉花', short: '拉花' },
  { id: 'fade', label: '全車漸層', short: '漸層' },
  { id: 'solid', label: '素色', short: '素色' }
];

export const FINISHES = [
  { id: 'gloss', label: '亮面烤漆', short: '亮面' },
  { id: 'matte', label: '絲絨消光', short: '消光' },
  { id: 'pearl', label: '金屬珠光', short: '珠光' }
];

export const SADDLES = [
  { id: '#8b4e2b', label: '焦糖棕座', short: '焦糖棕' },
  { id: '#ede0cf', label: '奶油白座', short: '奶油白' },
  { id: '#1a1d24', label: '暗夜黑座', short: '暗夜黑' },
  { id: '#6b2152', label: '莓果紫座', short: '莓果紫' }
];

export const CALIPERS = [
  { id: 'stock', label: '原廠銀色單二', short: '原廠單二', price: 0, color: '#94a3b8' },
  { id: 'brembo_red', label: 'Brembo 競技紅對四', short: 'Brembo 紅', price: 6800, color: '#dc2626', hot: true },
  { id: 'brembo_gold', label: 'Brembo 競技金對四', short: 'Brembo 金', price: 7200, color: '#eab308', hot: true },
  { id: 'cnc_rainbow', label: 'CNC 彩鈦彩虹輻射', short: 'CNC 彩鈦', price: 11800, color: '#a855f7', hot: true, ti: true }
];

export const DISCS = [
  { id: 'stock', label: '原廠圓碟', short: '原廠圓碟', price: 0 },
  { id: 'goldwave', label: '金心浪花浮動碟', short: '浪花碟', price: 4500 },
  { id: 'drilled', label: '打孔競技浮動碟', short: '打孔碟', price: 5200 }
];

export const SHOCKS = [
  { id: 'stock', label: '原廠黑彈簧', short: '原廠避震', price: 0, spring: '#18181b', res: '#475569' },
  { id: 'ohlins', label: 'Öhlins 黃彈簧金瓶', short: 'Öhlins', price: 18500, spring: '#facc15', res: '#f59e0b' },
  { id: 'rpm', label: 'RPM 陽極紫紅掛瓶', short: 'RPM 紫紅', price: 9800, spring: '#e11d48', res: '#9333ea' },
  { id: 'ti', label: '彩鈦漸層掛瓶避震', short: '彩鈦掛瓶', price: 13600, spring: '#22d3ee', res: '#a855f7' }
];

export const EXHAUSTS = [
  { id: 'stock', label: '原廠鍍鉻管', short: '原廠管', price: 0, flame: '#fbbf24' },
  { id: 'akrapovic', label: 'Akrapovič 蠍子碳纖', short: '蠍子碳纖', price: 13000, flame: '#fb923c' },
  { id: 'polini', label: 'Polini 運動斜口', short: 'Polini 斜口', price: 9500, flame: '#38bdf8' },
  { id: 'ti', label: '手工藍紫金燒鈦管', short: '手工燒鈦', price: 16800, flame: '#60a5fa' }
];

export const RIMS = [
  { id: 'silver', label: '經典銀框', short: '經典銀框', price: 0 },
  { id: 'black', label: '黑化鍛造框', short: '黑化鍛造', price: 5600 },
  { id: 'rainbow', label: '炫彩電鍍框', short: '炫彩電鍍', price: 7800 }
];

export const TIRES = [
  { id: 'white', label: '復古白邊胎', short: '白邊胎', color: '#f8fafc' },
  { id: 'black', label: '純黑熱熔胎', short: '純黑胎', color: '#18181b' },
  { id: 'neon', label: '霓虹反光邊', short: '霓虹邊', color: '#ff4d8d' }
];

export const MIRRORS = [
  { id: 'round_chrome', label: '圓形鍍鉻長鏡', short: '圓形長鏡', price: 0 },
  { id: 'horn_black', label: '黑化牛角刀鋒', short: '牛角刀鋒', price: 2400 },
  { id: 'bar_end', label: '復古端子鏡 Bar-End', short: '端子鏡', price: 3200 },
  { id: 'hex_ti', label: '彩鈦陽極六角', short: '彩鈦六角', price: 3800 }
];

export const TRIMS = [
  { id: 'chrome', label: '亮銀鍍鉻', short: '鍍鉻', price: 0, color: '#e2e8f0' },
  { id: 'black', label: '全車黑化', short: '黑化', price: 3500, color: '#1e1e24' },
  { id: 'titanium', label: '彩鈦燒色', short: '彩鈦', price: 5200, color: '#ffffff', ti: true },
  { id: 'gold', label: '奢華亮金', short: '亮金', price: 4800, color: '#fbbf24' }
];

export const GRIPS = [
  { id: 'stock', label: '原廠拉桿', short: '原廠拉桿', price: 0, lever: '#cbd5e1', grip: '#18181b' },
  { id: 'redgold', label: '紅金 CNC 拉桿', short: '紅金 CNC', price: 1800, lever: '#ef4444', grip: '#eab308' },
  { id: 'purple', label: '粉紫陽極握把', short: '粉紫陽極', price: 1800, lever: '#c084fc', grip: '#ec4899' }
];

export const WINDSHIELDS = [
  { id: 'none', label: '無風鏡', short: '無風鏡', price: 0 },
  { id: 'smoke', label: '燻黑短風鏡', short: '燻黑短鏡', price: 2800 },
  { id: 'tall', label: '透明長風鏡', short: '透明長鏡', price: 3400 }
];

export const RACKS = [
  { id: 'flag', label: '彩虹旗', short: '彩虹旗' },
  { id: 'case', label: '復古皮箱', short: '復古皮箱' },
  { id: 'basket', label: '向日葵籃', short: '向日葵籃' },
  { id: 'none', label: '無配件', short: '無貨架' }
];

export const STICKERS = [
  { id: 'LOVE WINS', label: 'LOVE WINS' },
  { id: 'PROUD', label: 'PROUD' },
  { id: 'TAIPEI PRIDE', label: 'TAIPEI' },
  { id: 'RIDE FREE', label: 'RIDE FREE' }
];

export const UNDERGLOWS = [
  { id: 'rainbow', label: '彩虹氛圍' },
  { id: '#ff4d8d', label: '霓虹粉光' },
  { id: 'off', label: '關閉' }
];

export const SHOWROOMS = [
  { id: 'studio', label: '彩色攝影棚', short: '彩色攝影棚', icon: 'studio', desc: '背景跟著塗裝換色', light: true },
  { id: 'ximen', label: '西門霓虹', short: '西門霓虹', icon: 'night', desc: '直式招牌與濕地倒影', light: false },
  { id: 'crosswalk', label: '彩虹斑馬線', short: '彩虹斑馬線', icon: 'pride', desc: '白天的六色路口', light: true },
  { id: 'sunset', label: '日落海濱', short: '日落海濱', icon: 'sunset', desc: '夕陽剛好在海平面', light: false }
];

// Camera positions are given in bike space, in metres.
export const CAMERAS = [
  { id: 'hero', label: '全景', pos: [2.42, 1.36, 3.62], look: [-0.19, 0.68, 0], alignBike: false },
  { id: 'front', label: '車頭', pos: [2.30, 1.30, 1.25], look: [0.40, 0.92, 0], alignBike: true },
  { id: 'brake', label: '卡鉗', pos: [1.42, 0.46, 1.15], look: [0.72, 0.30, 0.10], alignBike: true },
  { id: 'rear', label: '車尾', pos: [-2.45, 1.05, 1.95], look: [-0.62, 0.55, 0], alignBike: true },
  { id: 'cockpit', label: '騎士視角', pos: [-0.72, 1.62, 0.02], look: [0.52, 0.98, 0], alignBike: true },
  { id: 'top', label: '俯視', pos: [0.30, 4.6, 1.7], look: [-0.05, 0.45, 0], alignBike: false }
];

// What can be tapped on the scooter: where its options live and where the camera goes to show it.
// anchor: point the exploded-view label is tied to. explode: how far the part travels.
export const PARTS = {
  tail: { label: '車身', key: 'livery', list: 'LIVERIES', tab: 'model', sec: 'livery', cam: 'rear', anchor: [-0.80, 0.70, 0.06], explode: [-0.10, 0.16, 0] },
  cowlR: { label: '側蓋塗裝', key: 'livery', list: 'LIVERIES', tab: 'model', sec: 'livery', cam: 'hero', anchor: [-0.45, 0.52, 0.24], explode: [0, 0.02, 0.52] },
  cowlL: { label: '側蓋塗裝', key: 'livery', list: 'LIVERIES', tab: 'model', sec: 'livery', cam: 'hero', anchor: [-0.45, 0.52, -0.24], explode: [0, 0.02, -0.52] },
  seat: { label: '坐墊', key: 'saddle', list: 'SADDLES', tab: 'model', sec: 'saddle', view: { pos: [-1.35, 1.55, 1.45], look: [-0.40, 0.76, 0] }, anchor: [-0.40, 0.81, 0], explode: [-0.02, 0.44, 0] },
  shield: { label: '前貼紙', key: 'sticker', list: 'STICKERS', tab: 'exterior', sec: 'sticker', cam: 'front', anchor: [0.44, 0.80, 0.12], explode: [0.10, 0.10, 0] },
  floor: { label: '底盤', key: 'underglow', list: 'UNDERGLOWS', tab: 'exterior', sec: 'light', cam: 'hero', anchor: [0.08, 0.22, 0.18], explode: [0, 0, 0] },
  head: { label: '車頭', key: 'headlight', tab: 'exterior', sec: 'light', cam: 'front', anchor: [0.46, 1.03, 0.04], explode: [0.10, 0.34, 0] },
  controls: { label: '拉桿握把', key: 'grip', list: 'GRIPS', tab: 'exterior', sec: 'grip', cam: 'cockpit', anchor: [0.31, 1.02, 0.31], explode: [0.10, 0.34, 0] },
  mirrors: { label: '後照鏡', key: 'mirror', list: 'MIRRORS', tab: 'exterior', sec: 'mirror', cam: 'front', anchor: [0.32, 1.14, 0.36], explode: [0.02, 0.56, 0] },
  windshield: { label: '風鏡', key: 'windshield', list: 'WINDSHIELDS', tab: 'exterior', sec: 'screen', cam: 'front', anchor: [0.42, 1.26, 0], explode: [0.34, 0.50, 0] },
  fender: { label: '前土除', key: 'livery', list: 'LIVERIES', tab: 'model', sec: 'livery', cam: 'front', anchor: [0.80, 0.50, 0], explode: [0.30, 0.26, 0] },
  wheelF: { label: '輪框', key: 'rim', list: 'RIMS', tab: 'chassis', sec: 'rim', cam: 'brake', anchor: [0.90, 0.30, 0.06], explode: [0.42, 0, 0] },
  disc: { label: '碟盤', key: 'disc', list: 'DISCS', tab: 'chassis', sec: 'disc', cam: 'brake', anchor: [0.80, 0.26, 0.09], explode: [0.42, 0, 0.26] },
  caliper: { label: '卡鉗', key: 'caliper', list: 'CALIPERS', tab: 'chassis', sec: 'caliper', cam: 'brake', anchor: [0.66, 0.19, 0.09], explode: [0.42, 0, 0.46] },
  forkShock: { label: '前避震', key: 'shock', list: 'SHOCKS', tab: 'chassis', sec: 'shock', cam: 'brake', anchor: [0.66, 0.38, 0.13], explode: [0.20, 0.04, 0.30] },
  wheelR: { label: '後輪', key: 'tire', list: 'TIRES', tab: 'chassis', sec: 'rim', cam: 'rear', anchor: [-0.66, 0.10, 0.05], explode: [-0.40, 0, 0] },
  engine: { label: '後避震', key: 'shock', list: 'SHOCKS', tab: 'chassis', sec: 'shock', cam: 'rear', anchor: [-0.60, 0.25, 0], explode: [0, 0, 0] },
  exhaust: { label: '排氣管', key: 'exhaust', list: 'EXHAUSTS', tab: 'chassis', sec: 'exhaust', view: { pos: [-1.95, 0.72, 1.75], look: [-0.80, 0.34, 0.12] }, anchor: [-0.86, 0.33, 0.24], explode: [-0.12, 0, 0.44] },
  crashbar: { label: '保桿', key: 'crashbar', tab: 'exterior', sec: 'light', cam: 'hero', anchor: [-0.42, 0.43, 0.30], explode: [0, 0, 0] },
  rack: { label: '後貨架', key: 'rack', list: 'RACKS', tab: 'exterior', sec: 'rack', cam: 'rear', anchor: [-0.96, 0.83, 0.1], explode: [-0.30, 0.42, 0] }
};

// Camera used when an option of this kind is changed, so the change is on screen.
export const FOCUS = {
  model: 'hero', livery: 'hero', graphic: 'hero', finish: 'hero', saddle: 'part:seat',
  caliper: 'brake', disc: 'brake', shock: 'brake', exhaust: 'part:exhaust', rim: 'brake', tire: 'brake',
  mirror: 'front', trim: 'hero', grip: 'cockpit', windshield: 'front', rack: 'rear', sticker: 'front', underglow: 'hero', showroom: 'hero'
};

export const DEFAULT_STATE = {
  model: 'sprint',
  livery: 'rainbow',
  graphic: 'stripe',
  finish: 'gloss',
  saddle: '#8b4e2b',
  caliper: 'brembo_red',
  disc: 'goldwave',
  shock: 'ohlins',
  exhaust: 'akrapovic',
  rim: 'black',
  tire: 'white',
  mirror: 'bar_end',
  trim: 'chrome',
  grip: 'redgold',
  windshield: 'smoke',
  rack: 'flag',
  sticker: 'LOVE WINS',
  crashbar: true,
  headlight: true,
  underglow: 'rainbow',
  showroom: 'studio',
  plate: 'PRIDE-946'
};

export const STOCK_STATE = {
  model: 'primavera',
  livery: 'mint',
  graphic: 'solid',
  finish: 'gloss',
  saddle: '#8b4e2b',
  caliper: 'stock',
  disc: 'stock',
  shock: 'stock',
  exhaust: 'stock',
  rim: 'silver',
  tire: 'white',
  mirror: 'round_chrome',
  trim: 'chrome',
  grip: 'stock',
  windshield: 'none',
  rack: 'none',
  sticker: 'PROUD',
  crashbar: false,
  headlight: true,
  underglow: 'off',
  showroom: 'studio',
  plate: 'VESPA-150'
};

export const CURATED_PRESETS = [
  {
    id: 'preset-sprint-ximen',
    name: '西門霓虹滿配 Sprint',
    tag: '夜店風',
    state: {
      ...DEFAULT_STATE,
      model: 'sprint',
      livery: 'holo',
      graphic: 'fade',
      finish: 'pearl',
      saddle: '#1a1d24',
      caliper: 'cnc_rainbow',
      disc: 'drilled',
      shock: 'ohlins',
      exhaust: 'ti',
      rim: 'rainbow',
      tire: 'neon',
      mirror: 'hex_ti',
      trim: 'titanium',
      grip: 'purple',
      windshield: 'smoke',
      rack: 'flag',
      sticker: 'TAIPEI PRIDE',
      crashbar: true,
      headlight: true,
      underglow: 'rainbow',
      showroom: 'ximen',
      plate: 'XIMEN-88'
    }
  },
  {
    id: 'preset-px-mint',
    name: '復古薄荷手排 PX 150',
    tag: '老派',
    state: {
      ...DEFAULT_STATE,
      model: 'px',
      livery: 'mint',
      graphic: 'stripe',
      finish: 'gloss',
      saddle: '#8b4e2b',
      caliper: 'brembo_gold',
      disc: 'goldwave',
      shock: 'rpm',
      exhaust: 'polini',
      rim: 'silver',
      tire: 'white',
      mirror: 'round_chrome',
      trim: 'gold',
      grip: 'redgold',
      windshield: 'tall',
      rack: 'case',
      sticker: 'RIDE FREE',
      crashbar: true,
      headlight: true,
      underglow: 'off',
      showroom: 'sunset',
      plate: 'OLD-1977'
    }
  },
  {
    id: 'preset-946-studio',
    name: '懸浮糖果 Vespa 946',
    tag: '甜的',
    state: {
      ...DEFAULT_STATE,
      model: 'v946',
      livery: 'trans',
      graphic: 'stripe',
      finish: 'pearl',
      saddle: '#ede0cf',
      caliper: 'brembo_red',
      disc: 'drilled',
      shock: 'ti',
      exhaust: 'akrapovic',
      rim: 'black',
      tire: 'black',
      mirror: 'bar_end',
      trim: 'black',
      grip: 'stock',
      windshield: 'none',
      rack: 'basket',
      sticker: 'LOVE WINS',
      crashbar: false,
      headlight: true,
      underglow: '#ff4d8d',
      showroom: 'studio',
      plate: '946-LOVE'
    }
  },
  {
    id: 'preset-gts-sunset',
    name: '日落長途 GTS 300',
    tag: '環島',
    state: {
      ...DEFAULT_STATE,
      model: 'gts',
      livery: 'lesbian',
      graphic: 'stripe',
      finish: 'pearl',
      saddle: '#ede0cf',
      caliper: 'brembo_gold',
      disc: 'drilled',
      shock: 'ohlins',
      exhaust: 'ti',
      rim: 'silver',
      tire: 'white',
      mirror: 'round_chrome',
      trim: 'chrome',
      grip: 'stock',
      windshield: 'tall',
      rack: 'case',
      sticker: 'RIDE FREE',
      crashbar: true,
      headlight: true,
      underglow: 'off',
      showroom: 'sunset',
      plate: 'ROAD-300'
    }
  }
];


export const findById = (list, id) => list.find((item) => item.id === id) || list[0];

export function sanitizePlate(val) {
  const cleaned = String(val ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9\-\s]/g, '')
    .trim()
    .slice(0, 10);
  return cleaned || 'PRIDE-946';
}

export function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_STATE };
  const pick = (list, val, fallback) => list.some((x) => x.id === val) ? val : fallback;
  return {
    model: pick(MODELS, raw.model, DEFAULT_STATE.model),
    livery: pick(LIVERIES, raw.livery, DEFAULT_STATE.livery),
    graphic: pick(GRAPHICS, raw.graphic, DEFAULT_STATE.graphic),
    finish: pick(FINISHES, raw.finish, DEFAULT_STATE.finish),
    saddle: pick(SADDLES, raw.saddle, DEFAULT_STATE.saddle),
    caliper: pick(CALIPERS, raw.caliper, DEFAULT_STATE.caliper),
    disc: pick(DISCS, raw.disc, DEFAULT_STATE.disc),
    shock: pick(SHOCKS, raw.shock, DEFAULT_STATE.shock),
    exhaust: pick(EXHAUSTS, raw.exhaust, DEFAULT_STATE.exhaust),
    rim: pick(RIMS, raw.rim, DEFAULT_STATE.rim),
    tire: pick(TIRES, raw.tire, DEFAULT_STATE.tire),
    mirror: pick(MIRRORS, raw.mirror, DEFAULT_STATE.mirror),
    trim: pick(TRIMS, raw.trim, DEFAULT_STATE.trim),
    grip: pick(GRIPS, raw.grip, DEFAULT_STATE.grip),
    windshield: pick(WINDSHIELDS, raw.windshield, DEFAULT_STATE.windshield),
    rack: pick(RACKS, raw.rack, DEFAULT_STATE.rack),
    sticker: pick(STICKERS, raw.sticker, DEFAULT_STATE.sticker),
    crashbar: typeof raw.crashbar === 'boolean' ? raw.crashbar : DEFAULT_STATE.crashbar,
    headlight: typeof raw.headlight === 'boolean' ? raw.headlight : DEFAULT_STATE.headlight,
    underglow: pick(UNDERGLOWS, raw.underglow, DEFAULT_STATE.underglow),
    showroom: pick(SHOWROOMS, raw.showroom, DEFAULT_STATE.showroom),
    plate: sanitizePlate(raw.plate ?? DEFAULT_STATE.plate)
  };
}

export function calcBudget(state) {
  const parts = [
    ['卡鉗', findById(CALIPERS, state.caliper)],
    ['碟盤', findById(DISCS, state.disc)],
    ['避震', findById(SHOCKS, state.shock)],
    ['排氣管', findById(EXHAUSTS, state.exhaust)],
    ['輪框', findById(RIMS, state.rim)],
    ['後照鏡', findById(MIRRORS, state.mirror)],
    ['飾條', findById(TRIMS, state.trim)],
    ['拉桿', findById(GRIPS, state.grip)],
    ['風鏡', findById(WINDSHIELDS, state.windshield)]
  ];
  const items = [];
  let total = 0;
  for (const [category, entry] of parts) {
    if (entry.price > 0) {
      total += entry.price;
      items.push({ category, label: entry.short || entry.label, price: entry.price });
    }
  }
  return { total, items };
}

export function formatNTD(amount) {
  return 'NT$ ' + Number(amount || 0).toLocaleString('en-US');
}

function randPick(list, avoidId) {
  const pool = list.length > 1 ? list.filter((item) => item.id !== avoidId) : list;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function buildRandomState(prev = DEFAULT_STATE) {
  return {
    ...prev,
    model: randPick(MODELS, prev.model),
    livery: randPick(LIVERIES, prev.livery),
    graphic: randPick(GRAPHICS),
    finish: randPick(FINISHES),
    saddle: randPick(SADDLES),
    caliper: randPick(CALIPERS),
    disc: randPick(DISCS),
    shock: randPick(SHOCKS),
    exhaust: randPick(EXHAUSTS),
    rim: randPick(RIMS),
    tire: randPick(TIRES),
    mirror: randPick(MIRRORS),
    trim: randPick(TRIMS),
    grip: randPick(GRIPS),
    windshield: randPick(WINDSHIELDS),
    rack: randPick(RACKS),
    sticker: randPick(STICKERS),
    crashbar: Math.random() > 0.25,
    headlight: true,
    underglow: randPick(UNDERGLOWS),
    plate: sanitizePlate(prev.plate)
  };
}

const URL_KEYS = [
  ['m', 'model'], ['l', 'livery'], ['f', 'finish'], ['sa', 'saddle'],
  ['c', 'caliper'], ['d', 'disc'], ['sh', 'shock'], ['e', 'exhaust'],
  ['r', 'rim'], ['t', 'tire'], ['mi', 'mirror'], ['tr', 'trim'],
  ['g', 'grip'], ['w', 'windshield'], ['rk', 'rack'], ['st', 'sticker'],
  ['cb', 'crashbar'], ['hl', 'headlight'], ['ug', 'underglow'],
  ['sr', 'showroom'], ['p', 'plate']
];

// Short share code: one base-36 digit per option plus the plate, so the link fits in a small QR code.
const CODE_VERSION = '2';
const CODE_FIELDS = [
  ['model', MODELS], ['livery', LIVERIES], ['graphic', GRAPHICS], ['finish', FINISHES], ['saddle', SADDLES],
  ['caliper', CALIPERS], ['disc', DISCS], ['shock', SHOCKS], ['exhaust', EXHAUSTS], ['rim', RIMS], ['tire', TIRES],
  ['mirror', MIRRORS], ['trim', TRIMS], ['grip', GRIPS], ['windshield', WINDSHIELDS], ['rack', RACKS],
  ['sticker', STICKERS], ['underglow', UNDERGLOWS], ['showroom', SHOWROOMS]
];

export function encodeStateToHash(state) {
  const digits = CODE_FIELDS.map(([key, list]) => Math.max(0, list.findIndex((x) => x.id === state[key])).toString(36)).join('');
  const flags = ((state.crashbar ? 1 : 0) + (state.headlight ? 2 : 0)).toString(36);
  return `#c=${CODE_VERSION}${digits}${flags}.${encodeURIComponent(state.plate)}`;
}

function decodeShortCode(hash) {
  const match = hash.match(/[#&]c=2([0-9a-z]+)\.([^&]*)/);
  if (!match || match[1].length !== CODE_FIELDS.length + 1) return null;
  const raw = {};
  CODE_FIELDS.forEach(([key, list], i) => { raw[key] = list[parseInt(match[1][i], 36)]?.id; });
  const flags = parseInt(match[1][CODE_FIELDS.length], 36);
  raw.crashbar = Boolean(flags & 1);
  raw.headlight = Boolean(flags & 2);
  raw.plate = decodeURIComponent(match[2]);
  return sanitizeState(raw);
}

// Links shared from the first version of the app (#b=...) keep working. They predate the paint
// graphic option, so they open as the full gradient they were saved with.
export function decodeStateFromHash(hash) {
  if (!hash) return null;
  try {
    if (/[#&]c=2/.test(hash)) return decodeShortCode(hash);
    const match = hash.match(/[#&]b=([^&]+)/);
    if (!match) return null;
    const params = new URLSearchParams(decodeURIComponent(match[1]));
    const raw = { graphic: 'fade' };
    for (const [shortKey, prop] of URL_KEYS) {
      if (!params.has(shortKey)) continue;
      const v = params.get(shortKey);
      raw[prop] = prop === 'crashbar' || prop === 'headlight' ? v === '1' || v === 'true' : v;
    }
    return sanitizeState(raw);
  } catch {
    return null;
  }
}
