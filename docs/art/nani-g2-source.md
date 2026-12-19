# 南一二年級美術來源登錄（看板 #212）

- 生成工具：Muse media.image_gen（AI 生成），2026-12-19。全數 AI 生成，未複製任何既有圖片。
- 風格：3D 黏土風、鮮豔熱鬧、無文字、無 emoji 圖示；prompt 模板統一（3D claymation style children's picture book illustration…），場景照 docs/art/manifest.json 的 art 描述逐張生成。兩張被安全檢查擋下者改以無人物場景生成（超人→紅披風小男孩飛越公園、洗澡→浴缸泡泡與橡皮鴨）。
- 後處理：ffmpeg 轉 webp（課卡 512×512 q80；生字句子/測驗 512×512、故事 768×768、背景 tablet 1024×768 / phone 540×1170，q75 起，超限降 q），逐張 ≤ manifest maxBytes、檔頭 RIFF/WEBP 驗證。
- 對照：檔名即 manifest path（public/art/<lessonId>/<id>.webp、cover.webp、bg/map-<lessonId>-tablet|phone.webp），id 與 manifest 一一對應。資產以 .b64 提交，值班 assets.decode 解碼。
- 全批：750 張 = 課卡 24 + 生字句子 461 + 測驗 97 + 故事 120 + 背景 48（nani-g2-a-l01..l12、nani-g2-b-l01..l12）。
