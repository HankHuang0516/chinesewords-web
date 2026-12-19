# 南一六年級美術來源登錄（看板 #220）

- 生成工具：Muse media.image_gen（AI 生成），2026-12-19。全數 AI 生成，未複製任何既有圖片。
- 風格：3D claymation children's picture book、bright colors、無文字/字母；grid collage 逐格依 docs/art/manifest.json art 描述生成後切格。
- 後處理：ffmpeg 切格轉 webp（課卡/句子/測驗 512×512、故事 768×768、背景 tablet 1024×768 / phone 540×1170，q75），逐張 ≤ manifest maxBytes、RIFF/WEBP 驗證 910/910。
- 全批：910 張 = 課卡 21 + 生字句子 372 + 測驗 370 + 故事 105 + 背景 42，以 .b64 推 PR 分支待 assets.decode。
