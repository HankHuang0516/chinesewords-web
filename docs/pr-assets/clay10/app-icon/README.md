# 國小認字寫字：小芽抱鉛筆＋字卡

從已核准的 `docs/art/app-icon/app-icon-1024.png` 縮圖，不重畫。來源圖更新後，在專案根目錄用 Python 3（需 Pillow）執行 `python3 scripts/build-app-icons.py`，即可重建六種尺寸／用途的 PNG。

- 分頁 favicon：32、48；Apple 主畫面：180；PWA：192、512、maskable 512。
- Maskable：外框依規格縮到 86%，先延伸一點天藍背景，避免圓形遮罩切到字卡右下角。見 [中央 80% 圓實裁預覽](maskable-safe-circle.png)。
- 網頁和 manifest 均使用相對於部署子路徑的資產網址。未新增 service worker 或離線快取。
- 驗證：單元測試 27/27。正式建置成功；瀏覽器檢查 3/3（Chromium iPad、Chromium 手機、WebKit iPad），確認標題、manifest 名稱、六個 PNG 回應與尺寸。
- [Chromium 依網站宣告載入的 32／48 px 分頁圖示](favicon-browser-preview.png)。這是瀏覽器內的原尺寸預覽，不是 Chromium 分頁列的截圖；驗證環境無視窗。
