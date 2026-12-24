# Vespa Pride 3D 原始碼（`vespa-src/`）

**Vespa Pride 3D 酷兒改裝工坊**的原始碼。GitHub Pages 用的 `docs/vespa/` 是建置產物，請不要直接改。

> Designed by 大傳 3B B3233508 徐子薇

線上版：https://leejast5899-wq.github.io/e915-vespa-setglass-deck/vespa/

## 可以玩什麼

- **改車**：五款車、六種塗裝、三種圖案（拉花、漸層、素色），加上卡鉗、碟盤、避震、排氣管、輪框、後照鏡等零件。
- **點零件**：直接點 3D 車上的零件，會跳到那個零件的選項，鏡頭也會靠過去。
- **拆解**：整台車拆開，每個零件標出目前的配置，點標籤就能換。
- **試騎**：按住油門騎上街撿愛心。四個展間各有自己的路，排氣管和車型會影響極速。
- **自動運鏡賞車**：在「展間規格」分頁，適合投影展示。
- **海報與分享**：海報和分享視窗都有 QR Code，掃了會打開同一台車。
- **AR**：iPhone、iPad 的「展間規格」分頁會出現 AR 按鈕，以實際尺寸把車放到現場。
- **離線**：第一次開過之後沒網路也能用，可以加到主畫面。

試騎鍵盤操作：`↑`／`W`／空白鍵加速，`←` `→`／`A` `D` 轉彎，`Esc` 結束。

## 常用指令

在 repo 根目錄執行：

```bash
# 正式建置到 docs/vespa/
npm run build:vespa

# 開發建置（可讀、含 source map），輸出到 verify-out/vespa-dev/
node tools/build-vespa.mjs --dev

# 檢查 docs/vespa/ 是否和 vespa-src/ 同步
node tools/build-vespa.mjs --check

# 測試
node --test test/vespa-*.test.mjs
```

建置需要 **esbuild 0.25.x**（`$ESBUILD_BIN`、`node_modules`、`PATH`，或自動用 `npx --yes esbuild@0.25`）。

## 目錄

| 檔案 | 內容 |
| --- | --- |
| `index.html`、`styles/app.css` | 頁面模板與樣式。選項按鈕在建置時由 `js/ui-templates.js` 寫入 |
| `js/config.js` | 所有選項、價格、鏡頭、可點零件、現成配置、分享碼的唯一來源 |
| `js/app.js` | 頁面控制：分頁、模式、存檔、分享、鍵盤 |
| `js/theme.js` | 頁面配色由塗裝和展間決定 |
| `js/hud.js` | 拆解圖標籤、試騎儀表 |
| `js/vespa-scene.js` | 渲染器、鏡頭、點選、拆解、賞車運鏡、畫面迴圈 |
| `js/scooter/geo.js` | 曲面工具：車殼都是由截面曲線長出來的 |
| `js/scooter/specs.js` | 五款車的截面數據（公尺） |
| `js/scooter/build.js` | 每個零件的建模 |
| `js/scooter/assembly.js` | 組裝、換零件、輪子與轉向 |
| `js/scooter/materials.js`、`textures.js` | 材質與程式畫出來的貼圖 |
| `js/stages.js`、`reflection.js`、`env-map.js` | 四個展間、試騎街景、地面倒影、環境光 |
| `js/ride.js` | 試騎的速度、傾斜、愛心 |
| `js/effects.js` | 排氣泡泡、回火、頭燈光束、車底燈 |
| `js/audio.js` | 引擎聲：用單次排氣脈衝合成，四支排氣管各自調音 |
| `js/ar.js` | 匯出 USDZ 給 iOS Quick Look |
| `js/poster.js`、`qr.js` | 海報與 QR Code |
| `vendor/`、`fonts/` | three.js r181、fflate、qrcode-generator（MIT）與 Shrikhand 字型子集（SIL OFL） |

## 設計與技術備註

- 車體是自己設計的經典義式速克達造型，用程式建模，沒有下載任何 3D 模型，也沒有使用 Vespa 商標圖樣。車型名稱只是用來區分風格。價格是作業示意。
- 分享碼（`#c=`）存的是「選項在清單裡的位置」，所以 `config.js` 的清單**只能往後加，不能插入或刪除**。舊版連結（`#b=`）仍可打開。
- 沒有東西在動時完全停止重繪；分頁隱藏或視窗蓋住時也會停。掉幀時由 `quality-governor.js` 自動降解析度。低階裝置會用較少的面數，並關掉地面倒影。
- `#sheetFrost` 霧面底已移除，選單改用配合塗裝的單色底，少一次讀回畫面。
- 主簡報 `docs/index.html` 會以 iframe 載入 `./vespa/`，建置後簡報裡也會是新版。
- 測試用網址參數：`?tier=high|low` 指定畫質，`?still` 跳過開場動畫。
