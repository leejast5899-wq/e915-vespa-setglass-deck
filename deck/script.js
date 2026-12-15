import { phoneDur, readTime } from '../engine/src/engine/beatclock.js';
// 《街頭與片場》Vespa Pride 3D × SetGlass 華岡片場助手
// 115-1 傳播研究專題（E915｜李明愷老師）｜大傳 3B 第 11 組（李丞凱、孔祥暐、徐子薇、潘培哲）

export const SCRIPT = [
  {
    id: 'spark',
    title: '桌面上的原型機',
    place: '文化大學實驗室・午後',
    core: '不只畫靜態介面，用 AI Studio Build 直接做出能互動的真實網頁工具。',
    enterWith: 'fade',
    bed: 'daily',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3.5 }, { dur: 6, hold: 2.5 }],
    headlines: ['從概念原型出發', '兩座實機工坊立體成形', '網頁即刻上手互動'],
    captions: [
      '傳播專題的起點，往往停在靜態設計稿——但這次，我們想直接交付能真實操作的互動系統。',
      '展開 CNC 原型核心，左邊升起台北街頭的 3D 改裝偉士牌工坊，右邊展開陽明山片場的毛玻璃中控台。',
      '透過 AI Studio Build 快速迭代，我們在瀏覽器裡完成兩套免安裝、能真實操作的創作工具。',
    ],
    notes: [
      '開場破題：介紹 E915 傳播研究專題第 11 組（李丞凱、孔祥暐、徐子薇、潘培哲）的兩件互動軟體成果。',
      '主戲亮點：說明為什麼把「街頭改車模擬器」與「影視劇組工具」放在同一個敘事裡——兩者都回應大傳學生對美學與實務的雙重需求。',
      '過場預告：接下來先走進台北夜色的 Vespa Pride 3D，再上陽明山進入 SetGlass 華岡片場助手。',
    ],
    sources: ['E-01', 'E-01', null],
    illustration: [false, true, false],
  },
  {
    id: 'vespashape',
    title: '五副經典車架',
    place: '台北改裝車庫・入夜',
    core: '同一套 WebGL 3D 引擎，即時切換五大偉士牌經典車體幾何與視角。',
    enterWith: 'dip',
    bed: 'arena',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3.5 }, { dur: 6, hold: 2.5 }],
    headlines: ['入夜的 3D 改裝車庫', '五大經典車型即時切換', '純瀏覽器流暢互動'],
    captions: [
      '第一件作品「Vespa Pride 3D 酷兒改裝工坊」，把台北街頭改裝文化搬進原生的 WebGL 展台。',
      '從六角燈 Sprint 150、優雅 Primavera、大車身 GTS 300，到懸浮單座 946 與老鐵殼 PX 150，一鍵即時變形。',
      '使用者可自由 360 度拖曳檢視車殼折線與比例，免下載大型軟體，手機與電腦打開即玩。',
    ],
    notes: [
      '技術架構：以原生 WebGL 3D 搭配 PBR Clearcoat 材質建構車體，確保光影與折線在教室電腦與手機都順跑。',
      '重點介紹 5 款車型差異：Sprint 六角頭燈、Primavera 圓燈、GTS 300 寬車身、946 懸浮單座、PX 150 側掛備胎。',
      '可於停格投影片時順勢切換實機畫面示範 360 度旋轉。',
    ],
    sources: ['V-01', 'V-01', null],
    illustration: [false, true, false],
  },
  {
    id: 'vespacustom',
    title: '驕傲烤漆與改裝',
    place: '西門改裝工坊・深夜',
    core: '把酷兒驕傲旗美學與硬派底盤零件，整合成可即時自由搭配的系統。',
    enterWith: 'match',
    cut: { from: [0.5, 0.5], to: [0.5, 0.5] },
    bed: 'arena',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3.5 }, { dur: 6, hold: 2.5 }],
    headlines: ['六款驕傲烤漆塗裝', '酷兒美學 × 硬派底盤', '每一處細節都能訂製'],
    captions: [
      '烤漆系統內建六色彩虹、日落粉橘紫、霓虹粉紫藍與極光變色龍等六款主題，讓酷兒色彩成為車身主角。',
      '鏡頭推近輪框與底盤：換上 Brembo 紅金卡鉗、Öhlins 金瓶避震，再到車尾改裝手工藍紫金燒鈦管。',
      '四款卡鉗、四款避震、四款排氣管與四款後照鏡自由排列，兼顧視覺認同與真實改車玩家語彙。',
    ],
    notes: [
      '設計理念：不把酷兒美學簡化成貼紙，而是透過 PBR 烤漆光澤與真實改裝件規格做出質感。',
      '點出硬派改裝件清單：Brembo 對四卡鉗、CNC 彩鈦輻射、Öhlins 黃彈簧金瓶、Akrapovič 蠍子管與手工燒鈦管。',
      '強調所有零件切換都是即時更新 3D 幾何與材質，非靜態換圖。',
    ],
    sources: ['V-01', 'V-02', null],
    illustration: [false, true, true],
  },
  {
    id: 'vespastage',
    title: '霓虹展台與試車',
    place: '西門紅樓與市府・午夜',
    core: '串起台北四大展台、客製車牌拉轉回饋，並即時產出改裝預算規格單。',
    enterWith: 'wipe',
    cut: { dir: 1 },
    bed: 'climax',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3.5 }, { dur: 6, hold: 2.5 }],
    headlines: ['台北地標霓虹舞台', '客製車牌與拉轉試車', '即時產出改裝估價單'],
    captions: [
      '改好愛車後，可一鍵切換西門紅樓霓虹夜、台北市政府彩虹斑馬線、日落海濱與潮流白棚四大展台。',
      '印上專屬車牌 PRIDE-946，按下「拉轉試車」立刻點亮尾燈光軌與震動節奏，也能一鍵「隨機神車」找靈感。',
      '右側即時彙整每項改裝件價格，輸出完整 NT$ 改裝預算單與截圖，把遊戲體驗接軌真實改裝規劃。',
    ],
    notes: [
      '在地文化彩蛋：西門紅樓與市政府彩虹斑馬線都是台北酷兒社群極具代表性的城市地標。',
      '互動閉環：客製車牌（預設 PRIDE-946）＋拉轉試車聲光回饋＋截圖存檔，提升社群分享誘因。',
      '實用價值：即時 NT$ 估價單讓玩家知道整套改裝大概花多少，具備電商導購原型潛力。',
    ],
    sources: ['V-02', 'V-02', null],
    illustration: [true, true, false],
  },
  {
    id: 'setcall',
    title: '霧雨通告與分鏡',
    place: '陽明山大仁館・07:30',
    core: '解決學生劇組現場混亂，用玻璃擬態介面整合通告時間軸與動態分鏡。',
    enterWith: 'dissolve',
    bed: 'tension',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3.5 }, { dur: 6, hold: 2.5 }],
    headlines: ['陽明山清晨的劇組痛點', '通告單與動態分鏡整合', '一手掌握現場節奏'],
    captions: [
      '鏡頭轉上清晨七點半的陽明山大仁館——學生劇組常在群組爬文找通告、紙本分鏡淋濕又找不到進度。',
      '第二件作品「SetGlass 華岡片場助手」以毛玻璃介面即時顯示《夜雨》42% 進度，並同步各組報到時間軸。',
      '切換到動態分鏡表，S1-01 到 S1-04 的景別、35mm 與 50mm 焦段及 260 分鐘預計工時一目了然。',
    ],
    notes: [
      '切入第二件作品 SetGlass：取材自大傳系學生在文化大學大仁館拍攝 115-1 期末短片《夜雨》的真實痛點。',
      '介紹前兩大模組：通告單 Call Sheet（07:30 起時間軸＋各組即時報到）與動態分鏡表 Shot List（景別／焦段／狀態勾選）。',
      '說明 Apple 玻璃擬態視覺在戶外微光與片場暗處仍保持高層次辨識度。',
    ],
    sources: ['S-01', 'S-01', null],
    illustration: [false, true, false],
  },
  {
    id: 'setgear',
    title: '器材點交與調色',
    place: '大仁館拱廊・黃昏轉夜',
    core: '把文大借用與自備器材清單、大仁館實景 LUT 色溫筆記收進同一支手機。',
    enterWith: 'match',
    cut: { from: [0.5, 0.5], to: [0.5, 0.5] },
    bed: 'tension',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 11, hold: 3.5 }, { dur: 6, hold: 2.5 }],
    headlines: ['校借與自備雙清單', '大仁館實景 LUT 調色盤', '從現場點交到後期對色'],
    captions: [
      '開拍前最怕漏帶電池或還錯器材；SetGlass 把文大免費借用與個人自備器材拆成雙清單逐項檢核。',
      '從學校借的 Aputure 300d II、MKH416、Zoom F6，到自備 Sony ZV-E1 與四顆 NP-FZ100 電量狀態全數追蹤。',
      '更內建大仁館實景調色筆記：暖金黃昏、3800K 冷藍雨夜與日系自然光 LUT，拍片當下就能對齊光比。',
    ],
    notes: [
      '點出器材管理細節：清楚區分「文化大學器材室免費借用」與「劇組自備 Sony ZV-E1＋FE 35mm/50mm＋NP-FZ100 #1–#4」，收工點交不混亂。',
      '調色參考模組（Look）：實測大仁館光線轉變，記錄 Warm Film Dusk、Cool Rainy Night（3800K Tint -4G）與 Japanese Natural Daylight。',
      '讓攝影指導、燈光與剪輯調色在開拍前就有共同語言。',
    ],
    sources: ['S-02', 'S-02', null],
    illustration: [false, true, true],
  },
  {
    id: 'craft',
    title: '兩座工坊的邏輯',
    place: '台北高處俯瞰・黎明前',
    core: '無論街頭改車或山上拍片，好的互動工具都能降低門檻並讓創作被看見。',
    enterWith: 'fade',
    bed: 'daily',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2 }, { dur: 10, hold: 3 }, { dur: 6, hold: 2.5 }],
    headlines: ['從街頭到片場的共通點', '免安裝網頁工具賦能創作', '打開連結即刻體驗'],
    captions: [
      '一邊是西門霓虹下的 3D 改車模擬，一邊是陽明山霧雨裡的片場中控台，看似跨度很大，核心卻相同。',
      '兩者都把原本昂貴、繁瑣或容易混亂的創作流程，濃縮成打開瀏覽器就能直接操作的直覺介面。',
      '加上這份單檔離線 3D 簡報，我們完成了從企劃發想、互動實作到沉浸式展演的完整閉環。',
    ],
    notes: [
      '收束全場方法論：大傳系做數位互動軟體，關鍵不在炫技，而是把「文化美學」與「現場工作流」轉成可用工具。',
      '強調跨裝置交付：兩款 AI Studio 作品皆為網頁連結免安裝，本 3D 簡報也是單檔離線 HTML，教室與手機都能直接播放。',
      '準備切入終幕全片地圖與線上試玩資訊。',
    ],
    sources: ['E-01', null, null],
    illustration: [false, true, false],
  },
  {
    id: 'finale',
    title: '兩座微縮工坊',
    place: '台北晨光・第 11 組終幕',
    core: '總覽七幕設計關鍵字，呈現兩款作品線上試玩與大傳 3B 第 11 組致謝。',
    finale: true,
    enterWith: 'fade',
    bed: 'climax',
    heroBeat: 1,
    beats: [{ dur: 6, delay: 1.5, hold: 2.5 }, { dur: 10, hold: 4 }],
    headlines: ['', ''],
    captions: [
      '從桌面上的原型核心、台北霓虹改裝車庫到陽明山大仁館片場——七個章節串起兩款真實可用的網頁創作工具。',
      '《街頭與片場》E915 成果簡報｜大傳 3B 第 11 組：李丞凱、孔祥暐、徐子薇、潘培哲。感謝聆聽！',
    ],
    notes: [
      '終幕總結：可按 T 開啟目錄跳回任一幕細節，或直接切換瀏覽器分頁進行 Vespa Pride 3D 與 SetGlass 實機 Demo。',
      '第 11 組組員：李丞凱 B3233362、孔祥暐 B3232056、徐子薇 B3233508、潘培哲 B3233249；指導老師：李明愷老師。',
    ],
    sources: [null, null],
    illustration: [false, false],
  },
];

// 手機回顧重點投影片（每場最後一拍自動掛載）
export const SLIDES = {
  spark: {
    title: '從靜態介面到互動工具',
    points: [
      '課程：115-1 傳播研究專題（E915）第 11 組',
      '工具：AI Studio Build 快速實作雙網頁系統',
      '作品一：Vespa Pride 3D 酷兒改裝工坊',
      '作品二：SetGlass 華岡片場助手',
    ],
    cap: '重點 01｜從概念原型到兩套可真實互動的網頁作品。',
    note: '口頭開場可先強調這兩套都是實際能操作的網頁 App，不只停留在設計稿。',
  },
  vespashape: {
    title: '五大偉士牌 3D 車型切換',
    points: [
      '引擎：原生 WebGL 3D ＋ PBR Clearcoat 材質',
      '車型：Sprint、Primavera、GTS 300、946、PX',
      '視角：360 度拖曳縮放，清晰檢視車體折線',
      '門檻：瀏覽器即開即玩，手機電腦皆流暢',
    ],
    cap: '重點 02｜同一套 3D 引擎即時切換五副經典車架。',
    note: '停在這頁可說明 946 懸浮單座與 PX 150 側掛備胎的幾何差異。',
  },
  vespacustom: {
    title: '酷兒美學 × 硬派底盤改裝',
    points: [
      '六款烤漆：經典彩虹、日落粉橘、極光變色龍',
      '制動懸吊：Brembo 紅金對四、Öhlins 金瓶避震',
      '排氣後鏡：蠍子碳纖管、手工燒鈦管自由搭配',
      '即時更新：每換一項零件同步重繪 3D 材質',
    ],
    cap: '重點 03｜把酷兒色彩認同與真實改裝零件結合。',
    note: '說明設計巧思：讓不懂改車的人看懂色彩，也讓愛車玩家看到真實改裝語彙。',
  },
  vespastage: {
    title: '台北霓虹展台與即時估價',
    points: [
      '四大展台：西門紅樓夜、市政府彩虹斑馬線',
      '客製互動：自訂車牌 PRIDE-946 ＋ 隨機神車',
      '聲光回饋：點按「拉轉試車」觸發尾燈光軌',
      '規格輸出：即時 NT$ 改裝預算單與截圖存檔',
    ],
    cap: '重點 04｜結合台北地標展台與實用改裝估價閉環。',
    note: '若時間充裕，講完這頁最適合切到實機按一次「隨機神車」與「拉轉試車」。',
  },
  setcall: {
    title: 'SetGlass：通告與動態分鏡',
    points: [
      '介面語言：Apple 原生玻璃擬態高質感設計',
      '通告時間軸：《夜雨》07:30 起報到與 42% 進度',
      '動態分鏡：S1-01～S1-04 景別與 35/50mm 焦段',
      '現場價值：取代零散對話，一眼掌握 260 分鐘工時',
    ],
    cap: '重點 05｜專為文化大傳劇組打造的現場協作中控台。',
    note: '可舉例大家在陽明山拍片常遇到風雨跟群組訊息洗版，這工具就是為了解決這個。',
  },
  setgear: {
    title: '器材雙清單與實景調色筆記',
    points: [
      '文大借用：Aputure 300d II、MKH416、Zoom F6',
      '劇組自備：Sony ZV-E1 與四顆 NP-FZ100 追蹤',
      '實景 LUT：大仁館暖金黃昏、3800K 冷藍雨夜',
      '流程串接：開拍點交、現場光比到後期調色一致',
    ],
    cap: '重點 06｜校借自備分流檢核，搭配大仁館調色盤。',
    note: '特別強調 NP-FZ100 #1–#4 電池追蹤與 3800K Tint -4G 雨夜參考是拍片實戰需求。',
  },
  craft: {
    title: '免安裝網頁工具的創作賦能',
    points: [
      '降低門檻：免安裝軟體，單一網址跨裝置即用',
      '雙向落地：兼具文化美學展示與片場實務效率',
      '展演閉環：AI Studio 實作 × 3D 離線電影簡報',
      '團隊分工：李丞凱、孔祥暐、徐子薇、潘培哲',
    ],
    cap: '重點 07｜用互動工具放大傳播學生的創意與執行力。',
    note: '收尾準備進終幕致謝與現場 Q&A。',
  },
};

export const REFS = {};

for (const s of SCRIPT) {
  const sl = SLIDES[s.id];
  if (!sl) continue;
  s.slide = { ...sl, refs: REFS[s.id] || null };
  s.phoneBeat = s.beats.length;
  s.beats.push({ dur: phoneDur(sl.points.length), read: readTime(sl.points.length), hold: 2.0, phone: true, label: sl.title });
  s.headlines.push('');
  s.captions.push(sl.cap);
  s.notes.push(sl.note);
  s.sources.push(null);
  s.illustration.push(false);
}

export const byId = (id) => SCRIPT.find((s) => s.id === id);
