# 看板 #776 語音樣張（急件 3540，Mac 12/21 20:3x 生成）

## 結論先講
- 當初 Hank 選的聲音：12/15 試聽第 5 號「Qwen3-TTS Vivian」，模型 `Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice`（看板 #7、#11）。
- App 現在：一年級 k1／k1b 1,915 條、ㄅㄆㄇ 125 條是 Vivian；翰林、南一 23,765 條（12/19 起各冊 `docs/voice/*-source.md`）用的是 **gTTS zh-TW**，不是 Vivian。Hank 聽到「用錯語音模型」的就是這一批。

## 同句 4 句
1. 鴨子念ㄧㄚ，ㄚ在後面。
2. 小朋友，我們一起慢慢念，鴨子的ㄚ在後面。
3. 沒關係，我陪你再試一次，你做得很好。
4. 請聽好，哪一個是ㄚ？選好了就點下去。

| 方案 | 檔案 | 模型／聲音／參數 | 每句耗時 | 授權／成本 | 量產可行性 |
|---|---|---|---|---|---|
| A BreezyVoice | 沒有（生成失敗） | MediaTek BreezyVoice（Apache-2.0）。官方試用網頁不存在、JacobLinCool 版 BUILD_ERROR；Splend1dchan/BreezyVoice-Playground 用 B 的第 3 句當聲音樣本，第 1、2、3 句都只回 0.26 秒的空檔 | 約 20 秒（cpu-basic） | 免費 | 要在 Mac 本機裝套件＋下載模型才做得出來（待 Hank 同意）。它是「照一段參考錄音的聲音說話」，聲音要用我們有權用的錄音（例如 Vivian 生成的句子） |
| B Qwen3-TTS Vivian（當初選的） | b-qwen06-vivian-01～03.mp3 | `Qwen3-TTS-12Hz-0.6B-CustomVoice`，speaker=Vivian，language=Chinese，model_size=0.6B（官方免費試用網頁 Qwen/Qwen3-TTS） | 4.5～8 秒 | Apache-2.0、免費 | 試用網頁匿名額度 3 句就用完，第 4 句 20:36～20:39 連 5 次 error（連「你好」也失敗）。量產 23,765 條要在 Mac 本機裝 qwen-tts＋下載 0.6B 模型（免費，放外接硬碟）——待 Hank 同意 |
| C gTTS zh-TW（翰林、南一現在用的） | c-gtts-zhtw-01～04.mp3 | Google 翻譯朗讀（gTTS 套件同一個來源），tl=zh-TW | 1 秒內 | 免費；非官方介面，沒有授權條款 | 已在用 |

注意：B 第 1 句只有 1.3 秒（C 是 3.5 秒），可能沒念出「ㄧㄚ」「ㄚ」這些注音符號，要實聽確認。

## App 裡現在的實際音檔（從 art/b-impl 拿的原檔）
- app-vivian-k1-char-zuo.mp3「左，左手的左」、app-vivian-k1-sent-paipaishou.mp3「拍拍手」（一年級，Vivian）
- app-gtts-hanlin-char-zai.mp3「在，在家的在」、app-gtts-hanlin-sent-wozaijiali.mp3「我在家裡」（翰林一上，gTTS）

## 當初選的那份
- ref-1215-chosen-5-qwen-vivian-first40s.mp3：12/15 試聽第 5 號的前 40 秒（全檔在 voice/samples 分支 docs/voice/samples/qwen-vivian/）

後處理（B、C 一樣）：去頭尾靜音、loudnorm I=-16 TP=-1、單聲道 24 kHz 64 kbps mp3。
