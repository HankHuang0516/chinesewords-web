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

## 後續課程共用指令

> Create one separate original picture-book illustration for Taiwanese six-year-old beginning readers. Tactile wax crayon and colored pencil marks, soft outlines, warm ivory paper, sky blue and grass green accents, yellow where stars appear. Match the established cast from provided cover precisely, do not copy the pose or outdoor setting of that reference. Two children when called for: sky-blue bow, chestnut bob, yellow shirt and denim short overalls girl; tousled dark hair, coral shirt, brown shorts and navy sneakers boy. Keep Xiaoya small, same pear-green round sprout with light belly, two leaves, pink cheeks and glossy black eyes; this is not a frog. No written text, letters, digits, labels, signs, numbers, zhuyin, UI, frame or signature anywhere. A real setting with a clear teaching action; do not insert a generic background.

## k1-00〈國字真簡單〉

- 教材：`web/m3@bfce2d67f:public/content/k1-00.json`。場景：數一數：數水果、小鳥、手指。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1-00/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1-00/cover.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Square 1:1 square lesson cover with a strong small-size silhouette. Both children counting three real mandarins arranged separately on a low table with Xiaoya beside a wooden fruit bowl. Confident touching/pointing, no counting text.

### 平板地圖

[map-ipad.jpg](k1-00/map-ipad.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Landscape 4:3 background only. quiet pale honey floor in the middle, book nook and baskets of counting beads and fruit against outer edges, two children counting fruit in far corner. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1-00/map-phone.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. quiet pale honey floor in the middle, book nook and baskets of counting beads and fruit against outer edges, two children counting fruit in far corner. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜一、二、三，數一數。

[story-01.jpg](k1-00/story-01.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 一、二、三，數一數。 Both children point to three clearly separated whole mandarins on a clean table, only three large countable objects in the center; no number symbols.

### 故事 2｜三隻小鳥，四條魚。

[story-02.jpg](k1-00/story-02.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 三隻小鳥，四條魚。 Show exactly 3 small birds perched on one twig in upper left and exactly 4 small fish swimming in a broad classroom aquarium below right; distinct nonoverlapping silhouettes, no other bird or fish silhouettes. Girl softly points. Keep visual counting groups separated.

### 故事 3｜五根手指，六朵花。

[story-03.jpg](k1-00/story-03.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 五根手指，六朵花。 Foreground: one child showing a single open palm with exactly five fingers, no second hand visible. In a vase to its side, exactly six individual brightly colored large flower heads, no flower pattern elsewhere.

### 故事 4｜七顆星星，八隻腳。

[story-04.jpg](k1-00/story-04.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 七顆星星，八隻腳。 Exactly seven distinct stars in a single area in night blue window. Girl showing a friendly small octopus craft with exactly eight separate short legs, visibly countable in fan arranged below the round body, no added legs or other stars.

> 精確計數補修：Make a narrowly targeted correction to the supplied exact crayon illustration. Keep all scenery, exact seven stars, character expressions and style. ONLY change the pink octopus craft that the girl holds. It currently has seven legs: correct it to EXACTLY EIGHT, as an explicitly countable mathematical illustration for young children. Draw four clearly separated short rounded legs fanning down-left and four clearly separated short rounded legs fanning down-right, with a tiny central gap and NO leg on the vertical centerline. All eight legs are distinct, similar width, have a white paper gap between them, attach to one circular pink head, are completely visible and not cropped. Count them: four on each side, eight total. No text, no symbols, no captions. Landscape 4:3.

### 故事 5｜九顆球，十根手指，數到十！

[story-05.jpg](k1-00/story-05.jpg)

> Set in: indoor counting corner of a Taiwanese first-grade classroom, light sky blue walls, mint storage shelves, warm birch floor, simple blocks and a broad low table, big windows and soft sunlight. No markings on walls or toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 九顆球，十根手指，數到十！ Exactly nine colored balls in a clear three-by-three array on table. Boy shows both palms, five normal fingers on each hand, separated and all visible; visually separate this gesture from balls. No other balls.


## k1-03〈秋千〉

- 教材：`web/m3@bfce2d67f:public/content/k1-03.json`。場景：公園盪秋千：越盪越高，好像看到山和海。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1-03/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1-03/cover.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Square 1:1 square lesson cover with a strong small-size silhouette. Girl sits safely on a wooden swing and boy waits smiling next to the frame, Xiaoya on lower foreground. At distant edge on one side, soft hill shape, no writing.

### 平板地圖

[map-ipad.jpg](k1-03/map-ipad.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Landscape 4:3 background only. swing set sits at edge, large pale grassy play area in middle. Park hedges and trees at the margins; kids by the swing are small and out of central overlay area. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1-03/map-phone.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. swing set sits at edge, large pale grassy play area in middle. Park hedges and trees at the margins; kids by the swing are small and out of central overlay area. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜這是誰的秋千？

[story-01.jpg](k1-03/story-01.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 這是誰的秋千？ Boy and girl stand in front of an empty wooden swing, girl gestures toward the seat inquisitively. Extra equipment not needed.

### 故事 2｜我和你玩秋千。

[story-02.jpg](k1-03/story-02.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我和你玩秋千。 Girl gently swings forward holding ropes; boy smiles safely clear of the swing, one arm raised in encouragement.

### 故事 3｜秋千好高啊！

[story-03.jpg](k1-03/story-03.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 秋千好高啊！ Girl swings visibly higher (still both hands holding ropes), feet lift high, picture framed slightly below so the swing rise is clear, no dangerous stunts.

### 故事 4｜我到山上了。大海好大啊！

[story-04.jpg](k1-03/story-04.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我到山上了。大海好大啊！ Show the swing at gentle foreground as child imagines a broad mountain ridge and a wide blue sea behind it, with airy boundary like a crayon daydream, not literal high fall. Both mountains and ocean are unmistakable.

### 故事 5｜我們是好朋友，我們一起玩。

[story-05.jpg](k1-03/story-05.jpg)

> Set in: neighborhood park with a simple safe wooden swing, chalk-blue sky, hill-sized distant mountains and a sea-blue coastline as imagined in relevant pages only, warm ivory crayon grain. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我們是好朋友，我們一起玩。 Two friends now sit together on a grass-bank adjacent to swing, smiling at each other and planning next play, Xiaoya between.


## k1-04〈大個子，小個子〉

- 教材：`web/m3@bfce2d67f:public/content/k1-04.json`。場景：下課時間：大個子和小個子一起去池塘找青蛙。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1-04/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1-04/cover.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Square 1:1 square lesson cover with a strong small-size silhouette. Same slightly taller orange-shirt boy and shorter blue-bow girl crouch near pond looking for frogs, leave clear friendly silhouette; Xiaoya peeks over a smooth rock.

### 平板地圖

[map-ipad.jpg](k1-04/map-ipad.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Landscape 4:3 background only. soft desaturated bank and pale grass for all center overlay, pond water and a few lilypads cropped into outer corner only, kids safely on the bank near the edge. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1-04/map-phone.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. soft desaturated bank and pale grass for all center overlay, pond water and a few lilypads cropped into outer corner only, kids safely on the bank near the edge. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜他是大個子，我是小個子。

[story-01.jpg](k1-04/story-01.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 他是大個子，我是小個子。 Use a full-height comparison on the same level ground: orange shirt boy is visibly a little taller, girl with blue bow is slightly shorter; preserve natural child proportions, both confident.

### 故事 2｜下課了！我們兩個人一起玩。

[story-02.jpg](k1-04/story-02.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 下課了！我們兩個人一起玩。 School recess outdoors: the two children run side-by-side from cream school building toward garden gate near pond, stays on walkway, Xiaoya nearby.

### 故事 3｜大個子拉小個子。我們一起找。

[story-03.jpg](k1-04/story-03.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 大個子拉小個子。我們一起找。 Older-looking taller boy holds smaller girl's hand, gently leads her along safe path to the pond, both look among the reeds as if searching.

### 故事 4｜你看！我看到兩隻青蛙。

[story-04.jpg](k1-04/story-04.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 你看！我看到兩隻青蛙。 Show EXACTLY two clearly visible green frogs in water near two lily pads. Children are on dry bank, girl points toward them; Xiaoya kept on shore so not confused with frog.

### 故事 5｜小心！下課了，好開心！

[story-05.jpg](k1-04/story-05.jpg)

> Set in: small pond beside a Taiwan school playground at recess, round gray rocks, reeds, broad shallow blue water, cream school building only in far distance, sky and grass in fresh green. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 小心！下課了，好開心！ Children take a small careful step back from the wet pond edge together and smile, enjoying recess; avoid peril. The pair of frogs are downstream background and tiny.


### 局部補修（比一比）

> Precisely edit the supplied crayon book illustration. Preserve all characters exactly, the actions, door, colors and composition. The red diamond-shaped decoration on the wall beside the door has ornamental marks that look like handwriting. Remove the red decoration completely and replace it with matching plain wall painted in the same palette and paper texture. Remove any other marks resembling letters, numbers or writing from the art. Do not change anything else. 4:3.

## k1-02〈這是誰的〉

- 教材：`web/m3@bfce2d67f:public/content/k1-02.json`。場景：玩具大集合：地上好多玩具，大家問「這是誰的？」。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1-02/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1-02/cover.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Square 1:1 square lesson cover with a strong small-size silhouette. Children sit on rug surrounded by a few carefully spaced toys: boy reaches toward a green train as girl picks up a striped ball with a curious expression. Xiaoya peeks beside toy basket.

### 平板地圖

[map-ipad.jpg](k1-02/map-ipad.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 background only. wide pale sky-blue play mat with sparse texture filling center; shelves, scattered simple toys and children playing near far outer edge. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1-02/map-phone.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. wide pale sky-blue play mat with sparse texture filling center; shelves, scattered simple toys and children playing near far outer edge. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜好多啊！這是誰的？

[story-01.jpg](k1-02/story-01.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 好多啊！這是誰的？ Girl opens a basket of toys and holds a bright red toy car out; boy looks over curiously. Colorful but keep each toy readable.

### 故事 2｜這是你的。

[story-02.jpg](k1-02/story-02.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 這是你的。 Girl hands the red toy car to the happy boy, open palms clearly indicate transfer. Their toys stay in the same playroom.

### 故事 3｜這是我的。

[story-03.jpg](k1-02/story-03.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 這是我的。 Boy hugs his own red toy car close to chest with two hands, girl watches as Xiaoya sits nearby. The car is clearly with him now.

### 故事 4｜我分你一個。

[story-04.jpg](k1-02/story-04.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我分你一個。 Boy shares one bright yellow building block with open-handed girl. Her original toy stays on the rug; show give-and-receive gesture clearly.

### 故事 5｜你好！好啊！

[story-05.jpg](k1-02/story-05.jpg)

> Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 你好！好啊！ Beside the toys, the two children face each other with relaxed friendly waves and smiles. The red car and one shared yellow block are on the rug, Xiaoya waves too.


## k1-05〈比一比〉

- 教材：`web/m3@bfce2d67f:public/content/k1-05.json`。場景：找不同：門裡門外、早上晚上，兩張圖比一比。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1-05/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1-05/cover.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Square 1:1 square lesson cover with a strong small-size silhouette. Girl and boy each peer from one side of a single open doorway, one bright terrace, one cozy interior. Xiaoya near threshold.

### 平板地圖

[map-ipad.jpg](k1-05/map-ipad.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Landscape 4:3 background only. threshold and door on outer left edge, potted plants and windows at borders, broad warm cream tiled open space in center. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1-05/map-phone.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. threshold and door on outer left edge, potted plants and windows at borders, broad warm cream tiled open space in center. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜我們比一比。

[story-01.jpg](k1-05/story-01.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我們比一比。 In their entryway, two children compare a short blue mug and a taller yellow mug side-by-side at eye level. No other mugs.

### 故事 2｜門裡有什麼？門外有什麼？

[story-02.jpg](k1-05/story-02.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 門裡有什麼？門外有什麼？ Wide view of one open door showing left interior with slippers and umbrella, right exterior terrace with plant and sky; the children turn heads to each side.

### 故事 3｜有什麼不同？我看了又看。

[story-03.jpg](k1-05/story-03.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 有什麼不同？我看了又看。 Girl takes a closer look around the open doorway; show her examining indoor slippers and contrasting outdoor potted flowers.

### 故事 4｜早上好！晚上好！

[story-04.jpg](k1-05/story-04.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 早上好！晚上好！ Two distinct moments same scene, left daylight with sun and brighter blue sky, right nighttime blue and moon with a softly lit door, no text.

### 故事 5｜我是青蛙王子。又是你！

[story-05.jpg](k1-05/story-05.jpg)

> Set in: cozy Taiwanese home entryway with mustard-wood open front door, sky-blue wall and leafy tiled stoop; color scheme warm sunrise vs soft indigo at night suited to comparing. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我是青蛙王子。又是你！ Orange-shirt boy playfully holds plain green paper frog crown (two round frog eyes, no writing), blue-bow girl recognizes him and smiles. Both at doorway.


## k1b-01〈看〉

- 教材：`content/k1b@0b975e009:public/content/k1b-01.json`。場景：靜靜看天空：白雲、水裡的青蛙、草裡的小蟲、天上的小鳥。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-01/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1b-01/cover.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Square 1:1 square lesson cover with a strong small-size silhouette. Blue-bow girl quietly looking up at sky; one small bird above and one frog near water edge. Xiaoya sits next to her.

### 平板地圖

[map-ipad.jpg](k1b-01/map-ipad.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Landscape 4:3 background only. calm misty pale blue transitioning to pale pond-bank grass, water and reeds at edges, small girl looking up near edge. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-01/map-phone.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. calm misty pale blue transitioning to pale pond-bank grass, water and reeds at edges, small girl looking up near edge. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜我靜靜的看天空。

[story-01.jpg](k1b-01/story-01.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我靜靜的看天空。 Girl in medium profile stands very still and looks up to spacious sky, small shoulders relaxed.

### 故事 2｜天上有白雲。

[story-02.jpg](k1b-01/story-02.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 天上有白雲。 Almost all frame is quiet cyan sky with a few soft white clouds of varied shapes, girl's tiny bow visible at bottom, do not add birds.

### 故事 3｜水裡有青蛙，草裡有小蟲。

[story-03.jpg](k1b-01/story-03.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 水裡有青蛙，草裡有小蟲。 One friendly clearly drawn green frog in water by a lilypad and distinct tiny ladybug and beetle in grass on bank, with water vs grass separation. Mascot not visually mistaken for another frog.

### 故事 4｜小鳥在天上。

[story-04.jpg](k1b-01/story-04.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 小鳥在天上。 One distinct little bird with spread wings in the open sky, girl glimpsed looking up near lower edge, no other flying objects.

### 故事 5｜看完了，再見！

[story-05.jpg](k1b-01/story-05.jpg)

> Set in: quiet pond walk under big sky, subtle cloud reflections, reeds teal and moss, far hills, the viewer close to water, calm muted cyan with warm straw accents. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 看完了，再見！ Girl gives a quiet farewell wave toward the pond birds with Xiaoya beside her at the path exit.


### 局部補修（這是誰的、花園裡有什麼、鞋）

> Create one separate original picture-book illustration for Taiwanese six-year-old beginning readers. Tactile wax crayon and colored pencil marks, soft outlines, warm ivory paper, sky blue and grass green accents, yellow where stars appear. Match the established cast from provided cover precisely, do not copy the pose or outdoor setting of that reference. Two children when called for: sky-blue bow, chestnut bob, yellow shirt and denim short overalls girl; tousled dark hair, coral shirt, brown shorts and navy sneakers boy. Keep Xiaoya small, same pear-green round sprout with light belly, two leaves, pink cheeks and glossy black eyes; this is not a frog. No written text, letters, digits, labels, signs, numbers, zhuyin, UI, frame or signature anywhere. A real setting with a clear teaching action; do not insert a generic background. Set in: home playroom on Taiwan, sea-blue rug and soft yellow walls, low wood shelves, mint window curtains, plain wooden blocks, toy train and ball, warm afternoon, no writing on any toys. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 你好！好啊！ Beside the toys, the two children face each other with relaxed friendly waves and smiles. The red car and one shared yellow block are on the rug, Xiaoya waves too. In the last page there is clearly a friendly greeting, not a high five. One open wave per child, eye contact. Keep the same toy-room view as first reference; use second image only for original cast.

> Revise this original wax-crayon garden background, retaining the flowers, warm cream gravel, garden gate, blue sky and cast design. Move the entire group (boy, girl, green sprout mascot and terracotta pot) away from the middle: make them only about one quarter their current apparent size, and move the group all the way to the upper-right foreground edge, tucked just in front of the border by the gate, no closer to the center than 80% image width. Fill their former location with continuous quiet plain pale gravel from the surrounding surface, no rocks in middle. Leave a very generous continuous open middle seventy percent in both directions for interface nodes. No stepping stones, route, graphics or text. Landscape 4:3.

> Create a RECOMPOSED environmental background, matching the provided crayon illustration's exact things and colors but with the entire middle clear. Landscape 4:3. No group of people in the middle or foreground: show only the same blue-shirt dad and orange-shirt boy, VERY small in the far upper corner at the low shoe shelf, no other people at all. More than two thirds of the image is the plain pale softly textured continuous tile floor of their home, low detail. Put shoes and sofa right on the far perimeter; warm lavender window. Keep visual rest for an overlay of station buttons. No dots, paths, icons, words or captions. Original crayon picture book, gentle warm paper texture.

> Create a RECOMPOSED environmental background, matching the provided crayon illustration's exact things and colors but with the entire middle clear. Portrait very tall 9:19.5. No group of people in the middle or foreground: show only the same blue-shirt dad and orange-shirt boy, VERY small in the far upper corner at the low shoe shelf, no other people at all. More than two thirds of the image is the plain pale softly textured continuous tile floor of their home, low detail. Put shoes and sofa right on the far perimeter; warm lavender window. Keep visual rest for an overlay of station buttons. No dots, paths, icons, words or captions. Original crayon picture book, gentle warm paper texture.

## k1b-02〈花園裡有什麼〉

- 教材：`content/k1b@0b975e009:public/content/k1b-02.json`。場景：花園裡：聽小鳥唱歌、看新芽、聞花香。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-02/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1b-02/cover.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Square 1:1 square lesson cover with a strong small-size silhouette. Blue-bow girl bends to smell a daisy, orange-shirt boy sees a songbird in a branch. Xiaoya unobtrusive at lower edge, not a real new shoot.

### 平板地圖

[map-ipad.jpg](k1b-02/map-ipad.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Landscape 4:3 background only. soft pale gravel clearing for all stations in the middle, abundant flowers, tall pots and branches only at perimeter, clear mobile corridor. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-02/map-phone.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. soft pale gravel clearing for all stations in the middle, abundant flowers, tall pots and branches only at perimeter, clear mobile corridor. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜花園裡有好多花。

[story-01.jpg](k1b-02/story-01.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 花園裡有好多花。 Wide garden filled with many recognizable simple flowers, children entering gate.

### 故事 2｜我聽小鳥唱著歌。

[story-02.jpg](k1b-02/story-02.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我聽小鳥唱著歌。 Girl holds a hand near her ear and looks toward one bird with open beak perched at eye level, no musical symbols.

### 故事 3｜新芽出來了，小小的。

[story-03.jpg](k1b-02/story-03.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 新芽出來了，小小的。 Close-up one real tiny rooted sprout breaking soil in a terracotta pot, girl's face partly visible nearby; if mascot included, place tiny at far side and clearly a character with eyes, not the planted sprout.

### 故事 4｜我聞一聞，花好香啊！

[story-04.jpg](k1b-02/story-04.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我聞一聞，花好香啊！ Girl gently leans toward and smells a yellow flower without picking it, eyes closed, soft breeze.

### 故事 5｜我們一起去花園！

[story-05.jpg](k1b-02/story-05.jpg)

> Set in: lush flower garden with curved narrow edging, terracotta pots and muted rose, yellow, blue flowers, a wood garden gate with no labels, morning sky and textured foliage. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我們一起去花園！ Both children step through the low garden gate together excitedly, Xiaoya just inside the gate.


## k1b-03〈媽媽的音樂會〉

- 教材：`content/k1b@0b975e009:public/content/k1b-03.json`。場景：媽媽的音樂會：在家聽音樂、一起吃菜。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-03/contact-sheet.jpg)。

人物另以 [家人角色設定](cast.jpg) 參考，按奶奶、媽媽、爸爸、姊姊、男孩、妹妹、弟弟、小芽的角色辨識順序維持造型。

### 課卡封面

[cover.jpg](k1b-03/cover.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Square 1:1 square lesson cover with a strong small-size silhouette. Apricot cardigan mother stands singing at home while blue-bow girl watches, Xiaoya at rug edge, vegetables set on folded tablecloth in background.

### 平板地圖

[map-ipad.jpg](k1b-03/map-ipad.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Landscape 4:3 background only. broad open rug floor in center, potted plant by window, simplified side table near margins only, mother sings near an outer edge, no stage or stepping stones. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-03/map-phone.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. broad open rug floor in center, potted plant by window, simplified side table near margins only, mother sings near an outer edge, no stage or stepping stones. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜媽媽的音樂會開始了。

[story-01.jpg](k1b-03/story-01.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 媽媽的音樂會開始了。 Mother in apricot starts an informal living-room concert; girl on rug settles to listen, no performance stage.

### 故事 2｜媽媽唱歌，我聽音樂。

[story-02.jpg](k1b-03/story-02.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 媽媽唱歌，我聽音樂。 Mother visibly singing warmly with open mouth, girl with a cupped ear sitting on rug, calm home atmosphere.

### 故事 3｜一陣風來了，歌短短的。

[story-03.jpg](k1b-03/story-03.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 一陣風來了，歌短短的。 Curtains billow gently inward as mother finishes a quick song, a few plants tilt with the breeze; no note symbols or lines that could look like writing.

### 故事 4｜音樂過了，我們吃菜。

[story-04.jpg](k1b-03/story-04.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 音樂過了，我們吃菜。 Now mother and girl are sitting at dining table after song, sharing a dish of visible leafy green vegetables.

### 故事 5｜菜真好吃，我好快樂！

[story-05.jpg](k1b-03/story-05.jpg)

> Set in: cozy Taiwanese family living/dining room in warm apricot and teal, wood floor, window with pale cream curtain, shared table for greens, no sheet music or words. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 菜真好吃，我好快樂！ Girl smiles at a tasty bite of green vegetables, mother watches warmly. Safe ordinary table setting.


## k1b-04〈鞋〉

- 教材：`content/k1b@0b975e009:public/content/k1b-04.json`。場景：回到家：脫鞋、靠著爸爸、看鞋子像小船。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-04/contact-sheet.jpg)。

人物另以 [家人角色設定](cast.jpg) 參考，按奶奶、媽媽、爸爸、姊姊、男孩、妹妹、弟弟、小芽的角色辨識順序維持造型。

### 課卡封面

[cover.jpg](k1b-04/cover.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Square 1:1 square lesson cover with a strong small-size silhouette. Orange-shirt boy sits beside father in sky-blue overshirt taking off shoes at home, two shoes resemble tiny boats in his imagination; Xiaoya near entry rug.

### 平板地圖

[map-ipad.jpg](k1b-04/map-ipad.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Landscape 4:3 background only. roomy cream tile and airy midtone centers, shoe shelf and cozy couch at opposite marginal corners, entry gently shaded. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-04/map-phone.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. roomy cream tile and airy midtone centers, shoe shelf and cozy couch at opposite marginal corners, entry gently shaded. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜我回家了，把鞋子脫了。

[story-01.jpg](k1b-04/story-01.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我回家了，把鞋子脫了。 Boy just returned, sits and removes one navy sneaker while the other is already beside entry mat.

### 故事 2｜我靠著爸爸，好溫暖。

[story-02.jpg](k1b-04/story-02.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我靠著爸爸，好溫暖。 Boy leans warmly against father on rug or couch, father's rectangular glasses and muted blue overshirt distinct.

### 故事 3｜鞋子像小船。

[story-03.jpg](k1b-04/story-03.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 鞋子像小船。 A pair of real navy sneakers on floor, one with laces curving like a small boat at water's edge suggested inside subtle daydream; not wearing shoe on water.

### 故事 4｜小船到港口，船上有好多人。

[story-04.jpg](k1b-04/story-04.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 小船到港口，船上有好多人。 Dreamlike small navy shoe-shaped boat reaches a spacious harbor pier, several distinct friendly passengers visible on the vessel, do not put printed graphics on boat.

### 故事 5｜我享受溫暖的家。

[story-05.jpg](k1b-04/story-05.jpg)

> Set in: warm Taiwanese family home with low shoe shelf and tiled entry, wood living room beyond, lavender sunset window; imagined harbor uses teal ocean and pale sand. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我享受溫暖的家。 Boy with father resting in warm wood family room, shoes set by entrance and Xiaoya tucked nearby.


### 局部補修（妹妹的紅雨鞋）

**map-phone**

> Redesign this as very tall 9:19.5 background ONLY. Show the very same rainy porch, window aquarium and plants only partially at outer edges. Center at least 70 percent of the image from top to bottom must be uninterrupted pale cream tiled floor; compose from a raised distant perspective to show lots of pale clean stone. Only the younger sister in tiny raspberry pinafore and red boots with one tiny Xiaoya, with pink hair clips, at the bottom right edge. No other people. No routes, buttons, writing or interface marks.

**map-ipad**

> Redesign this original crayon rainy terrace as 4:3 environmental background only. Remove the family lineup entirely. Use just one tiny pink-pigtail sister with red boots and a tiny green Xiaoya, together high at the far right edge beside a planter. Leave the rest of the image mostly completely empty cream tile in foreground and middle, rain at perimeter, aquarium at left-most edge. No routes, buttons or writing.

**story-02**

> Replace with a 4:3 close up in the same original crayon style and setting, raindrops and small ring ripples falling next to a SINGLE unmistakable pair of glossy child-size red rain boots side by side on the dry step, no other red footwear anywhere. No people or faces; retain rainy porch edge, tiles and soft downpour. The boots are the focus.

**story-03**

> Replace with 4:3 extreme closeup of the very same rain puddle on softly colored warm stone paving. No people or feet. Capture several round luminous pearly drops above the center and circles on the puddle just after one drop hits. Quiet rain folds and flower-pot reflections, crayon paper texture. No objects that read as actual beads, no text, numbers or letters.

## k1b-05〈小種子快長大〉

- 教材：`content/k1b@0b975e009:public/content/k1b-05.json`。場景：小種子：種下種子、澆水、曬陽光，慢慢長大。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-05/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1b-05/cover.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Square 1:1 square lesson cover with a strong small-size silhouette. Blue-bow girl holds a tiny seed over rich courtyard soil as orange boy holds yellow watering can, Xiaoya nearby but next to them rather than in soil.

### 平板地圖

[map-ipad.jpg](k1b-05/map-ipad.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Landscape 4:3 background only. courtyard with wide pale paver area through center and pots along edges, one small sprout at an outer edge, leave uncluttered space for stations. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-05/map-phone.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. courtyard with wide pale paver area through center and pots along edges, one small sprout at an outer edge, leave uncluttered space for stations. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜我種下小小的種子。

[story-01.jpg](k1b-05/story-01.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我種下小小的種子。 Close-up girl placing a single seed in a soil hollow with her fingers, soil and seed distinguishable.

### 故事 2｜種子需要水，我澆水。

[story-02.jpg](k1b-05/story-02.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 種子需要水，我澆水。 Girl waters the same planting spot with a small yellow can, a few droplets visible, no other watering object.

### 故事 3｜陽光好暖，院子裡有花。

[story-03.jpg](k1b-05/story-03.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 陽光好暖，院子裡有花。 Sunlight warms the courtyard, flowers in several pots and an ample warm sunlit patch, child looks on.

### 故事 4｜於是它長大了。

[story-04.jpg](k1b-05/story-04.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 於是它長大了。 Planted seed now a knee-high leafy seedling rooted in the same soil patch, not a character; girl observes delighted.

### 故事 5｜我們是同伴，一起看它長大。

[story-05.jpg](k1b-05/story-05.jpg)

> Set in: small Taiwanese home courtyard, earthen planting bed, simple terracotta containers, garden hose and pale yellow sunshine, broad cream pavers among leaves; no schoolyard building. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我們是同伴，一起看它長大。 Boy and girl companionably crouch beside the now-grown plant, Xiaoya stands apart, happy that they grew it together.


## k1b-06〈奶奶的小跟班〉

- 教材：`content/k1b@0b975e009:public/content/k1b-06.json`。場景：奶奶的小跟班：跟著奶奶、寫卡片送給奶奶。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-06/contact-sheet.jpg)。

人物另以 [家人角色設定](cast.jpg) 參考，按奶奶、媽媽、爸爸、姊姊、男孩、妹妹、弟弟、小芽的角色辨識順序維持造型。

### 課卡封面

[cover.jpg](k1b-06/cover.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Square 1:1 square lesson cover with a strong small-size silhouette. Blue-bow girl follows silver-haired grandmother with plum round glasses, lilac vest and rose skirt, both carrying supplies for a paper card. Xiaoya near shoes.

### 平板地圖

[map-ipad.jpg](k1b-06/map-ipad.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Landscape 4:3 background only. a quiet veranda with center clear matching pale paving, grandma and grandchild small at far edge and potted leaves at margins. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-06/map-phone.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. a quiet veranda with center clear matching pale paving, grandma and grandchild small at far edge and potted leaves at margins. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜奶奶來了，我跟著奶奶。

[story-01.jpg](k1b-06/story-01.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 奶奶來了，我跟著奶奶。 Grandmother arrives at house through a welcoming open front door; girl follows one step behind, same grandmother outfit throughout.

### 故事 2｜我是奶奶的小跟班。

[story-02.jpg](k1b-06/story-02.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我是奶奶的小跟班。 Girl takes one eager step right behind grandmother on veranda, mirrored pace, glances up smiling.

### 故事 3｜我寫卡片，卡片給奶奶。

[story-03.jpg](k1b-06/story-03.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我寫卡片，卡片給奶奶。 Show girl finishing a folded card at table, and handing it toward grandma. Pencil in girl's one hand, card design simple single heart only, no writing or mock characters.

### 故事 4｜奶奶您好，我喜歡您。

[story-04.jpg](k1b-06/story-04.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 奶奶您好，我喜歡您。 Girl and grandmother hug gently, card with single plain heart cradled against grandmother's side.

### 故事 5｜奶奶好歡喜，我們都好歡喜。

[story-05.jpg](k1b-06/story-05.jpg)

> Set in: family home and covered veranda, warm taupe paving, plum and rose accents, wooden writing table, few planters, soft afternoon, no visible typography. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 奶奶好歡喜，我們都好歡喜。 Grandmother and girl sit laughing together, card with decorative heart displayed, Xiaoya tucked beside one chair.


## k1b-07〈作夢的雲〉

- 教材：`content/k1b@0b975e009:public/content/k1b-07.json`。場景：作夢的雲：躺在草地上看雲，雲變成棉花糖和天鵝。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-07/contact-sheet.jpg)。

### 課卡封面

[cover.jpg](k1b-07/cover.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Square 1:1 square lesson cover with a strong small-size silhouette. Girl and boy lie on a low grassy bank watching original wispy white clouds become a swan silhouette and a fluffy cloud. Scene mostly cerulean sky, Xiaoya between them.

### 平板地圖

[map-ipad.jpg](k1b-07/map-ipad.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Landscape 4:3 background only. soft powder blue calm clouds along edges creating uncluttered light blue central corridor, tiny kids at base only. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-07/map-phone.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. soft powder blue calm clouds along edges creating uncluttered light blue central corridor, tiny kids at base only. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜我躺在草上，看天上的雲。

[story-01.jpg](k1b-07/story-01.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 我躺在草上，看天上的雲。 Blue-bow girl lies securely on her back on soft grass, looking up at cloud shapes, wide sky with soft evening hue.

### 故事 2｜雲像棉花，白白的。

[story-02.jpg](k1b-07/story-02.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 雲像棉花，白白的。 Large white wispy cloud soft as cotton with fibrous crayon edge, girl is tiny in foreground, airy not literal cotton plant.

### 故事 3｜雲變大了，變成棉花糖。

[story-03.jpg](k1b-07/story-03.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 雲變大了，變成棉花糖。 Large white cloud grows into airy cotton-candy puff-on-stick shape formed entirely of cloud, no physical candy in girl's hand.

### 故事 4｜雲又變成天鵝，更漂亮了。

[story-04.jpg](k1b-07/story-04.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 雲又變成天鵝，更漂亮了。 Cloud smoothly forms the recognizable curved neck, head and wings of a swan entirely from white mist with no real bird.

### 故事 5｜天亮了，我作了好夢。

[story-05.jpg](k1b-07/story-05.jpg)

> Set in: sky-first composition, soft deep periwinkle and colored-pencil cloud shapes, early evening changing to peach sunrise; only low grass on daydream scene margins. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 天亮了，我作了好夢。 Girl wakes safely in her home bed with peach dawn in window; fading cloud dream near window, Xiaoya beside pillow.


## k1b-08〈妹妹的紅雨鞋〉

- 教材：`content/k1b@0b975e009:public/content/k1b-08.json`。場景：妹妹的紅雨鞋：下雨天穿雨鞋，看水滴和金魚。
- 封面 1024×1024、平板地圖與五張故事頁 1024×768、手機地圖 450×975。全數單圖無字，地圖的站點由程式繪製。
- [總覽](k1b-08/contact-sheet.jpg)。

人物另以 [家人角色設定](cast.jpg) 參考，按奶奶、媽媽、爸爸、姊姊、男孩、妹妹、弟弟、小芽的角色辨識順序維持造型。

### 課卡封面

[cover.jpg](k1b-08/cover.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Square 1:1 square lesson cover with a strong small-size silhouette. Distinct younger sister with two mini pigtails, pink clips and raspberry pinafore under cream top puts on red rain boots with blue-bow older girl watching. Xiaoya peeks in.

### 平板地圖

[map-ipad.jpg](k1b-08/map-ipad.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Landscape 4:3 background only. pale dry covered terrace extending up central region, hanging plants and little puddles around edges only, red boot sister at one margin, rain outside. Keep its middle 65 percent clear and low contrast; no route, no markers or buttons. Carefully balance prop scale so all overlay space stays clear.

### 手機地圖

[map-phone.jpg](k1b-08/map-phone.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Precisely very tall portrait 9:19.5 background only, composition reframed not a cropped wide view. pale dry covered terrace extending up central region, hanging plants and little puddles around edges only, red boot sister at one margin, rain outside. Keep middle 65 percent a clear continuous vertical corridor, subjects small at outer edges. No route, no markers or buttons.

### 故事 1｜下雨了，妹妹穿上雨鞋。

[story-01.jpg](k1b-08/story-01.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 下雨了，妹妹穿上雨鞋。 The same little sister in twin mini pigtails kneels under a porch putting on one vivid red rubber boot, other red boot in front, rain beyond.

### 故事 2｜一雙雨鞋，雨滴落下來。

[story-02.jpg](k1b-08/story-02.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 一雙雨鞋，雨滴落下來。 Clear pair of red rain boots on shelter edge with independent droplets landing nearby and making puddle rings, avoid feet or shoe third silhouettes.

### 故事 3｜水滴像珍珠，落在水面。

[story-03.jpg](k1b-08/story-03.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 水滴像珍珠，落在水面。 Macro view of a few pearly white round droplets falling into one shallow rain puddle with delicate concentric ripples; red boots reflected lightly, not loose beads.

### 故事 4｜魚缸裡的金魚游來游去。

[story-04.jpg](k1b-08/story-04.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 魚缸裡的金魚游來游去。 Two clear goldfish swimming inside an indoor glass tank in living room, child with twin pigtails watching. Rain streaks beyond window, Xiaoya outside the tank.

### 故事 5｜妹妹玩遊戲，好快樂。

[story-05.jpg](k1b-08/story-05.jpg)

> Set in: rainy Taiwanese home terrace and a window-side aquarium, periwinkle rain daylight, muted cool green foliage and pops of red on rubber boots, cozy interior in warm paper colors. Landscape 4:3 individual storybook page. Exact story meaning to illustrate (do not print sentence): 妹妹玩遊戲，好快樂。 Younger sister in red rain boots plays a simple splash game at the safe shallow porch puddle, sibling smiles nearby, warm carefree ending.


## 驗收後調整（12/14 23:16）

- 〈拍拍手〉故事第 2 頁：撤下兩格版本。現在畫面只有一組孩子，女孩正背向鏡頭，左手拍到男孩，右手旁小幅筆觸預告下一拍。
- 〈大個子，小個子〉只更新封面、故事第 1、3 頁及其總覽，兩人腳底在同一地面，男孩約高一個頭。兩隻青蛙的故事第 4 頁原圖保留。

> Draw one continuous 4:3 picture, original colored-pencil and crayon Taiwan picture book. There are exactly two children total. Composition: orange-shirt boy on the LEFT side of frame, blue-bow girl on the RIGHT side. We see the female child's BACK STRAIGHT ON (the rear of denim short overalls), square shoulders to the viewer, not a side view or mirrored camera. Her viewer-LEFT shoulder and arm reach diagonally UP-LEFT towards the boy, and that open palm touches his hand at frame left-center; her viewer-RIGHT shoulder and arm are separate and further RIGHT, right hand relaxed by her own waist, with a petite curved pale-yellow crayon swoosh next to that hand implying its next turn. Draw both of her arms continuously from the correct shoulder with no ghost poses, no extra hands. Boy is in a gentle oblique front view and smiles towards her. Their own clothes and silhouettes match references, no new clothes. At ground level between them is tiny original Xiaoya, pear-green, exactly two leaves, rosy cheeks. Warm sunny grass and clear blue sky, common horizon, one continuous scene. No other people, camera shots, panels, stripes, numbers, writing, captions, letters or arrows. Use first reference for back-view arm demonstration, use second reference for boy's look and illustration style.

> Original B wax-crayon and colored-pencil picture book, soft warm paper grain, grass-green and sky-blue, precise same faces, outfits and Xiaoya as reference, no text, labels, flags, letters, numbers, signs or borders. Square cover. Both children STANDING on the same flat pond bank next to one another facing the pond. Orange shirt boy's crown is visibly one full head above the top of the blue-bow girl's hair, excluding the tip of the ribbon, and girl's head top is close to boy's shoulder line. Faces, outfits and proportions remain recognizable, natural proportions. Both feet are visible on grass at the same elevation; no jumping, bending, crouching, higher ground, lower ground or perspective trick. Boy points to pond. Xiaoya identifiable nearby.

> Original B wax-crayon and colored-pencil picture book, soft warm paper grain, grass-green and sky-blue, precise same faces, outfits and Xiaoya as reference, no text, labels, flags, letters, numbers, signs or borders. Landscape 4:3. Head-to-toe height comparison on SAME flat ground, both facing forward, no tilt. Girl with blue bow is significantly shorter, orange-shirt boy's crown is one full child's head above the girl's crown. Very visibly unequal height, with head positions far enough apart for a 6-year-old to see easily. Both flat feet at SAME vertical coordinate. Do not pose them leaning, tiptoeing or crouching. Same pond and playground setting, tiny Xiaoya between. No measuring ruler or drawn indicators.

> Original B wax-crayon and colored-pencil picture book, soft warm paper grain, grass-green and sky-blue, precise same faces, outfits and Xiaoya as reference, no text, labels, flags, letters, numbers, signs or borders. Landscape 4:3. The taller orange-shirt boy and shorter blue-bow girl STAND upright holding one hand each while walking along the safe path by the same school pond. Boy leans minimally and his head is a FULL head higher than the girl; girl's crown aligns around boy shoulders. They walk on the same ground level and parallel plane, no perspective effect, same distance from camera, no crouching, bending, risers or tilted ground. He gently leads her toward reeds and they look ahead for frogs. Tiny Xiaoya watches.

> Edit first image only. Use second image ONLY as exact height model. Resize and redraw boy's body at same full height PROPORTION as boy in SECOND image relative to girl. More precisely the very top of the blue-bow girl's hair must be LEVEL WITH the NECKLINE of the boy's orange shirt. The boy is one full head taller than girl, and both have feet firmly on same ground baseline. Maintain faces, leaf mascot, existing composition, pond and crayon setting. Top of boy hair comfortably within frame and leave safe margin. No text. Square 1:1.

> Edit the first story illustration's proportions only: Use the exact same size ratio as in the SECOND image of their height comparison. The blue-bow girl's crown (top of hair, not bow) must line up with the orange boy's collar/neckline at every step. The pair hold hands upright and walk on equal-level ground, so boy is clearly an entire head taller. Slightly reduce the girl's scale and slightly increase the boy's scale, both full body with feet on the same visual baseline of the bank. Keep the same locations, faces, clothes, positions, direction and art style; tiny green Xiaoya follows; no additional people, no typography. 4:3 landscape.
