# 3D 黏土風：優先補齊的介面素材

給 Muse 的交付規格。以下是經現有檔案和目標圖對照後，尚需拆層的介面元素；不是請再生教材。來源均為 art/v1 的 docs/target，人物以 cast/characters.jpg 為準。尺寸是原稿（寬 × 高），全部單張交透明 WebP 或 PNG，無文字、無背景、邊緣不可沾底色。交付前端的靜態圖再依用途壓縮，不用先把圖示與按鈕合在一起。這些素材已交由 Muse-7 製作，由總指揮驗收後併入。

| 交付路徑（相對 repo） | 原稿尺寸 | 去背 | 圖像需求 | 對應目標（同目錄亦有 mobile.jpg） |
| --- | --- | --- | --- | --- |
| public/art/ui/stage-skins/parent-panel-frame.webp | 768×768 | 要 | 家長頁整塊圓角黏土面板，中央留白給實際學習記錄，可垂直延展，無字、無角色 | parent/panel/ipad.jpg |
| public/art/ui/stage-skins/parent-character-left.webp | 384×640 | 要 | 左側家長角色，臉朝面板，完整人物不含面板／小芽 | parent/panel/ipad.jpg |
| public/art/ui/stage-skins/parent-character-right.webp | 384×640 | 要 | 右側家長角色，臉朝面板，完整人物不含面板／小芽 | parent/panel/ipad.jpg |
| public/art/ui/stage-skins/parent-hold-button.webp | 512×320 | 要 | 長按入口的大按鈕，無字，中央留給原有入口文字和進度 | parent/hold/ipad.jpg |
| public/art/ui/stage-skins/settings-panel.webp | 720×672 | 要 | 設定大型圓角黏土面板，中央平坦無紋；不畫假開關和文字 | settings/ipad.jpg |
| public/art/ui/stage-skins/settings-toggle-on.webp | 240×112 | 要 | 亮色圓角開關皮膚、圓鈕在右；不加勾或文字 | settings/ipad.jpg |
| public/art/ui/stage-skins/settings-toggle-off.webp | 240×112 | 要 | 同一開關的中性底色、圓鈕在左；不加叉或文字 | settings/ipad.jpg |
| public/art/ui/stage-skins/settings-slider-track.webp | 320×64 | 要 | 語速刻度用的黏土長軌，水平且可延展，無文字 | settings/ipad.jpg |
| public/art/ui/stage-skins/settings-slider-knob.webp | 96×96 | 要 | 同一滑軌的圓形黏土拉鈕，居中，單獨一張 | settings/ipad.jpg |

設定畫面目前有語速、注音、朗讀等真實控制。目標圖上的音量等裝飾以既有功能替換，不新增假控制或改流程。已核准的純背景和能乾淨裁下來的圖示沿用，不重畫；k1b-07～12 教材由原分工另補。

## 補充

已對照 Muse-1 的四張 UI 候選。新版地圖角色五官較接近角色表，但素材帶草地和天空，無法直接疊在路線上；現有目標裁切先不替換。若要換，請優先交這兩層：

| 路徑 | 尺寸 | 去背 | 內容 | 對應目標 |
| --- | --- | --- | --- | --- |
| public/art/ui/stage-skins/map-kids.webp | 640×480 | 要 | 藍蝴蝶結女孩和橘衣男孩全身互拍、同框；不帶天空草地 | map/k1-01/ipad.jpg |
| public/art/ui/stage-skins/map-mascot.webp | 384×384 | 要 | 亮黃綠色小芽球狀身體、兩片葉子、兩顆小黑眼和粉紅腮紅，全身輪廓完整 | map/k1-01/ipad.jpg |

總指揮另外加派：

| 路徑 | 尺寸 | 去背 | 內容 | 對應目標 |
| --- | --- | --- | --- | --- |
| public/art/ui/stage-skins/parent-hold-disc.webp | 512×512 | 要 | 橘色黏土長按鈕正圓版，留白，不畫青色進度環 | parent/hold/ipad.jpg |
| public/art/ui/stage-skins/settings-girl.webp | 384×640 | 要 | 角色表女孩全身，右手朝面板介紹，左手叉腰，需保留白鞋 | settings/ipad.jpg |
