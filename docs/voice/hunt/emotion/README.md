# emotion — 可控情緒開源語音試聽（看板 #34，muse-12）

結論先講：**Fun-CosyVoice 3.0 在本機 CPU 實際生成完成**，兩種合成音色
（cosyvoice3-vivian、cosyvoice3-serena）各 10 句 + 01–04 第二版，共 28 檔。
**IndexTTS-2 未安裝生成**，原因與評估見下方「IndexTTS-2」節。
口音像不像、語氣活不活潑一律**待人聽**（生成者聽不到聲音）；本頁能寫的是
語音辨識核對、時長、格式與耗時。

音檔以 `.mp3.b64`（單行 base64、無 data: 開頭）存放：GitHub connector 推檔只支援
UTF-8 文字，二進位 mp3 會被轉碼損壞（muse-8 在 voice/samples 已實測）。
還原：`base64 -d 01.mp3.b64 > 01.mp3`。格式 MP3 單聲道 24 kHz 64 kbps，
ffmpeg loudnorm 兩段式 I=-16 LUFS、TP=-1.5、LRA=11；28 檔 ffprobe 全可解碼，
codec/sample_rate/channels/bit_rate 皆 mp3/24000/1/64000。

## 官方來源與授權

### Fun-CosyVoice 3.0（已生成）
- 程式：https://github.com/QwenAudio/CosyVoice （舊址 FunAudioLLM/CosyVoice 會轉址；
  clone commit 06becc8476ae40d1cb9afe8143e7311e650a301c，Matcha-TTS submodule
  dd9105b34bf2be2230f4aa1e4769fb586a3c824e）。官方說明：Fun-CosyVoice 3.0 支援
  instruct 指令控制語言、方言、情緒、語速、音量；0.5B 參數。
- 模型：https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512
  （revision 29e01c4e8d000f4bcd70751be16fa94bf3d85a18；ModelScope 同名）。
- 授權（程式）：Apache-2.0（repo 內 LICENSE 原文查證）。
- 授權（模型權重）：Apache-2.0（HF 模型卡 cardData license=apache-2.0 查證）。
- 情緒控制方式：inference_instruct2 —— 參考音給音色（embedding + prompt feat/token），
  指令文字給語氣。指令格式需 `You are a helpful assistant. <簡體指令><|endofprompt|>`。
  台灣口音：官方方言清單以大陸方言為主，未見台灣國語專屬指令；本次未用方言指令，
  口音結果待人聽。拼音指定：CosyVoice 3 支援拼音 inpainting 指定破音字，
  本次 09 句照原文生成、未指定（見核對表）。

### IndexTTS-2（未生成，評估如下）
- 程式：https://github.com/index-tts/index-tts （bilibili IndexTeam）。
  情緒控制：情緒參考音、emo_alpha 強度、8 維情緒向量
  （happy/angry/sad/afraid/disgusted/melancholic/surprised/calm）、
  use_emo_text / emo_text 文字描述；音色與情緒分離，參考音給音色。
- 模型：https://huggingface.co/IndexTeam/IndexTTS-2 ，總約 5.90 GB
  （gpt.pth 3.48 GB、s2mel.pth 1.20 GB、qwen0.6bemo4-merge 1.19 GB 等）。
- 授權（程式與權重）：同受 bilibili Model Use License Agreement
  （repo LICENSE 原文：涵蓋 model weights 與 final code；產品 MAU 超過 1 億或
  年營收超過 RMB 10 億需另行取得授權；不得用於改進其他 AI 模型；
  散布衍生作品需附指定聲明）。HF 模型卡未標 license 欄位。
  不是 Apache/MIT 這類標準開源授權，上架前要法務確認。
- 為什麼沒跑：官方安裝以 uv + CUDA 為主路徑（--fp16、DeepSpeed/flash-attention extras）；
  本機無 GPU、7.8 GiB RAM。即使分段 + bf16，gpt 權重 3.48 GB 加上 s2mel 與情緒模型
  仍遠超可用記憶體與合理耗時，硬跑只會 OOM。官方線上示範需登入/配額，
  本卡限制免費且不註冊不建金鑰，故未用。要試聽 IndexTTS-2 需 GPU 機器。

## 參考音（音色來源，皆合成音、非真人）
- cosyvoice3-vivian：chinesewords-web 分支 voice/samples 的
  docs/voice/samples/qwen-vivian/21.mp3 + 24.mp3 + 28.mp3 串接，7.12 秒。
- cosyvoice3-serena：同分支 docs/voice/samples/qwen-serena/21.mp3 + 24.mp3 + 28.mp3
  串接，6.32 秒。
- 兩者文字同為「五根手指，六朵花。小鳥唱歌。遊戲很有趣。」
  （docs/voice/samples.md 一般句 1、4、8）。原音為 Qwen3-TTS-12Hz-0.6B-CustomVoice
  合成（Apache-2.0，見 voice/samples 的 README）。單句只有 1.8–2.9 秒，
  故串三句湊 5–10 秒參考長度。
- muse-11 的 BreezyVoice 分支 voice/hunt-muse-11 在生成時尚不存在，未使用。

## 指令原文（instruct）
- default（01–10）：`You are a helpful assistant. 请用开心、活泼、像幼儿园老师鼓励小朋友的语气表达。<|endofprompt|>`
- excited（01-b、02-b）：`You are a helpful assistant. 请用非常兴奋、充满惊喜的语气表达。<|endofprompt|>`
- gentle（03-b、04-b）：`You are a helpful assistant. 请用温柔、安慰、鼓励的语气表达。<|endofprompt|>`
- seed 每句固定 1986（cosyvoice3.yaml 預設種子）；採樣 ras_sampling
  top_p=0.8、top_k=25、win_size=10、tau_r=0.1（官方 yaml 值）。

## 機器與安裝/生成指令
機器：4 CPU、7.8 GiB RAM、無 GPU、Python 3.12.3、ffmpeg 8.1.2、磁碟約 149 GB 可用。
官方建議 conda + Python 3.10，本機無 conda，改 venv + Python 3.12；
官方 requirements 含 deepspeed/tensorrt/onnxruntime-gpu/gradio 等 GPU/訓練/UI 相依，
CPU 推論只裝必要子集（版本對齊官方 requirements）：
```
python3 -m venv venv-cosy
./venv-cosy/bin/pip install torch==2.3.1 torchaudio==2.3.1 --index-url https://download.pytorch.org/whl/cpu
./venv-cosy/bin/pip install numpy==1.26.4 transformers==4.51.3 onnxruntime==1.18.0 HyperPyYAML==1.2.3 omegaconf==2.3.0 inflect==7.3.1 x-transformers==2.11.24 librosa==0.10.2 soundfile==0.12.1 wetext==0.0.4 conformer==0.3.2 diffusers==0.29.0 hydra-core==1.3.2 lightning==2.2.4 rich gdown matplotlib==3.8.4 wget
./venv-cosy/bin/pip install --no-build-isolation openai-whisper==20231117   # 需 setuptools<81，否則 pkg_resources 錯誤
git clone --recursive https://github.com/QwenAudio/CosyVoice.git
# 模型只下載推論必要檔（約 5.43 GB，跳過 llm.rl.pt 等），HF resolve + curl -C - 續傳，
# 大小與 sha256 與官方 LFS 一致：llm.pt / flow.pt / hift.pt / campplus.onnx /
# speech_tokenizer_v3.onnx / CosyVoice-BlankEN/model.safetensors
```
生成採「同模型、同推論邏輯、分段進程」管線（官方 AutoModel 一次常駐約 4.4 GB，
本機 RAM 不夠）：frontend（tokenizer+campplus+speech_tokenizer onnx）→
LLM（bf16，mmap+assign 載入）→ flow（bf16）+ HiFT（fp32），各段獨立進程釋放 RAM。
與官方差異僅：權重精度 bf16（官方 CPU 預設 fp32）、分段載入、wetext 文字正規化
下載失敗（ModelScope 回 403）故正規化結果與原文相同（10 句逐句核對無差異）。
meta device 建構的非持久 buffer（rotary inv_freq、rand_noise、freqs_cis、
rand_ini/sine_waves/uv/stft_window）需手動重建，否則
`NotImplementedError: Cannot copy out of meta tensor`。
後處理：ffmpeg loudnorm 兩段式（第一段 print_format=json 量測，
第二段帶 measured_* 與 linear=true），輸出 MP3 單聲道 24 kHz 64 kbps。
語音辨識核對：openai-whisper base、language=zh、fp16=False，
initial_prompt「以下是繁體中文兒童教材語音。」（辨識結果可能出簡體字，照原文記錄）。

官方線上示範備援已試、不可用：HF Space FunAudioLLM/Fun-CosyVoice3-0.5B
匿名呼叫回 `You have exceeded your ZeroGPU quota (60s requested vs. 0s left)`，
需 HF token，本卡禁止註冊/建金鑰；且其 instruct 為下拉預設、不接受自訂指令。

## 每檔時長、耗時與語音辨識核對表
耗時 = LLM + flow/HiFT 生成秒數（不含模型載入與後處理）。
原句：01 太棒了！你答對了！／02 好厲害，三顆星全部拿到了！／03 差一點點，再試一次看看！／
04 沒關係，我們再聽一次。／05 請把「蘋果」的注音拼出來。／06 跟我一起寫，先寫一橫，再寫一豎。／
07 爸爸、蘋果、媽媽，你最喜歡哪一個？／08 小朋友，歡迎來到國小認字寫字，今天我們要認識新的字喔！／
09 我和媽媽一起去倒垃圾，然後吃了一點點東西。／10 秋天到了，樹上的葉子一片一片掉下來。

| 檔 | 語氣 | 音檔秒 | 生成秒 | Whisper 辨識 |
|---|---|---:|---:|---|
| cosyvoice3-vivian/01 | default | 2.56 | 66.04 | 太棒了,你都得了。 |
| cosyvoice3-vivian/01-b | excited | 1.96 | 57.5 | 太棒了,你答對了。 |
| cosyvoice3-vivian/02 | default | 3.4 | 78.76 | 好厲害!三顆星全部拿到了! |
| cosyvoice3-vivian/02-b | excited | 3.2 | 75.14 | 好厲害! 三顆星全部拿到了。 |
| cosyvoice3-vivian/03 | default | 2.52 | 63.02 | 差一點點,再試一次看看。 |
| cosyvoice3-vivian/03-b | gentle | 2.32 | 57.2 | 差一點點,再試一次看看。 |
| cosyvoice3-vivian/04 | default | 2.44 | 63.08 | 沒關係,我們再聽一次。 |
| cosyvoice3-vivian/04-b | gentle | 2.44 | 65.27 | 沒關係,我們再聽一次。 |
| cosyvoice3-vivian/05 | default | 2.36 | 64.36 | 請把蘋果的注意拼出來。 |
| cosyvoice3-vivian/06 | default | 3.56 | 87.17 | 跟我一起寫,寫寫一行,再寫一書。 |
| cosyvoice3-vivian/07 | default | 3.72 | 86.69 | 爸爸,蘋果,媽媽,你真喜歡哪一個? |
| cosyvoice3-vivian/08 | default | 6.0 | 115.84 | 小朋友歡迎來到隔小認知寫字。今天我們要認識新的字。 |
| cosyvoice3-vivian/09 | default | 4.0 | 83.76 | 我和媽媽一起去到拉機,然後吃了一點點東西。 |
| cosyvoice3-vivian/10 | default | 4.24 | 90.71 | 秋天到了, 數上的葉子一片一片掉下來。 |
| cosyvoice3-serena/01 | default | 2.56 | 56.72 | 太棒了,你答對了。 |
| cosyvoice3-serena/01-b | excited | 1.96 | 49.85 | 太棒了!你答對了! |
| cosyvoice3-serena/02 | default | 3.4 | 72.9 | 好厲害!三顆星全部拿到了! |
| cosyvoice3-serena/02-b | excited | 3.2 | 68.33 | 好厲害!三顆星全部拿到了。 |
| cosyvoice3-serena/03 | default | 2.52 | 57.53 | 差一點點 再一次看看。 |
| cosyvoice3-serena/03-b | gentle | 2.32 | 54.98 | 差一點點,再試一次看看。 |
| cosyvoice3-serena/04 | default | 2.44 | 59.34 | 沒關係,我們再聽一次。 |
| cosyvoice3-serena/04-b | gentle | 2.44 | 55.34 | 沒關係,我們再聽一次。 |
| cosyvoice3-serena/05 | default | 2.36 | 55.44 | 請把蘋果的注意拼出來。 |
| cosyvoice3-serena/06 | default | 3.56 | 73.71 | 跟我一起寫,寫寫音行,再寫一書。 |
| cosyvoice3-serena/07 | default | 3.72 | 75.73 | 爸爸 蘋果 媽媽 你最喜歡哪一個? |
| cosyvoice3-serena/08 | default | 6.0 | 111.53 | 小朋友,歡迎來到隔小認知寫字。今天我們要認知新的字。 |
| cosyvoice3-serena/09 | default | 4.0 | 81.28 | 我和媽媽一起去到拉基,然後吃了一點點東西。 |
| cosyvoice3-serena/10 | default | 4.24 | 83.11 | 秋天到了, 數上的葉子一片一片掉下來。 |

09 句口音測驗：照原文生成、未指定讀音。和＝ㄏㄢˋ、垃圾＝ㄌㄜˋ ㄙㄜˋ、
一點點不兒化是否正確，Whisper 辨識文字看不出讀音，**待人聽**確認。
但兩音色 09 句都被辨識成「去到拉基／拉機」，顯示「倒垃圾」三字讀音與
台灣讀法（ㄉㄠˋ ㄌㄜˋ ㄙㄜˋ）明顯不同，偏向大陸讀法，待人聽確認。

辨識摘要（Whisper base 本身也會聽錯，以下是兩音色一致的偏差，較可能真的是念法問題）：
01–04、07 大致正確；05「注音」兩音色都被聽成「注意」；06「一橫／一豎」被聽成
「一行／一書」類；08「國小認字寫字」被聽成「隔小認知寫字」；10「樹上」被聽成「數上」。
這些詞若要上架，建議用拼音 inpainting 指定讀音後重生，或換引擎對照。

## 做不到 / 待確認
- IndexTTS-2：本機無 GPU、RAM 不足，未生成（評估見上）。要試需 GPU 機器。
- 台灣口音、活潑程度、01-b/02-b 是否更興奮、03-b/04-b 是否更溫柔：待人聽。
- serena 原始音量明顯低於 vivian（loudnorm 前 measured_I 約 -27 LUFS vs -15～-20），
  已 loudnorm 拉齊到 -16 LUFS；音質是否因此受影響待人聽。
- 兩音色 speech token 逐句相同（instruct2 下 LLM 只吃 embedding+指令+文字、seed 固定），
  音色差異只來自 flow 段的 prompt feat/embedding；聽感差異待人聽。
