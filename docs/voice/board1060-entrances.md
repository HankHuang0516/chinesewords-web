# 看板 #1060 選錯三段語音全入口盤查

三段＝「這個是」＋字卡錄音＋重試詞（Mac 定案：確定缺錄音只念重試詞、
不用裝置 TTS 冒充；索引載不到退裝置 TTS 三段不靜默）。
中段 MP3 play 後停滯（無 ended/error、進度 4 秒無前進）限時跳下一段，
正常長音檔進度持續前進不截斷，再拿卡 stopSaying 取消舊語音。

多音字（Mac 04:10）：選錯用「字＋這一題畫面上的注音」找錄音，
單字補錄索引 key 約定「字（注音）」（如「長（ㄔㄤˊ）」「長（ㄓㄤˇ）」，
Mac 補錄批次照此 key 上 common 索引）；本課字卡 say 只有讀音與畫面
注音相同時才可播。say 實際讀音由 say 裡含的詞在 words 的 ruby 判定，
不得直接等於字卡 zhuyin（k1-06 長字卡ㄓㄤˇ、say「長，好長的長」
實際讀ㄔㄤˊ，牌面ㄓㄤˇ時不播該 say）；多音字 say 讀音查不到時
同樣不播 say。全資料 4,924 字：say 讀音與字卡相同 4,754、不同 20、
多音查不到 19、非多音查不到用字卡注音 131，未解釋 0。
say 讀音另以錄音來源 manifest 完整注音首尾標音逐筆核對（Dot 複審）：
例詞 ruby 推定與首尾標音衝突者照首尾標音、無法確認者不播 say
（蝦／覺／種／切四筆衝突已由 cw#634 改標音／say／錄音到同音）。
例外表 `src/speech/say-reading-exceptions.json` 由
`node scripts/board1060-say-readings.mjs --write` 全量重產，守衛測試
對帳：4,924＝一致 4,905＋衝突修正 0＋無法確認不播 19，未解釋 0。
錄音或教材更新後須重跑重產，沒重產守衛會紅。
找不到同讀音錄音＝確定缺錄音，只念重試詞，
不可以退回只看字（裸字 key／不同讀音 say 都不可播）；畫面無注音、
讀音不明時同樣當缺錄音。索引載不到仍退裝置 TTS 三段。

| 入口 | 選錯觸發 | 三段適用 | 現況 |
|---|---|---|---|
| 小測驗 Quiz（TileBoard onWrong） | 拖錯字卡 | 適用 | sayWrongCard 已接（TileBoard 帶字卡注音） |
| CharFlow 拼詞（TileBoard onWrong） | 拖錯字卡 | 適用 | sayWrongCard 已接（TileBoard 帶字卡注音） |
| CharFlow 拼句（TileBoard onWrong） | 拖錯字卡 | 適用 | sayWrongCard 已接（TileBoard 帶字卡注音） |
| 題庫挑戰 QuizBank | 點錯選項（單字／詞／句／注音） | 適用 | sayWrongCard 已接（單字用題目 ruby／本課字注音＋同讀音 say，其餘用選項文字查錄音，缺錄音只念重試詞） |
| TileBoard 預設（onWrong 未提供） | 拖錯 | 適用但目前無此用法 | 三處使用皆有 onWrong；預設 sayFeedback('wrong') 保留給未來非選字拖放 |
| CharFlow 筆順練習 onMistake | 筆畫寫錯 | 不適用（非選字，無錯字卡可念） | sayFeedback('wrong')＋紅色筆順引導，維持 |
| DictationRecall 聽寫回想／ExamReview 總複習 | 寫字評分 | 不適用（非選字） | 鼓勵與重現提示，維持 |
| Storybook 故事 | 無選錯 | 不適用 | 朗讀＋完成回饋，維持 |
| 圖卡複習 | 國小無此關卡（ㄅㄆㄇ App 才有圖卡測驗） | 不適用本 repo | 無入口 |

缺音對帳：`board1060-missing-single-char-voice.csv` 2,268 字／45,810 次
（小測驗 295 字/1,134 次、拼詞 1,731 字/9,412 次、拼句 1,965 字/35,264 次；
1,965 是拼句單入口，聯集 2,268＝1,965＋拼詞獨有 294＋小測驗拼詞 8＋小測驗獨有 1）。
逐字處置見 `board1060-missing-disposition.csv`
（`node scripts/board1060-missing-disposition.mjs` 重產）：
可用候選待人工確認 205 字/14,491 次＋同音不同讀法待人工判 24 字/3,200 次
＋需補錄 2,039 字/28,119 次＝2,268 字/45,810 次，未解釋 0。
跨課候選（229 字）須人工確認能否替用，不得直接當通過；
需補錄清單交 Mac 老師模型補錄（只 Mac 錄），程式先上線不等錄音。

QuizBank 缺音逐入口對帳（Dot 複審，`node scripts/board1060-quizbank-missing.mjs`
重產 `board1060-quizbank-missing.csv`）：93 課／2,796 題，runtime 選項
11,184＝有錄音 8,219＋缺錄音 2,965，未解釋 0。分類（詞＝2–7 字、
句＝8 字以上）：單字選項 4,912＝有錄音 4,832＋缺 80（distinct 64 字，
64 字全在上列 2,268 缺音聯集內、聯集外 0，處置照 disposition 表）；
詞 3,928＝3,270＋缺 658（distinct 465）；句 552＝117＋缺 435
（distinct 435）；注音 1,792＝0＋缺 1,792（distinct 596，注音選項無
對應錄音 key，選錯只念重試詞）。詞／句／注音缺錄音同 Mac 定案只念
重試詞、不用 TTS 冒充，補錄由 Mac 分批平行處理、不等錄音上線程式。

連續選錯競態（Dot 複審）：sayWrongCard 每次新錯答立即 stopSaying
取消舊序列並建立獨立查詢票，舊查詢兩種回傳順序皆不出聲；QuizBank
選對與離開（回地圖／下一關）同樣 stopSaying 取消查詢票。

## 借用別課字卡與下載時機（Mac 12/26）

- 索引：共用索引的「字（注音）」。讀音一樣的別課老師字卡登記在 `docs/voice/wrong-card-borrow.json`
  （243 個字＋讀音），`node tools/check_voice.mjs --write-indexes` 會寫進共用索引，不另存音檔；
  讀音對不上由 `scripts/voice-mapping-guard.mjs` 的 `wrongCardProblems` 擋。
- 之後自己錄的單字：清單 `kind` 用 `card`、`lesson` 用 `common`、文字「字（注音）」。
- 同音字共用一支（12/26）：文字只寫「（注音）」，例如「（ㄉㄥ）」，「燈」「登」都播這一支。查的順序是「字（注音）」→ 本課字卡 →「（注音）」；都沒有才照舊只念重試詞。第一批 142 個讀音剪自老師字卡的第一個字，清單在 `docs/voice/manifest-additions-card1060.json`。
- 下載：上千支單字不排進預先下載；進到一題時 `usePreloadWrongCards` 先抓那一題選項的單字，
  放錯不用等。開課 0 支、每題不超過選項數，由 `e2e/board1060-card-preload.spec.ts` 量。
