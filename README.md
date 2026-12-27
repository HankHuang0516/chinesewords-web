# 認字網頁版（原型）

小朋友認字網站：看筆順、照著寫、拼詞拼句、小測驗、故事書。第一版做康軒一年級（19 課、272 字），上線在 eclawbot.com/AiHankApps/chinesewords/；其他年級、版本先鎖住。

- 計畫：`docs/WEB-PLAN.md`（網頁版要做什麼、怎麼驗收）、`docs/PLAN.md`（整個產品）
- 每課計畫：`docs/lessons/`（一上 k1-00～k1-06 已寫好；一下 k1b-01～k1b-12 陸續加）
- 資料：`public/content/`（由 `tools/build_lessons.py` 產生，不要手改）
- 注音要人工核對的地方：`docs/review-zhuyin.md`
- 資料來源與授權：`NOTICE.md`

## 改教材

```
python3 -I tools/build_lessons.py .
```

教材原稿在 `tools/content_src.py`（詞語、例句、測驗、故事書）。字庫（生字、注音、部首、筆畫數）在 `data/k1-lessons.json`，由 `tools/extract_k1.py` 從 kids-chinese 抽出；裡面不含筆順，國小課檔在 `art/b-impl` 分支產生。

## 開發（M1）

```
npm ci
npm run dev      # 本機開發
npm run build    # 型別檢查 + 打包
npm run test     # Vitest 單元測試
npm run e2e      # Playwright e2e（iPad 1024×768 + 手機 390×844，先 npx playwright install chromium）
```

- 首頁完全照 `public/content/index.json` 畫：版本/年級鎖定、一下 `ready:false` 顯示「準備中」，教材推上來不用改程式。
- 畫面用 hash 路由（`#/lesson/k1-01/char/拍/stroke`），之後 M3 上線不用改伺服器設定。
- 截圖：`npm run build && npm run preview` 後跑 `node scripts/screenshots.mjs`，存 `docs/pr-assets/m1/`。
