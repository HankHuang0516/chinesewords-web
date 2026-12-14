# samples — 30 句試聽音檔（看板 #7）

句子來源：`docs/voice/samples.md`（PR #8）。編號 01–20 = tricky 20 句，21–30 = 一般 10 句。
每種聲音：`all.mp3`（每句開頭念編號「第X句」，句間停 1 秒）＋ `01.mp3`–`30.mp3` 逐句檔。
格式：mp3、單聲道、24 kHz、64 kbps。破音字讀音：本批全部**未指定**（照原文念），理由見各列。

| 聲音目錄 | 模型/服務 | 版本 | 授權 | 生成指令/設定 | 破音字指定 | 備註 |
|---|---|---|---|---|---|---|
| `edge-hsiaochen/` | edge-tts `zh-TW-HsiaoChenNeural`（曉臻） | edge-tts 7.4.2 | 程式 LGPL-3.0；微軟聲音/音檔無公開授權，**只作試聽對照、不可上架** | `edge-tts --voice zh-TW-HsiaoChenNeural --rate=-10%`（本環境經 websockets 直連同一服務） | 未指定（edge-tts 無自訂 SSML） | 真台灣口音女聲 |
| `edge-hsiaoyu/` | edge-tts `zh-TW-HsiaoYuNeural`（曉雨） | 同上 | 同上，只試聽 | `--voice zh-TW-HsiaoYuNeural --rate=-10%` | 未指定 | 真台灣口音女聲 |
| `edge-yunjhe/` | edge-tts `zh-TW-YunJheNeural`（雲哲） | 同上 | 同上，只試聽 | `--voice zh-TW-YunJheNeural --rate=-10%` | 未指定 | 真台灣口音男聲 |
| `qwen-serena/` | Qwen3-TTS-12Hz-0.6B-CustomVoice，Serena | qwen-tts 0.1.1，CPU bf16 | Apache-2.0（程式與權重） | `Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice", device_map="cpu", dtype=bfloat16)`；`generate_custom_voice(language="Chinese", speaker="Serena", max_new_tokens=384)` | 未指定（無拼音/注音介面） | 泛中文女聲，無台灣口音；CPU 每檔約 15–40 秒 |
| `qwen-vivian/` | Qwen3-TTS-12Hz-0.6B-CustomVoice，Vivian | 同上 | Apache-2.0 | 同上，`speaker="Vivian"` | 未指定 | 泛中文女聲，無台灣口音 |
| `melo-zh/` | MeloTTS 中文（ZH） | myshell-ai/MeloTTS `2091453`，CPU，speed=0.9 | MIT | `TTS(language='ZH', device='cpu')`；`tts_to_file(text, spk2id['ZH'], speed=0.9)` | 未指定（無指定介面） | 輕量對照；語速偏快、合成感較重 |

## 跳過

- **Fun-CosyVoice 3.0**：3.0（Fun-CosyVoice3-0.5B-2512）**沒有內建聲音**，每一句都必須給參考音做 zero-shot 克隆。卡片要求「內建的中文聲音（不克隆任何人）」且限制「不克隆任何人的聲音，也不要用網路上找來的人聲當參考音」，兩者無法同時成立 → 跳過。若總指揮提供有授權的台灣成人參考音（或核准用官方範例聲），可再補生並用拼音 inpainting 指定破音字。
- Azure / Google：需開帳號，卡片明示這次不做。

## 音檔位置（重要）

muse-8 的 GitHub connector 推檔只支援 UTF-8 文字，實測二進位 mp3 會被轉碼損壞（blob sha 比對證實），
所以 mp3 無法由 muse-8 直接推上本分支。本分支先放本 README 開 draft PR；
mp3 下載包：https://muse.ai/files/1533128023209460/1192955993156748/e08nipdmvxgsoyvzdugd8iza/voice-samples-30.zip （Muse 檔案儲存，2026-12-17 03:59 CST 到期，任何人有連結可下載；解壓後即六個聲音目錄）。總指揮在 Mac 解壓後把各聲音目錄放進
`docs/voice/samples/` 再 push，本 PR 即齊全（總大小 10.78 MB < 50 MB 上限）。

## 驗證

每檔以 ffprobe 驗證可解碼、時長與大小（數字見 PR 說明）。生成者無法實際聆聽，
音色/口音/破音字正確性待 Hank 盲聽裁決。
