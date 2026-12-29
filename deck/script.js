import { phoneDur, readTime } from '../engine/src/engine/beatclock.js';
// 《街頭與片場》Vespa Pride 3D × SetGlass 華岡片場助手
// 115-1 傳播研究專題（E915｜李明愷老師）｜大傳 3B 第 11 組（李丞凱、孔祥暐、徐子薇、潘培哲）

export const SCRIPT = [
  {
    id: 'spark',
    title: '從混亂現場到數位預演',
    place: '文化大學實驗室・午後',
    core: '把昂貴改車與陽明山雨夜片場，濃縮成打開瀏覽器就能預演的雙工坊。',
    enterWith: 'fade',
    bed: 'daily',
    heroBeat: 1,
    beats: [{ dur: 5, delay: 1.2, hold: 1.8 }, { dur: 10, hold: 3.0 }, { dur: 5, hold: 2.0 }],
    headlines: ['告別紙上談兵', '空間分裂：兩座工坊啟動', '打開網址就能現場互動'],
    captions: [
      '實體改車試錯動輒數萬元，陽明山拍片又常碰上暴雨與溝通混亂——能否先在瀏覽器預演？',
      '能量脈衝展開：左升蘋果白棚的 Vespa Pride 3D，右降陽明山霧雨片場的 SetGlass。',
      '兩款作品皆免安裝、支援離線操作；接下來跟著鏡頭一路體驗實機功能與 3D 動畫拆解。',
    ],
    notes: [
      '破題主軸：這不是兩件無關作品，而是同一個命題——把高成本或高混亂的實體現場，變成可互動的網頁預演。',
      '引出雙工坊與第 11 組組員：李丞凱、孔祥暐、徐子薇、潘培哲（指導：李明愷老師）。',
      '過場預告：先從預設純白棚的 Vespa Pride 3D 開始，一鏡撕裂進西門雨夜，再飛上陽明山大仁館！',
    ],
    sources: ['E-01', 'E-01', null],
    illustration: [false, true, false],
  },
  {
    id: 'vespashape',
    title: '白棚撕裂成西門夜',
    place: 'Apple 白棚 ↔ 西門夜',
    core: '預設極簡白棚看清烤漆，一鍵翻轉深色夜場，五款車架即時幾何變形。',
    enterWith: 'dip',
    bed: 'arena',
    heroBeat: 1,
    beats: [{ dur: 5, delay: 1.2, hold: 1.8 }, { dur: 10, hold: 3.0 }, { dur: 5, hold: 2.0 }],
    headlines: ['預設啟動極簡純白棚', '一道彩虹翻轉成霓虹暗夜', '拖曳 360° 檢視實車比例'],
    captions: [
      'Vespa Pride 3D 首載僅 168.3 KB gzip，預設進入 Apple 極簡白棚，最準確呈現烤漆色澤。',
      '切到西門紅樓立刻轉為 Pro 深色介面；五款車架隨全息掃描變形，六款塗裝與三種漆面隨換。',
      '支援 946 懸浮單座與 PX 150 側掛備胎，拖曳畫面即檢視比例，也可點右上開啟完整實機。',
    ],
    notes: [
      '忠實呈現實機 Light ↔ Dark 雙模式：預設啟動為 studio 白棚，切換西門紅樓、彩虹斑馬線或海濱會自動轉深色。',
      '提醒觀眾留意全息掃描環與五大車型即時幾何變形，也可以在右側面板直接切換 Sprint/946/PX 示範。',
      '說明效能設計：實機已瘦身至 168.3 KB gzip，離線 PWA 打開就能玩。',
    ],
    sources: ['V-00', 'V-01', null],
    illustration: [false, true, false],
  },
  {
    id: 'vespacustom',
    title: '爆炸視圖：硬派底盤改裝',
    place: '西門改裝工坊・深夜',
    core: '21 維度改裝系統：卡鉗、避震、排氣管爆炸拆解裝配並配獨立回火聲浪。',
    enterWith: 'match',
    cut: { from: [0.5, 0.5], to: [0.5, 0.5] },
    bed: 'arena',
    heroBeat: 1,
    beats: [{ dur: 5, delay: 1.2, hold: 1.8 }, { dur: 11.5, hold: 3.2 }, { dur: 5.5, hold: 2.2 }],
    headlines: ['21 維度零件即時試配', '零件爆炸拆解再精準鎖入', '四款獨立聲浪與異色回火'],
    captions: [
      '不只貼彩虹貼紙：整合六款塗裝、三種漆面、卡鉗、浮動碟、後貨架與霓虹反光胎等 21 維度。',
      '爆炸視圖展開 Brembo 紅（$6,800）、Öhlins（$18,500）與手工燒鈦管（$16,800）再鎖回車身。',
      '切到 Brembo 金（$7,200）與蠍子碳纖（$13,000）同步切換聲浪與回火色；價格為參考示意。',
    ],
    notes: [
      '強調深度：21 項改裝維度包含亮面/消光/珠光、四座墊、彩虹旗/復古皮箱/向日葵籃貨架與前貼標語。',
      '對齊實機 config.js：六款驕傲塗裝皆為免費配色，零件價格與實機一致。',
      '誠實標註：所有金額為參考示意零件價，實際改裝需另計車價、工資與法規驗車。',
    ],
    sources: ['V-01', 'V-02', null],
    illustration: [false, true, true],
  },
  {
    id: 'vespastage',
    title: '西門雨夜拉轉與海報出片',
    place: '西門紅樓雨夜・午夜',
    core: '暴雨拉轉衝擊波＋三套精選範本＋我的車庫 12 台＋4:5 規格海報與連結分享。',
    enterWith: 'wipe',
    cut: { dir: 1 },
    bed: 'climax',
    heroBeat: 1,
    beats: [{ dur: 5.5, delay: 1.3, hold: 2.0 }, { dur: 12, hold: 3.5 }, { dur: 5.5, hold: 2.2 }],
    headlines: ['雨夜霓虹拉轉衝擊波', '4:5 規格海報立體飛躍出片', 'URL 連結分享整車配置'],
    captions: [
      '開進西門紅樓雨夜與彩虹斑馬線，按下拉轉立刻噴發排氣衝擊波、引擎聲浪與濕地漣漪倒影。',
      '內建三套精選範本（NT$41,000–73,700）與「我的車庫」存 12 台，一鍵生成 4:5 規格海報。',
      '透過 URL Hash（#b=）直接傳送整車配置與車牌給朋友；金額不含車價、工資與法規驗車。',
    ],
    notes: [
      '高潮展示：可當場點右側「拉轉試車」放出聲浪與藍色/橘色衝擊波！',
      '亮點補完：展示從實機玩出的真正殺手級功能——4:5（1080×1350）規格海報與 12 台我的車庫。',
      '轉場銜接：街頭改車端做到「把玩→出片→分享」，下一幕飛上陽明山進入片場協作端 SetGlass。',
    ],
    sources: ['V-02', 'V-02', null],
    illustration: [true, true, false],
  },
  {
    id: 'setcall',
    title: '陽明山一日：42% 片場中控',
    place: '陽明山大仁館・07:30–19:00',
    core: '一鏡穿越陰天、日落金光到暴雨夜戲，整合 42% 進度、五人點名與 10 鏡分鏡。',
    enterWith: 'dissolve',
    bed: 'tension',
    heroBeat: 1,
    beats: [{ dur: 6.5, delay: 1.6, hold: 2.2 }, { dur: 11, hold: 3.2 }, { dur: 5.5, hold: 2.2 }],
    headlines: ['清晨 07:30 大仁館報到', '一鏡穿越陰天、黃昏到暴雨', '本機儲存與一鍵複製快報'],
    captions: [
      '陽明山 18°C、傍晚降雨 70%——SetGlass 把五段通告時程與五位劇組人員報到收進同一頁。',
      '一鏡走完 S1 教室陰天、S2 拱廊夕陽到 S3 石階暴雨，10 鏡 / 260 分鐘、總進度 42% 隨點更新。',
      '採本機 localStorage 單機紀錄，按右上「複製進度摘要」即可一秒貼回劇組群組回報現況。',
    ],
    notes: [
      '真實數據對齊：SetGlass 實機首頁總進度為 42%（通告 2/5、劇組到場 4/5、分鏡 OK 2/10 拍攝中 1、器材 9/12）。',
      '場地天色對應：S1 二樓 204 教室陰天 4 鏡 → S2 拱廊日落金光 2 鏡 → S3 大仁館外石階暴雨 4 鏡。',
      '誠實說明：目前採 localStorage 單機儲存，跨組員溝通依靠一鍵複製文字進度快報。',
    ],
    sources: ['S-01', 'S-01', null],
    illustration: [false, true, false],
  },
  {
    id: 'setgear',
    title: '防漏點交 × 電量條 × LUT 掃描',
    place: '大仁館片場・黃昏轉夜雨',
    core: '校借自備 9/12 防漏、ZV-E1 電量與記憶卡換算、S-Log3 雷射橫掃冷藍雨夜。',
    enterWith: 'match',
    cut: { from: [0.5, 0.5], to: [0.5, 0.5] },
    bed: 'tension',
    heroBeat: 1,
    beats: [{ dur: 5, delay: 1.2, hold: 1.8 }, { dur: 10.5, hold: 3.0 }, { dur: 6, hold: 2.4 }],
    headlines: ['校借自備 9/12 防漏點交', 'ZV-E1 電量與記憶卡換算', 'S-Log3 雷射橫掃冷藍雨夜'],
    captions: [
      '文大借用（4/6）與自備（5/6）雙清單分流，未點交的 Zoom F6、C-Stand、VND 醒目警示。',
      '依 4K 24p 10-bit 實測碼率與功耗，即時估算四顆 NP-FZ100 電量與兩張 V90 剩餘可錄時間。',
      '光刀橫掃對比：灰片轉冷藍雨夜（機身 WB 3800K、ISO 12800、300d+1/2 CTB＋室內暖窗）。',
    ],
    notes: [
      '真實點交比例：文大借用 4/6（Zoom F6、C-Stand 未點交）＋自備 5/6（VND 2–5 未點交）＝ 9/12（75%）。',
      '隱藏亮點：實機內建 NP-FZ100 總電量與 V90 記憶卡剩餘空間估算器，並附 DaVinci Resolve 節點色票複製。',
      '正確光學原理：降低機身 WB 到 3800K（非降燈色溫），讓 5600K 燈＋1/2 CTB 偏冷藍、窗內 3200K 呈暖對比。',
    ],
    sources: ['S-02', 'S-02', null],
    illustration: [false, true, true],
  },
  {
    id: 'setprevis',
    title: '204 教室 3D 打光與機位預演',
    place: '大仁館 204 教室・實景測繪',
    core: '將 7.64×7.725×2.775m 實景搬進 SetGlass 第五分頁：拖曳 8 盞燈、假色曝光與鏡位卡匯出。',
    enterWith: 'dip',
    bed: 'tension',
    heroBeat: 1,
    beats: [{ dur: 5.5, delay: 1.2, hold: 1.8 }, { dur: 10.5, hold: 3.0 }, { dur: 5.5, hold: 2.2 }],
    headlines: ['實景重建204教室', '平面圖連動打光與視錐', '假色曝光與鏡位卡輸出'],
    captions: [
      'SetGlass 新增第五分頁「3D 打光預演」：依 7.64×7.725×2.775m 實測尺度，在瀏覽器重現 204 教室。',
      '黑板粉筆平面圖同步拖曳最多 8 盞燈、人物與 5 組課桌；切換焦段即時改變藍框攝影機視錐。',
      'Web Worker 計算光能傳遞反彈，支援假色曝光與單點測光，一鍵下載 1080p 鏡位卡 JPG。',
    ],
    notes: [
      '新增殺手級模組：直接將「教室打光與機位預演」內嵌進 SetGlass 華岡片場助手第五分頁，支援全螢幕與新分頁開啟。',
      '互動展示：右側面板可即時切換 18/35/50/85mm 焦段、4 組燈光情境與假色曝光，也能點「開啟 3D 預演實機」。',
      '工程亮點：本機瀏覽器內建原生「下載 JPG」回退，離線/跨平台都能輸出給副導與燈光組的鏡位卡。',
    ],
    sources: ['S-03', 'S-03', null],
    illustration: [false, true, true],
  },
  {
    id: 'craft',
    title: '實測數據與研究誠實邊界',
    place: '台北 101 破曉・驗證與限制',
    core: '攤開實測效能數據與三項誠實研究限制，標定下一步改進與驗證方向。',
    enterWith: 'fade',
    bed: 'daily',
    heroBeat: 1,
    beats: [{ dur: 5, delay: 1.2, hold: 1.8 }, { dur: 9.5, hold: 2.8 }, { dur: 5, hold: 2.0 }],
    headlines: ['兩座工坊的真實效能數據', '誠實攤開三項研究限制', '明確標註改裝示意邊界'],
    captions: [
      '簡報實測維持 60 fps（中位約 6 ms）；Vespa PWA 首載 168.3 KB gzip，GLB 壓至 1.85 MB。',
      '限制一：尚缺大樣本問卷與完整外景實測；限制二：SetGlass 為單機儲存，多人同步列二期。',
      '限制三：Vespa 價目僅供零件參考示意，不含車價、工資與驗車；兩款實機都能現場掃碼驗證。',
    ],
    notes: [
      '區分事實與推測：用真實量測的 PWA 體積、GLB 壓縮率與 Chrome 60 fps 基準作為工程佐證。',
      '主動點出研究限制，展現傳播研究專題的嚴謹度與下一階段改善路徑。',
      '準備切入終幕，邀請老師與同學掃描 QR Code 現場操作雙實機！',
    ],
    sources: ['P-01', 'E-01', 'V-02'],
    illustration: [false, true, false],
  },
  {
    id: 'finale',
    title: '兩座微縮工坊',
    place: '台北晨光・第 11 組終幕',
    core: '總覽八幕設計關鍵字，呈現兩款作品線上試玩 QR 與第 11 組致謝。',
    finale: true,
    enterWith: 'fade',
    bed: 'climax',
    heroBeat: 1,
    beats: [{ dur: 5.5, delay: 1.3, hold: 2.2 }, { dur: 9.5, hold: 3.5 }],
    headlines: ['', ''],
    captions: [
      '八幕電影運鏡串起兩款真正落地、打開瀏覽器就能操作的數位預演工坊。',
      '《街頭與片場》E915 成果簡報｜大傳 3B 第 11 組：李丞凱、孔祥暐、徐子薇、潘培哲。歡迎掃碼試玩！',
    ],
    notes: [
      '終幕總結：點右下角 QR 卡片即可放大全螢幕供台下掃碼試玩，或按 T 開目錄跳回任一幕做 Q&A。',
      '第 11 組組員：李丞凱 B3233362、孔祥暐 B3232056、徐子薇 B3233508、潘培哲 B3233249；指導老師：李明愷老師。',
    ],
    sources: [null, null],
    illustration: [false, false],
  },
];

// 手機回顧重點投影片（對齊實機真實功能與數據，每點 ≤ 22 字）
export const SLIDES = {
  spark: {
    title: '核心命題：雙現場的數位預演',
    points: [
      '痛點：改車試錯昂貴、陽明山雨夜易混亂',
      '街頭端：Vespa Pride 3D 離線改裝工坊',
      '片場端：SetGlass 華岡片場實景中控台',
      '目標：打開網址免安裝，提前預演實體現場',
    ],
    cap: '重點 01｜以「瀏覽器數位預演」貫穿街頭與片場雙工坊。',
    note: '口頭開場定調兩件作品共用同一套傳播設計方法論。',
  },
  vespashape: {
    title: '明暗雙展間與五大經典車架',
    points: [
      '首載極輕：168.3 KB gzip 離線 PWA',
      '明暗雙模式：預設白棚 ↔ 西門夜場自動切換',
      '五款車架：Sprint、Primavera、GTS、946、PX',
      '塗裝質感：六款免費塗裝 × 三種烤漆質感',
    ],
    cap: '重點 02｜忠實呈現實機白棚啟動、深色夜場與五款車架變形。',
    note: '強調從實機體驗出發：預設白棚不是忘記關燈，而是為了看清真實烤漆色澤。',
  },
  vespacustom: {
    title: '21 維度底盤改裝與獨立聲浪',
    points: [
      '六款塗裝：彩虹、日落、霓虹、粉藍、極光、薄荷',
      '硬派改裝：Brembo、Öhlins、浮動碟與後貨架',
      '排氣聲浪：4 款獨立 Web Audio 聲浪與回火',
      '示意提醒：參考零件價，不含車價工資與驗車',
    ],
    cap: '重點 03｜爆炸視圖拆解底盤零件，搭配實機一致示意價格。',
    note: '用爆炸組裝動畫讓觀眾清楚看懂前煞車卡鉗、後避震與燒鈦排氣管細節。',
  },
  vespastage: {
    title: '我的車庫、4:5 海報與連結分享',
    points: [
      '精選範本：三套滿配神車 NT$41,000–73,700',
      '我的車庫：本機最多儲存 12 台改裝愛車',
      '海報出片：一鍵生成 4:5（1080×1350）規格卡',
      '連結分享：URL Hash #b= 直接還原全部配置',
    ],
    cap: '重點 04｜完成「改裝→拉轉→存車庫→出海報→分享」完整閉環。',
    note: '點出實機真正強大的社交分享功能，而不只是單純看 3D 模型。',
  },
  setcall: {
    title: 'SetGlass：42% 進度與一日 10 鏡',
    points: [
      '總覽進度：42%（通告2/5・到場4/5・器材9/12）',
      '完整排程：S1 教室→S2 拱廊→S3 夜雨 10 鏡',
      '氣象警訊：陽明山 18°C、傍晚降雨機率 70%',
      '單機紀錄：localStorage＋複製進度摘要貼群組',
    ],
    cap: '重點 05｜完整還原《夜雨》陽明山一日拍攝與單機回報設計。',
    note: '誠實說明目前採本機 localStorage，跨組員靠複製文字快報貼回群組。',
  },
  setgear: {
    title: '點交防漏、續航估算與 LUT 掃描',
    points: [
      '雙清單 75%：Zoom F6、C-Stand、VND 警示',
      '續航換算：NP-FZ100 電量與 V90 空間估算',
      '冷藍雨夜：機身 WB 3800K＋300d 1/2 CTB',
      '後期銜接：S-Log3 切換＋DaVinci 色票複製',
    ],
    cap: '重點 06｜結合電量／記憶卡防爆與正確 WB＋CTB 實景調色。',
    note: '雷射光刀橫掃 S-Log3 灰片→冷藍雨夜，直接對應實機調色參考實驗室。',
  },
  setprevis: {
    title: '204 教室 3D 打光與機位預演',
    points: [
      '實景測繪：7.64×7.725×2.775m 教室重建',
      '黑板平面：拖曳 8 盞燈、人物與 5 組課桌',
      '光能傳遞：Web Worker 彈射計算假色與測光',
      '一鍵出圖：支援鏡位卡 JPG 原生下載分享',
    ],
    cap: '重點 07｜整合進 SetGlass 第五分頁，開拍前先完成打光預演。',
    note: '示範點開「3D 打光預演實機」可直接拖曳燈具並存下鏡位卡。',
  },
  craft: {
    title: '量化效能與三項研究限制',
    points: [
      '效能實測：簡報 60 fps（中位耗時約 6 ms）',
      '雙重瘦身：PWA 168.3 KB、GLB 1.85 MB',
      '研究限制：缺大樣本問卷、SetGlass 限單機',
      '價目邊界：改裝價為示意，不含車價工資驗車',
    ],
    cap: '重點 08｜以量化數據佐證工程體質，誠實揭露研究與產品限制。',
    note: '收尾切進終幕 QR Code 邀請現場掃碼試玩兩款實機 App。',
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
