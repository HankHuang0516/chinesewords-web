# 認字小路｜概念圖生成紀錄

## k1-01〈拍拍手〉

- 教材：`web/m3@bfce2d67f:public/content/k1-01.json`，場景：拍手遊戲：兩個小朋友面對面玩拍手。讀過 `docs/WEB-PLAN.md` 第 4、5、7、10 節。
- 工具：OpenAI ImageGen（ChatGPT）。封面使用 `art/concept-ref:docs/concept/reference/ref-B-map.jpg` 和 `ref-B-quiz.jpg` 作風格參考；其餘圖以封面作人物參考（第 2 頁重畫時另用第 4 頁當背面姿勢參考，其他以 B 地圖當場景參考）。未使用 A 版或外部圖庫。
- 裁切、比例、JPEG 輸出與總覽：ImageMagick。總覽外部標籤用本機 Noto Sans CJK；未放入字體檔。單張素材不包含文字；總覽標籤不是遊戲素材。
- 視覺自檢：首圖固定小芽的 2 片葉子、圓身與紅臉頰，以及兩位小朋友的服裝與髮型。兩種地圖中央空白給程式畫路線與站點。第 2、4 頁用背面視角，避免觀者左右與角色左右相反。第 2 頁的初稿先後手勢不夠清楚，重畫後才收錄。
- 本批只交概念素材，未加入 `public/art` 或套到 App。未跑應用程式的回歸測試；第二段才驗證成品輸出容量、佈局與完整學習流程。總指揮確認 k1-01 後再生成其餘 13 課。

![拍拍手概念總覽](k1-01/contact-sheet.jpg)

### 共用指令

> Original Taiwanese children's picture book illustration for early readers age 6–7. Use supplied B reference illustrations for wax crayon and colored pencil marks, soft colored outlines and visible warm ivory paper grain, sky blue, grass green and sunny yellow. Never copy the reference composition, never render its tablet frame, UI, stepping disks, lettering or any text, number, alphabet, zhuyin, sign or signature. Brand-new coherent cast: girl with dark chestnut bob, sky-blue bow on her left, butter-yellow short-sleeve shirt, blue denim overalls, white sneakers; boy with dark short tousled hair, coral-orange shirt, earth-brown shorts and navy sneakers; only these two children. Tiny Xiaoya (小芽) mascot: round pear-green sprout body, pale lime belly, exactly two darker leaves on one short stalk, glossy black eyes, round rosy cheeks, tiny rounded feet, no clothing. Setting is one Taiwanese schoolyard meadow, rolling grassy hill, soft blue sky, warm cream wispy clouds, a few white daisies, round shade tree and pale ochre path. Gentle drawing, handmade color texture visible, focal area never muddy.

### 封面｜1024×1024

[cover.jpg](k1-01/cover.jpg)

> Square 1:1 lesson card illustration, no border. Center the two children facing one another on the grass and playing a simple hand-clap game, each extending just one hand for a friendly high five, other hand stays clearly near each child's own torso. Joyful faces; the tiny sprout watches from the foreground near their shoes. Full figures with a comfortable safe margin, the canopy and sky frame the action. Warm gentle yellow sunlight, a few long crayon strokes on the grass. Hands touching only palm to palm, anatomically coherent and drawn with natural 5 fingers each.

### 地圖・平板橫向｜1024×768

[map-ipad.jpg](k1-01/map-ipad.jpg)

> Match the existing original cast in the supplied COVER image exactly; do not inherit typography, shapes of UI or layout. Landscape precisely 4:3, edge-to-edge unlabeled environmental background for a learning map. Pull camera far back. Children very small, playing a recognizable hand-clap game at the outer upper-right edge under the tree, never obstructing central terrain. Meadow and low hills. Leave the whole central 65% and lower-left softly colored, open, mostly flat pale grass for later route overlays. A few daisies ONLY at margins. No pre-drawn routes, no game buttons, no spots or discs, no icons or overlays, no devices. Cover is the reference for character continuity, not composition.

### 地圖・手機直向｜450×975（9:19.5）

[map-phone.jpg](k1-01/map-phone.jpg)

> Match the existing original cast in the supplied COVER image exactly; do not inherit typography, shapes of UI or layout. Extremely tall narrow portrait (9:19.5 target, preserve central 70% width for crop), edge-to-edge environmental background for a mobile game map. Same meadow as reference cover; lots of uninterrupted pale green quiet open central vertical corridor for later route and UI. Only a sliver of sky and small creamy clouds near the very top. The same pair of children, tiny, play a hand-clap game in the lower-right corner, below the usable central corridor. Frame with sparse daisies and partial round canopy hugging edges. No pre-drawn route, stations, disks, numbers, buttons, borders or devices.

### 故事 1｜拍拍手。｜1024×768

[story-01.jpg](k1-01/story-01.jpg)

> Match the existing original cast in the supplied COVER image exactly; do not inherit typography, shapes of UI or layout. Landscape 4:3. Story page 1, illustrating a child clapping her own hands. Waist-up medium view of the same blue-bow yellow-shirt girl on left-of-center, smiling as she gently claps her own two hands together in front of her chest, palms face inward and meet clearly, elbows visible and body natural. Same sprout near lower left looking up at her. Quiet almost-blank green meadow backdrop and distant soft blue. One clear teaching action. Do not introduce boy on this page.

### 故事 2｜左手拍一下，右手拍一下。｜1024×768

[story-02.jpg](k1-01/story-02.jpg)

> Match the cast of the supplied cover. Story page 2, landscape 4:3. This is a visually precise sequence of two illustrated moments, with two separate evenly spaced vignettes, left moment and right moment, side-by-side, separated by a wide strip of cream paper. Each moment has the same two characters seen from waist up, the girl shown from THE BACK, shoulders square to viewer, head facing away, same bow, yellow shirt and blue overalls. LEFT MOMENT: place the boy to the GIRL'S VIEWER-LEFT, not right. Girl reaches her viewer-left hand to viewer-left, touches boy's raised palm; her viewer-right arm stays down. They occupy the left half, with the boy drawn at far left and the girl to his right. RIGHT MOMENT: place the boy to the GIRL'S VIEWER-RIGHT, not left. Girl reaches her viewer-right hand toward viewer-right, touches his palm; her viewer-left arm stays down. They occupy the right half, with the girl on his left and the boy at far right. Composition across the page is BOY, GIRL (BACK), whitespace, GIRL (BACK), BOY. This opposite placement is essential; a pair of identical poses is wrong. Back-view girls so left/right are unmistakable. Leafy grass and pale blue accents over creamy paper with colored-pencil textures, one tiny sprout low in center, small short golden marks near each palm touch at most. No writing, numbers, arrows, graphic frames or label.

### 故事 3｜你拍拍手，他也拍拍手。｜1024×768

[story-03.jpg](k1-01/story-03.jpg)

> Match the existing original cast in the supplied COVER image exactly; do not inherit typography, shapes of UI or layout. Landscape 4:3. Story page 3, one child claps and another follows. Both original children in the frame, blue-bow girl on left looking across and clapping HER OWN two hands together at chest height, orange-shirt boy on right smiles back and copies, clapping HIS OWN two hands in front of his chest. There is a clear gap between the two children; not a high-five and their hands never touch each other. Give equal prominence to both silhouettes in the same meadow. Tiny sprout watches independently at lower right.

### 故事 4｜左手上，右手下。｜1024×768

[story-04.jpg](k1-01/story-04.jpg)

> Match the existing original cast in the supplied COVER image exactly; do not inherit typography, shapes of UI or layout. Landscape 4:3. Story page 4 teaches LEFT HAND UP, RIGHT HAND DOWN with a single clear back-view silhouette of the original yellow-shirt, blue-denim-overall girl, back to the camera so her anatomical left is viewer-left. Her left arm is visibly raised toward the TOP LEFT, palm open. Her right arm hangs visibly LOWER toward the BOTTOM RIGHT at her outer thigh, open relaxed hand. Blue hair bow visible on the same side, no looking back or turning torso. Full body, two unobstructed arms, no extra limbs. Minimal uncluttered pale meadow with softly colored sky. That asymmetry is the whole point; no boy, only distant sprout at far right if needed.

### 故事 5｜拍一拍，拍拍手！｜1024×768

[story-05.jpg](k1-01/story-05.jpg)

> Match the existing original cast in the supplied COVER image exactly; do not inherit typography, shapes of UI or layout. Landscape 4:3. Final story page is a joyful repeat of the hand-clap game. Show the same girl and boy in the same meadow, each clapping their own two palms together in rhythm near chest height as they grin at each other. Stage from a broader angle than page three: full bodies, a slightly curving meadow horizon, kneehigh smiling sprout between their feet, a few subtle hand-drawn golden spark accents high in the sky. Keep the kids' own clapping hands separate from each other; no kissing, no overlapping hands between children. End-of-story feeling without graphics or words.

## k1-01 修訂與跨課角色設定

第 2 頁改成同一片連續草地：天空、地平線和草地筆觸跨過原先的空白縫，保留兩次互拍的時間順序與背面視角。

> Original Taiwanese children's picture book illustration for early readers age 6–7. Use supplied B reference illustrations for wax crayon and colored pencil marks, soft colored outlines and visible warm ivory paper grain, sky blue, grass green and sunny yellow. Never copy the reference composition, never render its tablet frame, UI, stepping disks, lettering or any text, number, alphabet, zhuyin, sign or signature. Brand-new coherent cast: girl with dark chestnut bob, sky-blue bow on her left, butter-yellow short-sleeve shirt, blue denim overalls, white sneakers; boy with dark short tousled hair, coral-orange shirt, earth-brown shorts and navy sneakers; only these two children. Tiny Xiaoya (小芽) mascot: round pear-green sprout body, pale lime belly, exactly two darker leaves on one short stalk, glossy black eyes, round rosy cheeks, tiny rounded feet, no clothing. Setting is one Taiwanese schoolyard meadow, rolling grassy hill, soft blue sky, warm cream wispy clouds, a few white daisies, round shade tree and pale ochre path. Gentle drawing, handmade color texture visible, focal area never muddy. Edit the FIRST supplied image, preserving the EXACT anatomy and action: girl seen from behind twice, on the left claps with HER LEFT hand with boy to her left, on the right claps with HER RIGHT hand with boy to her right. Preserve faces, cast, mirrored hand choice, and the order. Make this one continuous meadow which flows underneath both sequential moments. Remove the pale blank vertical strip entirely. Paint blue sky and thin cream clouds, grassy horizon and crayon grass continuously right across the middle, including immediately above the sprout and between the two girl's silhouettes. Keep no panels, no line down the center, no bright cream stripe. Xiaoya is near middle at bottom. 4:3 artwork, no typography. Second image is the continuity reference.

[家人角色設定](cast.jpg)，由左至右：奶奶、媽媽、爸爸、藍蝴蝶結女孩、橘衣男孩、妹妹、弟弟、小芽。這張是後續各課的造型基準。

> Original Taiwanese crayon picture-book cast model sheet, wide landscape, plain seamless warm ivory sketch paper. EXACT same girl, boy and small Xiaoya as provided anchor, distinct soft wax-pencil grain, friendly colored outlines; not copyrighted existing characters. Six human figures in a single evenly spaced lineup, clear non-overlapping full body silhouettes all on one baseline; each distinct. Left to right: (1) short silver-haired GRANDMOTHER in lavender vest, pale rose skirt and round plum glasses; (2) MOTHER with shoulder-length dark hair, soft yellow earrings, apricot knit cardigan, teal skirt; (3) FATHER with short dark hair, rectangular brown glasses, muted sky-blue overshirt and dark indigo trousers; (4) ORIGINAL GIRL from reference with chestnut bob, single blue bow, yellow tee, denim short overalls and white sneakers; (5) ORIGINAL BOY from reference tousled dark hair, coral orange tee, warm brown shorts, navy sneakers; (6) TWO distinct petite younger siblings next to one another as a seventh human total: small little SISTER with twin mini pigtails clipped with pink circles, raspberry pinafore over cream shirt and yellow shoes; toddler BROTHER with short dark hair featuring one curl, mint-green short romper and cream shoes. At extreme far right put tiny mascot Xiaoya, round pear-green creature, exactly two dark green leaves, light belly, round pink cheeks, glossy black eyes, little feet. Exactly seven humans plus one mascot, no other figures. Keep visible edges and attractive paper texture. No labels, typography, letters, zhuyin, numbers, logos, frames, decorative stars, icons or captions.
