# 資料架構（看板 #209）

目標：南一／翰林一至六年級上下學期（連同康軒共 36 冊）可擴充，**新增一冊只加資料與登錄，不改核心程式**。
純邏輯實作在 `src/data/catalog.ts`，冊登錄表在 `data/expansion/books.json`，全數檢查在 `scripts/check-content.mjs`。
本卡只做架構／規範／檢查與 UI 骨架，不填未查證的年級內容。

## 穩定 ID

| 層級 | 格式 | 例 |
|---|---|---|
| 出版社 publisher | `kangxuan`／`nani`／`hanlin`（顯示 康軒／南一／翰林） | `nani` |
| 冊 bookId | `<publisher>-g<1-6>-<a\|b>`（a=上、b=下） | `nani-g1-a` |
| 課 lessonId | `<bookId>-l<NN>`（NN 兩位數，00 起，冊內課序） | `hanlin-g3-b-l07` |
| 字 occurrenceId | `<lessonId>:<char>`（課次脈絡、進度、測驗歸屬） | `nani-g1-a-l02:拍` |
| 字形 glyphId | `glyph:<char>`（部首、筆畫、筆順跨版本／跨課共用一份） | `glyph:拍` |
| 讀音 readingId | `reading:<char>:<zhuyin>`（多音字以讀音區分，語音共用） | `reading:行:ㄒㄧㄥˊ` |

- ID 一經發布不改名、不回收；課序調整用新增 ID＋登錄表 `expectedLessonIds` 對照，不重編號。
- 舊一年級 `k1-00`～`k1-06`、`k1b-01`～`k1b-12` 是 legacy alias，與
  `kangxuan-g1-a-l00`…`kangxuan-g1-b-l12` 雙向對映（`legacyLessonIdToNew`／`newLessonIdToLegacy`），
  路由、進度、語音／美術 scope 在遷移期兩種格式都認（`normalizeLessonId`）。

## 共用與分開

- **共用**：字形（部首／筆畫／筆順 strokes+medians）以 glyphId 存一份；同字在南一、翰林、康軒或不同課出現不重複存筆順。
  語音以文字為 key 去重（現行 manifest 已如此：詞彙 544 次出現→481 筆），讀音不同視為不同文字脈絡，須在 say／例句中帶足夠上下文。
  美術以「課 scope＋art 描述」去重（現行例句圖 490 次→481 張）。
- **分開**：課次脈絡（詞彙、例句、測驗、故事、groups、認讀／書寫分類）以 occurrenceId 歸屬各課；
  進度以 lessonId 為 key 分冊保存，換出版社不串進度；星數、解鎖、聽寫佇列皆依課計算。
- 新冊逐字必填 `kind: 'recognize' | 'write'`（認讀／書寫，來源查證時記錄）；現行一年級無此欄位，遷移時視為 `write` 並在登錄表 gaps 註記待補查證。

## 冊登錄表（data/expansion/books.json）

36 冊全數登錄：`bookId`、publisher、grade、semester、status
（`live-legacy`／`live`／`in-progress`／`not-started`）、legacyId、
lessonCount／charCount（**查證前一律 null**）、expectedLessonIds、source（見 SOURCE-POLICY.md）。
檢查器強制：缺冊、重複 ID、ID 與欄位不一致、未查證標 live、未查證填數量、expectedLessonIds 課不存在，全部失敗。

## 載入與效能

懶載入三層（`lazyLoadPlan`）：首頁只載 catalog index → 選冊載該冊 manifest → 進課才載該課 JSON 與該課語音／美術 scope。
不得預載其他冊；語音預載並行上限 4（現行 `voice-library.ts` 規則沿用）。
上限（`PERF_LIMITS`，依標桿量測）：catalog index ≤64 KB、冊 manifest ≤64 KB、單課 JSON ≤160 KB（現行最大 130,910 bytes）、
單課語音 ≤2.5 MB（現行 `tools/check_voice.mjs` 規則）、單圖依美術 manifest `maxBytes`。
新冊上線卡須把 `voice-library.ts` 的 routeScope（現寫死 `k1b?-\d\d`）改為由 lessonId 推導 scope，
並同步 `tools/check_voice.mjs` scopePattern 與 `scripts/gen-art-manifest.mjs` 的課號格式；本卡不先改，避免動到現行一年級語音路徑。

## 版本選擇 UI、搜尋／篩選

骨架元件 `src/components/CatalogPicker.tsx`：出版社 chips（無 live 冊者鎖定不可選，沿用首頁 version-chip 與鎖頭圖）、
年級、學期、搜尋框，全部沿用既有品牌 class 與觸控尺寸，不加 emoji 圖示，aria-pressed／aria-label 齊全。
篩選／搜尋純邏輯：`filterBooks`（出版社／年級／學期／狀態／關鍵字）、`searchLessons`（課名／生字／課號）。
接線點：首頁 footer 版本列改掛 CatalogPicker、選冊後以 bookId 載冊 manifest 畫課卡；待第一冊新內容（南一／翰林一年級試點）上線卡執行，
屆時依共用設計手冊驗收 360／390／1280 與 audit-overflow 全數檢查，返回須回上一步同捲動位置。

## 進度遷移與回退

- v1（現行）：key 為 legacy lessonId。v2：key 為新 lessonId，另加 `orphans` 桶。
- `migrateProgressToV2`：legacy key 換新 ID；未知課進 `orphans` 不靜默丟棄；不相容版本直接 throw，不清空小朋友進度。
- 遷移程序（上線卡執行）：先把原始 v1 JSON 存備份 key `chinesewords-progress-v1-backup`，再寫 v2；
  回退＝把備份 key 寫回主 key 並移除 v2 欄位。家長頁匯出／匯入須同時認 v1 與 v2，匯入前以檢查器 `--progress` 驗孤兒。
- `findOrphanProgress` 供檢查器與家長頁提示孤兒進度；孤兒不自動刪除，等人工確認。

## 新增一冊的步驟（不改核心程式）

1. 依 SOURCE-POLICY.md 查證來源，更新登錄表該冊 source（verified）與 expectedLessonIds。
2. 產出該冊課 JSON（格式同現行課檔＋逐字 kind），放 `public/content/<lessonId>.json`，更新 index。
3. 產出語音／美術 manifest 條目（scope＝lessonId），跑 `npm run check:content` 全數通過。
4. 登錄表 status 改 `live`；檢查器會擋未查證上線。UI 自動出現該冊（CatalogPicker 依登錄表判斷可選出版社）。
