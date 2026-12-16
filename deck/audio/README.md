# deck/audio — 《街頭與片場》專屬配樂、環境音與擬音

本目錄為 115-1 傳播研究專題（E915）第 11 組《街頭與片場：Vespa Pride 3D × SetGlass 華岡片場助手》專用音訊套件，全部為本機原創 DSP 合成並轉碼為 Opus in Ogg（48 kHz），無第三方版權風險、100% 離線內嵌至單檔 HTML。

## 1. 配樂 Bed（立體聲 Opus 48 kbps，約 -18.5 LUFS，頭尾 4 秒等功率無縫循環）

| 檔名 | 對應幕次 | 曲風與調性 | 長度 | 實測響度 / 峰值 |
| :--- | :--- | :--- | :--- | :--- |
| `daily.ogg` | `spark`、`craft` | D major 9 溫潤電鋼琴＋午後柔光 Pad | 32s | -18.5 LUFS / -6.4 dBFS |
| `arena.ogg` | `vespashape`、`vespacustom` | A minor 台北夜色復古 Synthwave 類比低音與琶音 | 36s | -18.6 LUFS / -4.8 dBFS |
| `climax.ogg` | `vespastage`、`finale` | D major 寬廣展台和弦與節奏推進 | 36s | -18.5 LUFS / -7.2 dBFS |
| `tension.ogg` | `setcall`、`setgear` | D minor 陽明山霧雨極簡柔音鋼琴＋冷調氛圍 Pad | 36s | -18.5 LUFS / -7.1 dBFS |

## 2. 環境音 Ambience（單聲道 Opus 36 kbps，頭尾 3 秒無縫循環，低於配樂 16–18 dB）

| 檔名 | 對應幕次 | 內容 | 長度 | 實測響度 / 峰值 |
| :--- | :--- | :--- | :--- | :--- |
| `amb-room.ogg` | `spark`、`craft`、`finale` | 實驗室／室內柔和底噪 | 12s | -22.9 LUFS / -11.5 dBFS |
| `amb-street.ogg` | `vespashape`、`vespacustom`、`vespastage` | 台北西門深夜街頭低頻空氣與遠處車流微起伏 | 24s | -22.7 LUFS / -8.1 dBFS |
| `amb-rain.ogg` | `setcall`、`setgear` | 陽明山大仁館石柱屋簷細雨與微風 | 24s | -23.2 LUFS / -9.0 dBFS |

## 3. 事件音效 One-shots 與固定 Cue（配置見 `sfx.json`）

* `sfx-rev.ogg`（1.5s，-19.3 LUFS）— 偉士牌排氣管拉轉聲浪（`vespastage:1`）
* `sfx-clap.ogg`（0.5s，-23.1 LUFS）— 壓克力場記板拍板聲（`setcall:1`）
* `sfx-lock.ogg`、`sfx-ping.ogg`、`sfx-shutter.ogg` — 機械切換、介面確認與相機快門點綴
* 另於 `deck/scenes/lib/live-demo.js` 內建低延遲 Web Audio 即時擬音（`playFoley` / `playCueFoley`），支援自動播放節拍與右側 LIVE 互動面板即時觸發。
