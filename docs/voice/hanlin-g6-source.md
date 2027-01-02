# 翰林六年級語音來源登錄（看板 #638 補登錄，來源卡 #221）

- 範圍：docs/voice/manifest 分片中 lesson 為 hanlin-g6-* 的條目，共 1684 筆。
- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW 固定聲音，1684/1684 段生成完成（看板 #221 執行紀錄；ffmpeg loudnorm -16 LUFS、24kHz mono 64kbps，.b64 傳輸解碼還原 mp3）。
- 對照：檔名即 manifest file，id 一一對應。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 33 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。

## 看板 #1060 老師補錄（2026-12-25）

字卡念的音跟生字標音對齊（標音照課文和《簡編本》），共 3 段（同檔換文字 3 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 「揄弄」換成課本詞「揶揄」（2026-12-26，無看板卡）

《簡編本》沒有「揄弄」，課本第 6 課的詞是「揶揄」。刪掉 1 段不再用的錄音（`hanlin-g6-a-l06-w837-02`）；`hanlin-g6-a-l06-sent-03` 等老師重錄新例句，列在 `docs/voice/quizbank-rerecord-1226.json`。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 10 段（同檔換文字 8 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

不適合小孩的詞換掉後補錄，老師錄音共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-unfitrec1226.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 8 段（同檔換文字 8 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 51 段（新增 51 段，條目在 `docs/voice/manifest-additions-say1226.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 5 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 拼句換句 老師補錄（2026-12-25）

拼句念這課教的音，共 3 段（同檔換文字 3 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 40 段（新增 5 段，條目在 `docs/voice/manifest-additions-words1226.json`；同檔換文字 35 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 30 段（新增 1 段，條目在 `docs/voice/manifest-additions-words1226.json`；同檔換文字 27 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

收尾：之前沒過關、補錄後過關的，老師錄音共 1 段（同檔換文字 1 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 6 段（新增 2 段，條目在 `docs/voice/manifest-additions-words1226.json`；同檔換文字 4 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 1 段（同檔換文字 1 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 2 段（新增 2 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 2 段（新增 2 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 2 段（新增 2 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 9 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 19 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 27 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

故事裡原本沒有聲音檔的頁，共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-story31.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

小測驗挖空題念的那一句，空格是一聲叮，共 234 段（新增 234 段，條目在 `docs/voice/manifest-additions-ding1227.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 12 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。
