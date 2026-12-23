# Vespa Pride 3D 原始碼（`vespa-src/`）

這裡存放 **Vespa Pride 3D 酷兒改裝工坊**（Mobile-First 離線 PWA）的原始碼；GitHub Pages 部署使用的 `docs/vespa/` 是**建置產物**，請勿直接手動修改 `docs/vespa/`。

> 設計署名：`Designed by 大傳 3B B3233508 徐子薇`

## 常用指令

在 repo 根目錄執行：

```bash
# 正式建置：打包至 docs/vespa/（單一 minified classic script + inline CSS + precache SW）
npm run build:vespa

# 開發建置：保留可讀程式碼與 inline source map，輸出至 verify-out/vespa-dev/
node tools/build-vespa.mjs --dev

# 檢查 docs/vespa/ 是否與 vespa-src/ 同步（CI / 提交前確認）
node tools/build-vespa.mjs --check

# 執行 Vespa 相關單元測試（建置完整性、解析度調節器、Service Worker 離線行為）
node --test test/vespa-build.test.mjs test/vespa-governor.test.mjs test/vespa-sw.test.mjs
```

> 建置腳本需要 **esbuild 0.25.x**（自動搜尋 `$ESBUILD_BIN`、`tools/bin/esbuild`、`node_modules/.bin/esbuild`、系統 `PATH`、`~/.npm/_npx`，或透過 `npx --yes esbuild@0.25` 取得）。

## 目錄結構

- `index.html`：頁面模板（選項格與預設文字於建置期由 `js/ui-templates.js` 預渲染寫入）
- `styles/app.css`：行動優先與桌面雙欄樣式（建置期壓縮並 inline）
- `js/config.js`：車型、配件、價格、精選範本與 URL hash 編解碼單一資料來源
- `js/vespa-scene.js`：Three.js r181 3D 場景、HDRI、按需渲染、scissor 裁切與 `#sheetFrost` 低解析度霧面底
- `js/quality-governor.js`：自適應解析度調節器（連續降幀才降級，偵測 iOS 低電量鎖幀時會自動復原並鎖定）
- `js/orbit-controller.js`：零依賴 Pointer Events 觸控／滑鼠軌道控制器
- `js/env-map.js`：程序化棚燈 HDRI（`PMREMGenerator`）環境貼圖
- `js/sheet.js`：手機三段式可拖曳底部面板控制器
- `js/audio.js`：Web Audio 合成 4 款排氣管拉轉聲浪與觸覺回饋
- `js/poster.js`：1080×1350（4:5）改裝規格海報產生器與 Web Share 分享
- `js/storage.js`：`localStorage` 自動存檔與「我的車庫」（最多 12 台）
- `js/ui-templates.js`：僅供建置腳本使用的預渲染模板
- `js/icons.js`、`js/markup.js`：共用的 SVG 圖示與 HTML 跳脫／明細渲染
- `sw.js`：Service Worker 模板（建置期填入 build ID 與 precache 清單）
- `manifest.webmanifest`、`icons/`：PWA 設定與圖示
- `vendor/three/`：本地化 Three.js r181（含 MIT `LICENSE`）

## 效能與離線架構

- **單檔打包與首載瘦身**：透過 esbuild 將 11 支模組與 Three.js tree-shaking 打包成單一帶 content hash 的 classic script（`file://` 與舊 WebView 皆可執行），CSS 壓縮後 inline；首次載入由約 461 KB（13 請求）降至約 **168.3 KB gzip**（頁面 11.1 KB + 腳本 157.1 KB）。
- **預渲染控制項**：build 時直接從 `config.js` 產生 18 組選項按鈕與預設規格文字，首繪即可見完整介面。
- **渲染減負**：
  - 使用 1×1 白貼圖固定材質 `USE_MAP`、固定粒子池與陰影按需更新，每幀 draw calls 由約 126 降至 **70**（桌機 79）。
  - **按需渲染**：靜止且關閉環境動畫時完全停止 `requestAnimationFrame`；僅開啟旗幟／彩虹底燈時節流至約 **30 fps**。
  - **GPU 分級與 `quality-governor`**：依裝置核心數與 DPR 分級，持續掉幀時逐步調整解析度並驗證效果。
  - **Apple Store 極簡白／Pro 石墨黑雙模式**：預設啟動進入無縫白棚（`studio`）Light Mode；切至西門紅樓、彩虹斑馬線或日落海濱時自動轉為 Dark Mode，`.console-sheet` 底層 `24×24` `#sheetFrost` 亦同步切換柔霧白／石墨黑漸層，完全不依賴 CSS `backdrop-filter`。
  - **零 Emoji 與原生元件語彙**：全站統一 1.75px SF Symbols 風格內嵌 SVG 圖示、iOS 分段滑塊分頁列、Apple Store 圓球色票、Inset Grouped List 與原生滑動開關；規格海報（1080×1350）與 App Icon 也同步對應極簡產品卡風格。
- **原子化離線快取**：每個 build 擁有獨立快取 `vespa-pride-3d-<buildId>`，安裝時檢查 `index.html` 的 `data-build` 一致性後才一次寫入；僅清除本 App 的舊快取，不會影響同網域下的其他專案（如主簡報）。

## 注意事項

- 主簡報 `docs/index.html` 會以 `<iframe>` 載入 `./vespa/`；當處於 iframe 或已安裝的 standalone 模式時，會自動隱藏 PWA 安裝提示。
- `tools/vespa-source-hash.mjs` 會忽略 `README.md` 與 `.DS_Store`，因此只更新本文件不會影響 `docs/vespa/build.json` 的 sourceHash。
