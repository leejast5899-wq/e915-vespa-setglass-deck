// Verified primary-source facts for 115-1 傳播研究專題 (E915) Group 11: Vespa Pride 3D × SetGlass.
export const FACTS = {
  'E-01': {
    claim: '115-1 傳播研究專題（E915｜李明愷老師）大傳 3B 第 11 組（李丞凱、孔祥暐、徐子薇、潘培哲）成果與研究限制盤點（尚缺大樣本問卷；SetGlass 採單機 localStorage）。',
    short: 'E915 專題設計與研究限制',
    source: 'E915 專題設計與研究限制',
    verified: true,
  },
  'V-00': {
    claim: 'Vespa Pride 3D 為離線 PWA，首次載入體積約 168.3 KB gzip（頁面 11.1 KB＋腳本 157.1 KB），預設啟動為 Apple 極簡白棚 Light Mode。',
    short: 'Vespa PWA 168.3KB 與雙模式',
    source: 'vespa-src/README.md 實測',
    verified: true,
  },
  'V-01': {
    claim: '支援 5 大偉士牌車型（Sprint/Primavera/GTS 300/946/PX 150）、6 款免費驕傲塗裝、3 種漆面與 21 項改裝維度。',
    short: '五款車型與 21 維度改裝',
    source: 'vespa-src/js/config.js 實機價目',
    verified: true,
  },
  'V-02': {
    claim: '對齊 config.js：Brembo 紅 $6,800／金 $7,200、CNC 彩鈦 $11,800、Öhlins $18,500、蠍子碳纖 $13,000、手工燒鈦 $16,800；3 套精選範本 NT$41,000–73,700，附 4:5 海報與 URL Hash 分享（參考示意價，不含車價工資與驗車）。',
    short: '實機價目・車庫與 4:5 海報',
    source: 'vespa-src/js/config.js 實機價目',
    verified: true,
  },
  'S-01': {
    claim: 'SetGlass 以 localStorage 單機紀錄《夜雨》Day 1（07:30–17:30+）：總進度 42%（通告 2/5、人員到場 4/5、分鏡 OK 2/10 拍攝中 1、器材 9/12）、全片 10 鏡／260 分鐘與複製進度摘要。',
    short: 'SetGlass 42% 進度與 10 鏡',
    source: 'SetGlass Day 1 實機數據',
    verified: true,
  },
  'S-02': {
    claim: '文大免費借用 4/6（Zoom F6、C-Stand 未點交）、自備 5/6（VND 2–5 未點交）共 9/12（75%），含 NP-FZ100 電量／V90 容量估算與冷藍雨夜 WB 3800K＋5600K 燈 1/2 CTB＋3200K 暖窗參考。',
    short: '防漏點交・續航估算與 LUT',
    source: 'SetGlass Day 1 實機數據',
    verified: true,
  },
  'S-03': {
    claim: 'SetGlass 第五分頁內嵌「204 教室 3D 打光與機位預演」：實景測繪 7.64×7.725×2.775m，WebGL2＋Web Worker 光能傳遞，支援 8 盞燈具、假色曝光、單點測光與鏡位卡 JPG 下載。',
    short: '204 教室 3D 打光機位預演',
    source: 'docs/setglass/previs/index.html 實測規格',
    verified: true,
  },
  'P-01': {
    claim: 'Chrome 1080p 本機基準維持 60 fps（中位幀耗時約 6 ms）；Vespa 實機 GLB 由 12.88 MB 最佳化至 1.85 MB；PWA 首載 168.3 KB gzip。',
    short: 'Chrome 1080p 實測數據',
    source: 'Chrome 1080p 實測數據',
    verified: true,
  },
};
