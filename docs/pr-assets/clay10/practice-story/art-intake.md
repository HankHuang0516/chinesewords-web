# Muse 課程圖交付與接圖

課程圖由 Muse 提交到各自的 `art/gen-muse-N` 分支，再由 Muse-7 檢查並合併進 `art/b-impl`。程式端依既有 manifest 路徑載圖，不改教材或覆蓋分工中的課程素材。

```sh
node scripts/audit-lesson-art.mjs k1-01
node scripts/audit-lesson-art.mjs k1-01 --json
```

工具唯讀列出該課檔案：缺圖、超過上限、或 WebP 檔頭／長度異常均回傳 1，無該課或用法有誤回傳 2。介面和背景不算進課程圖的總數；整站仍要通過 `npm run check:art`。檔頭合格不代表圖片能正確解碼、動作正確或與目標相似，接圖後仍需於各畫面實看並重拍比較圖。

〈拍拍手〉目前 27 個課程素材槽，已入檔 2 個（封面、故事第 1 頁）；待補 25 個：[逐張清單](missing-k1-01.md)。程式端會再確認圖片在 iPad 和手機正常顯示，左右手等動作符合課文。
