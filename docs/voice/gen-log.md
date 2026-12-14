# gen-log — Qwen3-TTS Vivian 全量生成（看板 #11，進行中）

狀態：生成中。本檔會在完成後更新為最終紀錄（模型/參數/耗時/替換清單/ASR 比對結果/每課大小）。

- 模型：Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice，speaker=Vivian，language=Chinese，CPU bf16（照看板 #7 方法），Apache-2.0
- 清單：docs/voice/manifest.json 1,915 條
- 格式目標（PLAN.md §3）：MP3 單聲道 24 kHz 64 kbps CBR、loudnorm -16 LUFS / TP ≤ -1 dBTP、頭尾靜音約 80 ms、結尾 30 ms fade-out、無 ID3
- mp3 因 GitHub connector 推不了二進位檔，另以 zip 交付（連結見 PR 說明與看板留言），總指揮下載後推上本分支 public/voice/
