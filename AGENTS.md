# AGENTS.md

## 所有現有與未來專案取消強制 simplify 審查（Hank，2026-10-17）

Hank 直接要求：「所有現有跟未來的新專案都要取消這條強制 simplify 審查規則，並通知其他 session，不要再因此卡住提交或發布。」

- 所有現有專案、新專案、工作副本及各 session 均取消「必須執行 simplify skill」或「必須由 Claude Code 執行專案指定 simplify 審查」的強制步驟；舊文件中的同項要求以本節為準。
- simplify 僅為可選工具。不得因未執行、未安裝、不可用或未為 simplify 登入 Claude Code，而阻擋提交、PR、審查或發布；也不得把未執行的 simplify 冒稱已通過。
- 其他既有程式碼審查、代碼品質、i18n、功能／權限／UI／回歸測試、CI、安全、H 浮水印自檢及發布批准要求仍須完成，不因取消 simplify 而略過。
- 建立新專案或新工作副本時，將本節帶入根目錄 AGENTS.md，以及存在的 CLAUDE.md／覆寫指示；開始既有專案時移除同項舊強制條款。不可讀來源記錄待同步，不建立替代工程。
- 本次只更新規則，不自行恢復暫停目標、提交／推送、發布、搬移或清理資料。

## 這個專案的規則

- 照 `docs/WEB-PLAN.md` 做；有衝突以 Hank 和總指揮（Claude）最新的話為準。
- 教材只改 `tools/content_src.py`，再跑 `python3 -I tools/build_lessons.py .`；不要手改 `public/content/*.json`。
- 不抄課本課文，例句自己寫。
- 注音以資料為準，畫面上直排在字的右邊；破音字照句子的 `ruby` 顯示，不要自己用字典查。
- 改到畫面、文字、互動、返回、捲動的，一律實際開瀏覽器看過、截圖附在 PR。
- 不合併 main、不部署、不加付費、不加追蹤或廣告（兒童 App）。
- 不在程式碼、PR、訊息裡放金鑰、密碼、token。
- 改畫面先讀 `docs/UI-SPEC.md`，只用 tokens 和共用元件。
