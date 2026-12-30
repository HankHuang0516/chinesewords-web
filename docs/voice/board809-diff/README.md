# 看板 #809 續跑：來源綁定、七批乾跑、正反測試（2026-12-30，Mac 錄音）

舊清單的故事和例句共 6,724 句：開跑清單 5,285、等待 1,439（以前寫的 1,427 是錯的，以 1,439 為準）。這個資料夾只放證據，不改 App。

- `tools/bind809.py`：每筆綁完整來源 commit、凍結清單雜湊、當版清單雜湊、原文、標音、模型、參考音、參數、成品雜湊。
- `tools/batch809.py`（例句）、`tools/make.py`＋`tools/story-rec.py`（故事七批）：開錄和續跑都先過 bind809。沒有放行檔就不錄（結束碼 4）。
- `story-dryrun-<批>.jsonl`：七批每一頁的決定、理由、來源。
- `reuse-2014.jsonl`：舊批過關 2,014 句，每句能不能沿用。
- `class-24230.jsonl`：全量分類清單（id＋class）。`tools/list_class.py check` 可逐筆和差異表比。
- `fixtures/`：測試用的假資料（舊清單、標音、假的聲音工具），測試不需要 Mac 上的任何檔案。
- `tools/test_bind.py`：正反測試，21 項裡 batch809 那 8 項算 1 項。跑的是正式程式的主流程，只有生成聲音、聽寫、量音質是假的，不能當成錄音品質的證據。

規則：只錄舊清單 23,765 筆和現版的交集（一致、改文）。新增 465、刪除 510、共用 1、有檔無索引 3 一律排除。主線往前走時逐筆重對，內容沒變才換蓋新 commit，變了就重錄。

頁數和檔數：故事頁一頁一列，同一句出現在兩頁時共用同一個檔（id 相同）。要錄 958 頁＝955 檔，差的 3 組在一年級。寫錄音清單前以 id 去重，同一個 id 卻不同字或不同標音就停；錄音程式收到重複的 id 也會停。

## 乾淨環境重跑

需要 git、python3、numpy。測試會自己組暫存資料夾，跑完刪掉。

```bash
git clone -q --depth 1 --filter=blob:none --no-checkout -b voice/809-bind https://github.com/HankHuang0516/chinesewords-web clean809
cd clean809
git sparse-checkout set docs/voice/board809-diff public/content docs/voice
git checkout -q
git ls-tree -r HEAD public/voice | awk '/index.json$/{print $3}' | git -c fetch.negotiationAlgorithm=noop fetch -q origin --no-tags --no-write-fetch-head --recurse-submodules=no --filter=blob:none --stdin
cd docs/voice/board809-diff/tools
python3 -B test_bind.py; echo "結束碼 $?"
python3 -B test_bind.py dry /tmp/dry809 | tail -8; echo "結束碼 ${PIPESTATUS[0]}"
git fetch -q --depth 1 origin muse14/809-diff; mkdir -p /tmp/d14; for n in 0 1 2 3 4 5; do git show FETCH_HEAD:docs/voice/board809-diff/diff-809-part-0$n.jsonl > /tmp/d14/$n.jsonl; done
python3 list_class.py check ../class-24230.jsonl /tmp/d14/*.jsonl; echo "結束碼 $?"
```

12/30 在 Mac 用空的環境變數、全新下載的副本跑，輸出：

```
過 反 沒有放行檔不錄 結束碼 4、生成 0
過 正 錄到一半被停（第 3 段後硬停） 結束碼 137、生成 3
過 正 中斷後續跑：錄過的段不重錄、全部做完 結束碼 0、再生成 4、做好 5
過 反 新增、刪除不錄 
過 正 每頁都有完整綁定 
過 正 改文照現版的字錄 hanlin-g2-b-l01-story-03
過 正 沒變就一支都不重錄 生成 0
過 反 成品被改過：退回、用原來的段重接 生成 0
過 反 成品不見：重接 
過 反 錄法（模型／參數）換過：不沿用任何舊聲音，五頁全重錄 生成 10
過 反 沒有綁來源的舊成品不沿用 
過 正 主線往前走、內容沒變：換蓋新 commit、不重錄 
過 反 清單的字和現版不同：不錄 
過 反 標音和現版不同：不錄 
過 反 凍結清單被改過：直接停 結束碼 1
過 正 兩頁共用同一個 id：清單只剩一筆、兩頁都記著 
過 反 同一個 id 不同字：停 
過 正 正式清單 958 頁＝955 檔，每個 id 只有一筆 958 頁、955 檔
過 正 重複的 id 只生成一次 生成 4 段、2 檔
過 反 沒去重的清單直接拿來錄：停 結束碼 1
過 batch809 反 沒有放行檔不錄 結束碼 4
過 batch809 正 錄到一半中斷 
過 batch809 正 續跑做完、每筆有綁定 10 筆
過 batch809 反 只錄一致／改文的例句，沒有故事、沒有已上線老師 
過 batch809 正 沒變就不重錄 
過 batch809 反 成品雜湊不符：只重錄那一筆 
過 batch809 反 沒有綁來源的舊紀錄：重錄 
過 batch809 反 標音或錄法換過：重錄
21/21 過
結束碼 0
g1 195 頁 {'保留': 98, '待錄': 96, '失敗重試': 1} 要錄 97 頁＝ 94 檔 524 字 7a6ca3dd8
g2 240 頁 {'保留': 95, '待錄': 136, '失敗重試': 7, '改文重錄': 2} 要錄 145 頁＝ 145 檔 1460 字 aefc22420
g3 288 頁 {'保留': 176, '排除': 21, '待錄': 88, '改文重錄': 3} 要錄 91 頁＝ 91 檔 2954 字 7ae1630ed
g4 240 頁 {'待錄': 62, '保留': 138, '失敗重試': 35, '改文重錄': 3, '排除': 2} 要錄 100 頁＝ 100 檔 4621 字 d9e5fb959
g5h 208 頁 {'待錄': 169, '保留': 36, '排除': 3} 要錄 169 頁＝ 169 檔 4785 字 44bf9fab0
g5n 241 頁 {'保留': 44, '待錄': 192, '排除': 3, '改文重錄': 2} 要錄 194 頁＝ 194 檔 6499 字 d4a860265
g6 210 頁 {'待錄': 162, '保留': 46, '排除': 2} 要錄 162 頁＝ 162 檔 7804 字 e2821ce73
合計 1622 {'保留': 633, '待錄': 905, '失敗重試': 43, '改文重錄': 10, '排除': 31} 要錄 958 頁＝ 955 檔
結束碼 0
本清單 24230 差異表 24230 唯一 24230 mismatch 0
結束碼 0
```

假資料裡的模型和參考音是假檔，所以乾跑每一列的 key 和 Mac 上的不同，其他欄位相同。

## 沒有放行檔時（Mac 正式資料夾）

```
故事先不錄：等 #809 差異表核對完（沒有 say/GO-STORY）
結束碼 4
來源 78aeb9a40b0c864906a547217163dbaffee7bcf9 清單 1db921c46 可錄 4013 排除 {'線上已是老師錄音，不重錄': 1578, '故事由 say/story1202 那七批負責，不重複錄': 965, '排除：刪除': 9, '排除：現版沒有逐字標音': 28, '排除：有檔無索引': 3}
沒有放行檔，不錄
結束碼 4
```
