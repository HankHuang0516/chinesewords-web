# 翰林二年級美術來源登錄（看板 #213）

- 生成工具：media.image_gen（AI 生成），2026-12-19，3D 黏土風、兒童繪本、無文字/注音/數字/浮水印。未複製 kids-chinese／教科書／既有站圖片。
- 輸入：docs/art/manifest.json 中 lesson 為 hanlin-g2-* 的 art 描述逐張生成。
- 格式：webp 512x512，逐張 ≤ manifest maxBytes、逐張驗證可解碼。
- 對照：檔名即 manifest path（public/art/hanlin-g2-*/*.webp）。`.b64` 為傳輸編碼，assets.decode 還原正式 webp。
- 全批：621 張（課卡 24 / 生字句子 477 / 故事 120）。

- 故事修正（#213）：6 課重切 5 頁，新增 18 張故事圖。

- 補登錄（看板 #222）：實檔未入 manifest 28 張已補入，來源同本冊 AI 生成登錄。
