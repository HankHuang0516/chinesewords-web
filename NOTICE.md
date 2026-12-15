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

## 幼稚園ㄅㄆㄇ：第 4～10 關

- 2017 © 教育部，國語注音符號手冊-開放部件。[手冊與開放部件下載](https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/deploy/index.html)；動畫 XML、SVG 和音檔採 [創用 CC 姓名標示 4.0 國際版](https://creativecommons.org/licenses/by/4.0/deed.zh_TW)。關卡筆形為對照手冊逐筆重畫的圓角中線與外框；驗收圖右欄採開放部件的逐步 SVG，縮放排版並將當前筆畫上色，筆形未變。未使用筆順學習網資料。讀音來源及轉檔方式見 `public/audio/bpmf/SOURCE.json`。
- 課卡與題圖沿用專案在 `bpmf/main` 上已交付的黏土素材（muse-4）；關卡背景由本專案第 3 關背景調色產生。
