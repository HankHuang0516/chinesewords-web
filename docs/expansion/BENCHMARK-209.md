# 標桿盤點（看板 #209）

盤點對象：`art/b-impl` 分支（head `339acd16415cca428c5f14b4301f8c8a7a7efc90`，2026-12-18 經 GitHub connector 逐檔讀取）。
正式站與此分支同為康軒一年級；南一／翰林在 index 中僅有版本列（`open:false`），無任何課資料。
本表是南一／翰林各冊的**最低標桿**：新冊每課不得低於下列每字／每組下限，不得只加生字表或空殼課卡。

## 總量（逐筆計數，非抽樣）

| 項目 | 數量 | 檔案位置 |
|---|---|---|
| 課 | 19（一上 7：k1-00～k1-06；一下 12：k1b-01～k1b-12） | `public/content/index.json`、`public/content/k*.json` |
| 生字（不重複） | 272（一上 84、一下 188） | 同上 |
| 認讀／書寫字分類 | **無此欄位**：272 字全部同等對待（描寫＋測驗＋聽寫），見缺口 | `src/data/types.ts` CharData |
| 注音 | 272/272 有值；多音字 `otherReadings` 非空 17 字 | 課 JSON |
| 部首 | 272/272 有值；部件拆解欄位**無** | 課 JSON |
| 筆順／筆畫 | 272/272 有 hanziWriter strokes+medians；字典筆畫與筆順筆數不同 5 字，皆有 strokeNote | 課 JSON |
| 詞彙 | 544（每字恰 2 詞，含 ruby） | 課 JSON `words` |
| 教科書造詞 | 695（`textbookWords`，15 字為空） | 課 JSON |
| 原創例句 | 490（每字 1–2 句，含 ruby、pic、art、unlearned） | 課 JSON `sentences` |
| 拼詞／拼句 | TileBoard 字卡拼詞、拼句（例句字卡 ≤7） | `src/components/TileBoard.tsx`、`src/screens/CharFlow.tsx` |
| 小測驗 | 66 組（=groups 數）、330 題（每組 5 題、每題 4 選項） | 課 JSON `quizzes`、`src/screens/Quiz.tsx` |
| 聽寫／默寫 | 白紙默寫佇列（pending 重現）＋相似度判定 | `src/dictation/`、`src/screens/DictationRecall.tsx` |
| 故事 | 19 課 × 5 頁 = 95 頁，含 ruby | 課 JSON `story`、`src/screens/Storybook.tsx` |
| 語音 | manifest 1,915 筆（char 272、char_done 272、word 481、sentence 472、quiz 318、story 93、prompt 7）；課文所需文字全數覆蓋，測驗句 14 筆在 allowed-fallback（刻意只念可見片段） | `docs/voice/manifest.json`、`docs/voice/allowed-fallback.json`、`public/voice/<課>/` |
| 圖片 | manifest 940 張（介面 91、課卡 19、生字句子 481、測驗 184、故事 95、背景 70）；例句圖去重 481、測驗圖去重後皆有 manifest 條目 | `docs/art/manifest.json`、`public/art/<課>/` |
| 解鎖 | 測驗：該組生字全學完；故事：全部測驗得星；福利社鎖：總星 ≥40 且未確認支持者時，新課鎖定 | `src/screens/LessonMap.tsx`、`src/support/lesson-access.ts` |
| 星數 | 每組測驗 0–3 星（剩心換算），取歷次最好；全課星槽 = 組數×3 | `src/progress/progress.ts` |
| 進度保存 | localStorage `chinesewords-progress` v1（chars/dictation/quizStars/quizMistakes/storyRead/totalSeconds/guidesSeen），家長頁可匯出／匯入備份 | `src/progress/progress.ts`、`src/progress/backup.ts` |
| 家長／設定 | 家長頁長按 2 秒進入（逐課進度、逐字紀錄、錯題、總時間、清除）；設定：注音顯示、語音開關／速度／音量、筆順速度、慣用手 | `src/screens/Parent.tsx`、`src/screens/Settings.tsx`、`src/settings/settings.ts` |
| 無障礙 | 觸控目標 ≥56px（字卡 72px）、aria-label／role、裝飾圖 aria-hidden、注音直排 | `src/kids-accessibility.css`、各畫面 |
| audit | audit-ui、audit-overflow、check-art（emoji 守門）、check-seo、deploy-audit；e2e 52 支 spec、unit test 33 支 | `scripts/`、`e2e/`、`tests/`、`package.json` |
| 單課 JSON 大小 | 39,119–130,910 bytes（index.json 7,337 bytes） | `public/content/` |
| 語音載入 | 只載 common＋目前課 scope，預載並行 4，單課語音上限 2.5 MB | `src/speech/voice-library.ts`、`tools/check_voice.mjs` |

## 逐課表

| 課 | 課名 | 生字 | groups | 詞彙 | 例句 | 測驗 | 故事頁 | 多音字 | 教科書造詞 |
|---|---|---|---|---|---|---|---|---|---|
| k1-00 | 國字真簡單 | 10 | 2 | 20 | 10 | 2 組／10 題 | 5 | 0 | 20 |
| k1-01 | 拍拍手 | 9 | 2 | 18 | 12 | 2 組／10 題 | 5 | 0 | 25 |
| k1-02 | 這是誰的 | 11 | 3 | 22 | 20 | 3 組／15 題 | 5 | 5 | 26 |
| k1-03 | 秋千 | 14 | 3 | 28 | 20 | 3 組／15 題 | 5 | 2 | 40 |
| k1-04 | 大個子，小個子 | 13 | 3 | 26 | 17 | 3 組／15 題 | 5 | 2 | 37 |
| k1-05 | 比一比 | 14 | 3 | 28 | 19 | 3 組／15 題 | 5 | 2 | 37 |
| k1-06 | 小路 | 13 | 3 | 26 | 16 | 3 組／15 題 | 5 | 4 | 36 |
| k1b-01 | 看 | 13 | 3 | 26 | 26 | 3 組／15 題 | 5 | 0 | 29 |
| k1b-02 | 花園裡有什麼 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 38 |
| k1b-03 | 媽媽的音樂會 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 47 |
| k1b-04 | 鞋 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 43 |
| k1b-05 | 小種子快長大 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 43 |
| k1b-06 | 奶奶的小跟班 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 33 |
| k1b-07 | 作夢的雲 | 15 | 4 | 30 | 30 | 4 組／20 題 | 5 | 0 | 39 |
| k1b-08 | 妹妹的紅雨鞋 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 39 |
| k1b-09 | 七彩的虹 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 42 |
| k1b-10 | 和你在一起 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 1 | 39 |
| k1b-11 | 生日快樂 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 1 | 39 |
| k1b-12 | 小黑 | 16 | 4 | 32 | 32 | 4 組／20 題 | 5 | 0 | 43 |
| **合計** | 19 課 | **272** | **66** | **544** | **490** | **66 組／330 題** | **95** | **17** | **695** |

## 缺口（新冊不得複製這些缺口；既有冊列為待補）

1. **無認讀／書寫字分類**：課綱生字分認讀與書寫，現行資料無此欄位。新冊資料須逐字標 `kind: recognize|write`（架構見 ARCHITECTURE.md），來源查證時一併記錄；標桿下限先以「全部字皆書寫」計。
2. **無部件拆解**：只有部首。部件欄位列為新冊選填，填了須有來源。
3. **來源未逐冊記錄**：index 無學年度／版次；NOTICE.md 只記 kids-chinese commit，且該 repo 無授權條款。已登錄於 `data/expansion/books.json` 的 gaps，檢查器以警告呈現；新冊未查證不得上線（檢查器失敗）。
4. **二至六年級 index 數字無出處**：index grades 2–6 有 lessonCount／charCount（24/473、24/411、24/360、24/442、21/370）但無 terms／lessons、未註明出版社與學年度，不得當作任何一冊的查證結果；擴充登錄表一律 null。
5. **gloss 幾乎全空**：249/272 字 gloss 為空、mainWord 11 字空、moreWords 160 字空；不列入標桿下限，新冊若填須原創或有授權。
6. **版本選擇不可用**：首頁版本列南一／翰林 disabled 鎖定、年級 2–6 鎖定；UI 骨架見 `src/components/CatalogPicker.tsx`，接線待第一冊新內容上線卡。
7. **語音 scope 寫死一年級格式**：`src/speech/voice-library.ts` routeScope 只認 `k1b?-\d\d`，新冊上線前須改為由 lessonId 推導（架構文件已列）。
8. **美術／語音 manifest 以 legacy 課號為 key**：新冊沿用「課號 scope」原則，但課號改新 ID 格式時 manifest 產生器須同步（`scripts/gen-art-manifest.mjs`、`tools/check_voice.mjs` 的 scopePattern）。

## 標桿下限（檢查器強制，scripts/check-content.mjs）

每字：注音、部首、筆畫、筆順（strokes=medians）、詞彙 ≥2（含 ruby）、例句 ≥1（含 ruby/pic/art）、say 含本字、語音覆蓋（或 allowed-fallback 明列）。
每課：groups 恰蓋全部生字、測驗組數 = groups、每組 ≥5 題、每題 4 選項且答案在選項內、故事 ≥5 頁且故事圖 ≥ 頁數、例句／測驗圖皆有美術 manifest 條目。
全站：index 與課檔一致、無重複 ID、36 冊登錄齊全、未查證來源不得標 live、孤兒進度與不相容存檔失敗。
