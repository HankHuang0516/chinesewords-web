# 南一一年級語音來源登錄（看板 #210）

- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-18。
- 輸入：docs/voice/manifest.json 的 text；第一批 l00/l01 無破音字同音替換。
- 後處理照 docs/voice/PLAN.md：ffmpeg 頭尾靜音修至約 80ms、loudnorm I=-16 LUFS TP=-1 dBTP、尾 30ms fade-out、mp3 單聲道 24kHz 64kbps；逐檔 ffprobe 驗 codec/取樣率/聲道/時長 0.2–15s/單檔 ≤200KB。
- 對照：檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），id 一一對應。
- 第一批：nani-g1-a-l00 39 筆、nani-g1-a-l01 40 筆。
