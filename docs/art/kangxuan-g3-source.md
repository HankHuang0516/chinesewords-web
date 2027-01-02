# 康軒三年級美術來源登錄（看板卡 1548）

- 生成工具：media.image_gen（AI 生成），2027-01-02，3D 黏土風、兒童繪本、無文字。未複製教科書／既有站圖片；課名生字對教育部教育百科核對，例句故事自產。
- 輸入：docs/art/manifest.d/kangxuan-g3-a.json 每張 art 描述生成，描述對照 manifest art 欄。
- 格式：webp，逐張親看（第 5–6 課 44 張、第 7–8 課 44 張、第 9–10 課 44 張、第 11–12 課 44 張）；第 9–12 課入庫前以 tools/art_edges.py --fix 裁邊緣白線（49 張），複查 88 張白線 0。PR 分支以 .webp.b64 提交，assets.decode 還原正式 webp。
- 本批：三上第 9–12 課共 88 張（每課 22 張：cover 1＋例句／測驗 15＋故事 6）；連同第 5–8 課 manifest 共 176 張。第 1–4 課 83 張已合併上線、尚未登錄 manifest；補登錄時同步更新 manifestCount。
