# 翰林三年級語音來源登錄（看板 #398／#453／#509，#638 補登錄）

- 範圍：voice manifest 四分片 hanlin-g3 條目 0；本冊條目全在增補檔
  `docs/voice/manifest-additions-board398.json`（2580 筆，hanlin-g3 新條目 1929、
  其餘為指向既有同文錄音的 alias）與
  `docs/voice/manifest-additions-board453.json`（468 筆，hanlin-g3 264 筆）。
  合併（同 `scripts/voice-manifest.mjs` 語意）後 hanlin-g3 共 2188 筆，
  由 `docs/source-registry.json` voice/hanlin-g3 宣告對帳。
- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音。
  #398 新生成 1929 段（mp3 mono 24kHz 40kbps，2026-12-20，卡上證據）；
  #453 新生成 259 段、alias 210 筆次（見 `hanlin-g3-board453-source.md`）；
  #509 兩句縮短重生成 2 段（見 `hanlin-g3-board509-source.md`）。
  全批同工具同聲音，未複製任何既有音檔，未付費、未註冊帳號。
- 對照：檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），id 一一對應；
  alias 條目重用既有同文錄音、不重複生成，來源同其指向的既有條目所在冊登錄。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 1 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。

## 看板 #1060 老師補錄（2026-12-25）

字卡念的音跟生字標音對齊（標音照課文和《簡編本》），共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-read1226.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 9 段（同檔換文字 9 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 19 段（同檔換文字 9 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

不適合小孩的詞換掉後補錄，老師錄音共 5 段（同檔換文字 3 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 4 段（新增 2 段，條目在 `docs/voice/manifest-additions-say1226.json`；同檔換文字 2 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 12 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 拼句換句 老師補錄（2026-12-25）

拼句念這課教的音，共 3 段（同檔換文字 2 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 3 段（新增 1 段，條目在 `docs/voice/manifest-additions-words1226.json`；同檔換文字 2 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 題庫挑戰 老師補錄（2026-12-25）

題庫「點我聽」念的那一句，空格是一聲叮，共 141 段（同檔換文字 91 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 121 段（新增 121 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 9 段（新增 9 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

12/23 錄好的老師例句和故事，放慢到 App 的速度後重新過關，共 83 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

12/23 錄好的老師例句和故事，放慢到 App 的速度後重新過關，共 177 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

正式站念錯或漏字的老師錄音重錄，共 7 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 11 段（新增 11 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 31 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 6 段（新增 6 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 6 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 27 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 16 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

小測驗挖空題念的那一句，空格是一聲叮，共 314 段（新增 314 段，條目在 `docs/voice/manifest-additions-ding1227.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

故事裡原本沒有聲音檔的頁，共 14 段（新增 14 段，條目在 `docs/voice/manifest-additions-story31.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

故事裡原本沒有聲音檔的頁，共 2 段（新增 2 段，條目在 `docs/voice/manifest-additions-story31.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 5 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

「和」念ㄏㄢˋ重錄，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。
