# 認字小路 AI 語音服務比較（最終版，完全免費）

- 查證日期：2026-12-15。額度、授權與聲音清單以官方頁／官方 repo 當日呈現為準，生成前須再確認。
- 範圍：只做網路研究與文件整理；未註冊帳號、未付款、未使用任何金鑰、未生成音檔、未推 GitHub。
- 硬條件（Hank「一律不接受付費」，覆蓋先前所有付費條款）：語音只用完全免費方案。要花錢的服務一律不列、不推薦、不作備案；本文不留任何付費價格表。
- 需求：免費兒童 App 預先生成 mp3 隨 App 發布；台灣國語、溫柔/年輕、破音字可指定讀音、授權可用於正式檔。
- manifest 已定案：總筆數 1,915、總字數 10,333（含標點）、扣標點空格 8,684（標點空格 1,649）。

## 結論先講（最終推薦排序，只從免費裡選）

排序準則依序：免費（無自動扣款風險優先）→ 台灣口音 → 品質過得去 → 能校正破音字 → 授權可用。

### 正式檔候選

1. **Fun-CosyVoice 3.0（開源本機，Apache-2.0）— 正式檔首選，前提是有授權的台灣成人聲音可克隆**
   完全免費、無用量上限、無帳號無信用卡；拼音 pronunciation inpainting 可釘破音字；zero-shot 克隆有書面授權的台灣成人聲音即可取得台灣腔。代價：無內建台灣聲（不克隆就不是台灣腔）、Mac 無官方 MPS 路徑（CPU 推論、安裝難度高）、克隆來源授權要自己處理（見克隆倫理節）。若無克隆來源，此名次不成立，改看第 3 名條件式候選。
2. **Qwen3-TTS（開源本機，Apache-2.0）— 本機備選**
   完全免費、安裝較易（`pip install qwen-tts`，Mac MPS 有社群實測）；CustomVoice 有 Serena（warm, gentle young female）、VoiceDesign 可用文字描述造聲、Base 可 3 秒克隆。代價：中文聲音為泛 Chinese（另有北京/四川方言聲），**無台灣聲**；官方未見拼音/注音指定讀音介面，破音字只能靠上下文與重生成挑選。口音與破音字兩項都弱於第 1 名。
3. **Google Cloud TTS `cmn-TW-Wavenet-A`（官方免費額度）— 條件式候選，billing 風險須 Hank 明確接受才成立**
   真台灣 locale、每月 4M 字元免費（漢字×1）、SSML 以拼音指定破音字、官方文件稱音檔可用於 applications/media；無克隆來源時，它是唯一「內建台灣口音＋可校正破音字＋授權可用」的免費候選。**但它不符合嚴格的「完全免費、零自動扣款風險」**：必須啟用 billing（綁付款方式），超額自動扣款，預算警示只通知、不阻擋（詳見 Google 節）。本案用量僅約月額度 0.26%（見額度比對），實務超額機率極低，但結構性風險存在。若 Hank 不接受綁 billing，此候選直接移除，正式檔只剩開源本機路線；若 Hank 接受綁定並設好防護，它在台灣口音上應排第 1。

### 只作試聽對照、不可作正式檔來源

4. **Azure F0（官方免費層）— 試聽必跑，正式檔授權未明**
   同批 zh-TW 三聲、SSML phoneme/詞典最完整、每月 0.5M 計費字元免費且超額不自動扣款（詳見 Azure 節）。但 Product Terms 的輸出商用明文只給付費層，F0 無此明文 → F0 只生試聽與驗證 SSML，**不拿 F0 檔上架**。付費層不符合免費條件，不列入。
5. **edge-tts（非官方、免金鑰）— 只作試聽對照**
   免金鑰即得 zh-TW 三聲（與 Azure 同批），是免費預覽台灣聲音最快的方法；但無自訂 SSML（破音字無法指定），且微軟未公開授權把 Edge 大聲朗讀音檔放進公開 App，條款風險未解 → **不作正式檔來源**，試聽檔須標記不可上架。
6. **VibeVoice-Realtime-0.5B（Microsoft 開源，MIT）— 不符需求，試聽只為留證**
   官方定位英文、實驗聲音 9 語言**不含中文**、無台灣聲、無破音字指定、model card 標 research 用途且生成檔帶可聽 AI 聲明與浮水印。長篇 TTS-1.5B 已被微軟停用，不用社群備份。預期淘汰，30 句照生只為留證、避免日後重議。

### 不列入

- **MiniMax：待總指揮確認方案內含語音且零額外費用，確認前不列入推薦。** v2 查證顯示其訂閱方案（M Plan）FAQ 明載支援 speech model、與其他模型共用額度，但 Hank 的方案 tier、key 類型、字元→額度換算、批次生成是否符方案定位、授權原文均未確認，且無台灣口音聲。確認清單見 MiniMax 節；確認零額外費用前，試聽矩陣也不排它。
- **一切付費服務**（含各家付費層、pay-as-you-go、訂閱制 TTS）：不符合免費條件，不列入、不作備案。
- **非商用（NC）權重開源模型**（ChatTTS、F5-TTS、Spark-TTS、XTTS-v2、Breeze TTS 2 等）：免費兒童 App 不等於自動符合 NC（廣告/內購/未來收費/商業推廣都可能踩線），排除正式檔。

## 免費額度比對（manifest 10,333 字）

計費字元估算（SSML 標記字元另計，見下）：

```
manifest：總字數 10,333（含標點）；扣標點空格 8,684；標點空格 1,649
（8,684 以漢字為主，含少量英數時 Azure 估算略偏高，屬保守估計）

Azure F0（漢字×2）：計費字元 ≈ 2×8,684 + 1,649 = 19,017 / 月額度 500,000 = 3.80%
Google（漢字×1）  ：計費字元 ≈ 10,333 / 月額度 4,000,000 = 0.26%
開源本機          ：無字元上限，成本是 Mac 機時與安裝維護。
```

含重試倍率（整批重生 R 次）：

| 重試倍率 R | Azure F0 計費字元 | 佔月額度 | Google 計費字元 | 佔月額度 |
|---|---|---|---|---|
| 1（生一次） | 19,017 | 3.80% | 10,333 | 0.26% |
| 3 | 57,051 | 11.41% | 30,999 | 0.77% |
| 5 | 95,085 | 19.02% | 51,665 | 1.29% |
| 10 | 190,170 | 38.03% | 103,330 | 2.58% |
| 20 | 380,340 | 76.07% | 206,660 | 5.17% |

SSML 標記的影響：兩家標記字元都計費（Google `<mark>` 除外；Azure `<speak>`/`<voice>` 除外）。即使假設標記再加 50,000 字元（遠高於 1,915 筆短句的實際標記量），Azure 約佔 13.80%、Google 約佔 1.51%，結論不變。

**結論：兩家免費額度都遠夠一次生完。** Azure F0 約可整批重生 26 次才碰到月額度上限；Google 約 387 次。額度不是選型瓶頸，瓶頸是授權（Azure F0）、billing 結構風險（Google）與口音/破音字（開源）。

## 1. 開源本機模型（完全免費、無用量上限、無帳號）

共通注意：
- **沒有任何一家有內建 zh-TW/台灣口音聲音**（本次查證範圍內）。台灣腔只有兩條路：克隆有授權的台灣成人聲音，或接受泛華語/大陸腔盲聽裁決。
- **注音不能直填**任何一家；教材注音須先轉拼音（或 IPA），轉換表人工抽查（ㄓㄔㄕㄖ、ㄣ/ㄥ、輕聲；台灣國語多不兒化，拼音指定的是音位不是台灣腔）。
- **克隆倫理/授權（必讀）**：只克隆本人或有書面授權的成人聲音，授權書寫明用途（兒童 App 內嵌音檔）、範圍、期限與撤回方式；**不要克隆兒童聲音**（未成年同意能力、家長同意範圍、聲音生物特徵與未來撤回都高風險，且兒童教材用成人老師聲本來就合適）；不要克隆名人/老師/YouTuber 等未授權聲音，即使「免費 App」也一樣；參考音檔視為個人資料妥善保管、不入公開 repo；App 家長頁揭露 AI 合成語音。
- 排序以 Apache/MIT 權重優先；NC 或自訂條件式授權只列對照、不作正式首選。

| 模型 | 台灣聲/克隆 | 破音字指定 | Mac（Apple Silicon） | 授權（程式/權重） | 定位 |
|---|---|---|---|---|---|
| **Fun-CosyVoice 3.0**（0.5B） | 無台灣聲；zero-shot 克隆（需參考音+逐字稿）；9 語言+18 種中國方言（閩南語在列，但那是方言不是台灣國語） | ✅ 拼音 pronunciation inpainting 官方明載 | ⚠️ 官方安裝以 Linux 為主、無官方 MPS 路徑，Mac 走 CPU；相依套件多，安裝難度高 | Apache-2.0 / Apache-2.0（HF model card）；README 另有學術示範聲明，商用前再讀一次 | **正式首選**（有授權克隆來源時）；敗在安裝與克隆來源 |
| **Qwen3-TTS**（0.6B/1.7B） | 無台灣聲；CustomVoice 9 聲含 Serena/Vivian（泛中文）、Dylan（北京）、Eric（四川）；VoiceDesign 文字造聲；Base 3 秒克隆 | ❌ 官方未見拼音/注音介面（未確認）；靠 instruct 與重生成 | ✅ `pip install qwen-tts`；官方範例 CUDA，MPS 有社群實測（1.7B 約 4.2GB）；CPU 慢 | Apache-2.0 / Apache-2.0 | **本機備選**；敗在口音與破音字不可釘 |
| **Kokoro-82M** | 無台灣聲；Mandarin 4 女 4 男，官方 VOICES.md 自評中文聲 Overall Grade D | ⚠️ misaki[zh] G2P；inline IPA 音素覆寫為英文路徑功能，中文是否生效未確認 | ✅ 最易：82M、CPU 近即時、ONNX/MLX 社群路徑成熟 | Apache-2.0 / Apache-2.0 | 「最快能跑的對照組」，不抱正式檔期望 |
| **GPT-SoVITS** | 無台灣聲；few-shot 克隆（5 秒 zero-shot、1 分鐘微調），克隆台灣成人聲可行 | ⚠️ 中文 G2PW 多音字模型自動判讀；手動拼音覆寫未確認 | ⚠️ conda+install.sh 有 MPS/CPU 選項；官方明言 Mac 訓練品質較差改用 CPU，推論可跑、微調慢 | MIT / MIT | 克隆相似度口碑佳；WebUI 操作型、批次自動化要自己寫 |
| **IndexTTS2**（bilibili） | 無台灣聲；zero-shot 克隆、音色/情緒分離 | ✅ 漢字+拼音混排官方明載，破音字控制最直接 | ⚠️ 官方以 NVIDIA GPU 為主，Mac 路徑未確認 | 自訂 bilibili Model Use License：有條件授權（MAU/營收門檻、散布義務、禁用於改進其他模型），非 Apache | 品質與拼音控制強；授權複雜，只驗拼音控制、不作正式候選 |
| **MeloTTS** | 無台灣聲；內建中文聲（中英混讀） | ❌ 未見指定介面 | ✅ MIT、CPU 即時設計 | MIT / MIT | 輕量對照 |
| **Piper** | 無台灣聲；zh_CN 聲（逐聲查 model card 授權） | ❌ espeak 音素路徑，無教材級指定 | ✅ CPU 極快、ONNX | 引擎現行 GPL-3.0；只在本機生成音檔、不散布引擎時影響小；每聲授權各異 | 明顯合成感；只作保底對照 |
| ChatTTS / F5-TTS / Spark-TTS / XTTS-v2 / Breeze TTS 2 | 無台灣聲 | ❌ | — | 權重 CC BY-NC(-SA) 或非商用授權（XTTS 另 Coqui 已停運） | **排除正式檔（NC）** |
| Fish Speech | 克隆、無台灣聲 | ⚠️ inline 標籤為情緒為主 | 大模型、Mac 吃力 | Fish Audio Community License：有營收門檻等條件，逐 checkpoint 查 | 條件式授權，排在 Apache/MIT 之後 |

來源（2026-12-15 查證）：
- CosyVoice：https://github.com/QwenAudio/CosyVoice
- Qwen3-TTS：https://github.com/QwenLM/Qwen3-TTS
- Kokoro 聲音表：https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md
- IndexTTS2：https://github.com/index-tts/index-tts
- Breeze TTS 2：https://github.com/breezeblue-ai/breeze-tts
- 其餘授權（ChatTTS/Fish/F5/Spark/XTTS/Piper/Melo/GPT-SoVITS）為 2026 年多份逐 repo 查證整理交叉比對，定案前須回官方 LICENSE/model card 再核一次。

## 2. 必查三家

### 2.1 Microsoft VibeVoice（github.com/microsoft/VibeVoice，MIT）

- 現行可用：**VibeVoice-Realtime-0.5B**（2025-12-03 開源）；長篇 **TTS-1.5B 已被微軟停用**（官方 repo 標 disabled、推論程式移除），社群備份不用。
- **中文/台灣口音：不符。** Realtime 官方定位英文；2025-12-16 新增實驗聲音為德/法/義/日/韓/荷/波/葡/西 9 語言，**不含中文**，更無台灣聲。聲音只能用微軟預建 voice cache（en-Emma_woman、en-Grace_woman 等），刻意移除聲學編碼器、不能克隆自有聲音。
- **破音字指定：無。** 純文字輸入，無 SSML/拼音/音素介面。
- **正式產品限制：** 程式與權重 MIT，但 model card 明載 research and development 用途、不建議未經進一步測試用於 commercial/real-world；生成音檔帶**可聽的 AI 聲明**與不可聞浮水印——可聽聲明直接不適合認字教材音檔。結論：**不作正式檔來源**，試聽只為留證。
- 來源：https://raw.githubusercontent.com/microsoft/VibeVoice/main/README.md

### 2.2 edge-tts（github.com/rany2/edge-tts，社群非官方）

- 免金鑰呼叫 Edge 大聲朗讀線上服務；台灣聲音 `zh-TW-HsiaoChenNeural`、`zh-TW-HsiaoYuNeural`、`zh-TW-YunJheNeural`（與 Azure 同批）。Mac 上 `pip install edge-tts` 即可，生成在微軟伺服器端。
- **SSML 指定讀音：不行。** README 明載 "Custom SSML isn't supported, because the service only accepts the SSML that Microsoft Edge itself generates"；只能調 rate/volume/pitch。破音字只能靠改字/同音字替換硬湊，不可靠。
- **授權/條款風險：** repo 授權（LGPL-3.0 系）只授權**程式碼**，不授權微軟的聲音、服務與生成音檔。微軟未公開任何文件授權把 Edge 大聲朗讀音檔（經 edge-tts 自動化生成）放進公開產品；Microsoft Q&A 多則回覆指向「無明文授權」。免費兒童 App 即使不收費，「公開散布音檔」仍超出大聲朗讀的個人閱讀用途，**條款風險未解，不作正式檔來源**；服務也可能隨時改版/封鎖非官方用戶端。
- 試聽定位：30 句必跑——它就是 Azure zh-TW 聲音的免費預覽；試聽檔標記「不可作正式檔」。
- 來源：https://github.com/rany2/edge-tts ；https://learn.microsoft.com/en-us/answers/questions/5925556/commercial-use-of-edge-read-aloud-voices-via-edge ；https://learn.microsoft.com/en-us/answers/questions/6102333/is-microsoft-edge-tts-permitted-for-commercial-use

### 2.3 Azure 語音免費 F0（官方免費層）

- 額度：Neural TTS **每月 0.5M 計費字元免費**（漢字×2，每月重置）；本案整批約 19,017 計費字元，佔 3.80%，重生 10 次仍只佔 38.03%。F0 速率上限低（20 transactions/60 秒級），1,915 筆短句批次生成要排隊節流（約 96 分鐘起跳，若逐筆一請求；可合併同筆多欄位或分批跑），但不影響免費結論。
- 聲音與破音字：zh-TW 三聲（HsiaoChen、HsiaoYu、YunJhe）、SSML `<phoneme>`（zh-TW 有 SAPI 音素集）/自訂詞典 PLS/`<sub>` 指定讀音（注音須轉拼音再轉 IPA/SAPI）。
- **註冊要不要綁信用卡：要。** Azure 免費帳號註冊需電話號碼＋信用卡或金融卡（非預付卡）＋Microsoft/GitHub 帳號，卡片僅供身分驗證，可能出現 US$1 暫時授權 hold（會移除、不請款）。官方明載免費帳號「不會被收費，除非你決定改用 pay-as-you-go」。
- **超額會不會自動扣款：F0 不會。** F0 是固定免費層，額度用完後請求被節流/拒絕（HTTP 429 一類），不會自動切換付費計費；要繼續用須手動升級付費層（不符合免費條件，本案不做）。注意兩個操作風險：(1) 免費帳號 30 天試用期到期後若不改 pay-as-you-go，帳號與服務會被停用——所以 F0 試聽應在註冊後 30 天內跑完，或一開始就確認帳號型態；改 pay-as-you-go 後 F0 資源本身仍免費、超額仍是拒絕而非扣款，但帳號層級從此具備付費能力，誤建付費資源就會扣款，操作須謹慎。(2) 建資源時選錯層級（選到付費層）會從第一個字元就計費——建立後先核對 Pricing tier 顯示 F0 再跑。
- **授權（正式檔不可用）：** Product Terms 明文「For Customers of the paid tier TTS Service only, Customer may use the audio output of prebuilt neural voices … including for commercial purposes.」F0 無此明文，事後升級也不追溯授權先前 F0 生成檔。→ F0 只生試聽與驗證 SSML；**F0 檔不作正式檔**。付費層不符合免費條件，不列入。
- 來源：https://azure.microsoft.com/en-gb/pricing/details/speech/?cdn=disable ；https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account?icid=azure-container-instances ；https://learn.microsoft.com/en-us/answers/questions/6085784/commercial-use-of-azure-ai-speech-free-tier-f0-neu

## 3. Google Cloud TTS 免費額度（條件式）

- 額度：Standard+WaveNet **每月 4M 字元免費**（漢字×1，空格/標點/SSML 標籤計費，`<mark>` 除外）；本案整批 10,333 字元佔 0.26%，重生 20 次也只佔 5.17%。額度面完全夠用。
- 聲音與破音字：`cmn-TW` 只有 Standard/WaveNet（女 1 男 2：Wavenet-A 女聲為主候選），新世代 Chirp 3 HD 官方清單無 cmn-TW；SSML `<phoneme alphabet="pinyin">` 以拼音指定讀音（cmn-Hant-TW）；無自訂詞典，破音字逐句標記。音質/年輕感須盲聽（舊世代聲音是主要風險）。
- 授權：官方文件稱音檔可用於 applications/media（依 Google Cloud Terms）；免費額度與付費未見商用區別明文。Cloud Terms 全文未逐字核，正式上架前再核。App 家長頁仍建議揭露 AI 合成語音。
- **billing 風險（關鍵）**：官方定價頁明載必須啟用 billing 才能使用 TTS，**超額自動扣款**，沒有「額度用完自動停」的免費層保護。預算警示（budget alert）只寄通知、**不阻擋用量或扣款**，且通知有延遲；新推出的 spend cap 預算僅支援少數服務（Gemini API、Vertex AI、Cloud Run 等），TTS 不在支援清單（2026-12-15 查證）。API 配額（quota）可下調限制請求量，是較接近硬上限的防護，但須在主控台逐項確認 TTS 可調配額項目與單位，未確認前不視為保證。
- **是否符合「完全免費」評估**：用量面是（0.26% 額度，正常操作不可能超額），結構面不是（綁付款方式＋超額自動扣款＋無硬性停損保證）。若 Hank 對「一律不接受付費」的定義包含「不綁卡、不接受任何自動扣款可能」，Google 應排除；若定義是「實際支出必須為零」，則在設好預算警示、API 配額下調、生成腳本內建字元總量上限（例如單月累計 >100,000 字元即中止，仍遠低於 4M）三重防護下可列條件式候選。此判斷須 Hank 明確拍板，本文不自行放行。
- 來源：https://cloud.google.com/text-to-speech/pricing

## 4. MiniMax（待確認，確認前不列入推薦）

查證現況（官方文件，2026-12-15）：
- 現行訂閱為 **M Plan**（前 Token Plan）。官方 M Plan FAQ 明載四個 tier 都支援 speech model，與語言/圖片等模型**共用每週額度**；不同模型扣額度速率不同，官方未公布字元→額度換算表。Token Plan 舊用戶權益不變。
- 方案 key 與 pay-as-you-go key 不可互換；方案內超額用另購 Credits 或等重置。官方定位個人互動開發使用，批次生成整批教材音檔是否符合定位，未確認。
- 無台灣口音聲（只有泛 Mandarin）；生成檔商用/散布授權原文未核。
- pay-as-you-go 等付費路徑不符合免費條件，不列入。

**處置：待總指揮確認方案內含語音且零額外費用，確認前不列入推薦、試聽矩陣不排。** 總指揮在 Mac 上要確認的項目（不要猜，逐項核）：
1. Hank 的方案名稱與 tier、續訂狀態。
2. 手上的 key 是方案 key 還是 pay-as-you-go key（後者即付費，直接排除）。
3. 登入 platform.minimax.io 看 Plan Usage：speech 是否列在可用模型、額度與重置時間。
4. 用方案 key 小量試呼叫 1 句，前後對照額度，實測字元→額度換算，確認扣的是額度不是餘額、零額外費用。
5. Voice Design/Cloning 是否含在方案內、是否另收費。
6. Open Platform Terms 的商用、AI 揭露、資料使用原文與版本日期。
- 來源：https://platform.minimax.io/docs/m-plan/faq

## 5. 試聽矩陣（30 句，只留免費候選；生成由總指揮在 Mac 做）

樣本集：單字 10（含輕聲）、詞語 10（破音字：銀行/行走、長大/校長、音樂/快樂、重要/重複、還是/還有）、短句 10（台灣日常用語、數字日期、英數混讀），每句附期望讀音（注音+拼音）。統一 mp3，rate 0.9 與 1.0 各一版（工具支援者）。

**A 組（必跑，30 句全生）：**
| 候選 | 聲音 | 破音字版 | 指令概要 | 正式檔可用 |
|---|---|---|---|---|
| edge-tts | HsiaoChen、HsiaoYu | 無標記 only（不支援 SSML）；另生同音字替換版對照 | `pip install edge-tts`；先 `edge-tts --list-voices` 核三聲；`edge-tts --voice zh-TW-HsiaoChenNeural --rate=-10% --text "..." --write-media out.mp3` | ❌ 只試聽 |
| Azure F0 | HsiaoChen、HsiaoYu | 無標記 / SSML phoneme / 詞典 三版 | 需 Hank Azure 帳號（綁卡驗證，見 2.3）；建 Speech 資源選 **Free F0** 並核對層級；REST SSML body + 金鑰（只放 Mac 環境變數）；節流 ≤20 請求/60 秒；記錄計費字元核漢字×2 | ❌ 只試聽 |
| VibeVoice-Realtime-0.5B | en-Emma_woman、en-Grace_woman（預建 voice cache） | 無標記 only | 依官方 repo `docs/vibevoice-realtime-0.5b.md` 安裝；中文句照餵，記錄不可懂/可聽聲明情形；不用 1.5B 社群備份 | ❌ 留證 |
| CosyVoice 3.0 | 授權台灣成人克隆聲（無來源時先用官方範例聲，只驗流程與拼音） | 無標記 / 拼音 inpainting 兩版 | 官方 repo 安裝（CPU 預期慢）；參考音+逐字稿 zero-shot；記錄安裝耗時與單句生成時間 | ✅（克隆授權成立時） |
| Qwen3-TTS | Serena、Vivian；VoiceDesign 描述「台灣年輕溫柔女老師聲」一版 | 無標記 only（instruct 註明讀音一版對照） | `pip install qwen-tts`；CustomVoice/VoiceDesign 各生；Mac MPS 或 CPU 記錄速度 | ✅ |
| Google WaveNet | cmn-TW-Wavenet-A | 無標記 / SSML phoneme 拼音 兩版 | **僅在 Hank 接受 billing 綁定後跑**：先設預算警示+配額下調+腳本字元上限，`voices:list` 核名稱；REST synthesize，MP3、speakingRate 0.9/1.0 | ⚠️ 條件式 |

**B 組（先跑 10 句破音字核心，過關再補 30 句）：** Kokoro（zf_xiaoxiao、zf_xiaoyi）、GPT-SoVITS（僅在已有授權克隆來源時）、IndexTTS2（僅驗拼音控制，授權未清前不作正式候選）。

**不排入矩陣**：MiniMax（待確認零額外費用後再議）、一切付費服務。

評分：檔名去識別化盲聽，台灣口音（1–5）、溫柔年輕（1–5）、破音字正確數（/10）、清晰度；口音 <4 或破音字 <9/10 淘汰該聲。另加兩欄：**授權可用性**（正式檔可/不可/未確認）與**生成成本**（額度/機時/安裝耗時）。edge-tts、Azure F0、VibeVoice 即使盲聽高分，授權欄仍標不可，不得直接轉正式檔。定案後留存生成紀錄（日期、工具/層級、聲音 ID、文本版本、授權版本），App 家長頁加 AI 合成語音揭露一句。金鑰只放 Mac 本機環境變數/鑰匙圈，不入 repo、不入 log。

## 未確認清單

- **Hank 拍板**：Google billing 綁定是否可接受（決定 Google 是否列入正式候選）；是否有可克隆的授權台灣成人聲音來源（決定 CosyVoice 首選是否成立）。
- MiniMax：方案 tier 與 key 類型、零額外費用確認、字元→額度換算、Voice Design/Cloning 是否含方案、批次生成定位、授權原文、台灣口音盲聽。
- Azure F0：免費帳號 30 天後停用與 F0 資源存續的操作細節（試聽排程須配合）；zh-TW HD 聲是否存在；Product Terms 揭露原文。
- Google：cmn-TW 聲音名稱待 `voices:list` 核；Cloud Terms 全文；TTS 可調配額項目（硬上限防護）待主控台確認；WaveNet 音質盲聽。
- 開源：CosyVoice Mac CPU 實際速度與安裝成功率；Qwen3 Mac MPS 穩定性、拼音指定是否真的不存在；Kokoro 中文 IPA 覆寫是否生效；GPT-SoVITS 手動拼音覆寫；IndexTTS2 Mac 路徑與授權細節；Fish 逐 checkpoint 授權；Piper zh 聲逐聲授權。
- VibeVoice：中文餵入的實際輸出（預期不可用，試聽留證）。
- edge-tts：微軟是否會封鎖非官方用戶端（不可預測）；條款無授權為現況結論。
- 全部候選皆無注音直填；注音→拼音轉換品質待試聽樣本驗證。
