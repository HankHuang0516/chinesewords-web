# 康軒二年級語音來源登錄（看板卡 1547）

- 本冊文字盤點：tools/gen_voice_kangxuan_g2.py 產 docs/voice/manifest-additions-kangxuan-g2-b.json。已有錄音的文字只補 uses（alias 指向既有音檔，不複製音檔）；尚無錄音的文字建新條目待錄。
- 待錄：二下第 1–12 課共 349 句（registry pendingIds 逐筆具名），等 Mac 統一錄製（看板卡 1544）。錄齊前 12 課在 public/content/index.json 為 ready:false，不開放。
- 錄音規格照 docs/voice/PLAN.md 與既有冊：老師聲音、mp3 單聲道 24kHz，檔名即 manifest file（public/voice/<lessonId>/<id>.mp3），id 一一對應。
- 錄好後：把 pendingIds 拿掉、status 改 registered，12 課 ready 改 true 重產（tools/build_kangxuan_g2.py、gen:seo、voice index）。
