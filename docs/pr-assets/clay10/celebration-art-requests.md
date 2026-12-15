# 慶祝畫面：待補的原創黏土素材

目前已從定稿圖使用彩帶拱門背景和獎盃，先用現有的小芽與家庭人物。可操作、可播放，但尚未達到逐元素 90% 目標。以下給 muse-7；不要寫字、不要把可變的星星或愛心烙進背景，四周留約 8% 安全空間。

| 路徑 | 建議尺寸 | 去背 | 畫什麼／對應目標圖 |
|---|---|---|---|
| `public/art/ui/stage-skins/quiz-podium.webp` | 640×280 | 是 | 奶油色雙層黏土領獎台、紅色中帶；不含星星、心或字。 `docs/target/result/mobile.jpg` 中央。 |
| `public/art/ui/stage-skins/quiz-cheer-board.webp` | 640×320 | 是 | 大綠色慶祝板與黏土亮點，中央留空放由程式顯示的稱讚。 `docs/target/quiz/correct/{ipad,mobile}.jpg`，依核准的答對圖。|
| `public/art/ui/stage-skins/cheering-pair.webp` | 680×450 | 是 | 橘衣男孩、藍蝴蝶結女孩開心舉手，大頭黑點眼，以角色表為準。供答對和 `docs/target/complete/ipad.jpg`。 |
| `public/art/ui/stage-skins/sprout-cheer.webp` | 320×320 | 是 | 亮黃綠色小芽跳起，配一圈小光芒，不要陰影背景。 `docs/target/result/mobile.jpg`。 |
| `public/art/ui/stage-skins/sprout-comfort.webp` | 320×320 | 是 | 小芽張開雙手微笑鼓勵，不畫眼淚，亮黃綠色、臉頰粉紅。與零顆心面板和答錯同用。 |
| `public/art/ui/stage-skins/sprout-pencil.webp`、`sprout-story.webp` | 各 320×320 | 是 | 小芽拿鉛筆、在籃子裡抱小書，分別對應 `docs/target/stroke/mobile.jpg` 和 `docs/target/story/mobile.jpg`。 |
| `public/art/ui/stage-skins/parent-hold-family.webp` | 640×340 | 是 | 根據角色表把爸爸媽媽和小芽放成一組，對應家長長按入口的插圖；保留現有按鈕和進度圈，不要畫進圖。 |

## 清單內的介面圖缺口

依目前 GitHub 樹對照 docs/art/manifest.json，尚未有三個清單路徑，檔案上限各 20 KB：
- ui/eye.webp：看筆順，以總指揮審核的黑點眼版本為準。
- ui/link.webp：站內說明的外連。
- ui/info.webp：資訊提示。

透明 WebP，沿用小圖標的 256×256 與 8% 留白。既有 19 課地圖背景不必再生。
