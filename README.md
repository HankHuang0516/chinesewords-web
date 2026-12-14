# 認字網頁版（原型）

小朋友認字網站：看筆順、照著寫、拼詞拼句、小測驗、故事書。第一版做康軒一上第 1～6 課（74 字）。

- 計畫：`docs/WEB-PLAN.md`（網頁版要做什麼、怎麼驗收）、`docs/PLAN.md`（整個產品）
- 每課計畫：`docs/lessons/k1-01.md`～`k1-06.md`
- 資料：`public/content/`（由 `tools/build_lessons.py` 產生，不要手改）
- 注音要人工核對的地方：`docs/review-zhuyin.md`
- 資料來源與授權：`NOTICE.md`

## 改教材

```
python3 -I tools/build_lessons.py .
```

教材原稿在 `tools/content_src.py`（詞語、例句、測驗、故事書）。字庫（生字、注音、部首、筆畫、筆順）在 `data/k1-lessons.json`，由 `tools/extract_k1.py` 從 kids-chinese 抽出。
