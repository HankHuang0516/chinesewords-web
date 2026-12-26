# 來源與授權規範（看板 #209）

母卡 #208 鐵則：版本／學年度／冊次逐冊記錄並附可查來源；**來源查不到或版本不明就停下回報值班問 Hank，不得猜、
不得用未註明來源的網路清單充數**。本規範把鐵則落成登錄欄位與檢查器規則。

## 每冊必記（data/expansion/books.json 的 source）

| 欄位 | 內容 |
|---|---|
| `status` | `verified`（已查證）／`unverified`（未查證，gaps 必填） |
| `schoolYear` | 學年度（如 `114`），以查證來源為準，不推算 |
| `edition` | 版次／刷次，照來源原文 |
| `url` | 官方或可查來源 URL（出版社、教育部、國家教育研究院等） |
| `bibliography` | 無 URL 時的書目（書名、出版社、ISBN、頁次） |
| `capturedAt` | 擷取日期（YYYY-MM-DD） |
| `gaps` | 缺口清單；查不到的項目逐項寫明，不留空、不猜 |

另外逐課記錄：課次、課名、逐字分類（認讀／書寫）、注音（含多音字在該課的讀音）。
查證結果與課資料同 PR 提交，審查者可依 URL／書目逐筆對照。

## 檢查器強制（scripts/check-content.mjs）

- `status: live` 的冊：source 必須 `verified`，且 schoolYear、edition、capturedAt 齊全，url 與 bibliography 至少一項，否則失敗。
- `status: not-started` 的冊：lessonCount／charCount 必須 null（未查證不得填數量），否則失敗。
- `live-legacy`（既有上線的康軒一年級上下冊）：來源缺口以警告呈現並登錄 gaps，待補查證；不得以此為例讓新冊未查證上線。

## 只取事實，不複製教科書內容

- 可取：課綱範圍事實——課次、課名、生字／認讀字／書寫字、注音、部首、筆畫。事實本身不受著作權保護，但仍須註明來源以便對照。
- 不可複製：課文、教科書例句、圖片、音檔。例句、小測驗、故事一律原創（現行作法：`tools/content_src.py` 自寫，AGENTS.md 明訂不抄課文）；
  圖片原創生成或有明確授權並記錄（現行作法見 NOTICE.md 美術段）；語音自錄／合成並記錄來源與授權。
- 第三方資料（如現行 kids-chinese 生字表、zh-stroke-data 筆順）：記錄 repo、commit、擷取日期與授權狀態；
  無授權條款者僅供私人原型，公開或上架前取得作者同意或改從教育部原始資料重新產生（NOTICE.md 既有結論，新冊沿用）。
- 新字的筆順：先用 `hanzi-writer-data`（Arphic Public License），它沒有的字或字形不合的，用它的筆畫自己補（`tools/build_stroke_fixes.py`）。
  只有 g0v/zh-stroke-data 有的字會被 `tools/fix_char_pages.py --check` 列出來擋下，不自動採用。現有用量登記在 `data/stroke-frozen.json`，只減不增。
- 每批新內容在 PR 描述附：來源對照（冊→URL／書目→擷取日期）、原創聲明（例句／測驗／故事／圖／音的產生方式）、授權記錄位置。

## 查不到時

在登錄表該冊 gaps 寫明查了什麼、缺什麼，狀態維持 `not-started` 或 `in-progress`，並在看板留言回報值班；
不得以其他出版社／其他學年度資料替代，不得用搜尋引擎摘要或未註明來源的清單充數。
