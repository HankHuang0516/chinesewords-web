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

教材原稿在 `tools/content_src.py`（詞語、例句、測驗、故事書）。字庫（生字、注音、部首、筆畫、筆順）在 `data/k1-lessons.json`，由 `tools/extract_k1.py` 從 kids-chinese 抽出。
