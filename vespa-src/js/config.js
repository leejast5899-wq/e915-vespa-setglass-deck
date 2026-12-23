// Single source of truth for Vespa Pride 3D options, pricing, presets, and URL codec.

export const CREATOR_CREDIT = 'Designed by 大傳 3B B3233508 徐子薇';
export const APP_TITLE = 'Vespa Pride 3D 酷兒改裝工坊';

export const MODELS = [
  { id: 'sprint', label: 'Sprint 150 六角運動', short: 'Sprint 150', desc: '六角運動頭燈＋競技條紋' },
  { id: 'primavera', label: 'Primavera 150 春天經典', short: 'Primavera 150', desc: '圓潤梨形尾＋復古圓頭燈' },
  { id: 'gts', label: 'GTS 300 Super 旗艦', short: 'GTS 300', desc: '寬大車體＋側邊鯊魚鰓＋雙避震' },
  { id: 'v946', label: 'Vespa 946 懸浮概念', short: 'Vespa 946', desc: '經典鏤空懸浮單人坐墊' },
  { id: 'px', label: 'PX 150 老偉士手排鐵殼', short: 'PX 150', desc: '方正鐵殼雙側肚＋側掛備胎', wide: true }
];

export const LIVERIES = [
  {
    id: 'rainbow',
    label: '經典六色彩虹',
    short: '經典彩虹',
    colors: ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'],
    css: 'linear-gradient(135deg,#e40303,#ff8c00,#ffed00,#008026,#24408e,#732982)'
  },
  {
    id: 'lesbian',
    label: '日落粉橘紫',
    short: '日落粉橘紫',
    colors: ['#d52d00', '#ef7627', '#ff9a56', '#ffffff', '#d162a4', '#a30262'],
    css: 'linear-gradient(135deg,#d52d00,#ff9a56,#fff,#d162a4,#a30262)'
  },
  {
    id: 'bi',
    label: '粉紫藍霓虹',
    short: '粉紫藍',
    colors: ['#d60270', '#d60270', '#9b4f96', '#0038a8', '#0038a8'],
    css: 'linear-gradient(135deg,#d60270,#9b4f96,#0038a8)'
  },
  {
    id: 'trans',
    label: '糖果粉藍白',
    short: '糖果粉藍白',
    colors: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'],
    css: 'linear-gradient(135deg,#5bcefa,#f5a9b8,#ffffff)'
  },
  {
    id: 'holo',
    label: '極光變色龍',
    short: '極光變色龍',
    colors: ['#22d3ee', '#a855f7', '#ec4899', '#fde047', '#34d399'],
    css: 'linear-gradient(135deg,#22d3ee,#c084fc,#f472b6,#fde047)'
  },
  {
    id: 'mint',
    label: '義式薄荷綠',
    short: '薄荷綠',
    colors: ['#43b398', '#56c7ac', '#38a188'],
    css: '#43b398'
  }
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
  { id: 'flag', label: '🏳️‍🌈 彩虹旗', short: '彩虹旗' },
  { id: 'case', label: '🧳 皮箱', short: '復古皮箱' },
  { id: 'basket', label: '🌻 花籃', short: '向日葵籃' },
  { id: 'none', label: '無配件', short: '無貨架' }
];

export const STICKERS = [
  { id: 'LOVE WINS', label: 'LOVE WINS' },
  { id: 'PROUD', label: 'PROUD' },
  { id: 'TAIPEI PRIDE', label: 'TAIPEI' },
  { id: 'RIDE FREE', label: 'RIDE FREE' }
];

export const UNDERGLOWS = [
  { id: 'rainbow', label: '🌈 彩虹底燈' },
  { id: '#ff4d8d', label: '💖 霓虹粉' },
  { id: 'off', label: '關閉底燈' }
];

export const SHOWROOMS = [
  { id: 'ximen', label: '西門紅樓霓虹夜', short: '西門紅樓', icon: '🌃', desc: '深紫夜幕＋霓虹粉青燈柱，反射卡鉗與烤漆高光。', light: false },
  { id: 'crosswalk', label: '市政府彩虹斑馬線', short: '彩虹斑馬線', icon: '🏳️‍🌈', desc: '台北經典六色彩虹斑馬線搬進 3D 展台地板。', light: false },
  { id: 'sunset', label: '粉紫日落海濱', short: '日落海濱', icon: '🌅', desc: '橘粉紫暮光背景搭配暖金側逆光。', light: false },
  { id: 'studio', label: '潮流白棚攝影室', short: '潮流白棚', icon: '📸', desc: '純白棚拍光線，檢視懸吊與車殼細節最清晰。', light: true }
];

export const CAMERAS = [
  { id: 'hero', label: '45° 全景', pos: [3.25, 1.62, 3.55], look: [0, 0.66, 0], alignBike: false },
  { id: 'front', label: '車頭後鏡', pos: [2.15, 1.32, 1.48], look: [0.46, 1.0, 0], alignBike: true },
  { id: 'brake', label: '卡鉗避震', pos: [1.34, 0.48, 1.12], look: [0.72, 0.34, 0.08], alignBike: true },
  { id: 'rear', label: '車尾排氣', pos: [-2.55, 1.16, 1.98], look: [-0.46, 0.60, 0], alignBike: true },
  { id: 'top', label: '俯視展台', pos: [0.48, 4.35, 2.25], look: [0, 0.48, 0], alignBike: false }
];

export const DEFAULT_STATE = {
  model: 'sprint',
  livery: 'rainbow',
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
  showroom: 'ximen',
  plate: 'PRIDE-946'
};

export const STOCK_STATE = {
  model: 'primavera',
  livery: 'mint',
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
    name: '西門霓虹頂規 Sprint',
    tag: '街頭滿配',
    state: {
      ...DEFAULT_STATE,
      model: 'sprint',
      livery: 'holo',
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
      plate: 'XIMEN-69'
    }
  },
  {
    id: 'preset-px-mint',
    name: '復古薄荷手排 PX 150',
    tag: '老味經典',
    state: {
      ...DEFAULT_STATE,
      model: 'px',
      livery: 'mint',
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
    name: '白棚懸浮競技 Vespa 946',
    tag: '極簡概念',
    state: {
      ...DEFAULT_STATE,
      model: 'v946',
      livery: 'trans',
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

export function encodeStateToHash(state) {
  const params = new URLSearchParams();
  for (const [shortKey, prop] of URL_KEYS) {
    const val = state[prop];
    params.set(shortKey, typeof val === 'boolean' ? (val ? '1' : '0') : String(val));
  }
  return '#b=' + encodeURIComponent(params.toString());
}

export function decodeStateFromHash(hash) {
  if (!hash || !hash.includes('b=')) return null;
  try {
    const match = hash.match(/[#&]b=([^&]+)/);
    if (!match) return null;
    const decoded = decodeURIComponent(match[1]);
    const params = new URLSearchParams(decoded);
    const raw = {};
    for (const [shortKey, prop] of URL_KEYS) {
      if (!params.has(shortKey)) continue;
      const v = params.get(shortKey);
      if (prop === 'crashbar' || prop === 'headlight') {
        raw[prop] = v === '1' || v === 'true';
      } else {
        raw[prop] = v;
      }
    }
    return sanitizeState(raw);
  } catch {
    return null;
  }
}
