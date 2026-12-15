# PLAN — say() 改播預生成語音檔（只設計，不改 src）

依據：`src/speech/say.ts`（web/m3 bfce2d67）、`docs/WEB-PLAN.md` 第 41 行（Web Speech、zh-TW 美佳優先、速度 0.8）、第 229 行（真人錄音換掉 TTS、破音/疊字先看 review-zhuyin）、`docs/voice/manifest.json`（1,915 條、10,333 字元）。

## 現況

- `say(text)`：查設定（語音開關、速度 slow 0.65／mid 0.8／fast 1.0），把標點換成空格，`speechSynthesis.cancel()` 後念新句；聲音挑選順序 zh-TW 美佳 → zh-TW → 名字含 Taiwan/HsiaoChen → zh。
- `stopSaying()` 只 cancel Web Speech。
- 呼叫點：生字 `data.say`、拼詞 `word.w`、拼句 `sentence.text`、測驗答對 `` `答對了！${item.sentence}` ``、故事 `pages[page].text`、固定提示語（再試一次／寫得好！／長按兩秒／再看一看圖，想一想／設定試聽）、動態句（`` `「${char}」學完了！` ``、`` `測驗做完了，得到 ${stars} 顆星！` ``）。manifest 已把動態句展開（272 生字＋星星 1/2/3），沒有無法靜態列舉的句子。

## 設計

### 1. 資料與查找

- 生成檔放 `public/voice/<課id>/<id>.mp3`，提示語 `public/voice/common/<id>.mp3`（manifest `file` 欄）。
- 程式不要 import 完整 manifest（1 MB，含 uses）。生成腳本另外產一份瘦身索引 `src/speech/voiceIndex.json`：`{ [text]: file }` 或 `{ [id]: file }`，約 1,915 筆、gzip 後估計 <60 KB，隨首頁 JS 載入可接受；或放 `public/voice/index.json` 進首頁後 fetch（失敗就全走 fallback）。建議後者，首頁 JS 不變大。
- 查找順序：呼叫端能給 id 就給 id（`say(text, { id })`），給不了就用 text 查表（同句已去重，查到同一檔是正確行為）。動態句在呼叫端組 id：char_done 用課＋生字序、星星用 `common-prompt-05/06/07`、測驗用該題 quiz id；過渡期先用 text 查表（`` `答對了！${sentence}` `` 與 manifest text 完全一致），之後再逐步換 id。
- 索引帶版本：`{ version: <manifest 生成日期或內容 hash>, files: {...} }`，檔案 URL 加 `?v=<version>`，換聲音重生成時只升版本，不改檔名。

### 2. 播放與 fallback

- `say()` 內部改成：語音關閉直接 return（同現況）→ 查表有檔就播檔，沒有就走現行 Web Speech 路徑（原封保留，含標點清理與選聲）。
- 播放用單一共用 `HTMLAudioElement`：播新句前先 `audio.pause(); audio.currentTime = 0; speechSynthesis.cancel()`，維持「新的念之前先停舊的」；`stopSaying()` 同時停兩邊。
- 播檔失敗（404、解碼失敗、`play()` promise reject 且非使用者手勢限制）→ 當次改走 Web Speech 念同一句，並在記憶體標記該 id 本次 session 不再試檔，避免每句都等 404。不要跳錯誤訊息給小朋友。
- 自動播放限制：進故事頁、生字頁是點按後導航，`play()` 通常在手勢鏈內；若被瀏覽器擋（NotAllowedError），不要 fallback 亂念，靜默等下一次點按（「念一次」按鈕）。iOS Safari 需在第一次點按時 unlock audio（播一段靜音或 resume），實作時在 App 第一個 pointerdown 做。
- 速度設定：檔案以 mid（約 0.8 念速）生成，`audio.playbackRate = SPEED_RATE[speed] / 0.8`（slow 0.8125、mid 1、fast 1.25），`preservesPitch = true`。Web Speech fallback 維持現行 rate。
- 設定頁試聽與「沒有台灣語音」提示：有語音檔後，該提示只在 fallback 情境才有意義；試聽句 `拍，拍手的拍` 已在 manifest（k1-l01-char-01），設定頁改播檔，提示文案保留給無檔/失敗時。

### 3. 格式與正規化（生成端規格）

- MP3、單聲道、24 kHz、64 kbps CBR（兒童語音足夠；44.1 kHz/96 kbps 體積 +50% 無聽感收益）。
- 音量：ffmpeg `loudnorm` 到 integrated -16 LUFS、true peak ≤ -1 dBTP，全批同一參數；不要逐檔 peak normalize（短詞會忽大忽小）。
- 頭尾靜音修到約 80 ms，句中停頓保留服務原樣；檔尾加 30 ms fade-out 防爆音。
- 檔名只用 manifest id（ASCII），不加 ID3（或只加 title=id），避免體積與隱私欄位。
- 生成輸入用 manifest `text`；破音字照 `zhuyin` 用服務的 phoneme/詞典/同音字替換（見 samples.md 第 3 步），替換紀錄要回寫生成紀錄，不要改 manifest text。

### 4. 體積估算與上限

估算方式：每課字元數 ÷ 3.5 字/秒（0.8 念速）＋每檔 0.3 秒頭尾，64 kbps = 8 KB/秒。

| 範圍 | 條目 | 字元 | 估計時長 | 估計體積 |
|---|---:|---:|---:|---:|
| 一上每課（k1-00～06） | 58～91 | 326～482 | 111～165 秒 | 0.86～1.29 MB |
| 一下每課（k1b-01～12） | 96～119 | 498～640 | 171～219 秒 | 1.34～1.71 MB |
| common 提示語 | 7 | 63 | 20 秒 | 0.16 MB |
| 全部 19 課＋common | 1,915 | 10,333 | 約 57 分鐘 | 約 27.6 MB |

- 每課上限建議 **2.5 MB**（估計最大值 1.71 MB 的約 1.5 倍，容許念速較慢或改 80 kbps）；單檔上限 200 KB（最長故事句約 15 字，正常 <60 KB）。
- 27.6 MB 不要一次全下載；照課下載（見預載）。部署到 EClaw 時注意 repo 體積：語音檔進 git 會讓 repo 膨脹約 28 MB，是否用 Git LFS 或部署時另外放，由總指揮決定，本計畫不預設。

### 5. 預載策略

- 首頁：只載 `public/voice/index.json`＋common 7 檔（提示語隨時要用，約 0.16 MB）。
- 進課程地圖：預載該課 char＋char_done（約 26～32 檔）與 word（約 18～32 檔），背景低優先序、同時最多 4 個請求；sentence/quiz/story 在進生字/測驗/故事前再預載該段需要的。
- 故事書：進頁時預載下一頁。
- 用一般 HTTP cache（檔名穩定＋`?v=` 版本），v1 不加 Service Worker（避免快取更新與兒童網站複雜度）；預載用 `new Audio()` 設 `preload='auto'` 或 fetch 後丟棄（只暖 cache），不要把全部 Audio 物件留著。
- 離線/下載失敗：不擋流程，fallback Web Speech（見上）。

### 6. `npm run check:voice` 守門設計

新增 `tools/check_voice.mjs`（Node，無新依賴）＋package.json script `"check:voice": "node tools/check_voice.mjs"`。只設計，本次不實作。

檢查項目（任一失敗 exit 1，訊息列 id 與路徑）：

1. manifest 可解析；id、file、text 三者不重複；zhuyin 非空；kind/lesson 合法；file 路徑符合 `public/voice/(common|<lesson>)/<id>.mp3`。
2. manifest 每筆檔案存在且 >1 KB（擋空檔/錯誤頁存成 mp3）。
3. 孤兒檔：`public/voice/**/*.mp3` 不在 manifest 的列出（教材改句後舊檔要刪）。
4. 大小：單檔 >200 KB 警告、每課總量 >2.5 MB 失敗、common >0.5 MB 警告。
5. 格式（有 ffprobe 時）：codec=mp3、單聲道、取樣率 24 kHz、時長 0.2～15 秒；沒有 ffprobe 時跳過並印 NOT_RUN，不要假裝通過。
6. 教材一致性（可選 `--content`）：重跑盤點邏輯比對 manifest text 集合與 `public/content/*.json`＋src 提示語，教材改了但 manifest 沒重產時失敗。
7. 分批上線模式：`--allow-missing` 只報告缺檔數與覆蓋率（依課列百分比），不失敗；全量生成完成後 CI 改跑嚴格模式。

建議接法：本機生成後跑一次；PR 附 check 輸出；e2e 加一條：攔截 `public/voice/**` 請求，進第 1 課生字頁確認有播檔請求、把檔改 404 時確認 fallback 有呼叫 speechSynthesis（mock）。

### 7. 上線順序建議

1. samples.md 30 句選服務與聲音，tricky 待確認項先定案（tricky.md 前 11 項）。
2. 先生成 common＋k1-01（第 1 課）試播，實作 say() 播檔＋fallback，iPad Safari 與 Android Chrome 實測自動播放與速度設定。
3. 全量生成 19 課，check:voice 嚴格模式全過，tricky 條目抽聽（破音/變調全聽，輕聲抽樣）。
4. 教材之後改句：改 content_src → 重產 content → 重跑盤點更新 manifest → 只生成新增/變更 id → check:voice 抓孤兒檔。
