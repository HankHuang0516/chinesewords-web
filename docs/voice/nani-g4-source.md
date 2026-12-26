# 南一四年級語音來源登錄（看板 #216）

- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-19。全批同工具同聲音，未複製任何既有音檔。
- 輸入：docs/voice/manifest.json 的 text；多音字照 zhuyin 欄以同音字替換生成（123 筆、共 139 處），manifest text 未改。替換對照：長 ㄓㄤˇ→掌（10）、樂 ㄩㄝˋ→閱（18）、得 ㄉㄜˊ→德（22）、挑 ㄊㄧㄠˇ→窕（11）、著 ㄓㄨㄛˊ→濁（11）、泊 ㄅㄛˊ→伯（11）、嚇 ㄏㄜˋ→賀（9）、答 ㄉㄚ→搭（8）、種 ㄓㄨㄥˋ→眾（5）、曲 ㄑㄩ→區（5）、背 ㄅㄟ→杯（4）、縫 ㄈㄥˋ→鳳（3）、分 ㄈㄣˋ→份（2）、結 ㄐㄧㄝ→街（2）、覺 ㄐㄧㄠˋ→叫（2）、量 ㄌㄧㄤˊ→良（2）、炸 ㄓㄚˊ→閘（2），及重 ㄔㄨㄥˊ→蟲、教 ㄐㄧㄠ→交、答 ㄉㄚˋ→大、好 ㄏㄠˋ→號、會 ㄏㄨㄟˇ→毀、空 ㄎㄨㄥˋ→控、角 ㄐㄩㄝˊ→決、更 ㄍㄥ→耕、應 ㄧㄥ→英、轉 ㄓㄨㄢˋ→賺、興 ㄒㄧㄥ→星、處 ㄔㄨˇ→楚（各 1）。逐筆清單見生成紀錄 voice-substitutions.md。檢視後未替換：行 ㄒㄧㄥˊ、地 ˙ㄉㄜ／ㄉㄧˋ、種 ㄓㄨㄥˇ、答 ㄉㄚˊ 等預設／上下文讀音；便 ㄆㄧㄢˊ（便宜常用詞、無安全同音字）、著 ㄓㄠˊ（睡著、無同音字）、喪 ㄙㄤˋ（無同音字）、和 ˙ㄏㄨㄛ（輕聲）。
- 後處理照 docs/voice/PLAN.md：ffmpeg 頭尾靜音修至約 80ms、loudnorm I=-16 LUFS TP=-1 dBTP（單趟）、尾 30ms fade-out、mp3 單聲道 24kHz 64kbps、無 ID3；逐檔 ffprobe 驗 codec/取樣率/聲道/位元率/時長/單檔 ≤200KB 全過（時長 0.84–21.50s，單檔最大 172,032 B）。抽驗響度 -16.6～-18.1 LUFS、true peak ≤-1.33 dBTP。
- 時長例外：story 段落最長 65 字，自然語速有 11 筆超過 15s（15.07–21.50s，皆 story：nani-g4-b-l02-story-05、nani-g4-b-l03-story-05、nani-g4-b-l10-story-05、nani-g4-b-l01-story-01、nani-g4-a-l10-story-01、nani-g4-a-l11-story-03、nani-g4-a-l11-story-04、nani-g4-b-l10-story-04、nani-g4-a-l11-story-05、nani-g4-a-l10-story-03、nani-g4-b-l08-story-01）。未加速、未缺檔，照原語速交付。
- 對照：檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），以 base64 文字存為 <id>.mp3.b64，id 一一對應、無缺無多。
- 全批：2468 筆（nani-g4-a-l01..l12、nani-g4-b-l01..l12；char 345 / word 663 / sentence 350 / char_done 336 / quiz 654 / story 120），mp3 合計 64,574,400 B（61.58 MB），.b64 合計 86,101,668 B（82.11 MB）；每課 mp3 2.03–2.88 MB（PLAN 每課 2.5 MB 建議上限有 20 課超過，四年級內容較長）。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 2 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。

## 看板 #1060 老師補錄（2026-12-25）

字卡念的音跟生字標音對齊（標音照課文和《簡編本》），共 1 段（同檔換文字 1 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 7 段（同檔換文字 6 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

故事半句換頁修正，老師錄音共 75 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 5 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 拼句換句 老師補錄（2026-12-25）

拼句念這課教的音，共 4 段（同檔換文字 2 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 6 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 3 段（同檔換文字 1 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。
