# 一筆迎春

[開啟遊戲](https://tsy9542.github.io/chunbi/) · [作品介紹](https://tsy9542.github.io/projects/chunbi/)

![春字斗方與紅燈籠](docs/art/chunbi.svg)

在紅紙上寫一句想送給人的話。第一次開啟預設為自由寫，想練字時可以切換成描字帖。切換模式、墨色或紙紋，都能保留已寫的筆跡。

## 玩法

- 選菱形斗方、四字短聯、七字長聯或橫批。自由寫時可以直接在整張紙上創作，想放大時按「逐字寫」。
- 「範例」收錄六個主題，共 192 組字帖，也能輸入自訂內容。點招福貓可以抽一句新年祝福。
- 支援手指、滑鼠和感壓筆。可調整筆觸粗細、墨黑、金墨和雪白三種顏色，以及梅影、如意雲與素面灑金三種紙紋。
- 按「完成」可加上姓名印，收藏或下載 PNG。字帖和格線不會出現在成品。手機分享取決於瀏覽器支援。
- 任何點擊或按鍵都能略過開場。系統設定為減少動態效果時，動畫會自動停用。

## 資料與隱私

草稿與偏好保存在瀏覽器本機儲存空間（localStorage），收藏使用瀏覽器資料庫（IndexedDB）。作品不會自動上傳，也不會跨瀏覽器或裝置同步。清除網站資料前請先下載要留下的作品。

## 開發與部署

純 HTML、CSS 與 JavaScript。用 Canvas 繪製紙張與筆跡，透過指標事件（Pointer Events）處理觸控、手寫筆和滑鼠輸入。

```sh
node verify.mjs
python3 -m http.server 8000 --directory docs
```

在瀏覽器開啟 http://localhost:8000/ 。GitHub Pages 從主分支的 `docs/` 直接發布，不需安裝相依套件。

| 檔案 | 內容 |
| --- | --- |
| `docs/game.js` | 書寫狀態、字帖選擇、復原、集章、落款與匯出 |
| `docs/phrases.js` | 六組主題字帖 |
| `docs/paper.js` | 紅紙、金箔、裝飾、筆鋒與取樣 |
| `docs/lettering.js` | 題字、開場與略過動畫 |
| `docs/style.css` | 介面、動畫與不同螢幕尺寸的排版 |
| `verify.mjs` | 資源路徑、字帖字數、逐字視窗與筆跡座標檢查 |

遊戲背景為生成式插畫。介面使用 Noto Serif CJK TC 字型子集，授權見 [SIL Open Font License](docs/art/OFL.txt)。
