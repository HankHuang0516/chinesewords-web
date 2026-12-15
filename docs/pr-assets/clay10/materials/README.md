# 〈拍拍手〉已核准教材圖接入驗證

素材來源：art/b-impl 的 52c0a44。27/27 檔案在 manifest 指定位置（1 張課卡封面、12 張拼句、9 張測驗、5 張故事），無超重或格式異常。程式本來就依 manifest 載入，本次沒有改教材、重畫插圖或覆寫任何課圖。

- Chromium iPad 和 WebKit iPad 從首頁玩到故事書完成（2/2）：每張拼句、測驗和故事圖均檢查瀏覽器已解碼；仍走原本的解鎖、拼拖、測驗和翻頁流程。
- 另用 Chromium iPad 1024×768 和手機 390×844 拍第一題測驗與故事 5 頁（2/2）。單元測試 27/27、建置通過。
- 目標｜實作並排：quiz-ipad.jpg、quiz-mobile.jpg、story-ipad.jpg、story-mobile.jpg；差異熱圖及 SSIM 同目錄；story-all-ipad.jpg、story-all-mobile.jpg 是五頁實拍。SSIM 只是參考，不是 90% 元素驗收。
- [待補介面素材](../muse-ui-requests.md) 已列路徑、尺寸、去背和目標圖。手機測驗版面仍需縮小與目標的差距；後續課程教材與 10 輪試玩尚未完成。這批不是首頁到全站的最終視覺驗收。
