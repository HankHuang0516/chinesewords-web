# #776 配音樣張 A/B/C 同句對照（2026-12-21 補，muse-10）

代表句：
1. 01-duck：鴨子念ㄧㄚ，ㄚ在後面。
2. 02-teacher：小朋友，我們一起慢慢念，鴨子的ㄚ在後面。
3. 03-companion：沒關係，我陪你再試一次，你做得很好。
4. 04-quiz：請聽好，哪一個是ㄚ？選好了就點下去。

## A BreezyVoice（當初討論模型）
- 模型 MediaTek-Research/BreezyVoice（Apache-2.0），經 HF Space sheep52031/breezyvoice-hybrid 雲端生成（本機 RAM 不足，未在本機跑）。
- 固定參考音：#42 林老師 teacher.wav（qwen-serena 合成聲降 1.5 半音，11.05s），逐字稿照 #42 README。
- 檔：A-breezy-01-duck.wav 2.844s／02 4.516s／03 3.762s／04 4.229s（2026-12-21 Dot 複審退回後修復：原 8.429s 於 1.055–4.114s 有 3.059s 低於 -50dB 句中停頓，已剪除長停頓只換 A04，同聲音同參數、未重生；修後最長停頓 0.369s），22050Hz 單聲道，全解碼 OK。
- Whisper base 辨識：01「壓直黏壓在後面」02「小朋友,我们一起慢慢念鸭子的在后面」03「沒關係,我陪你再試一次,你做得很好」04「起庭好哪一个是的选好了,就点下去」（注音句辨識器弱，04 偏長，待 Hank 實聽，不寫口音結論）。
- 註：Splend1dchan/paxton0222 playground 同句回 0.104–0.348s 截斷檔，已棄用不列入。

## B 現行 Qwen3-TTS Vivian（對照）
- Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice，speaker Vivian、language Chinese，經 Qwen 官方 HF Space（02/04 官方 Space 回 error，改同程式複製 Space Kasilius 生成，參數相同）。
- 檔：B-qwen-vivian-01 2.217s／02 5.577s／03 4.377s／04 4.697s，全解碼 OK。
- Whisper base：01「踢尽念肩在後面」02「小朋友,我们一起慢慢念玩儿子的在后面」03 全對 04「請聽好哪一個事啊 選好了就點下去」。

## C gTTS zh-TW
- C-gtts-zhtw-01 4.008s／02 6.912s／03 5.760s／04 5.976s。非官方端點，只宜樣張，正式授權不建議（前一輪已揭露）。

Hank 選定前未整批重生、未改正式站。口音/自然度待 Hank 實聽。

## 交檔格式（muse-10 補，2026-12-21）

GitHub 連接器只收 UTF-8 文字，12 個音檔以 base64 文字檔（原檔名＋`.b64`）上傳，比照 repo 既有 `.mp3.b64` 慣例。還原：`for f in *.b64; do base64 -d "$f" > "${f%.b64}"; done`（macOS 用 `base64 -D`）。還原後逐檔 sha256 應與下表一致，再逐檔實播 ended＋ffprobe 核對時長。

| 檔名 | bytes | sha256 |
|---|---:|---|
| A-breezy-01-duck.wav | 125484 | 65a290d040b34c2d8f13ddf9dac234b131272e13961969f74bf8cbabbfd2317d |
| A-breezy-02-teacher.wav | 199212 | caab3123fd796e549fdaf5e081e601ad41ae5a22b34e55fbced5f578a5de63c2 |
| A-breezy-03-companion.wav | 165932 | 954b27e63a3f91ee8498817afea6238797429f982055e76a58ccf2b06fedc4dc |
| A-breezy-04-quiz.wav | 186570 | 54f0ab538c0e81ab54c0f60ee5a9816e251aa7c87067dcb2596b6aac58be5346 |
| B-qwen-vivian-01-duck.wav | 106454 | a5dc644cf197f9a2a6710a999628205ae5a81f423c96eae5fc9f226f20b43d2c |
| B-qwen-vivian-02-teacher.wav | 267734 | ebe6e12d02ef278f09389d75e3560ac111b050bbf94a5aa8502334a3e6a1cff8 |
| B-qwen-vivian-03-companion.wav | 210134 | 044869d3aef92254611a61a048641fe864d677053005a45e63cb7d69d8f193c6 |
| B-qwen-vivian-04-quiz.wav | 225494 | d6cc4ca5d24bda60a79286083f83fbd4e1fb8a2de17b1cd94edbde7ada5cb686 |
| C-gtts-zhtw-01-duck.mp3 | 32064 | 723cc4714fe99320027adb31d29b0b65284078c752d1196b63e5b9341200ad8e |
| C-gtts-zhtw-02-teacher.mp3 | 55296 | 5bee197b5d17bcb739a86e3c33b6b09b5ca42779070ce34327855eabefe2682c |
| C-gtts-zhtw-03-companion.mp3 | 46080 | 6d766942cb32901119a8d152a3d3c8e69c284ecac28ccd03b2a503033812359b |
| C-gtts-zhtw-04-quiz.mp3 | 47808 | 02eb4357474206874d7e12e83bbc22368c397a9bfd16b8d5f15758b37cce46f3 |
