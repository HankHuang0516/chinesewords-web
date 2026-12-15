# 國小認字寫字語音交接

- 現階段題目用裝置的 Web Speech API，整句交給同一個 utterance；不是逐字播放。拼詞、拼句、小測驗和生字頁在進題時自動念，喇叭可重播。小測驗的自動朗讀會在答案處說「空格」，不洩漏答案。
- 回饋語音交付 `public/audio/feedback/`：`wrong-01.mp3` 到 `wrong-06.mp3`、`correct-01.mp3` 到 `correct-06.mp3`、`complete-01.mp3` 到 `complete-03.mp3`。台詞與順序見 `src/speech/feedback-manifest.ts`。建置會掃描已存在的檔案；沒錄音或播放被系統擋下時，以原本的即時朗讀回退。
- [拼句整句錄音清單](sentences-to-record.tsv) 列出 19 課教材目前沒有預錄音檔的 481 段不重複句子，以及出現位置。清單編號供錄音交接；拼句仍用即時朗讀，錄音交付後才接入。
- 補錄請用同一位台灣華語聲線，檔名用小寫，不加背景音樂。錄音未到不影響關卡。
