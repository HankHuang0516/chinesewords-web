# 國小認字寫字

一到六年級小朋友自己玩的認字網站：看筆順、照著寫、拼詞拼句、小測驗、故事書。進度只存在這台裝置，沒有廣告。上線在 eclawbot.com/AiHankApps/chinesewords/。

- 計畫：`docs/WEB-PLAN.md`（網頁版要做什麼、怎麼驗收）、`docs/PLAN.md`（整個產品）
- 每課計畫：`docs/lessons/`（一上 k1-00～k1-06 已寫好；一下 k1b-01～k1b-12 陸續加）
- 資料：`public/content/`（由 `tools/build_lessons.py` 產生，不要手改）
- 注音要人工核對的地方：`docs/review-zhuyin.md`
- 資料來源與授權：`NOTICE.md`

## 改教材

```
python3 -I tools/build_lessons.py .
```

教材原稿在 `tools/content_src.py`（詞語、例句、測驗、故事書）。字庫（生字、注音、部首、筆畫數）在 `data/k1-lessons.json`，由 `tools/extract_k1.py` 從 kids-chinese 抽出；筆順在 `public/content/` 的課檔裡，來源與授權見 `NOTICE.md`。

## 開發（M1）

```
npm ci
npm run dev      # 本機開發
npm run build    # 型別檢查 + 打包
npm run test     # 輕量檢查（單元測試等，PR 的 CI 跑這個）
npm run e2e      # Playwright e2e（iPad 1024×768 + 手機 390×844，先 npx playwright install chromium）
```

## CI 與部署快檢（看板 #288）

- 每支 PR 的 CI 只跑輕量檢查：`npm test`＋`npm run build`。同一支 PR 有新推送會自動取消舊輪，不同 PR 不互相取消。
- 部署快檢（裝 Playwright、建置、瀏覽器看全部畫面：`scripts/deploy-audit-ci.mjs`）在 PR 事件立即略過，合併進長期分支（`main`／`art/b-impl`／`bpmf/main`）的 push 輪才全跑；擋點 >0 即紅、擋後續部署上線，不是警告。同一支 PR 取消舊輪的 concurrency 需改 workflow，patch 見 `docs/ci-288-workflow-patch.md`。
- 本機要先全跑快檢（修擋點時）：`npm run test:full`（輕量全套＋部署快檢）；只跑快檢：`npm run audit:ci`；單支：`npm run audit:deploy`（溢出 --quick）、`npm run audit:overlap`（互擋全數）。

- 首頁完全照 `public/content/index.json` 畫：版本/年級鎖定、一下 `ready:false` 顯示「準備中」，教材推上來不用改程式。
- 畫面用 hash 路由（`#/lesson/k1-01/char/拍/stroke`），之後 M3 上線不用改伺服器設定。
- 截圖：`npm run build && npm run preview` 後跑 `node scripts/screenshots.mjs`，存 `docs/pr-assets/m1/`。
