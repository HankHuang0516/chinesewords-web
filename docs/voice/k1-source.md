# 康軒一年級語音來源登錄（看板 #638 補登錄，來源卡 #11）

- 範圍：docs/voice/manifest 分片中 lesson 為 k1-*（544 筆）、k1b-*（1364 筆）與 common 提示語（7 筆），共 1915 筆，與看板 #11 交件 1,915 條吻合。
- 生成工具：Qwen3-TTS，Vivian 固定聲音（看板 #11）；後處理 MP3 單聲道 24kHz 64kbps、loudnorm -16 LUFS、頭尾靜音約 80ms、30ms fade、無 ID3，逐檔 ffprobe 驗證。
- 對照：檔名即 manifest file，id 一一對應。

## 看板 #1022 老師補錄（2026-12-25）

新增 1 段：`k1-l05-story-04`。課文或測驗的句子改過字，補上對應的新錄音，條目在 `docs/voice/manifest-additions-redo1225.json`。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數和聲音相似度。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級全面換成老師錄音（k1-00）。共 53 段（新增 9 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（共用提示）（2026-12-25）

康軒一年級全面換成老師錄音（k1-00）。共 15 段（新增 8 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級全面換成老師錄音（k1-01、k1-02）。共 108 段（新增 24 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級全面換成老師錄音（k1-02、k1-03）。共 76 段（新增 17 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級全面換成老師錄音（k1-04、k1-05、k1-06）。共 211 段（新增 40 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級全面換成老師錄音（k1-04、k1-05、k1-06）。共 3 段（新增 2 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級全面換成老師錄音（k1-00、k1-02、k1-04、k1-05、k1b-01、k1b-02、k1b-03）。共 5 段（新增 2 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一下）（2026-12-25）

康軒一年級全面換成老師錄音（k1-00、k1-02、k1-04、k1-05、k1b-01、k1b-02、k1b-03）。共 280 段（新增 55 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一下）（2026-12-25）

康軒一年級全面換成老師錄音（k1b-04、k1b-05、k1b-06）。共 290 段（新增 54 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（共用提示）（2026-12-25）

康軒一年級全面換成老師錄音（k1b-07、k1b-08、k1b-09、common、k1-00、k1-01、k1-02、k1-03、k1-04、k1-05、k1-06、k1b-01、k1b-02、k1b-03、k1b-04、k1b-05、k1b-06）。共 2 段（新增 1 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一下）（2026-12-25）

康軒一年級全面換成老師錄音（k1b-07、k1b-08、k1b-09、common、k1-00、k1-01、k1-02、k1-03、k1-04、k1-05、k1-06、k1b-01、k1b-02、k1b-03、k1b-04、k1b-05、k1b-06）。共 288 段（新增 57 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一下）（2026-12-25）

康軒一年級全面換成老師錄音（k1b-10、k1b-11、k1b-12、common）。共 286 段（新增 58 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 2 段（同檔換文字 2 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一下）（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 2 段（同檔換文字 2 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一下）（2026-12-25）

康軒一年級最後補錄。共 16 段（新增 6 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級最後補錄。共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一下）（2026-12-25）

康軒一年級最後補錄。共 3 段（新增 3 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1029 老師補錄（康軒一上）（2026-12-25）

康軒一年級最後補錄。共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-k1029.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（康軒一下）（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（康軒一下）（2026-12-25）

正式站念錯或漏字的老師錄音重錄，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（康軒一下）（2026-12-25）

舊錄音過關與重錄，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（共用提示）（2026-12-25）

選錯字時念的單字，共 182 段（新增 153 段，條目在 `docs/voice/manifest-additions-card1060b.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（共用提示）（2026-12-25）

選錯字時念的單字，共 43 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（共用提示）（2026-12-25）

選錯字時念的單字，共 4 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1228 單字聲調重錄（2026-12-29）

選錯字時念的單字，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1228 單字聲調重錄第三批（2026-12-29）

選錯字時念的單字，共 6 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 6 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一下）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 11 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 14 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一下）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 28 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一下）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 20 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 8 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 14 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一下）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 24 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（康軒一下）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 9 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1228 老師補錄（康軒一上）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1228 老師補錄（康軒一下）（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（共用提示）（2026-12-25）

字卡「顧」開頭單字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（共用提示）（2026-12-25）

字卡「顧」開頭單字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。
