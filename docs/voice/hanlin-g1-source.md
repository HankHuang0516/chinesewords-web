# 翰林一年級語音來源登錄（看板 #211）

- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-19。全批同工具同聲音，未複製任何既有音檔。
- 輸入：docs/voice/manifest.json 的 text；無破音字同音替換（全批直接以 manifest text 生成）。
- 後處理照 docs/voice/PLAN.md：ffmpeg 頭尾靜音修至約 80ms、loudnorm I=-16 LUFS TP=-1 dBTP、尾 30ms fade-out、mp3 單聲道 24kHz 64kbps；逐檔 ffprobe 驗 codec/取樣率/聲道/時長/單檔 ≤200KB。
- 對照：檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），id 一一對應。.b64 為傳輸編碼，assets.decode 還原正式 mp3。
- 全批：1154 筆（hanlin-g1-a-l01..l07、hanlin-g1-b-l01..l12；char 171 / word 262 / sentence 263 / char_done 81 / quiz 286 / story 91）。
