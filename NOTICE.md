# 資料來源與授權

| 資料 | 來源 | 狀態 |
|---|---|---|
| 各版本各課生字表、注音、部首、筆畫、造詞、多音字 | [leyleyaiink/kids-chinese](https://github.com/leyleyaiink/kids-chinese)（commit d77fe5c39，2026-12-09）。它整理自教育部教育百科「生字詞彙表」、《國語小字典》、《國語一字多音審訂表》 | kids-chinese 的 repo **沒有授權條款**。私人原型可以用；公開或上架前要取得作者同意，或改從教育部原始資料重新產生 |
| 筆順（中線、外框） | kids-chinese 轉存的 [g0v/zh-stroke-data](https://github.com/g0v/zh-stroke-data)（教育部《常用國字標準字體筆順學習網》） | 上架前確認 zh-stroke-data 與教育部的授權條款 |
| 注音詞典（自動標注音用） | kids-chinese 網頁裡的讀音表 | 同第一列 |
| 例句、小測驗、故事書 | 本專案自己寫（`tools/content_src.py`） | 不抄課本課文（課文有著作權） |
| Hanzi Writer | npm `hanzi-writer`，MIT | 可商用 |

## 3D 黏土風美術（看板 #10）

背景、〈拍拍手〉封面及本批介面圖示源自本專案以 OpenAI ImageGen 生成並選定的 B 版圖稿，見 [目標圖](https://github.com/HankHuang0516/chinesewords-web/tree/f778d889abd34c284544ca981682842f6f05678d/docs/target) 與 [B 版圖示](https://github.com/HankHuang0516/chinesewords-web/blob/f778d889abd34c284544ca981682842f6f05678d/docs/concept/styles-v2/B-icons.jpg)。背景原圖僅轉 WebP，圖示從原圖裁切去背。未使用外部圖庫、字型或執行期服務；生成輸出依 [OpenAI 使用條款](https://openai.com/policies/terms-of-use/) 使用，此處不另授權為 CC0 或 MIT。
