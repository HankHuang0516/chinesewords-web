# 南一五年級語音來源登錄（看板 #638 補登錄，來源卡 #218）

- 範圍：docs/voice/manifest 分片中 lesson 為 nani-g5-* 的條目，共 2204 筆。
- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW 固定聲音（看板 #218 執行紀錄：gTTS zh-TW 管線生成、text 去重、與既有 manifest 比對 reuse；後處理 loudnorm、24kHz、64kbps、逐檔 ffprobe）。
- 對照：檔名即 manifest file，id 一一對應；reuse 條目指向既有同文錄音不重複生成。
