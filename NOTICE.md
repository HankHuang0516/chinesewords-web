# 資料來源與授權

| 資料 | 來源 | 狀態 |
|---|---|---|
| 各版本各課生字表、注音、部首、筆畫數、造詞、多音字 | [leyleyaiink/kids-chinese](https://github.com/leyleyaiink/kids-chinese)（commit d77fe5c39，2026-12-09）。它整理自教育部教育百科「生字詞彙表」、《國語小字典》、《國語一字多音審訂表》 | kids-chinese 的 repo **沒有授權條款**。私人原型可以用；公開或上架前要取得作者同意，或改從教育部原始資料重新產生 |
| 筆順（中線、外框） | npm [`hanzi-writer-data@2.0.1`](https://github.com/chanind/hanzi-writer-data)，衍生自 [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)；全部課次都是這一份，照教育部標準字形改過 | Arphic Public License，可商用、可修改，要附授權全文並註明改過；詳見下面〈hanzi-writer-data 筆順〉 |
| 注音詞典（自動標注音用） | kids-chinese 網頁裡的讀音表 | 同第一列 |
| 例句、小測驗、故事書 | 本專案自己寫（`tools/content_src.py`） | 不抄課本課文（課文有著作權） |
| Hanzi Writer | npm `hanzi-writer`，MIT | 可商用 |

## 3D 黏土風美術（看板 #10）

背景、〈拍拍手〉封面及本批介面圖示源自本專案以 OpenAI ImageGen 生成並選定的 B 版圖稿，見 [目標圖](https://github.com/HankHuang0516/chinesewords-web/tree/f778d889abd34c284544ca981682842f6f05678d/docs/target) 與 [B 版圖示](https://github.com/HankHuang0516/chinesewords-web/blob/f778d889abd34c284544ca981682842f6f05678d/docs/concept/styles-v2/B-icons.jpg)。背景原圖僅轉 WebP，圖示從原圖裁切去背。未使用外部圖庫、字型或執行期服務；生成輸出依 [OpenAI 使用條款](https://openai.com/policies/terms-of-use/) 使用，此處不另授權為 CC0 或 MIT。

## 南一一年級（看板 #210，2026-12-18）

| 資料 | 來源 | 狀態 |
|---|---|---|
| 南一 1 年級上（115 學年度）/下（114 學年度，115 下官方清單查證時未上架）逐課課名、書寫字/認讀字、語詞 | 教育部教育百科「生字詞彙表」逐課查證（每課 URL 見 `data/expansion/nani-g1-source.json`）；國家教育研究院審定本清冊輔助確認審定狀態 | 只取事實，不複製課文；刷次未查，登錄於 `data/expansion/books.json` gaps |
| 南一字形（注音、部首、筆畫數；筆順見下面〈hanzi-writer-data 筆順〉） | kids-chinese commit 6170761f5436e32456e661fe51ab212b3a8f01a2（2026-12-18 參考）字庫；交叉核對結果見 `data/expansion/nani-g1-source.json` crossCheck | 該 repo 無 LICENSE：不直接複製其程式/圖/音/例句文字，僅沿用字形事實資料，授權狀態同第一列（私人原型；公開或上架前取得作者同意或改從教育部原始資料重產） |
| 南一例句、小測驗、故事書 | 本專案自己寫（`tools/content_src_nani.py`） | 不抄課本課文 |

## 翰林一年級（看板 #211，2026-12-18）

| 資料 | 來源 | 狀態 |
|---|---|---|
| 翰林 1 年級上（115 學年度）/下（114 學年度，115 下官方清單查證時未上架）逐課課名、書寫字/認讀字、語詞 | 教育部教育百科「生字詞彙表」逐課查證（每課 URL 見 `data/expansion/hanlin-g1-source.json`）；國家教育研究院審定本清冊輔助確認審定狀態 | 只取事實，不複製課文；刷次未查，登錄於 `data/expansion/books.json` gaps |
| 翰林字形（注音、部首、筆畫數；筆順見下面〈hanzi-writer-data 筆順〉）與範圍參考 | kids-chinese commit 6170761f5436e32456e661fe51ab212b3a8f01a2（2026-12-18 參考）整包參考做變化，交叉核對差異 0，見 `data/expansion/hanlin-g1-source.json` crossCheck | 該 repo 無 LICENSE：不直接複製其程式/圖/音/例句文字，僅沿用字形事實資料；公開或上架前取得作者同意或改從教育部原始資料重產 |
| 翰林例句、小測驗、故事書 | 本專案自己寫（`tools/content_src_hanlin.py`） | 不抄課本課文、不照搬 kids-chinese |
| 翰林圖片/語音 | 圖片一律 AI 生成（清單 `docs/art/manifest.json`）、語音固定聲音生成（清單 `docs/voice/manifest.json`） | 二進位資產待生成管線補齊，生成來源登錄後逐張/逐段驗 |

## 南一五年級（看板 #218，2026-12-19）

| 資料 | 來源 | 狀態 |
|---|---|---|
| 南一 5 年級上（115 學年度第九冊）/下（114 學年度第十冊，115 下官方清單查證時未上架）逐課課名、書寫字、語詞 | 教育部教育百科「生字詞彙表」逐課查證（每課 URL 見 `data/expansion/nani-g5-source.json`）；國家教育研究院審定本清冊輔助確認（第九冊國審字第112007號再版、第十冊國審字第112037號再版） | 只取事實，不複製課文；刷次未查，登錄於 `data/expansion/books.json` gaps |
| 南一五年級筆順（strokes/medians，427/428 字） | npm `hanzi-writer-data@2.0.1`（Make Me a Hanzi 衍生資料，jsDelivr CDN 逐字取得） | Arphic Public License（套件內 ARPHICPL.TXT）；礫 該資料源無此字（404），課檔 hanziWriter 由部件 glyph 組合＋strokeNote；字典筆畫與筆順筆數不同 52 字皆有 strokeNote |
| 南一五年級例句、測驗、故事、聽寫 | 本專案原創（看板 #251/#263/#276 清單） | 不抄課本課文 |

## 罕用字小字型（`public/fonts/kai-patch.woff`）

只有一個字「𪹚」（南一四下第 1 課課名），裝置內建楷體沒有這個字。外框用課檔現有的筆順資料拼成：「爆」的火字旁加「膀」的旁，來源同上方 Make Me a Hanzi／hanzi-writer-data 筆順資料，授權為 Arphic Public License。做法見 `tools/build_kai_patch.py`。

## 補筆順 87 字（`data/stroke-fixes.json` 的 `patched`，2026-12-26）

「幾畫」跟筆順筆數對不上的 214 個字裡，有 86 個字全站都沒有筆數相符的筆順（另外「椏」的原資料是整個「木」跟整個「亞」疊在一起，也重做），用 hanzi-writer-data 2.0.1（Make Me a Hanzi 衍生資料）的筆畫切開、搬動、重排而成，授權為 Arphic Public License，允許修改。做法見 `tools/build_stroke_fixes.py`。筆畫數以教育部《國語辭典簡編本》為準（dict_concised_2014_20260929，創用CC 姓名標示-禁止改作 3.0 臺灣，只列數字）；教育部「常用國字標準字體筆順學習網」只用眼睛逐字對照筆數和順序，沒有下載或使用它的筆順資料。另外 105 個字改用本專案別課已有的筆順，來源與授權同該課。「另一個讀音」的例詞是《簡編本》的詞條或釋義例詞（`data/other-readings.json`）。

筆順的先後與方向（`data/stroke-order.json`，2026-12-26）：只把 hanzi-writer-data 的筆畫換位置或反過來寫，沒有加入別的資料；先後同樣是用眼睛對照教育部「常用國字標準字體筆順學習網」。

## hanzi-writer-data 筆順（2026-12-26 補齊）

| 項目 | 內容 |
|---|---|
| 來源 | npm [`hanzi-writer-data@2.0.1`](https://github.com/chanind/hanzi-writer-data)，衍生自 [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)；原始字形是文鼎科技（Arphic Technology）1999 年釋出的字型 |
| 授權 | Arphic Public License，Copyright (C) 1999 Arphic Technology Co., Ltd.。全文照原檔附在 [`public/licenses/ARPHICPL.TXT`](public/licenses/ARPHICPL.TXT)，會跟網站一起發布 |
| 用在哪 | `public/content/` 的課檔（`hanziWriter` 欄位），全部課次、全部的字都是這一份；`public/fonts/kai-patch.woff` 那個字也是用它拼的 |
| 我們改了什麼 | 2026-12-26：105 個字的筆畫切開、搬動、重排（`data/stroke-fixes.json` 的 `patched`，課檔裡有 `strokeNote`）；另有字調整筆畫先後和方向（`data/stroke-order.json`）。做法是 `tools/build_stroke_fixes.py`、`tools/stroke_order.py`。2026-12-27：644 個字裡的 1,216 筆照教育部標準字形平移、旋轉、縮放、截短，或換成這份資料裡別的字的同一種筆畫，每一筆改完的樣子列在 `data/stroke-shapes.json`，由 `tools/fix_char_pages.py` 套用；同一天再把 1,341 個字裡該相碰卻留了間隔的 2,520 筆補到剛好碰到（點往下移、橫和直拉長），並另外換了 155 個字，其中 151 個字的 437 筆是切開、併起來或照標準字形調整過的，都列在同一個檔；最後再換 85 個字，其中 84 個字的 399 筆調整過，並修正「體、髒、剎、梳」的先後和字形，也列在同一個檔 |
| 改過的資料怎麼拿 | 都在本程式庫的 `public/content/` 和 `data/`，照同一份 Arphic Public License 提供 |

## 康軒三年級下學期（看板 #1549，2027-01-01）

| 資料 | 來源 | 狀態 |
|---|---|---|
| 康軒三下（114 學年度）逐課課名、書寫字/認讀字、語詞 | 教育部教育百科「生字詞彙表」逐課查證（每課 URL 見 `data/expansion/kangxuan-g3b-source.json`） | 只取事實，不複製課文；刷次未查，登錄於 `data/expansion/books.json` gaps |
| 康軒三下字形（注音、部首、筆畫、筆順） | kids-chinese 字庫與 strokes 分片交叉核對，課名/生字順序/分類與教育百科逐字一致 | 該 repo 無 LICENSE：不複製其程式/圖/音/例句文字，僅沿用字形事實資料，授權狀態同第一列 |
| 康軒三下例句、測驗、故事、聽寫 | 本專案原創（`data/expansion/kangxuan-g3b-content.json`） | 不抄課本課文 |
