# 南一三年級語音來源登錄（看板 #214）

- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-19。同 g1 工具，未複製既有音檔。
- 輸入：docs/voice/manifest.json 的 text 直接生成。
- 後處理：ffmpeg 頭尾靜音修至約80ms、loudnorm I=-16 LUFS TP=-1、mp3 單聲道24kHz 64kbps；逐檔存在/>1KB核對，抽樣ffprobe codec/取樣率/聲道/時長。
- 全批2369筆（nani-g3-a/b-l01..l12）+24課index.json（text->file，含去重共用檔）。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 57 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。
