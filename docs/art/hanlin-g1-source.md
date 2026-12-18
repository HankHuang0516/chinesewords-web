# 翰林一年級美術來源登錄（看板 #211）

- 生成工具：media.image_gen（AI 生成），2026-12-19，3D 黏土風、兒童繪本、無文字。未複製 kids-chinese／教科書／既有站圖片。
- 輸入：docs/art/manifest.json 每張 art 描述逐張生成，描述對照 manifest art 欄。
- 格式：webp 512x512（背景 tablet 768x512／phone 512x768），逐張 ≤ manifest maxBytes、逐張驗證可解碼。
- 對照：檔名即 manifest path（public/art/.../*.webp），id 一一對應。.b64 為傳輸編碼，assets.decode 還原正式 webp。
- 全批：524 張（課卡 19 / 生字句子 297 / 測驗 75 / 故事 95 / 背景 38）。
