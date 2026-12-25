# 看板 #1060 選錯三段語音全入口盤查

三段＝「這個是」＋字卡錄音＋重試詞（Mac 定案：確定缺錄音只念重試詞、
不用裝置 TTS 冒充；索引載不到退裝置 TTS 三段不靜默）。
中段 MP3 play 後停滯（無 ended/error、進度 4 秒無前進）限時跳下一段，
正常長音檔進度持續前進不截斷，再拿卡 stopSaying 取消舊語音。

| 入口 | 選錯觸發 | 三段適用 | 現況 |
|---|---|---|---|
| 小測驗 Quiz（TileBoard onWrong） | 拖錯字卡 | 適用 | sayWrongCard 已接 |
| CharFlow 拼詞（TileBoard onWrong） | 拖錯字卡 | 適用 | sayWrongCard 已接 |
| CharFlow 拼句（TileBoard onWrong） | 拖錯字卡 | 適用 | sayWrongCard 已接 |
| 題庫挑戰 QuizBank | 點錯選項（單字／詞／句／注音） | 適用 | 本次補 sayWrongCard（單字用本課字卡 say，其餘用選項文字查錄音，缺錄音只念重試詞） |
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
