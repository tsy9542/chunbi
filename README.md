# 一筆迎春

[開啟遊戲](https://tsy9542.github.io/chunbi/) · [作品介紹](https://tsy9542.github.io/projects/chunbi/)

![春字斗方與紅燈籠](docs/art/chunbi.svg)

在紅紙上寫一句想送給人的話。第一次開啟預設為自由寫，想練字時可以切換成描字帖。切換模式、墨色或紙紋，都能保留已寫的筆跡。

## 玩法

- 選菱形斗方、四字短聯、七字長聯或橫批。自由寫時可以直接在整張紙上創作，想放大時按「逐字寫」。
- 「範例」收錄六個主題，共 192 組字帖，也能輸入自訂內容。點招福貓可以抽一句新年祝福。
- 在「範例」選毛筆、行書或原版，預覽就會跟著換字。描寫時，按「描字帖」旁的字體名稱，可以用同一個字比較三種寫法。選擇會記在這個瀏覽器。
- 毛筆適合觀察起筆與收筆，行書可以練習連筆和轉折。切換只會改變底字，保留自己的墨跡與姓名印。
- 支援手指、滑鼠和感壓筆。可調整筆觸粗細、墨黑、金墨和雪白三種顏色，以及梅影、如意雲與素面灑金三種紙紋。
- 書寫時，紙面、留白和工具列會攔下雙點與雙指縮放。要放大長聯、短聯或橫批，可用「逐字寫」與「看全聯」。字帖、成品等彈出視窗仍保留瀏覽器的縮放和捲動功能。
- 按「完成」後輸入 1～4 字可試印。預設為篆書白文，也能選毛筆、行書，搭配白文、朱文或金印。按「蓋印」才會印到春聯上，之後也能換款或移除。
- 完成的春聯可以收藏或下載 PNG。字帖和格線不會出現在成品。手機分享取決於瀏覽器支援。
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
| `docs/gestures.js` | 限定書寫區的觸控手勢與防誤觸 |
| `docs/phrases.js` | 六組主題字帖 |
| `docs/paper.js` | 紅紙、金箔、裝飾、筆鋒與取樣 |
| `docs/seal.js`、`docs/seal-font.js` | 姓名印排版、印面質感與篆體讀取 |
| `docs/lettering.js` | 題字、開場與略過動畫 |
| `docs/style.css` | 介面、動畫與不同螢幕尺寸的排版 |
| `verify.mjs` | 資源路徑、字帖字數、逐字視窗、筆跡座標、姓名印與字型完整性檢查 |

遊戲背景為生成式插畫。介面使用 Noto Serif CJK TC 字型子集，授權見 [SIL Open Font License](docs/art/OFL.txt)。

## 臨摹字體與授權

| 選項 | 字體來源 | 授權 |
| --- | --- | --- |
| 毛筆 | [莫大毛筆 Bakudai 1.48](https://github.com/max32002/bakudaifont) | [SIL OFL 1.1](docs/art/fonts/brush-OFL.txt) |
| 行書 | [正風毛筆 MasaFont 2.1](https://github.com/max32002/masafont) | [SIL OFL 1.1](docs/art/fonts/running-OFL.txt) |
| 原版 | 保留原本的題字、系統楷體與 Noto Serif CJK TC | [Noto 字型授權](docs/art/OFL.txt) |

兩款毛筆字取自青柳衡山的書法，繁體補字由原字型專案提供。遊戲重新命名字型子集為 ChunbiBrush 和 ChunbiRunning，並保留原授權。字型檔由網站自行提供，輸入的內容不會傳給外部字型服務。

每款字體的核心檔含 192 組範例需要的全部漢字。輸入其他內容時，瀏覽器只載入需要的字元範圍。遇到未收錄的字，會改用裝置可用的字型。切回自由寫、換字或切換紙張後，較晚載入的底字不會蓋掉目前畫面。

### 重新產生字型檔

一般遊玩與部署不需重建字型。若調整範例，先執行 `node verify.mjs` 確認核心字集仍足夠。若需重建，依兩份授權檔內的來源網址下載原版字型到同一資料夾，分別命名為 `Bakudai.ttf`、`MasaFont.ttf`。在已安裝 Python、fonttools 和 brotli 的環境執行 `python tools/build-fonts.py 字型資料夾`。腳本會比對原始檔雜湊，產出本機網頁字型與字元範圍，再逐檔比對字元對應表。

## 姓名印與授權

篆書使用中央研究院「小學堂」的[崇羲篆體](https://xiaoxue.iis.sinica.edu.tw/chongxi/)，王心怡書寫、季旭昇參與考訂。字型 © 中央研究院，採[創用 CC 姓名標示－禁止改作 3.0 台灣及其後版本](https://creativecommons.org/licenses/by-nd/3.0/tw/)。來源、作者和完整授權資訊見 [NOTICE.txt](docs/art/chongxi/NOTICE.txt)。

印面由右往左、由上往下讀。三字姓名將首字置於右側，另兩字置於左側。四字排成兩直欄，例如「王明之印」。篆體缺字或瀏覽器無法讀取字型時，使用毛筆或裝置可用的字體補上。瀏覽器會記住字體和印式，不另存姓名文字。已收藏的成品會保留蓋好的印章。

原始字型以固定長度分卷，透過 gzip 無損壓縮傳輸。瀏覽器只讀取索引與所需分卷，直接繪製原始字形。執行 `python3 tools/pack-seal.py --unpack chongxi_seal.otf` 可還原未修改的原檔並驗證 SHA-256。`node verify.mjs` 也會檢查雜湊、跨分卷字形與姓名印位置。
