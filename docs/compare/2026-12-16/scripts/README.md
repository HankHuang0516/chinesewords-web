# 比對腳本（同一把尺）

- fetch.mjs：抓 art/v1 docs/target 全部頁目標圖＋elements.json（GitHub 請求間隔 2.2 秒）
- capture.mjs / capture-fix.mjs：Chromium 截上線版（本機反向代理抓正式站 b/54e6044df 資產，proxy 見 board57/proxy-server.mjs 改 cache 路徑與 port 8792）；iPad 1024x768／手機 390x844；進度 localStorage 種子 k1-01 全字學完
- make-compare.py：並排圖（左目標、右上線版）
- score.py：分數表產生 score.json＋README（分數=對的元素比例×風格，元素誤差≤5%畫面寬算對）

路徑寫死 ~/workspace/board65/，用時自行調整。
