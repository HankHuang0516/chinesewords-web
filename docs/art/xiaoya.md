# 物件 1：小芽的五種表情

沿用已驗收的圓身、葉芽、紅臉頰和蠟筆紙紋。用本專案 `docs/concept/cast.jpg` 與 `docs/concept/k1-01/cover.jpg` 當參考，經 OpenAI ImageGen 出透明圖稿，再用 ImageMagick 統一透明 WebP 與洋紅底 PNG 的尺寸。沒有搬用圖庫，也不從外站載圖。

| 表情 | 網頁檔名 | 用途 |
|---|---|---|
| 開心 | `xiaoya-happy.webp` | 測驗結算 |
| 鼓勵 | `xiaoya-encourage.webp` | 既有答題提示旁 |
| 答對 | `xiaoya-correct.webp` | 既有答對提示旁 |
| 答錯安慰 | `xiaoya-comfort.webp` | 本題已有錯誤紀錄時，提示旁換圖 |
| 睡覺 | `xiaoya-sleep.webp` | 先交素材；不在這批新增地圖或待機動畫 |

## CapCut 首幀

[五張 PNG](capcut-first-frames/) 均為 1024×1024，背景 `#FF00FF`，共用照片構圖規格：小芽全身置中，外圈至少 15% 是純洋紅，沒有地面陰影。網頁只用 `public/art/common/` 的透明 WebP，不會載入首幀或動畫。合成可先檢查色度去背後的輪廓；動態檔等總指揮交片再接入。

## 前後對照

- [iPad 1024×768](../pr-assets/art/01/ipad-compare.jpg)（[現在](../pr-assets/art/01/ipad-before.jpg)／[換上之後](../pr-assets/art/01/ipad-after.jpg)）
- [手機 390×844](../pr-assets/art/01/mobile-compare.jpg)（[現在](../pr-assets/art/01/mobile-before.jpg)／[換上之後](../pr-assets/art/01/mobile-after.jpg)）
- [五種表情一覽](../pr-assets/art/01/expressions.jpg)

用 `scripts/capture-xiaoya.mjs` 開兩個版本的本機頁面，先答錯一次再答對；對照同一題、同樣剩四顆心。檢查角色沒有遮住題圖或字卡，繼續完成五題仍是兩顆星，且沒有對外請求。小芽是靜態裝飾，不讀出重複文案、不攔截操作，也沒有新增計時或改變評分、拖放、教材、課卡圖示或載入流程。

## 生成提示

> Create one ORIGINAL character sprite, a full-body tiny round pear-green sprout mascot Xiaoya, exactly match the small mascot in the supplied approved concept art, NOT the human children. Warm paper/toothy colored-pencil and wax-crayon shading, clear soft dark-olive outline, round apple-like light-green face/body, pale lime-cream big oval belly, two clear green leaves attached to a central tiny stem, glossy near-black oval eyes, round rosy red cheeks, short green rounded arms and small rounded green feet, no clothes or accessories. Keep consistent pear body proportions (short, wide and round; definitely not a long stem or humanoid), front view with face visible, figures alone. Transparent background only: no lettering, white canvas, paper square, clouds, scenery, colored backdrop, shadows or ground underneath. Isolated character in center, generous 15–20% transparent margin around all extremities, no assets beyond the mascot itself. Square, silhouette simple enough to read at 60 pixels. 

- happy: Happy greeting: both big eyes open, mouth smiling, one friendly little palm waves beside cheek, other arm at the side, standing on two feet. Calm low gesture.
- encourage: Encouragement: two big open determined-kind eyes, tiny smile, one short rounded hand makes a little encouraging fist near the upper body, other arm at side, feet standing, no stars or icons.
- correct: Correct answer celebration: eyes happy upside-down crescents, joyful wide U smile, both little arms lifted up in a V beside cheeks, two feet apart. Nothing else, no star particles.
- comfort: Comfort after a wrong answer: soft sympathetic large eyes and small gentle reassuring smile, two arms open forward in an inviting hug, tipped head, never visibly sad or crying. No other object.
- sleep: Sleep/idle: eyes closed as quiet shallow arcs, small serene smile, seated curled posture with two little rounded feet still visible forward and little arms resting near belly, leaves droop gently but still two. No Z symbols or pillow.

安慰表情補修：Edit the transparent Xiaoya wax crayon sprite. Preserve its exact original pear-green body, two leaves, belly, round red cheeks, size, colors and transparent background. Make this pose CLEARLY a gentle comforting response, not cheering: close its mouth into a small tender closed-mouth smile, soften brows, tilt head slightly, lower BOTH little arms with one softly reaching forward as an offered hand at belly height and the other near the pale belly. Do not raise both hands to cheeks, no tears, no text, no marks, no grounded shadow. Full body stays centered, tiny feet visible. Transparent isolated PNG.

## 驗收數字

以 `web/m3@bfce2d67f` 為同機基準。沒有修改基準的教材、課卡圖示或 CSS 警告位置。

| 檢查 | 基準 | 小芽物件 1 |
|---|---:|---:|
| `npm ci`／`npm run build` | 可建置 | 可建置 |
| Vitest 通過／失敗 | 23／1 | 28／1（小芽新增 5／5） |
| Chromium 158（iPad＋手機）通過／失敗／跳過 | 16／2／18 | 16／2／18 |
| WebKit 27.2（iPad）通過／失敗／跳過 | 11／2／5 | 11／2／5 |
| 首頁入口 JS＋CSS gzip（實測整數 bytes） | 75,282 B | 75,500 B |

瀏覽器表格是全套加隔離複核的案例結果：全套兩邊皆 24 通過、7 失敗、23 跳過。兩邊的原始網址檢查因測試寫死 localhost:4173 而在平行執行的不同本機埠失敗；回原埠兩引擎各 2 項合計重跑通過。另各有一項 WebKit 初次失敗：基準首頁鎖定檢查，在隔離重跑通過；修改後的「第 1 課從頭玩到故事書」是 Playwright trace 檔案遺失，換獨立輸出目錄重跑整課通過。隔離複核後兩邊均 27 通過、4 失敗、23 跳過。剩兩種失敗在兩個 iPad 專案各一項：`k1b-09` 斷網後測試要求進站但基準未有該課檔，以及 index 缺預期課卡 icon。Vitest 也有相同的既有 icon 缺漏；不替教材修改或放寬測試。

- 5 張透明 WebP：10,376 至 15,456 B，皆小於 30,000 B；5 張首幀均 1024×1024，檢查每張外圈 15% 的每個像素都是 `#FF00FF`。
- 最終版另重跑兩種引擎的小測驗及手機四張字卡：3 項通過。手動檢查 iPad 直向 768×1024；愛心用完後下一題答錯也會顯示安慰，不改剩餘愛心或評分。
- 概念圖、站點、教材、課卡圖示、載入器和動畫未改；CapCut 動畫尚未開始。

## 物件 1 驗收補修：放大小芽

只調整角色顯示尺寸與提示留白：iPad 96×96 px、手機 72×72 px；保持 390 px 作答提示與小芽同一排。五張 WebP／CapCut 首幀、教材、評分、載入與課卡均未修改。

- [iPad 1024×768 四個狀態](../pr-assets/art/01/ipad-states.jpg)
- [手機 390×844 四個狀態](../pr-assets/art/01/mobile-states.jpg)
- 原尺寸單張各四張，檔名為 `ipad-{encourage,comfort,correct,happy}.jpg` 與 `mobile-{encourage,comfort,correct,happy}.jpg`。

`XIAOYA_ALL_STATES=1` 開啟截四個畫面；`SCREENSHOT_ENGINE=webkit` 可用 WebKit 複核。Chromium 和 WebKit 在兩種尺寸的四個狀態共通過 16 次量測：文字到提示框邊界及文字到小芽均至少 6 px，沒有字卡重疊或超出畫面。兩引擎均實際答錯、改答正確並做完五題，四顆心結算兩顆星，無對外請求。建置成功；單元維持 28 過、1 個基準已知 icon 失敗。
