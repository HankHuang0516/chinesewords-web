# 資料來源與授權

| 資料 | 來源 | 狀態 |
|---|---|---|
| 各版本各課生字表、注音、部首、筆畫、造詞、多音字 | [leyleyaiink/kids-chinese](https://github.com/leyleyaiink/kids-chinese)（commit d77fe5c39，2026-12-09）。它整理自教育部教育百科「生字詞彙表」、《國語小字典》、《國語一字多音審訂表》 | kids-chinese 的 repo **沒有授權條款**。私人原型可以用；公開或上架前要取得作者同意，或改從教育部原始資料重新產生 |
| 筆順（中線、外框） | kids-chinese 轉存的 [g0v/zh-stroke-data](https://github.com/g0v/zh-stroke-data)（教育部《常用國字標準字體筆順學習網》） | 上架前確認 zh-stroke-data 與教育部的授權條款 |
| 注音詞典（自動標注音用） | kids-chinese 網頁裡的讀音表 | 同第一列 |
| 例句、小測驗、故事書 | 本專案自己寫（`tools/content_src.py`） | 不抄課本課文（課文有著作權） |
| Hanzi Writer | npm `hanzi-writer`，MIT | 可商用 |

## 概念插畫（認字小路）

`docs/concept/k1-01/` 是使用 OpenAI ImageGen 依本專案教材情境與指派提供的 B 版參考圖製作的原創生成素材。未使用第三方圖庫或課本插畫，也未引入外部授權素材或字型檔。生成輸出受 [OpenAI 使用條款](https://openai.com/policies/terms-of-use/) 規範；這份註記不把素材另行授權為 CC0 或 MIT。生成方式見 [概念圖生成紀錄](docs/concept/prompts.md)。

小芽五種表情與 CapCut 首幀沿用同一個原創角色，使用 OpenAI ImageGen 以本案已驗收的封面、角色設定圖作參考。透明 WebP 與洋紅底 PNG 是同一角色圖稿的不同輸出；來源、檔案用途與檢查見 [小芽表情說明](docs/art/xiaoya.md)。未新增圖庫、外部字型或網頁執行期依賴。

物件 2 的返回箭頭、愛心、星星是本專案的原創 SVG；紙面筆觸使用本地 CSS。無外部素材、字型檔或網頁執行期連線。
