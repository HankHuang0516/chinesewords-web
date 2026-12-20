# 翰林三年級標桿補齊語音來源登錄（看板 #453）

- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-20。全批同工具同聲音，未複製任何既有音檔，未付費、未註冊帳號。
- 範圍：#453 新增 411 詞＋58 例句中，manifest 無同文錄音者新生成 259 段（詞 203、句 56）；其餘 210 筆次以 alias uses 指向既有同文錄音，不重複生成。增補條目在 docs/voice/manifest-additions-board453.json（468 筆，含 alias）。
- 規格：mp3 單聲道 24kHz，逐檔 ffprobe 驗 codec/聲道/取樣率/時長 0.2–15s/大小 >1KB，259/259 通過；瀏覽器逐段實播 playing→ended 259/259。
- 對照：檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），id 一一對應。資產以 .mp3.b64 提交，合併後由值班 assets.decode（prefix public/voice/）還原正式 mp3，未解碼前不算資產上站。
