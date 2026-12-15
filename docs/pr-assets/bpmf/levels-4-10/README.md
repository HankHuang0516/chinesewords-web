# #55｜第 4～10 關驗收

首頁共 10 關、37 個基本符號。第 4～10 關新增 26 個，沿用既有黏土捏字模式、教育部原音及課卡、題圖。新關背景沿用第 3 關調色，並未另畫場景。四個聲調不是這次 26 個基本符號的練習項目，本次未新增聲調書寫站。

左欄是 App 的逐步筆畫，右欄是教育部開放部件的逐步 SVG。紅色是當前筆畫，先前筆畫維持深色。ㄓ、ㄖ採手冊四畫標準式。手冊的圖與音檔授權見 [NOTICE.md](../../../../NOTICE.md)。

| 關卡 | 逐筆並排 | 平板地圖 | 手機地圖 |
|---|---|---|---|
| 4 | [筆順對照](strokes-bpmf-04.svg) | [1024×768](map-bpmf-04-tablet.webp) | [390×844](map-bpmf-04-phone.webp) |
| 5 | [筆順對照](strokes-bpmf-05.svg) | [1024×768](map-bpmf-05-tablet.webp) | [390×844](map-bpmf-05-phone.webp) |
| 6 | [筆順對照](strokes-bpmf-06.svg) | [1024×768](map-bpmf-06-tablet.webp) | [390×844](map-bpmf-06-phone.webp) |
| 7 | [筆順對照](strokes-bpmf-07.svg) | [1024×768](map-bpmf-07-tablet.webp) | [390×844](map-bpmf-07-phone.webp) |
| 8 | [筆順對照](strokes-bpmf-08.svg) | [1024×768](map-bpmf-08-tablet.webp) | [390×844](map-bpmf-08-phone.webp) |
| 9 | [筆順對照](strokes-bpmf-09.svg) | [1024×768](map-bpmf-09-tablet.webp) | [390×844](map-bpmf-09-phone.webp) |
| 10 | [筆順對照](strokes-bpmf-10.svg) | [1024×768](map-bpmf-10-tablet.webp) | [390×844](map-bpmf-10-phone.webp) |

## 怎麼驗

- `node scripts/bpmf/gen-content.mjs` 重建教材；第 1～3 關不變。
- `npm test` 驗證符號順序、筆畫數、索引、素材與音檔。
- `npm run build` 打包；`npm run e2e -- --config playwright.bpmf.config.ts` 從首頁點第 10 關，先捏完ㄣ，確認ㄦ解鎖、可播官方音檔、可看筆順、捏完後小測驗解鎖。
- 兩種尺寸共 14 個地圖，檢查背景載入，站點和繼續按鈕沒有超出畫面或重疊。截圖取自本機預覽，非正式環境。
