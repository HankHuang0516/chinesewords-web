# 翰林四年級語音來源登錄（看板 #217）

- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-19。全批同工具同聲音，未複製任何既有音檔；與既有 manifest 文字相同者沿用既有條目只補 uses（320 筆次）。
- 輸入：docs/voice/manifest.json 的 text；多音字照 ruby 注音以同音字替換生成（163 筆、共 206 處），manifest text 未改。替換對照：鮮 ㄒㄧㄢ→先（16）、長 ㄓㄤˇ→掌（12）、載 ㄗㄞˋ→再（12）、縫 ㄈㄥˋ→鳳（11）、朝 ㄔㄠˊ→潮（11）、盛 ㄕㄥˋ→聖（11）、鑽 ㄗㄨㄢ→專（10）、折 ㄓㄜˊ→哲（10）、予 ㄩˇ→雨（10）、惡 ㄜˋ→餓（9）、舍 ㄕㄜˋ→射（9）、磨 ㄇㄛˊ→摩（9）、勝 ㄕㄥˋ→聖（9）、擔 ㄉㄢ→單（9）、華 ㄏㄨㄚˊ→滑（8）、傍 ㄅㄤ→幫（7）、著 ㄓㄨㄛˊ→濁（6）、樂 ㄩㄝˋ→閱（6）、曲 ㄑㄩ→區（6）、種 ㄓㄨㄥˋ→眾（3）、曾 ㄘㄥˊ→層（3）、禁 ㄐㄧㄣ→金（3）、強 ㄑㄧㄤˇ→搶（3）、與 ㄩˋ→預（2）、量 ㄌㄧㄤˊ→良（2）、挑 ㄊㄧㄠˇ→窕（2）、覺 ㄐㄧㄠˋ→叫（2）、空 ㄎㄨㄥˋ→控（1）、更 ㄍㄥ→耕（1）、處 ㄔㄨˇ→楚（1）、得 ㄉㄜˊ→德（1）、重 ㄔㄨㄥˊ→蟲（1）。檢視後未替換：抹 ㄇㄛˇ（無安全同音字）、行 ㄒㄧㄥˊ、地 ˙ㄉㄜ／ㄉㄧˋ、答 ㄉㄚˊ 等預設／上下文讀音。
- 後處理照 docs/voice/PLAN.md：ffmpeg 頭尾靜音修至約 80ms、loudnorm I=-16 LUFS TP=-1 dBTP（單趟）、尾 30ms fade-out、mp3 單聲道 24kHz 64kbps、無 ID3；逐檔驗證存在且 >1KB、每課總量 ≤2.5MB 全過。
- 單檔超過 200KB 共 12 筆（皆 story 長段落，check_voice 為警告）：hanlin-g4-a-l02-story-02、a-l06-story-01、a-l07-story-01、a-l11-story-02、b-l01-story-01、b-l02-story-01、b-l05-story-01、b-l07-story-01、b-l07-story-02、b-l08-story-01、b-l09-story-01、b-l11-story-01。未加速、未缺檔，照原語速交付。
- 對照：檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），以 base64 文字存為 <id>.mp3.b64，id 一一對應、無缺無多；每課另附 public/voice/<lessonId>/index.json（text→檔案對照，含沿用既有條目）。
- 全批新增 1826 筆（char 305／word 534／sentence 351／char_done 203／quiz 350／story 83），mp3 合計 48,785,088 B；每課 1.70–2.21 MB。

## 看板 #837 拼詞新詞發音（2026-12-23）

新增 9 個：課文裡切碎、配錯字或重複的拼詞換成真的詞，換上的詞原本沒有錄音。詞與逐字注音見 `docs/words/board837-replacements.csv`，錄音清單見 `docs/words/board837-voice-list.csv`，條目在 `docs/voice/manifest-additions-board837.json`。聲音是 BreezyVoice（台灣口音），逐支離線辨識核對讀音。

## 看板 #1060 老師補錄（2026-12-25）

字卡念的音跟生字標音對齊（標音照課文和《簡編本》），共 5 段（新增 1 段，條目在 `docs/voice/manifest-additions-read1226.json`；同檔換文字 4 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 22 段（同檔換文字 22 段）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

「和」照畫面念 ㄏㄢˋ，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

不適合小孩的詞換掉後補錄，老師錄音共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-say1226.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 生字念法 老師補錄（2026-12-25）

總複習默寫要聽得出是哪個字，生字念法都帶詞，共 11 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 2 段（新增 1 段，條目在 `docs/voice/manifest-additions-words1226.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 巡檢 老師補錄（2026-12-25）

詞語例子是字自己、切壞的拼詞，換掉後補錄，老師錄音共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 7 段（新增 7 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

12/23 錄好的老師例句和故事，放慢到 App 的速度後重新過關，共 102 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

12/23 錄好的老師例句和故事，放慢到 App 的速度後重新過關，共 82 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

正式站念錯或漏字的老師錄音重錄，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 5 段（新增 5 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

原本沒有錄音的故事頁，老師錄音共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-story242.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

舊錄音過關與重錄，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 5 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 18 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 6 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1060 老師補錄（2026-12-25）

字卡開頭單獨念的字換成聲調對的，共 3 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

故事裡原本沒有聲音檔的頁，共 2 段（新增 2 段，條目在 `docs/voice/manifest-additions-story31.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

小測驗挖空題念的那一句，空格是一聲叮，共 153 段（新增 153 段，條目在 `docs/voice/manifest-additions-ding1227.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #809 老師補錄（2026-12-25）

小測驗挖空題念的那一句，空格是一聲叮，共 153 段（新增 153 段，條目在 `docs/voice/manifest-additions-ding1227.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 小測驗 老師補錄（2026-12-25）

答對後念的整句，共 1 段（新增 1 段，條目在 `docs/voice/manifest-additions-quizfull.json`）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 6 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

「和」念ㄏㄢˋ重錄，共 1 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。

## 看板 #1544 老師補錄（2026-12-25）

字、詞、例句、故事，共 2 段（同名換聲音，文字沒變）。聲音是 BreezyVoice（MediaTek-Research/BreezyVoice，本機生成，聲音參考林老師樣本），逐支過離線辨識（字音）、每字秒數、聲音相似度和頭尾雜音檢查。
