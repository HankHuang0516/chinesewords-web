# 南一六年級語音來源登錄（看板 #638 補登錄，來源卡 #220）

- 範圍：docs/voice/manifest 分片中 lesson 為 nani-g6-* 的條目，共 2045 筆。
- 生成工具：Google zh-TW 固定聲音（看板 #220 執行紀錄：gTTS 套件限流期間改用同一 Google zh-TW 固定聲音直連端點生成；ffmpeg 後處理 loudnorm、單聲道 24kHz 64kbps）。卡上生成總數 2283 條與 manifest 現版 2045 筆差異為 text 去重/reuse 口徑，照 manifest 逐筆對帳。
- 對照：檔名即 manifest file，id 一一對應。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 5 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。

## 看板 #1060 老師補錄（2026-12-25）

字卡念的音跟生字標音對齊（標音照課文和《簡編本》），共 10 段（同檔換文字 10 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 19 段（同檔換文字 13 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

不適合小孩的詞換掉後補錄，老師錄音共 7 段（同檔換文字 5 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 13 段（同檔換文字 13 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

故事半句換頁修正，老師錄音共 5 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 12 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 2 段（新增 1 段，條目在 `docs/voice/manifest-additions-say1226.json`；同檔換文字 1 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 4 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 23 段（同檔換文字 17 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

收尾：之前沒過關、補錄後過關的，老師錄音共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

正式站念錯或漏字的老師錄音重錄，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 20 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 26 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

故事裡原本沒有聲音檔的頁，共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-story31.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

小測驗挖空題念的那一句，空格是一聲叮，共 299 段（新增 299 段，條目在 `docs/voice/manifest-additions-ding1227.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1228 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 9 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 5 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。
