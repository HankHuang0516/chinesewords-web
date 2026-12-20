# 翰林三年級美術來源登錄（看板 #399）

- 生成工具：media.image_gen（AI 生成），2026-12-20 起，3D 黏土風、兒童繪本、無文字/注音/數字/浮水印。未複製教科書／既有站圖片。
- 需求清單：docs/art/hanlin-g3-demand.json（manifest 隨批次加入已生成條目），共 818 張
  （課卡 24 / 生字句子 356 / 測驗 270 / 故事 168）。測驗 674 題共用生字句／語詞句圖，
  art 欄位由 tools/build_hanlin_g3.py 依 target 對應填入；alt 即 art 描述。
- 格式：webp 512x512，逐張 ≤ manifest maxBytes、逐張驗證可解碼。
- 對照：檔名即 manifest path（public/art/hanlin-g3-*/*.webp）。`.b64` 為傳輸編碼，
  合併後由值班 assets.decode（prefix public/art/，all:true）還原正式 webp。
- 進度：課卡 24 張（hanlin-g3-b-l01 課卡已重做，桌面空白無塗鴉/數字）；全數 818/818 已生成（課卡24/生字356/語詞270/故事168），missing/extra/bad=0；hanlin-g3-b-l01 課卡已重做（桌面空白無塗鴉/數字）。

## 看板 #453 標桿補齊（2026-12-20）

- 新增認讀字 58 例句圖：57 張新生成（media.image_gen，3D 黏土風、兒童繪本、無文字/注音/數字/浮水印），1 張（缸「院子裡的水缸裝滿了雨水」）同課既有語詞句子圖同 art 描述重用，不重複生成。
- 格式：webp 512x512，逐張 ≤ manifest maxBytes 61440、逐張驗證可解碼。manifest 生字句子圖 +57，demand 清單同步。
- 資產以 .webp.b64 提交，合併後由值班 assets.decode（prefix public/art/，all:true）還原正式 webp。
- 修正紀錄（2026-12-20）：勉（6ejs2sq 表演圖）與霞（aes36k4 晚霞圖）兩張 .b64 曾對調，已於 e8200bd9f 互換修正，其餘 49 張對照一致。
