# 南一五年級語音來源登錄（看板 #638 補登錄，來源卡 #218）

- 範圍：docs/voice/manifest 分片中 lesson 為 nani-g5-* 的條目，共 2204 筆。
- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW 固定聲音（看板 #218 執行紀錄：gTTS zh-TW 管線生成、text 去重、與既有 manifest 比對 reuse；後處理 loudnorm、24kHz、64kbps、逐檔 ffprobe）。
- 對照：檔名即 manifest file，id 一一對應；reuse 條目指向既有同文錄音不重複生成。
- 2026-12-22：`wordx` 語詞原本只剩雜音，228 個改用 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成）重生，短詞放慢、逐個過離線語音辨識；其餘列在 docs/voice/silent-known.json，陸續補。
- 2026-12-22 第三批：`wordx` 語詞再補 56 個（BreezyVoice，本機生成），做法同上；其餘列在 docs/voice/silent-known.json。
- 2026-12-22 第四批：`wordx` 語詞再補 21 個，做法同上。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 3 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。
