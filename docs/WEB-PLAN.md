# 網頁版 v1 計畫（康軒一年級，可上線版）

2026-12-14。Hank：
- 「把字庫換成 kids-chinese」「拿康軒版 1～6 課都先寫成 plan，用工作總站發給 muse 去做，先寫網頁版。」
- 21:10 補充：「先一年級做完整可上線版 其他年級先鎖住 要部屬到 eclaw 網域」

## 1. 目標

做一個一到六年級小朋友自己就能玩的認字網站，上線在 https://eclawbot.com/AiHankApps/chinesewords/ 。

範圍是康軒一年級整年，共 19 課、272 字：
- 一上：國字真簡單＋第 1～6 課
- 一下：第 1～12 課

二～六年級和南一、翰林先鎖住。每課都能從頭玩到尾：

- 看筆順、照著寫
- 拼詞、拼句
- 每段一次小測驗
- 整課學完解鎖故事書

以 iPad 橫向為主，手機直向也要能玩。之後用 Capacitor 包成 App，所以只做純前端，不要後端、不要登入、不要付費、不要追蹤。

核心玩法參考競品《認字識詞》（拆解在 `docs/research/competitor-teardown.md`）。這版要改進它的幾個弱點：

| 競品的問題 | 這版的做法 |
|---|---|
| 台灣模式念大陸普通話 | 用裝置上的台灣國語語音（zh-TW），破音字照句子標注音 |
| 寫錯沒有任何回饋 | 寫錯：那一筆閃紅、念「再試一次」；同一筆錯 3 次就示範那一筆 |
| 字卡轉了角度很難抓 | 字卡可以有角度，但判斷碰到沒用不轉角度的外框，抓取範圍至少 72×72 px |
| 進度表只有時間 | 家長頁看得到每個字寫錯幾次、測驗錯哪題 |
| 拼錯沒提示 | 放錯：字卡搖一下再回原位；同一格錯 2 次，正確的字卡發光 |

## 2. 技術

| 項目 | 用什麼 |
|---|---|
| 框架 | Vite＋React 18＋TypeScript（strict） |
| 筆順動畫、描寫判定 | `hanzi-writer`（MIT，npm）。`public/content/*.json` 每個字的 `hanziWriter` 欄已經是它要的格式，用 `charDataLoader` 直接給它，不要再去網路抓字 |
| 拖放 | Pointer Events 自己寫，滑鼠和手指都要能拖；不用拖放套件 |
| 語音 | Web Speech API。選聲音的順序：zh-TW 的「美佳／Mei-Jia」→ 任何 zh-TW → 名字含 Taiwan、臺灣、HsiaoChen 的。速度 0.8。找不到台灣聲音就在設定頁說明怎麼裝（iPad：設定→輔助使用→朗讀內容→聲音→中文→「中文（台灣）美佳」） |
| 進度 | localStorage，存成一個 JSON（有 version 欄位，之後改格式要能升級） |
| 測試 | Vitest（單元測試）＋Playwright（e2e，Chromium，iPad 1024×768 和手機 390×844 兩種大小） |
| 字型 | 主字不用字型，由 Hanzi Writer 畫筆順資料的楷書外框。字卡和句子用系統楷體：`"TW-Kai","BiauKai","Kaiti TC","STKaiti",serif`。注音用系統字。v1 不放字型檔 |
| 圖 | v1 用 emoji 組圖（資料的 `pic` 欄），放在圓角色塊上。之後換插畫，插畫說明在 `art` 欄 |

## 3. 資料（已經做好，不要手改）

- `public/content/index.json`：課程清單。程式完全照它畫，不要寫死課數：
  ```
  versions: [{id, name, open}]                 // 康軒 open，南一、翰林 locked
  grades: [{grade, open, lessonCount, charCount,
            terms: [{term: "上"|"下", lessons: [{id, lesson, title, chars, ready, theme?, file?}]}]}]
  ```
  - `open: false` 的年級和版本：顯示鎖頭和「即將推出」。
  - `ready: false` 的課：顯示「準備中」，不能點。教材寫好後 ready 會變 true，程式不用改。
  - 一下的教材由總指揮陸續推到 main。
- `public/content/k1-0N.json`：一課一檔，由 `tools/build_lessons.py` 產生。
  - 教材原稿在 `tools/content_src.py`。
  - 發現教材錯了：回報，或改 `content_src.py` 再重跑 `python3 -I tools/build_lessons.py .`。不要直接改 JSON。

每課 JSON 的欄位：

```
id, lesson, title, theme
groups: [["拍","手","左","右","你"], ["他","也","上","下"]]   // 每段學完一次測驗
chars[]: {
  char, zhuyin, radical, strokeCount,
  hanziWriter: { strokes: [svg path...], medians: [[[x,y]...]...] },   // Hanzi Writer 格式
  words[]: { w, ruby: [{c, z}] },          // 拼詞用（2～3 字）
  sentences[]: { text, ruby: [{c, z}], pic, art, unlearned },   // 拼句用，≤7 個字卡
  say: "拍，拍手的拍",                     // 生字頁念的話（用詞帶出讀音，破音字比較不會念錯）
  otherReadings: [[注音, [詞...]]],          // 破音字，家長頁和生字頁的「另一個讀音」用
  gloss, mainWord, moreWords, textbookWords // 參考用
}
quizzes[]: { afterChars, items[]: { sentence, blank, answer, options[4], pic, art, ruby } }
story: { title, pages[]: { text, ruby } }
```

`ruby` 的 `z` 是那個字在這句裡的注音，標點符號的 `z` 是 null。注音顯示在字的右邊，直排，跟課本一樣：聲調符號在右邊，輕聲點在上面。

## 4. 畫面與流程

### 4.1 首頁
- 最上面選版本：康軒可選，南一、翰林有鎖頭。
- 選年級：一年級可選，二～六年級有鎖頭，寫「即將推出」。年級卡顯示 lessonCount 課、charCount 字。
- 一年級裡分「上學期／下學期」兩排課程卡：第幾課（第 0 課顯示「首課」）、課名、生字預覽、星星數。
  - ready 的課都解鎖，可以跳著玩。
  - 沒 ready 的灰色，寫「準備中」。
- 頁尾放「關於」：資料來源與致謝（kids-chinese、教育部、hanzi-writer-data、Make Me a Hanzi、Hanzi Writer），以及隱私說明（進度只存在這台裝置、不收集任何資料）。
- 右上角：設定（齒輪）、家長（長按 2 秒才進得去，這是家長鎖）。

### 4.2 課程地圖（一課一張）
- 一條彎彎的小路，一站一個字，照 `chars` 的順序排。每段（`groups`）結束放一個測驗泡泡，終點放故事書。
- 各站的樣子：
  - 學過的字：黃色星星。
  - 現在可以學的：放大、會跳動。
  - 還沒解鎖的：灰色。
  - 測驗：這一段的字都學完才解開。
  - 故事書：全部的字和測驗都完成才解開。
- 學過的字可以再點進去重玩。
- 返回鍵回到首頁。

### 4.3 生字頁（每個字的第 1 步）
1. 大米字格，Hanzi Writer 自動播放筆順，同時念 `say`。旁邊是直排注音、部首、筆畫。
2. 播完自動進入描寫（Hanzi Writer quiz）。
   - 起筆處要有提示（showHintAfterMisses: 1 的效果，或自己畫起筆箭頭）。
   - 寫錯：那一筆閃紅，念「再試一次」。
   - 同一筆錯 3 次：自動示範那一筆。
3. 按鈕：
   - 「筆順」：重播動畫。
   - 「寫字」：重新描。
   - 「念」：再念一次。
   - 「下一步」：一直都在，寫字不是必做。
4. 描完整個字：撒星星。寫字次數和錯幾筆記進度（家長頁用）。
5. 有 `otherReadings` 的字，在注音旁邊放一個小標籤「另一個讀音」，點了顯示讀音和詞。

### 4.4 拼詞（第 2 步，每個 `words` 一題）
- 詞拆成字卡（多放 1 張這課學過的字當干擾），拖進格子。
- 放對：卡住、字變黑。全對：念整個詞、撒星星。
- 放錯：字卡搖一下回原位，不扣分。同一格錯 2 次，對的字卡發光。

### 4.5 拼句（第 3 步，每個 `sentences` 一題）
1. 先完整顯示整句（新字紅色、其他黑色，每個字都有注音），念一次。
2. 句子散開成字卡，飄到四周（可以有角度），格子留在原位，淡淡顯示原字當提示。
3. 拖回格子。放錯的處理跟拼詞一樣。
4. 拼完：出現 emoji 圖（`pic`），念整句，撒星星。
5. 這個字的句子都拼完：回地圖，星星飛進去，那一站變黃色。

### 4.6 小測驗（每段一次，5 題）
1. 上面是句子，一格空白；中間是圖（`pic`）；下面 4 張字卡（`options`）。
2. 拖對的字進空格。
3. 第一題先播一次手指示範（拖一張卡到空格的動畫，不直接給答案：示範完卡回原位）。
4. 5 顆心。
   - 答錯：碎一顆心，字卡變紅彈回，可以再試。
   - 答對：「答對了！」、念整句、按「下一題」。
5. 做完依剩下的心給 1～3 顆星（5 顆 3 星、3～4 顆 2 星、其他 1 星）。心用完也要讓他做完，不要卡關。
6. 有幾題的 4 個選項放進去句子都通，要看圖才知道答案。資料裡每題答案只有一個，照 `answer` 判對錯。

### 4.7 故事書
- 每頁一句（`story.pages`）。圖可以從這課的例句圖挑，或用課程情境 `theme` 的 emoji。
- 進頁自動念，左右翻頁。最後一頁撒星星、顯示「第 N 課完成！」。

### 4.8 家長頁（長按 2 秒進入）
- 每課：完成幾個字、測驗星星。
- 每個字：描寫次數、錯幾筆、最後一次練習日期。
- 錯過的測驗題：題目、他選了什麼。
- 總學習時間（分頁在前景才計時）。
- 「清除進度」要再確認一次。

### 4.9 設定
注音顯示（開／關）、語音（開／關、速度慢／中／快）、慣用手（左／右，左手時按鈕放左邊）。

## 5. 版面與外觀

- 主要尺寸：iPad 橫向 1024×768。也要測：
  - iPad 直向 768×1024
  - 手機直向 390×844
- 字、按鈕跟邊框之間至少留 6 px。按鈕至少 56×56 px，字卡至少 72×72 px。
- 配色明亮，圓角。主色可以用天空藍＋草地綠；星星用黃色。
- 一個畫面只做一件事，說明文字盡量用念的，不要一大段字。
- 返回鍵一律回到上一步（例如測驗中按返回回地圖，不是回首頁）。
- 動畫不要讓小朋友等：轉場 ≤ 400 ms，撒星星 ≤ 1.2 秒，可以點一下跳過。
- 遵守 `prefers-reduced-motion`：減少動畫時只淡入淡出。

## 6. 程式結構（建議）

```
src/
  main.tsx, App.tsx（簡單的畫面狀態機或 react-router 的 HashRouter）
  data/      載入 index.json 和每課 JSON、型別定義
  speech/    say(text)、選聲音、排隊（新的念之前先停舊的）
  progress/  localStorage 讀寫、升級
  components/ Ruby（直排注音）、TileBoard（拖放）、Hearts、Stars、EmojiPic
  screens/   Home、LessonMap、CharStroke、WordBuild、SentenceBuild、Quiz、Storybook、Parent、Settings
tests/        vitest：資料格式、拖放命中、進度升級、注音直排
e2e/          playwright：見第 7 節
```

## 7. 驗收（每個 PR 都要附）

1. `npm ci && npm run build` 成功，`npm run test`、`npm run e2e` 全過。
2. e2e 至少要跑這些：
   - 第 1 課「拍」：筆順播完 → 描寫（用滑鼠沿 medians 畫）→ 拼詞 → 拼句 → 回地圖那一站變黃色。
   - 小測驗：先答錯一次（心少一顆），再答對 5 題，拿到星星。
   - 每一課（ready 的）地圖都打得開，每個字的筆順都畫得出來：畫出的筆數＝`hanziWriter.strokes` 的長度。不是 `strokeCount`，有 4 個字的字典筆畫多一，原因見 `strokeNote`。
   - 手機 390×844：字卡拖得動、沒有東西超出畫面。
3. 截圖：每種畫面在 iPad 橫向和手機直向各一張，放在 PR 說明。
4. 自己用瀏覽器實際玩過第 1 課到故事書，寫下哪裡卡、哪裡不順。

## 8. 里程碑

| 里程碑 | 內容 | 交付 |
|---|---|---|
| M1 | 專案骨架、資料載入、首頁、地圖、生字頁（筆順＋描寫＋念）、拼詞、拼句、星星與進度 | 分支 `web/m1`，draft PR 到 main |
| M2 | 小測驗、故事書、家長頁、設定、全部 e2e | 分支 `web/m2`（從 `web/m1` 接著做），draft PR 到 main |
| M3 | 一年級完整、可上線：見第 10 節 | 分支 `web/m3`，draft PR 到 main |
| 上線 | 打包放進 EClaw，開 PR：見第 11 節 | EClaw 分支 `aihankapps/chinesewords-v1` |

不要自己合併 main（兩個 repo 都是），不要自己部署。總指揮（Claude）驗收後合併；合併 EClaw main 就會上線。

## 10. 可上線的要求（M3）

1. 一年級 19 課全部能玩到故事書。總指揮還沒推上來的課顯示「準備中」，推上來後不用改程式。
2. 網址前綴：Vite `base: '/AiHankApps/chinesewords/'`，所有檔案都在這個路徑下。用 HashRouter，任何畫面重新整理都不會 404。
3. 速度：
   - 首頁 JS＋CSS gzip 後 < 300 KB。
   - 每課 JSON 進了那一課才下載。
   - 下載失敗自動重試（1、2、4 秒…），不要出現「請稍後再試」。
4. 兒童網站：
   - 不追蹤、不放廣告、不用 cookie、不連第三方（字型、CDN 都不要）。
   - 外部連結只放在「關於」頁，要家長長按 2 秒才打得開。
5. 沒有台灣語音的裝置：第一次進來提示一次怎麼安裝，之後不再跳。
6. 實測瀏覽器：iPad Safari（或 WebKit）、Android Chrome、桌機 Chrome。Playwright 的 WebKit 也要跑一輪 e2e。
7. `<title>`、description、favicon（簡單的「字」圖示即可）。

## 11. 上線到 eclawbot.com（最後一步）

1. 在 HankHuang0516/EClaw 從 origin/main 開分支 `aihankapps/chinesewords-v1`。
2. 打包：`npm run build`，把 `dist/` 的內容放到 `backend/public/AiHankApps/chinesewords/`（content JSON 也在裡面）。
3. 照 EClaw repo 的 AGENTS.md／CLAUDE.md 跑本機檢查，開 PR，貼它規定的自我檢查留言。
   - EClaw 的 CI 如果對這個路徑有 i18n 或 lint 要求（例如要多語、打包後的 JS 不過 lint），先回報總指揮。不要自己關掉檢查。
4. 不要合併：總指揮驗收後合併，Railway 會自動部署（2～5 分鐘）。
5. 合併上線後，用正式網址再跑一次 e2e（`BASE_URL=https://eclawbot.com/AiHankApps/chinesewords/`），回報結果。
6. 在本 repo README 寫清楚之後怎麼重新打包、搬到 EClaw 更新（之後一下的教材陸續加進來要再上線）。

## 9. 之後（不在這次）

- 真人錄音，換掉 TTS。破音字和疊字的讀音先看 `docs/review-zhuyin.md`。
- 插畫（照 `art` 欄）、角色動畫（Rive）。
- 康軒其他冊、南一、翰林（`tools/extract_k1.py` 改一下就能抽）。
- Capacitor 包 iOS／Android。
