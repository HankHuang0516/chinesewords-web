# 康軒一年級語音來源登錄（看板 #638 補登錄，來源卡 #11）

- 範圍：docs/voice/manifest 分片中 lesson 為 k1-*（544 筆）、k1b-*（1364 筆）與 common 提示語（7 筆），共 1915 筆，與看板 #11 交件 1,915 條吻合。
- 生成工具：Qwen3-TTS，Vivian 固定聲音（看板 #11）；後處理 MP3 單聲道 24kHz 64kbps、loudnorm -16 LUFS、頭尾靜音約 80ms、30ms fade、無 ID3，逐檔 ffprobe 驗證。
- 對照：檔名即 manifest file，id 一一對應。
