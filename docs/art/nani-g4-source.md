
## 批次A：南一4上 l01–l06（2026-12-19）
- 工具：media image（AI 生成，3D 黏土風、點點眼、無文字）
- 產出：repo/public/art/<id>.webp.b64（512×512；bg tablet 1024×768、phone 576×1024；webp quality ~80，皆 ≤ manifest maxBytes）
- 逐課張數（含每課 bg tablet+phone 各 2 張）：l01 46、l02 41、l03 43、l04 43、l05 47、l06 47；總計 267 張
- 總大小（webp 解碼後）：13,691,274 bytes
- 檢查不合格重生 7 張：l02/12wacz2（背景假字）、l02/0j0qaao、l02/068shca、l04/0t8whem、l06/1pt9esd、l06/0wi6dcz（分格拼貼）、l06/1mdxb8d（紙鈔符號）；另 rate limit 失敗 9 張冷卻後補生成功
# 看板 #216 美術資產來源登錄（批次B：南一四上 l07–l12）

- 生成工具：Muse media.image_gen（AI 生成），2026-12-19。全數 AI 生成，未複製任何既有圖片。
- 範圍：repo `docs/art/manifest.json` 中 lesson 為 `nani-g4-a-l07`–`nani-g4-a-l12` 的全部條目（cover／生字句子圖／測驗圖／故事圖／bg map tablet+phone）。
- 風格：3D 黏土風、點點眼（小黑橢圓＋一小白反光、無睫毛／眼白／瞳孔，閉眼為黑弧線）、女孩深咖啡鮑伯＋藍蝴蝶結＋黃上衣＋藍吊帶短褲＋白鞋、男孩棕髮＋橘 T＋深藍短褲＋黃鞋、小芽黃綠圓身兩葉（僅指定時出現）、亮飽和台灣場景、無文字／注音／數字／emoji／浮水印；prompt 明寫 only named characters、reference style only，純景物不要人物／手／小芽；書／卡／黑板／海報／招牌／春聯一律空白或只有圖案。
- 檢查：逐批總覽圖檢查無文字、點點眼、手指、主體完整；不合格重生 7 張（l07/00v4zay 燈籠紋樣、l08/0gt7810 積木字母、l09/00lnurs 狗眼白、l09/1e8ln0n 練習紙筆畫痕、l09/0vv8pt9 書頁小字、bg/map-nani-g4-a-l10-phone 已畫路線點、l12/0lbqc44 門墊文字）。
- 後處理：Pillow 置中裁切轉 WebP，cover／生字句子／測驗／故事 512×512、bg tablet 1024×768、bg phone 576×1024，quality 80 起、超限降質；逐張驗證 RIFF/WEBP 檔頭、尺寸與 ≤ manifest maxBytes（cover 81920／句子測驗 61440／故事 122880／bg 256000|184320），全數合格。
- 產出：`repo/public/art/<id>.webp.b64`（即 manifest path 加 `.b64`，base64 文字，待解碼流程還原 WebP）。
- 逐課張數：l07 50、l08 37、l09 45、l10 42、l11 47、l12 48，共 269 張（含 bg 12）。
- 總大小：WebP 合計 14,169,082 bytes（l07 2,641,712／l08 1,962,408／l09 2,388,998／l10 2,279,918／l11 2,481,826／l12 2,414,220）；.b64 檔合計 18,892,488 bytes。
- 未 push、未留言（依派工指示）。
# 看板 #216 美術資產來源登錄 — 批次C（下冊 nani-g4-b-l01..l06）

- 生成方式：media image 工具逐張 AI 生成（3D 黏土風、點點眼、指定角色、無文字/注音/數字/emoji/浮水印；純景物無人物），原圖在 `~/workspace/task216/art-c-raw/<id>/`。
- 產出：`repo/public/art/<id>.webp.b64`（base64 文字，解碼為 WebP）。一般圖 512x512、bg tablet 1024x768、bg phone 576x1024；quality 80 起，超 maxBytes 降至 70/60。
- 逐張以總覽圖檢查（sheet-c-1..7.jpg）；重生 4 張：nani-g4-b-l01/17w4a5y（額外學童）、nani-g4-b-l01/0czf4t4（多一隻貓）、nani-g4-b-l02/0yue0fi（紙面塗鴉似文字）、nani-g4-b-l04/1q78exr（男孩重複）。另有 5 張因 id 抄寫對應搬移至正確 id（圖面與 art 描述相符）：l02/04l0j7r、l03/1ogzkdu、l03/15htypm、l03/165r866、l06/0nrwsqa。
- 總數：265 張；WebP 總大小 14,068,614 bytes（約 13.42 MiB）；全部 ≤ manifest maxBytes（解碼驗證 bad=[]）。

## 逐課張數

- nani-g4-b-l01: 46
- nani-g4-b-l02: 46
- nani-g4-b-l03: 47
- nani-g4-b-l04: 36
- nani-g4-b-l05: 45
- nani-g4-b-l06: 45

## 逐類張數

- 課卡圖示: 6
- 生字句子圖: 85
- 測驗圖: 132
- 故事圖: 30
- 背景圖: 12

## 明細

| id | lesson | kind | art | 尺寸 | bytes | maxBytes | quality | 原圖檔名 |
|---|---|---|---|---|---:|---:|---:|---|
| nani-g4-b-l01/cover | nani-g4-b-l01 | 課卡圖示 | 《𪹚龍慶元宵》課卡圖：𪹚龍慶元宵：鞭炮聲裡的熱鬧節慶 | 512x512 | 64292 | 81920 | 80 | media-generation-3d-claymation-children-s-textb-0-1d4e90f4-2abf-4ecc-88a8-0015e185bf82.webp |
| nani-g4-b-l02/cover | nani-g4-b-l02 | 課卡圖示 | 《看戲》課卡圖：看戲：演員扮裝、手勢傳情 | 512x512 | 65244 | 81920 | 80 | media-generation-3d-claymation-children-s-textb-0-9bd1049a-5e2b-46ab-b17d-47a3e36e0ff8.webp |
| nani-g4-b-l03/cover | nani-g4-b-l03 | 課卡圖示 | 《舞吧！小飛魚》課卡圖：舞吧小飛魚：勇敢跳出自己的舞 | 512x512 | 56058 | 81920 | 80 | media-generation-3d-claymation-children-s-textb-0-69059e7d-cd84-454a-b438-9441df9240d1.webp |
| nani-g4-b-l04/cover | nani-g4-b-l04 | 課卡圖示 | 《蝶之生》課卡圖：蝶之生：毛毛蟲蛻變成蝴蝶 | 512x512 | 65148 | 81920 | 80 | media-generation-3d-claymation-children-s-textb-0-997f0e5b-b7c3-4238-a916-63622a3bd2f0.webp |
| nani-g4-b-l05/cover | nani-g4-b-l05 | 課卡圖示 | 《活出生命奇蹟》課卡圖：活出生命奇蹟：不放棄的勇氣 | 512x512 | 60798 | 81920 | 80 | media-generation-3d-claymation-children-s-textb-0-52820ed7-d2f1-4600-9a43-377f1e22cb43.webp |
| nani-g4-b-l06/cover | nani-g4-b-l06 | 課卡圖示 | 《走過就知道》課卡圖：走過就知道：吊橋上一步一步向前 | 512x512 | 60000 | 81920 | 80 | media-generation-3d-claymation-children-s-textb-0-1c403275-adb9-42ab-b857-ac06ac00d17f.webp |
| nani-g4-b-l01/06s13nx | nani-g4-b-l01 | 生字句子圖 | 生活情境：全校一起慶祝運動會開幕 | 512x512 | 47412 | 61440 | 80 | media-generation-3d-claymation-children-s-textb-0-3ccf67ac-073b-4e3a-a3cc-ae1409d95291.webp |
| nani-g4-b-l01/06500ch | nani-g4-b-l01 | 生字句子圖 | 生活情境：妹妹懷裡抱著一隻布偶 | 512x512 | 42984 | 61440 | 80 | media-generation-3d-claymation-children-s-textb-0-ad511e2c-0a33-4e18-9a25-6906707cde4e.webp |
| nani-g4-b-l01/0n0tdcf | nani-g4-b-l01 | 生字句子圖 | 生活情境：這幅畫看起來十分吉祥 | 512x512 | 57714 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9abc59ad-bb09-463c-8178-bd0f801dd5e1.webp |
| nani-g4-b-l01/1xmy130 | nani-g4-b-l01 | 生字句子圖 | 生活情境：升旗儀式在操場舉行 | 512x512 | 43890 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-50e1652c-cdbd-4b4d-96fa-2e2feccadc9f.webp |
| nani-g4-b-l01/0kdzxg4 | nani-g4-b-l01 | 生字句子圖 | 生活情境：請按照號碼順序排隊 | 512x512 | 43230 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-b53b90b5-c0a9-48da-9261-75578ec8fef3.webp |
| nani-g4-b-l01/1iu6r61 | nani-g4-b-l01 | 生字句子圖 | 生活情境：他做事毫無馬虎，十分認真 | 512x512 | 46866 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-61177d5c-fff6-4aa7-adba-d3f2f4458796.webp |
| nani-g4-b-l01/1q9d4zt | nani-g4-b-l01 | 生字句子圖 | 生活情境：小貓挨著媽媽睡覺 | 512x512 | 50750 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-2b12542a-7207-4658-97a4-02028e23a005.webp |
| nani-g4-b-l01/1chhh4h | nani-g4-b-l01 | 生字句子圖 | 生活情境：爺爺祝大家新年吉祥 | 512x512 | 47892 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-07a0c2be-86ea-4fa4-a9b4-9796d405d23a.webp |
| nani-g4-b-l01/1c82z0q | nani-g4-b-l01 | 生字句子圖 | 生活情境：海邊的潮水慢慢退了 | 512x512 | 43546 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-3efcfb85-c347-4521-8998-69fa759fa8de.webp |
| nani-g4-b-l01/03tps87 | nani-g4-b-l01 | 生字句子圖 | 生活情境：油鍋裡的薯條炸得金黃 | 512x512 | 61212 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-12462c69-8952-4829-b1d6-ef9d9a52209d.webp |
| nani-g4-b-l01/0uyextz | nani-g4-b-l01 | 生字句子圖 | 生活情境：營火燒得很旺，照亮夜空 | 512x512 | 55446 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-7c982251-eadc-4252-81a1-2293da29bd87.webp |
| nani-g4-b-l01/0czf4t4 | nani-g4-b-l01 | 生字句子圖 | 生活情境：氣球突然爆開，嚇了我一跳 | 512x512 | 47850 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-f475eaf6-9d9f-4740-a9a4-42b6bb1be67d.webp |
| nani-g4-b-l01/0absj6y | nani-g4-b-l01 | 生字句子圖 | 生活情境：小魚在水草間穿梭 | 512x512 | 57644 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-062459cf-852f-41e7-82d1-df827792e486.webp |
| nani-g4-b-l01/17w4a5y | nani-g4-b-l01 | 生字句子圖 | 生活情境：老師正在徵求小幫手 | 512x512 | 41190 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6fc8d620-598d-4354-9117-fda9933e836c.webp |
| nani-g4-b-l01/0mux66m | nani-g4-b-l01 | 生字句子圖 | 生活情境：國旗在風中飄揚 | 512x512 | 47438 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-97f25750-975d-43d3-a788-9c655407c52e.webp |
| nani-g4-b-l01/0fddpgt | nani-g4-b-l01 | 測驗圖 | 生活情境：滿懷 | 512x512 | 55718 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-014ea859-99cd-4bd3-ba89-618b110295fa.webp |
| nani-g4-b-l01/1e1qqxy | nani-g4-b-l01 | 測驗圖 | 生活情境：我在卡片角落畫了一個小框，裡面端端正正寫著祥 | 512x512 | 35002 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-8005222f-760b-4398-84d5-3a8244e8ab67.webp |
| nani-g4-b-l01/1hmz9ml | nani-g4-b-l01 | 測驗圖 | 生活情境：他滿懷信心走上舞台 | 512x512 | 36608 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-8f7e7682-b247-4aaa-94c6-80738e893db8.webp |
| nani-g4-b-l01/02pnrog | nani-g4-b-l01 | 測驗圖 | 生活情境：小安在日記裡用了儀式，句子讀起來很順 | 512x512 | 46248 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-b4fa21fa-9a1e-4b42-84ca-e31bec606d93.webp |
| nani-g4-b-l01/0oe30mg | nani-g4-b-l01 | 測驗圖 | 生活情境：老師把滿懷寫在白板上，請我們一起讀兩遍 | 512x512 | 38472 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a6896868-1706-4ca3-b5f3-8f6807a09da5.webp |
| nani-g4-b-l01/0qeejh3 | nani-g4-b-l01 | 測驗圖 | 生活情境：序幕 | 512x512 | 49522 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-51bd8aba-1e70-4fff-97de-1d61ac8a10d5.webp |
| nani-g4-b-l01/1a4mr2d | nani-g4-b-l01 | 測驗圖 | 生活情境：小組比賽認字時，輪到毫這一張，大家都安靜下來想 | 512x512 | 38548 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-24b268bc-d5f7-4ca1-b444-f58277598f34.webp |
| nani-g4-b-l01/0akoau5 | nani-g4-b-l01 | 測驗圖 | 生活情境：吉祥 | 512x512 | 44586 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-74a0ea1f-d108-48a8-ad45-1b1c095adb82.webp |
| nani-g4-b-l01/0qhm2h2 | nani-g4-b-l01 | 測驗圖 | 生活情境：比賽的序幕即將拉開 | 512x512 | 56506 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-596b843e-8f32-4831-97ab-e0364f4b85f8.webp |
| nani-g4-b-l01/1bujfyc | nani-g4-b-l01 | 測驗圖 | 生活情境：我在故事書裡看到毫無，馬上把那一頁折起來做記號 | 512x512 | 52138 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-b53b295b-b4f5-4898-be47-16ee944bf843.webp |
| nani-g4-b-l01/1rup24h | nani-g4-b-l01 | 測驗圖 | 生活情境：志工挨家挨戶送上通知 | 512x512 | 48810 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-1a3364ed-ad67-481b-8adf-f8cf36a2af07.webp |
| nani-g4-b-l01/081xgv8 | nani-g4-b-l01 | 測驗圖 | 生活情境：老師問吉祥是什麼意思，大家紛紛舉手回答 | 512x512 | 41120 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4839b43a-231c-45d9-b120-4df371afd0a8.webp |
| nani-g4-b-l01/1c40z45 | nani-g4-b-l01 | 測驗圖 | 生活情境：黑板上只剩下潮還沒被圈起來，小文趕快補上 | 512x512 | 38678 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4b76b4cf-e01d-417a-a727-15612d2afdeb.webp |
| nani-g4-b-l01/0jytxys | nani-g4-b-l01 | 測驗圖 | 生活情境：旺盛 | 512x512 | 58212 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-38423d87-8fee-4ef8-b8de-0ba211857f45.webp |
| nani-g4-b-l01/1qjlmuj | nani-g4-b-l01 | 測驗圖 | 生活情境：我把爆和它的注音一起念給媽媽聽 | 512x512 | 53204 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c67704e2-3f8c-4a5a-91d3-553bce00d302.webp |
| nani-g4-b-l01/13wmrbr | nani-g4-b-l01 | 測驗圖 | 生活情境：故事的高潮讓人緊張 | 512x512 | 51070 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-936010be-a079-470d-b8d1-c4e991fe1fab.webp |
| nani-g4-b-l01/1gf7ebw | nani-g4-b-l01 | 測驗圖 | 生活情境：朗讀比賽前，小文先把爆竹多練習了幾次 | 512x512 | 43862 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-930e16f4-ac0c-4ab9-9f07-1fcc75c93435.webp |
| nani-g4-b-l01/1jxfotr | nani-g4-b-l01 | 測驗圖 | 生活情境：我把高潮抄在語詞卡上，背面還畫了小圖 | 512x512 | 44078 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ef62768c-e5bf-4eaf-a3c8-4045e30f6d31.webp |
| nani-g4-b-l01/1h3giit | nani-g4-b-l01 | 測驗圖 | 生活情境：象徵 | 512x512 | 54124 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-edf8f2cf-6f5e-4a2e-9b83-b9ee42d8e923.webp |
| nani-g4-b-l01/0uy5vev | nani-g4-b-l01 | 測驗圖 | 生活情境：我在卡片角落畫了一個小框，裡面端端正正寫著揚 | 512x512 | 36984 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a62c4939-9c34-45d8-9398-9476efaafffc.webp |
| nani-g4-b-l01/095edwy | nani-g4-b-l01 | 測驗圖 | 生活情境：燕子在屋簷下穿梭飛翔 | 512x512 | 50132 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4c8f4e91-0dbe-4108-9463-ced3b8ce0912.webp |
| nani-g4-b-l01/03h9eb3 | nani-g4-b-l01 | 測驗圖 | 生活情境：弟弟聽不懂象徵，我用生活中的例子解釋給他聽 | 512x512 | 56508 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-acf2c132-55a6-4f34-ad2d-d808070e05fa.webp |
| nani-g4-b-l01/07kbo40 | nani-g4-b-l01 | 測驗圖 | 生活情境：他得獎後神采飛揚 | 512x512 | 47314 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-d8ea90aa-12a9-4944-9c6d-ac3838e01993.webp |
| nani-g4-b-l01/1sh1zku | nani-g4-b-l01 | 故事圖 | 故事《龍尾巴的約定》第1頁：元宵夜，小安滿懷期待，跟著阿公到廟口看舞龍。儀式開始前，隊伍按順序排好，毫無慌亂，鼓手還仔細檢查鼓面。 | 512x512 | 67292 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-5cb1299a-6ca4-4bb6-9392-01c90c588b06.webp |
| nani-g4-b-l01/19nyt0i | nani-g4-b-l01 | 故事圖 | 故事《龍尾巴的約定》第2頁：人潮慢慢聚集，龍身挨家挨戶經過，像在向大家說吉祥話。當龍頭高高抬起， | 512x512 | 72550 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-cabb1ca8-b7a1-4df7-8168-e2ba6746c8dd.webp |
| nani-g4-b-l01/0vk16yc | nani-g4-b-l01 | 故事圖 | 故事《龍尾巴的約定》第3頁：現場氣氛達到高潮，鞭炮一串串炸開，火花旺盛，爆竹聲震得耳朵嗡嗡響。 | 512x512 | 65362 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-c48b756a-3077-4496-b80b-337ca3ad70cf.webp |
| nani-g4-b-l01/08sngj4 | nani-g4-b-l01 | 故事圖 | 故事《龍尾巴的約定》第4頁：舞龍的哥哥姊姊在人群中穿梭，個個神采飛揚。阿公說，龍象徵勇氣，也提醒大家互相照顧。 | 512x512 | 64394 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-c031eb1a-b486-4de6-96a2-5653c8a10c69.webp |
| nani-g4-b-l01/1adzgdo | nani-g4-b-l01 | 故事圖 | 故事《龍尾巴的約定》第5頁：小安望著飛揚的龍尾，悄悄許願：明年慶典時，我也要努力練習，成為舞龍隊的一員。 | 512x512 | 56588 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-c92f0571-c9f4-4338-b4c2-d479563a2d6c.webp |
| nani-g4-b-l02/0bmzoua | nani-g4-b-l02 | 生字句子圖 | 生活情境：老師檢查並驗收我們的作品 | 512x512 | 56930 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ba933849-196b-4c54-a5f0-64702e5f9a8c.webp |
| nani-g4-b-l02/13il458 | nani-g4-b-l02 | 生字句子圖 | 生活情境：他握緊拳頭為自己加油 | 512x512 | 47276 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-63cd6c34-9bdd-4167-8b50-2e91d368a233.webp |
| nani-g4-b-l02/1yb2cev | nani-g4-b-l02 | 生字句子圖 | 生活情境：山谷裡有一條小溪 | 512x512 | 57476 | 61440 | 60 | media-generation-3d-claymation-square-full-blee-0-2e19a7fc-d3d7-4c39-8c65-3b6ffc415095.webp |
| nani-g4-b-l02/1hvigjs | nani-g4-b-l02 | 生字句子圖 | 生活情境：妹妹打扮成小公主 | 512x512 | 54848 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-bfef0aa8-213f-400c-9d93-aedee97ac014.webp |
| nani-g4-b-l02/1z079fo | nani-g4-b-l02 | 生字句子圖 | 生活情境：他擺出投球的姿勢 | 512x512 | 49966 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-cac70afe-1cc8-4c93-88e6-268b0da5d583.webp |
| nani-g4-b-l02/0z0cb1r | nani-g4-b-l02 | 生字句子圖 | 生活情境：花園裡飄來陣陣芳香 | 512x512 | 56098 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-793a1cc4-e71d-4585-b885-3127bb49d577.webp |
| nani-g4-b-l02/0r5fm3l | nani-g4-b-l02 | 生字句子圖 | 生活情境：遵守規則是大家的責任 | 512x512 | 54164 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c15da0e9-35ac-4001-a726-08d5087d0018.webp |
| nani-g4-b-l02/0n35dza | nani-g4-b-l02 | 生字句子圖 | 生活情境：我們一起搭起帳篷 | 512x512 | 58094 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-f78198ea-e4bb-4f94-ba7b-e9ea95245bed.webp |
| nani-g4-b-l02/0pv7da3 | nani-g4-b-l02 | 生字句子圖 | 生活情境：這件外套很配你的鞋子 | 512x512 | 47710 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-acdd8c8c-673f-4fbe-b161-c65aa2d7d4a5.webp |
| nani-g4-b-l02/1n3dnwn | nani-g4-b-l02 | 生字句子圖 | 生活情境：火車準時到達車站 | 512x512 | 50180 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-33101489-dd26-40c1-915a-327125ed11ef.webp |
| nani-g4-b-l02/0jw0u4t | nani-g4-b-l02 | 生字句子圖 | 生活情境：這張卡片是手工製作的 | 512x512 | 52786 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-8e0cf7c6-7f8c-4745-a5a0-d26f8bb24937.webp |
| nani-g4-b-l02/0u1d88y | nani-g4-b-l02 | 生字句子圖 | 生活情境：多練習果然有效 | 512x512 | 48684 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-17e017e1-ee14-4ab6-97b9-30579394b2de.webp |
| nani-g4-b-l02/0hn1nwa | nani-g4-b-l02 | 生字句子圖 | 生活情境：士兵站在門口守衛 | 512x512 | 49694 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-24bbe275-44d3-4749-8b40-e2d239cd0a8e.webp |
| nani-g4-b-l02/0g7c8t6 | nani-g4-b-l02 | 生字句子圖 | 生活情境：她的舞姿十分優美 | 512x512 | 47140 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-cb8c2873-4161-45cb-ba42-8e0989426954.webp |
| nani-g4-b-l02/134wc7y | nani-g4-b-l02 | 生字句子圖 | 生活情境：出門需要帶水壺 | 512x512 | 61064 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-162af399-ad89-4d20-9fe0-66f5a9d0d76f.webp |
| nani-g4-b-l02/1qc4ayr | nani-g4-b-l02 | 測驗圖 | 生活情境：拳頭 | 512x512 | 45682 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-02655f2c-d8b6-42b4-b69d-1ba7162f2495.webp |
| nani-g4-b-l02/11lr2sl | nani-g4-b-l02 | 測驗圖 | 生活情境：妹妹指著招牌上的谷，開心地說她認得這個字 | 512x512 | 61070 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-20c59d83-e7b9-4cda-82cf-f96dc4dda40b.webp |
| nani-g4-b-l02/142rlpw | nani-g4-b-l02 | 測驗圖 | 生活情境：這次旅行讓我累積了經驗 | 512x512 | 51192 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-86e1f813-facc-4b3f-ae4d-7696751bc710.webp |
| nani-g4-b-l02/0mlbnkx | nani-g4-b-l02 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了山谷這個詞 | 512x512 | 45688 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-e5fb2478-e750-49f1-8823-a9086eb2a095.webp |
| nani-g4-b-l02/1b77c8w | nani-g4-b-l02 | 測驗圖 | 生活情境：他在話劇中扮演國王 | 512x512 | 43758 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9e6a4fbb-3bd2-4d54-817c-36c070bd987a.webp |
| nani-g4-b-l02/0qoctw7 | nani-g4-b-l02 | 測驗圖 | 生活情境：小安在日記裡用了經驗，句子讀起來很順 | 512x512 | 50232 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-52319a8b-7c72-4656-b4ae-c2a23c320dcd.webp |
| nani-g4-b-l02/1yf2lea | nani-g4-b-l02 | 測驗圖 | 生活情境：手勢 | 512x512 | 50694 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-3c7659e1-a89f-4ff1-b46e-5bf701aed33f.webp |
| nani-g4-b-l02/0coxzns | nani-g4-b-l02 | 測驗圖 | 生活情境：爺爺把芳寫在春聯紙上，字跡又大又清楚 | 512x512 | 45848 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-0366a359-20e8-4fa5-87f3-3e7f5ee48fcf.webp |
| nani-g4-b-l02/1mpadhl | nani-g4-b-l02 | 測驗圖 | 生活情境：搭配 | 512x512 | 32120 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-42dc3fbb-f832-48ab-ab1b-604be50b909d.webp |
| nani-g4-b-l02/1lstv0m | nani-g4-b-l02 | 測驗圖 | 生活情境：妹妹學會手勢以後，回家就說給奶奶聽 | 512x512 | 56678 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-0d0a80c1-a782-41bd-afb5-523f6467c6ce.webp |
| nani-g4-b-l02/04l0j7r | nani-g4-b-l02 | 測驗圖 | 生活情境：請在簽名簿留下芳名 | 512x512 | 59364 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-27651f1c-f8e7-409a-874f-1835ef89d786.webp |
| nani-g4-b-l02/0hssqmb | nani-g4-b-l02 | 測驗圖 | 生活情境：我把搭配抄在語詞卡上，背面還畫了小圖 | 512x512 | 47498 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9268c729-8be3-436c-996e-4cd309b05c66.webp |
| nani-g4-b-l02/0yue0fi | nani-g4-b-l02 | 測驗圖 | 生活情境：弟弟練習寫配，雖然歪歪的，還是很得意 | 512x512 | 38536 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-eecd1f6d-00fc-42ca-a512-3deeb18f5203.webp |
| nani-g4-b-l02/07li9ti | nani-g4-b-l02 | 測驗圖 | 生活情境：製作 | 512x512 | 49272 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-5ce23a3a-0c63-4bb8-a541-a1dcc974b7cc.webp |
| nani-g4-b-l02/1fwkchl | nani-g4-b-l02 | 測驗圖 | 生活情境：小安在生字簿上慢慢寫效，寫完還檢查了一次筆畫 | 512x512 | 39608 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c42cd7eb-786b-4a9a-ac99-c2bd0a65fa83.webp |
| nani-g4-b-l02/0f68cqe | nani-g4-b-l02 | 測驗圖 | 生活情境：她勇敢表達自己的想法 | 512x512 | 42530 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9b1e0ad1-a9a7-421a-a814-fe236ca43ca5.webp |
| nani-g4-b-l02/1q16h5j | nani-g4-b-l02 | 測驗圖 | 生活情境：海報上的製作字體很大，站在走廊也看得清楚 | 512x512 | 35388 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1675132d-f03b-4a1b-b318-ae7332d91a3c.webp |
| nani-g4-b-l02/1kn105o | nani-g4-b-l02 | 測驗圖 | 生活情境：電影的音效十分逼真 | 512x512 | 50294 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-bfe06743-dd4f-4f07-ade4-986e2ae46cd7.webp |
| nani-g4-b-l02/1i19jt9 | nani-g4-b-l02 | 測驗圖 | 生活情境：朗讀比賽前，小文先把表達多練習了幾次 | 512x512 | 43076 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-52b25835-177d-48c4-acbd-af252fe85460.webp |
| nani-g4-b-l02/15dvjjv | nani-g4-b-l02 | 測驗圖 | 生活情境：優美 | 512x512 | 58146 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1a8e9ed8-7e88-42c0-81c1-5b6ba3077989.webp |
| nani-g4-b-l02/0sk53x2 | nani-g4-b-l02 | 測驗圖 | 生活情境：妹妹指著招牌上的需，開心地說她認得這個字 | 512x512 | 48898 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-6f52304f-00e1-4357-a9bc-378d6400115b.webp |
| nani-g4-b-l02/1f0ifj4 | nani-g4-b-l02 | 測驗圖 | 生活情境：這次寫作我用了優美，老師在旁邊畫了一個圈 | 512x512 | 36704 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-d5185ac1-c712-468d-af0a-646c444a69a8.webp |
| nani-g4-b-l02/14er8oq | nani-g4-b-l02 | 測驗圖 | 生活情境：植物生長需要陽光 | 512x512 | 54642 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a8a642a1-e685-4350-b41a-27df7fe242a2.webp |
| nani-g4-b-l02/0hgmv21 | nani-g4-b-l02 | 故事圖 | 故事《山谷裡的小劇場》第1頁：學校要在山谷旁的草地演一齣戲，小晴第一次參加，毫無經驗，心裡有點緊張。 | 512x512 | 62316 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-647ae0f2-d72e-456c-bde1-abc4d018b4eb.webp |
| nani-g4-b-l02/1u5vnw1 | nani-g4-b-l02 | 故事圖 | 故事《山谷裡的小劇場》第2頁：老師請她扮演送信的士兵，還教她用手勢表達情緒，拳頭握緊表示下定決心。 | 512x512 | 46182 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-61bb852a-b93a-4ba6-a11b-932747112b1d.webp |
| nani-g4-b-l02/115c8m2 | nani-g4-b-l02 | 故事圖 | 故事《山谷裡的小劇場》第3頁：大家分工合作，有人搭起簡單的舞台，有人製作道具，也有人負責音效。 | 512x512 | 71682 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-8c3d55a8-527c-462f-98ad-8fe2485f8fe2.webp |
| nani-g4-b-l02/1tym263 | nani-g4-b-l02 | 故事圖 | 故事《山谷裡的小劇場》第4頁：服裝要怎麼搭配才好看，成了最傷腦筋的事。原則是顏色不能太花，否則觀眾會看不清楚。 | 512x512 | 67582 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-2f8c585e-53c3-4741-83e5-4f578d23c915.webp |
| nani-g4-b-l02/0i8yxwq | nani-g4-b-l02 | 故事圖 | 故事《山谷裡的小劇場》第5頁：演出那天，主持人念出小晴的芳名，她深吸一口氣走上台，聲音優美又清楚。表演需要勇氣，也需要練習；結束時掌聲響起，小晴知道自己做到了。 | 512x512 | 60570 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-903335d4-cdef-4b16-8d71-171b85a008d3.webp |
| nani-g4-b-l03/0tx75fq | nani-g4-b-l03 | 生字句子圖 | 生活情境：小狗甩掉身上的水珠 | 512x512 | 58378 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-a05fc8a9-6de8-4752-8457-4587c24efae9.webp |
| nani-g4-b-l03/0snhqqn | nani-g4-b-l03 | 生字句子圖 | 生活情境：弟弟穿著藍色短褲 | 512x512 | 51938 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-6522668f-0180-4e9b-823f-3af3459a0305.webp |
| nani-g4-b-l03/19fqazq | nani-g4-b-l03 | 生字句子圖 | 生活情境：兒童節有許多活動 | 512x512 | 49404 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-a265c279-5b0f-4d26-905c-a932700c3420.webp |
| nani-g4-b-l03/0cc6fwh | nani-g4-b-l03 | 生字句子圖 | 生活情境：我們贏得了這場比賽 | 512x512 | 52854 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-16158572-2819-42eb-97d9-65b2c632df64.webp |
| nani-g4-b-l03/0831vsb | nani-g4-b-l03 | 生字句子圖 | 生活情境：我認識這位新同學 | 512x512 | 51122 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9f339632-9900-48d3-9799-3faef7c69358.webp |
| nani-g4-b-l03/1ioxrph | nani-g4-b-l03 | 生字句子圖 | 生活情境：不同民族有不同文化 | 512x512 | 56496 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-9b8b4c08-c72b-42d8-acbe-57075b8b1e09.webp |
| nani-g4-b-l03/1iepne0 | nani-g4-b-l03 | 生字句子圖 | 生活情境：他尤其喜歡畫畫 | 512x512 | 49728 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-8cc7bfcf-3130-4f6c-b0f3-4ca95222a136.webp |
| nani-g4-b-l03/0tevlzl | nani-g4-b-l03 | 生字句子圖 | 生活情境：老師鼓勵我們勇敢嘗試 | 512x512 | 57926 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-423c6309-fc93-4173-b5b6-834be8a80019.webp |
| nani-g4-b-l03/1fyzr2g | nani-g4-b-l03 | 生字句子圖 | 生活情境：牆上掛著漂亮的裝飾 | 512x512 | 60348 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-dcfb01bc-786d-4a2d-8bf9-505db53f161c.webp |
| nani-g4-b-l03/0i4aiur | nani-g4-b-l03 | 生字句子圖 | 生活情境：他甚至忘了吃午餐 | 512x512 | 55830 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ac56d385-3be7-4de9-bfd9-5a76d1290522.webp |
| nani-g4-b-l03/0imrjvf | nani-g4-b-l03 | 生字句子圖 | 生活情境：媽媽照顧生病的妹妹 | 512x512 | 41188 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-7a4e326b-cb44-43d9-9988-3da8f0f2150f.webp |
| nani-g4-b-l03/0s7l6tk | nani-g4-b-l03 | 生字句子圖 | 生活情境：做決定前要仔細考慮 | 512x512 | 53030 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-f5000535-2c57-4363-99ec-309bf25ba7d1.webp |
| nani-g4-b-l03/1dmoerv | nani-g4-b-l03 | 生字句子圖 | 生活情境：他肯定地點了點頭 | 512x512 | 46580 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-dc93f04e-eba4-42fe-99bc-ab6c9440e296.webp |
| nani-g4-b-l03/1qnm6ck | nani-g4-b-l03 | 生字句子圖 | 生活情境：朋友邀我去公園玩 | 512x512 | 50180 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-885cfdd9-199a-4c71-9671-55beeb025cbb.webp |
| nani-g4-b-l03/12sfzk0 | nani-g4-b-l03 | 生字句子圖 | 生活情境：他為自己的進步感到自豪 | 512x512 | 43320 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-20bf8144-27d7-4dc2-9b48-0f35ab296e66.webp |
| nani-g4-b-l03/1n9y8uv | nani-g4-b-l03 | 測驗圖 | 生活情境：丁字褲 | 512x512 | 52310 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-e31beec5-2cb3-4f3d-9297-e6ca555f3a3b.webp |
| nani-g4-b-l03/02hr8io | nani-g4-b-l03 | 測驗圖 | 生活情境：寫童的時候，我先看清楚部件，再一筆一筆完成 | 512x512 | 49980 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c4fcf3a9-d88e-41a3-93ff-eecc5b360aed.webp |
| nani-g4-b-l03/1q65krt | nani-g4-b-l03 | 測驗圖 | 生活情境：老師介紹丁字褲的傳統意義 | 512x512 | 56894 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-da9b6b06-c0a8-4f51-bb39-49d02ed444c5.webp |
| nani-g4-b-l03/1o2iuce | nani-g4-b-l03 | 測驗圖 | 生活情境：我在故事書裡看到贏得，馬上把那一頁折起來做記號 | 512x512 | 46164 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-36960d71-9e11-4f4f-966b-26c4b68510bf.webp |
| nani-g4-b-l03/14wwg7l | nani-g4-b-l03 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了丁字褲這個詞 | 512x512 | 50562 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ab69c13e-bcaa-4d47-9591-c621a82de036.webp |
| nani-g4-b-l03/1ogzkdu | nani-g4-b-l03 | 測驗圖 | 生活情境：認識 | 512x512 | 58088 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9b8ac854-55a8-4da5-9951-a0e48d72131f.webp |
| nani-g4-b-l03/07c6aoq | nani-g4-b-l03 | 測驗圖 | 生活情境：我在字典裡找到族，把它的意思抄進筆記本 | 512x512 | 42398 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c050ffa7-ac48-40ea-8098-160220ef9957.webp |
| nani-g4-b-l03/0r0k79n | nani-g4-b-l03 | 測驗圖 | 生活情境：鼓勵 | 512x512 | 49886 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a0b99c86-c50d-4ddf-94a7-e442cc79af21.webp |
| nani-g4-b-l03/00r5tea | nani-g4-b-l03 | 測驗圖 | 生活情境：我認識了許多新朋友 | 512x512 | 55598 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-39dc93a4-b97c-4443-af8d-8cc3d9997901.webp |
| nani-g4-b-l03/0j538xs | nani-g4-b-l03 | 測驗圖 | 生活情境：老師問原住民族是什麼意思，大家紛紛舉手回答 | 512x512 | 44730 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-3a7fe27d-5c3a-4bc9-ab0d-4ef0d5fd9244.webp |
| nani-g4-b-l03/1nd2kz3 | nani-g4-b-l03 | 測驗圖 | 生活情境：夏天尤其要多喝水 | 512x512 | 59164 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c7c9add4-7177-4d69-82ae-f1919c58c701.webp |
| nani-g4-b-l03/044wfrd | nani-g4-b-l03 | 測驗圖 | 生活情境：朗讀比賽前，小文先把鼓勵多練習了幾次 | 512x512 | 42296 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-cc5feae2-fab1-47c5-872c-117351cc5972.webp |
| nani-g4-b-l03/1x4ls39 | nani-g4-b-l03 | 測驗圖 | 生活情境：圖書館的海報上有一個大大的飾，遠遠就看得見 | 512x512 | 41354 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-f68279c1-c032-4745-8433-78707eecc846.webp |
| nani-g4-b-l03/1i2qy0a | nani-g4-b-l03 | 測驗圖 | 生活情境：顧慮 | 512x512 | 46350 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-f12ff468-da9a-4de2-bd65-6a7a3cfbb948.webp |
| nani-g4-b-l03/0lcf2gq | nani-g4-b-l03 | 測驗圖 | 生活情境：老師請大家用慮造一個短句，阿哲想了想才舉手 | 512x512 | 36696 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6ba3e3fc-4f27-4516-9225-395d2ae4a047.webp |
| nani-g4-b-l03/15htypm | nani-g4-b-l03 | 測驗圖 | 生活情境：節慶時大家穿上傳統服飾 | 512x512 | 51862 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-3d75124c-0a12-4df0-a0de-f1b4e3c72e95.webp |
| nani-g4-b-l03/165r866 | nani-g4-b-l03 | 測驗圖 | 生活情境：弟弟聽不懂甚至，我用生活中的例子解釋給他聽 | 512x512 | 47984 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4dbfb998-3ba0-4cd6-b026-88d0883723de.webp |
| nani-g4-b-l03/15hpizw | nani-g4-b-l03 | 測驗圖 | 生活情境：他說出心中的顧慮 | 512x512 | 41200 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-951149e1-0905-460c-8523-41c061e1b535.webp |
| nani-g4-b-l03/1sxlt4h | nani-g4-b-l03 | 測驗圖 | 生活情境：海報上的服飾字體很大，站在走廊也看得清楚 | 512x512 | 57932 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-f7789562-d69a-4696-961f-641f10de61b8.webp |
| nani-g4-b-l03/0h4owmo | nani-g4-b-l03 | 測驗圖 | 生活情境：受邀 | 512x512 | 47366 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-bb1b7b74-78b8-4f66-af05-b1f810d4bb28.webp |
| nani-g4-b-l03/0m5vkez | nani-g4-b-l03 | 測驗圖 | 生活情境：寫豪的時候，我先看清楚部件，再一筆一筆完成 | 512x512 | 38744 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-8d5248e1-24cf-4194-85d3-5d6a39c561ab.webp |
| nani-g4-b-l03/1qlqzex | nani-g4-b-l03 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出肯定 | 512x512 | 37444 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-8086aa3e-7e65-45fd-a65e-17717e01bf13.webp |
| nani-g4-b-l03/0198gzg | nani-g4-b-l03 | 測驗圖 | 生活情境：她受邀參加音樂會 | 512x512 | 57406 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-21eeaebf-b6b3-4e0a-90ca-f2cf5398f824.webp |
| nani-g4-b-l03/1s70ca1 | nani-g4-b-l03 | 測驗圖 | 生活情境：小安在日記裡用了自豪，句子讀起來很順 | 512x512 | 44716 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-822491c4-0ada-4471-9a5a-4a31048107b6.webp |
| nani-g4-b-l03/14xymf3 | nani-g4-b-l03 | 故事圖 | 故事《海邊的飛魚課》第1頁：暑假時，阿哲受邀到海邊參加文化課程，認識了原住民族的傳統故事。 | 512x512 | 70580 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-ab67eddc-a6e5-41f0-8806-162e2fbb4dfd.webp |
| nani-g4-b-l03/0ysnmze | nani-g4-b-l03 | 故事圖 | 故事《海邊的飛魚課》第2頁：老師穿著色彩鮮明的服飾，介紹丁字褲的由來，也提醒兒童要尊重不同文化。 | 512x512 | 75560 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-fb39187e-8f89-4922-83ef-96a14b00ad06.webp |
| nani-g4-b-l03/05i8kwf | nani-g4-b-l03 | 故事圖 | 故事《海邊的飛魚課》第3頁：飛魚躍出海面時，尾巴用力一甩，像在空中跳舞，尤其令人驚奇。 | 512x512 | 62302 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-60328523-37e4-40a2-bb81-dcbc962294ba.webp |
| nani-g4-b-l03/1q2pn9o | nani-g4-b-l03 | 故事圖 | 故事《海邊的飛魚課》第4頁：阿哲原本顧慮自己會不會說錯話，甚至不敢舉手；老師鼓勵他慢慢問，並肯定他的好奇心。 | 512x512 | 56554 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-6520c4a1-a07d-4e64-895c-3e823f411dcb.webp |
| nani-g4-b-l03/18jfyd3 | nani-g4-b-l03 | 故事圖 | 故事《海邊的飛魚課》第5頁：最後大家分組比賽辨認海洋生物，阿哲那組贏得第一名。他望著閃亮的海面，心裡十分自豪，也決定把今天學到的事分享給同學。 | 512x512 | 66412 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-ed11bd60-ff95-4183-b1d9-75b042300004.webp |
| nani-g4-b-l04/1r5auhz | nani-g4-b-l04 | 生字句子圖 | 生活情境：樹葉下掛著一顆小小的蛹 | 512x512 | 36946 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-84451c72-e6a5-4c9f-96e1-b429f7b10623.webp |
| nani-g4-b-l04/0tk9oiw | nani-g4-b-l04 | 生字句子圖 | 生活情境：螞蟻排著隊搬運餅乾屑 | 512x512 | 58174 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-18fbea98-af86-4741-b6ad-c3995eb80c1c.webp |
| nani-g4-b-l04/09zx2jy | nani-g4-b-l04 | 生字句子圖 | 生活情境：請把椅子移到窗邊好嗎 | 512x512 | 43660 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-fefee228-e072-4239-bbba-e7d13e38d5f2.webp |
| nani-g4-b-l04/1v7k1mn | nani-g4-b-l04 | 生字句子圖 | 生活情境：小蛇蛻下了一層舊皮 | 512x512 | 52064 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-7a0cc0cf-3c55-464e-afa2-b67546804eff.webp |
| nani-g4-b-l04/0rmog06 | nani-g4-b-l04 | 生字句子圖 | 生活情境：鐵匠把鐵塊煉得通紅 | 512x512 | 49450 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-dbc73c24-d1e6-45f5-88cc-b7deff187949.webp |
| nani-g4-b-l04/0oouzfb | nani-g4-b-l04 | 生字句子圖 | 生活情境：這條山路絕對不能亂走 | 512x512 | 61126 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-d42d0c65-6915-409c-86dc-529f863d248a.webp |
| nani-g4-b-l04/1vvdukk | nani-g4-b-l04 | 生字句子圖 | 生活情境：天剛破曉，公雞就叫了 | 512x512 | 55274 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-4ff4fca1-8a27-4107-a40e-e5e0cbae616d.webp |
| nani-g4-b-l04/14b90pv | nani-g4-b-l04 | 生字句子圖 | 生活情境：蝸牛背著硬硬的殼散步 | 512x512 | 52590 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-e9c2bf66-e585-4b4c-b3eb-0e3aeee5ac65.webp |
| nani-g4-b-l04/1fvp6a0 | nani-g4-b-l04 | 生字句子圖 | 生活情境：他奮力跑向終點線 | 512x512 | 44208 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-2159dd9d-39f7-40e8-8f3b-1181c57ff8ba.webp |
| nani-g4-b-l04/1gsgkww | nani-g4-b-l04 | 生字句子圖 | 生活情境：媽媽把衣服晾在陽台上 | 512x512 | 55688 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1258b514-5fdd-47af-b33b-849f6fd47a11.webp |
| nani-g4-b-l04/00o6kol | nani-g4-b-l04 | 生字句子圖 | 生活情境：蝴蝶翩翩飛過花叢 | 512x512 | 57404 | 61440 | 60 | media-generation-3d-claymation-square-full-blee-0-917b86ab-b8aa-49b9-903e-fe7863ccecbe.webp |
| nani-g4-b-l04/0trh5z4 | nani-g4-b-l04 | 測驗圖 | 生活情境：螞蟻 | 512x512 | 56362 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-2d5586c0-740f-4ee8-9ce5-84d463e670d3.webp |
| nani-g4-b-l04/154sdn9 | nani-g4-b-l04 | 測驗圖 | 生活情境：小組比賽認字時，輪到移這一張，大家都安靜下來想 | 512x512 | 35204 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-85b8a782-5dde-44f5-adea-0a33f692dcde.webp |
| nani-g4-b-l04/1qmrd6y | nani-g4-b-l04 | 測驗圖 | 生活情境：烏龜慢慢移動到池塘邊 | 512x512 | 49990 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-5e571e06-83b5-42c6-8217-b4f69a64581c.webp |
| nani-g4-b-l04/18hxhke | nani-g4-b-l04 | 測驗圖 | 生活情境：妹妹學會蛻變以後，回家就說給奶奶聽 | 512x512 | 50870 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-d12441a5-4254-4afb-98fd-aa984c59b834.webp |
| nani-g4-b-l04/1vek68g | nani-g4-b-l04 | 測驗圖 | 生活情境：我在故事書裡看到移動，馬上把那一頁折起來做記號 | 512x512 | 46914 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6141626e-512e-4543-9be5-6f70e91ca4a3.webp |
| nani-g4-b-l04/0v26pty | nani-g4-b-l04 | 測驗圖 | 生活情境：修煉 | 512x512 | 49416 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-4831c2f4-9c39-4c8f-8a19-a3bce137e6b3.webp |
| nani-g4-b-l04/09os8vu | nani-g4-b-l04 | 測驗圖 | 生活情境：黑板上只剩下絕還沒被圈起來，小文趕快補上 | 512x512 | 32960 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9710419e-79a3-4418-ae2f-9196f2b30cfc.webp |
| nani-g4-b-l04/0j6xl4m | nani-g4-b-l04 | 測驗圖 | 生活情境：貝殼 | 512x512 | 58678 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-26b16bd1-fd80-40c2-a75c-8c3ef36d2712.webp |
| nani-g4-b-l04/17dgup8 | nani-g4-b-l04 | 測驗圖 | 生活情境：武術選手每天清晨修煉基本功 | 512x512 | 61272 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ca2c9b8f-ffce-4f95-9d8f-f6f142b54888.webp |
| nani-g4-b-l04/1ol0ar4 | nani-g4-b-l04 | 測驗圖 | 生活情境：我把絕技抄在語詞卡上，背面還畫了小圖 | 512x512 | 46150 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-912ca3a0-1550-4748-ac96-59dc6234f274.webp |
| nani-g4-b-l04/0yg9l5d | nani-g4-b-l04 | 測驗圖 | 生活情境：破曉時分，漁船陸續出港 | 512x512 | 47606 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-d7dcbceb-aa23-4371-8155-df2267d6a2f9.webp |
| nani-g4-b-l04/0grmp86 | nani-g4-b-l04 | 測驗圖 | 生活情境：朗讀比賽前，小文先把破曉多練習了幾次 | 512x512 | 38700 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-f1e87dea-31b6-47fd-8b65-72b2593bc710.webp |
| nani-g4-b-l04/12ls3wj | nani-g4-b-l04 | 測驗圖 | 生活情境：我把奮和它的注音一起念給媽媽聽 | 512x512 | 54210 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1de04348-fe5d-4891-a66f-794ea8d5a4db.webp |
| nani-g4-b-l04/1wywcwp | nani-g4-b-l04 | 測驗圖 | 生活情境：翩翩 | 512x512 | 60648 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-455c458b-f27f-4ed9-89ab-bd8b65e2a650.webp |
| nani-g4-b-l04/0jhq6sl | nani-g4-b-l04 | 測驗圖 | 生活情境：海報上的奮力字體很大，站在走廊也看得清楚 | 512x512 | 43664 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6e47231b-c71d-47d9-a346-87e2d1d02389.webp |
| nani-g4-b-l04/106z6qn | nani-g4-b-l04 | 測驗圖 | 生活情境：濕鞋子要放在通風處晾乾 | 512x512 | 55964 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-aedcf289-6a7b-400a-a3bf-1a7bab9d4617.webp |
| nani-g4-b-l04/05azdae | nani-g4-b-l04 | 測驗圖 | 生活情境：這次寫作我用了翩翩，老師在旁邊畫了一個圈 | 512x512 | 33412 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9dc7466c-fa1a-4345-b95f-0d18e3162baf.webp |
| nani-g4-b-l04/1dynzt7 | nani-g4-b-l04 | 故事圖 | 故事《葉子下的等待》第1頁：阿布在柚子樹下發現一顆蛹，靜靜掛在葉子背面，幾隻螞蟻繞著它慢慢移動。 | 512x512 | 57918 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-f801dae7-9df0-42bd-9c18-63a83b19a293.webp |
| nani-g4-b-l04/0dea61s | nani-g4-b-l04 | 故事圖 | 故事《葉子下的等待》第2頁：奶奶說，這是蝴蝶修煉的地方，不能隨便碰。阿布每天清晨來看它，破曉時，蛹殼出現一道小裂縫。 | 512x512 | 72406 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-72b4aced-9647-48eb-997c-6962037d0326.webp |
| nani-g4-b-l04/1v6nd93 | nani-g4-b-l04 | 故事圖 | 故事《葉子下的等待》第3頁：他屏住呼吸，看見一隻蝴蝶奮力鑽出來，翅膀又皺又濕。蝴蝶停在枝頭晾乾翅膀，好像在表演絕技。 | 512x512 | 63584 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-a135eebd-c4a0-494d-ae05-ee58379e7aec.webp |
| nani-g4-b-l04/0n7ew9g | nani-g4-b-l04 | 故事圖 | 故事《葉子下的等待》第4頁：過了一會兒，翅膀完全展開，牠翩翩飛向花園。 | 512x512 | 68160 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-67012ac7-87b5-4f19-b21d-7458a7676ff5.webp |
| nani-g4-b-l04/1q78exr | nani-g4-b-l04 | 故事圖 | 故事《葉子下的等待》第5頁：阿布笑著揮手，知道這場蛻變，是耐心等待換來的禮物。 | 512x512 | 63566 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-6685cce9-7ff5-4041-9473-89152056b79c.webp |
| nani-g4-b-l05/0gggkts | nani-g4-b-l05 | 生字句子圖 | 生活情境：多運動能讓身體更健康 | 512x512 | 60420 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1379b6ad-3904-44f2-9499-d19b6a6e6df5.webp |
| nani-g4-b-l05/1l6jik6 | nani-g4-b-l05 | 生字句子圖 | 生活情境：游泳可以活動全身四肢 | 512x512 | 58156 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c9853b77-2f70-4d9b-9c4c-66d19f19fee8.webp |
| nani-g4-b-l05/048ibky | nani-g4-b-l05 | 生字句子圖 | 生活情境：聽到好消息，他激動得跳起來 | 512x512 | 49218 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1d0ee609-5ca3-4cf7-a9c4-f1f22c0170b9.webp |
| nani-g4-b-l05/0a2o7qd | nani-g4-b-l05 | 生字句子圖 | 生活情境：小兔子蹦蹦跳跳真可愛 | 512x512 | 51850 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-9cd62426-c7d8-46de-9d3c-ddff02d72455.webp |
| nani-g4-b-l05/074fy53 | nani-g4-b-l05 | 生字句子圖 | 生活情境：父親每天騎車送我上學 | 512x512 | 48446 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-9998564c-f0d4-4273-8146-dd60b54096e7.webp |
| nani-g4-b-l05/16zpgpt | nani-g4-b-l05 | 生字句子圖 | 生活情境：小鳥在水裡掙扎著想飛起來 | 512x512 | 55832 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-c39e0f0a-10e3-42b4-9a0e-92f0347bd197.webp |
| nani-g4-b-l05/1x17cur | nani-g4-b-l05 | 生字句子圖 | 生活情境：他把背弓起來像一隻蝦子 | 512x512 | 27282 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-0e0e81ee-e9fe-46c1-b207-4b8d20c10620.webp |
| nani-g4-b-l05/1nzslwc | nani-g4-b-l05 | 生字句子圖 | 生活情境：天空出現了奇異的彩雲 | 512x512 | 51764 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-4fff5772-545c-4670-891c-b57a9f6d0660.webp |
| nani-g4-b-l05/0au29to | nani-g4-b-l05 | 生字句子圖 | 生活情境：失敗時不要喪失信心 | 512x512 | 40658 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-216bccd2-dbfc-4c2d-9da7-23514b514dae.webp |
| nani-g4-b-l05/13k6hd0 | nani-g4-b-l05 | 生字句子圖 | 生活情境：海豚在海面上跳躍嬉戲 | 512x512 | 53864 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-425f6a9d-9b91-4d29-b786-84aaabd52a1c.webp |
| nani-g4-b-l05/0z5gwy8 | nani-g4-b-l05 | 生字句子圖 | 生活情境：大家驚嘆魔術師的手法 | 512x512 | 53498 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-53ead4b3-19f7-47ac-b33e-7fa95729d907.webp |
| nani-g4-b-l05/1te8uze | nani-g4-b-l05 | 生字句子圖 | 生活情境：他執著地練習鋼琴不放棄 | 512x512 | 43346 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-86d1508b-5764-4b88-9de6-467d911859f5.webp |
| nani-g4-b-l05/0vmddkk | nani-g4-b-l05 | 生字句子圖 | 生活情境：圖書館借書有數量限制 | 512x512 | 38500 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-cc5f8b1e-3fe0-44e0-b2b5-d66408f195d0.webp |
| nani-g4-b-l05/1nxxayg | nani-g4-b-l05 | 生字句子圖 | 生活情境：這場勝利簡直是奇蹟 | 512x512 | 55020 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-158d9ab0-67a3-4ece-93ae-da03b358e8de.webp |
| nani-g4-b-l05/1uuygo2 | nani-g4-b-l05 | 測驗圖 | 生活情境：四肢 | 512x512 | 53416 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-339ce776-fd6a-449e-a25c-b20bd15e6160.webp |
| nani-g4-b-l05/0he1ir5 | nani-g4-b-l05 | 測驗圖 | 生活情境：爺爺把激寫在春聯紙上，字跡又大又清楚 | 512x512 | 45860 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-d3577d03-cf2d-44b7-bb20-977c0fe1a4b1.webp |
| nani-g4-b-l05/0lq3djg | nani-g4-b-l05 | 測驗圖 | 生活情境：健全的身體是最大的財富 | 512x512 | 51586 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-fb1b0f0d-f3ba-424f-b4fb-2a77a4589ca2.webp |
| nani-g4-b-l05/1py3s7b | nani-g4-b-l05 | 測驗圖 | 生活情境：老師問四肢是什麼意思，大家紛紛舉手回答 | 512x512 | 39002 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-cf287619-d24c-492e-9227-d5b660e95003.webp |
| nani-g4-b-l05/1cjn7ml | nani-g4-b-l05 | 測驗圖 | 生活情境：她激動地抱住好久不見的朋友 | 512x512 | 42798 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c04d8b82-847b-4788-9eff-fa0db8a7eb0d.webp |
| nani-g4-b-l05/0yga2qa | nani-g4-b-l05 | 測驗圖 | 生活情境：妹妹學會健全以後，回家就說給奶奶聽 | 512x512 | 53108 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-b93122f4-d329-42f1-a692-74b8d8877da5.webp |
| nani-g4-b-l05/1gjo3ey | nani-g4-b-l05 | 測驗圖 | 生活情境：父母 | 512x512 | 50322 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-e02e2779-939d-47c8-9532-47420f6c10ac.webp |
| nani-g4-b-l05/1igmrkz | nani-g4-b-l05 | 測驗圖 | 生活情境：弟弟練習寫扎，雖然歪歪的，還是很得意 | 512x512 | 42160 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-5ddb2662-60f9-4c25-ba30-dcd38c1e114b.webp |
| nani-g4-b-l05/0kddtlu | nani-g4-b-l05 | 測驗圖 | 生活情境：異樣 | 512x512 | 47240 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6419819b-7e73-45b9-86d1-5d1d42c37002.webp |
| nani-g4-b-l05/1xllg8g | nani-g4-b-l05 | 測驗圖 | 生活情境：朗讀比賽前，小文先把父母多練習了幾次 | 512x512 | 38668 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-86202e57-1fda-42db-ae4b-c3d37c7be0a9.webp |
| nani-g4-b-l05/1vaj4mg | nani-g4-b-l05 | 測驗圖 | 生活情境：魚兒在網子裡不停掙扎 | 512x512 | 57992 | 61440 | 60 | media-generation-3d-claymation-square-full-blee-0-441712f1-23d9-416d-9415-106a6316080e.webp |
| nani-g4-b-l05/0ioe3sg | nani-g4-b-l05 | 測驗圖 | 生活情境：弟弟聽不懂異樣，我用生活中的例子解釋給他聽 | 512x512 | 45030 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4f903f61-b029-4d65-99bc-53e69f5d2735.webp |
| nani-g4-b-l05/07ovn57 | nani-g4-b-l05 | 測驗圖 | 生活情境：小安在生字簿上慢慢寫喪，寫完還檢查了一次筆畫 | 512x512 | 42632 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-f578ceca-3110-4823-b3dc-e902616d2ab1.webp |
| nani-g4-b-l05/0obuhoz | nani-g4-b-l05 | 測驗圖 | 生活情境：驚嘆 | 512x512 | 51250 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-dbf15149-1c80-4263-afc6-1992d9974fca.webp |
| nani-g4-b-l05/00kmepy | nani-g4-b-l05 | 測驗圖 | 生活情境：他喪失了比賽的資格 | 512x512 | 47182 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-929843a5-490f-4a44-93e0-82a511e39b3f.webp |
| nani-g4-b-l05/1wlufyp | nani-g4-b-l05 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出海豚 | 512x512 | 41152 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-03e8c301-0af3-4ad5-9f3c-df3a6e9df693.webp |
| nani-g4-b-l05/1l55i0n | nani-g4-b-l05 | 測驗圖 | 生活情境：遊客驚嘆山上的美景 | 512x512 | 49662 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-45567851-6b9b-4e12-8b62-adaaed422aaf.webp |
| nani-g4-b-l05/1akp3q7 | nani-g4-b-l05 | 測驗圖 | 生活情境：這次寫作我用了喪失，老師在旁邊畫了一個圈 | 512x512 | 35480 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6949ce1e-6307-4073-8f11-4925fe06ec22.webp |
| nani-g4-b-l05/05unztx | nani-g4-b-l05 | 測驗圖 | 生活情境：妹妹指著招牌上的執，開心地說她認得這個字 | 512x512 | 53866 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-b04e9e22-c4e8-45fe-a7f0-ff74d09c0559.webp |
| nani-g4-b-l05/0oh6oj1 | nani-g4-b-l05 | 測驗圖 | 生活情境：奇蹟 | 512x512 | 48710 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-5d5088dc-adf5-4bda-b2f5-9859bb37cfcf.webp |
| nani-g4-b-l05/1k97uez | nani-g4-b-l05 | 測驗圖 | 生活情境：小安在日記裡用了執著，句子讀起來很順 | 512x512 | 53688 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c1a843bb-cffa-46d5-b517-4d06067804ca.webp |
| nani-g4-b-l05/0ar2q6i | nani-g4-b-l05 | 測驗圖 | 生活情境：活動受限於場地大小 | 512x512 | 49030 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-c37faeb5-756a-4052-8909-8090d251db9f.webp |
| nani-g4-b-l05/1lmty66 | nani-g4-b-l05 | 測驗圖 | 生活情境：我在故事書裡看到奇蹟，馬上把那一頁折起來做記號 | 512x512 | 48438 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-2891107f-8d8a-4b61-9077-b9ac6520dc2e.webp |
| nani-g4-b-l05/04g65ji | nani-g4-b-l05 | 故事圖 | 故事《藍藍陪我游泳》第1頁：阿海的右腿受過傷，走路時總覺得自己和別人不一樣，怕別人投來異樣的眼光。 | 512x512 | 63740 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-f86116f2-ea7d-4be0-bb86-82b6b3c07ef2.webp |
| nani-g4-b-l05/06c3nte | nani-g4-b-l05 | 故事圖 | 故事《藍藍陪我游泳》第2頁：父母帶他到海邊練習游泳，教練說，只要四肢慢慢恢復力量，身體就會越來越健全。 | 512x512 | 52564 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-f29a5bb8-7a47-4297-9e6d-7db907133c3d.webp |
| nani-g4-b-l05/1vu2pv2 | nani-g4-b-l05 | 故事圖 | 故事《藍藍陪我游泳》第3頁：起初他在水裡掙扎，弓著身子不敢放手，也曾經喪失信心。可是他執著地每天練習，不讓受傷的腿受限。 | 512x512 | 66270 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-323730c3-975a-4821-9852-241657010784.webp |
| nani-g4-b-l05/0eai0tc | nani-g4-b-l05 | 故事圖 | 故事《藍藍陪我游泳》第4頁：一天，一隻海豚游到他身邊，輕輕蹦出水面。阿海激動地跟著牠向前游， | 512x512 | 53132 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-fe2b467c-d375-48cd-af41-be8aa1553b64.webp |
| nani-g4-b-l05/0uovuts | nani-g4-b-l05 | 故事圖 | 故事《藍藍陪我游泳》第5頁：竟然游完了全程，岸上的人都驚嘆不已。他笑著說，這是努力創造的奇蹟。 | 512x512 | 64016 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-d3b39a44-ec41-4898-bb5b-c3e44e148eb3.webp |
| nani-g4-b-l06/025o0cx | nani-g4-b-l06 | 生字句子圖 | 生活情境：牆壁上有一道細細的裂縫 | 512x512 | 44974 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a2ed10fd-a9d4-4db8-b25b-7b3fc14cdff8.webp |
| nani-g4-b-l06/1poo6tv | nani-g4-b-l06 | 生字句子圖 | 生活情境：老師通知明天要帶彩色筆 | 512x512 | 38412 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-d8f48f31-d5fc-4304-b656-90d8a3190e9c.webp |
| nani-g4-b-l06/09kqfn6 | nani-g4-b-l06 | 生字句子圖 | 生活情境：遇到困難要冷靜應付 | 512x512 | 59412 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-ff09f00d-8771-4a0a-b061-a3d4ddba8016.webp |
| nani-g4-b-l06/1nz18x0 | nani-g4-b-l06 | 生字句子圖 | 生活情境：出門前記得把門關好 | 512x512 | 44356 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1ef1d976-48da-4943-992e-fb17520bb9f3.webp |
| nani-g4-b-l06/0c2c3ly | nani-g4-b-l06 | 生字句子圖 | 生活情境：霧太濃，遠山變得模糊 | 512x512 | 53730 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-b8eee94b-8778-4bba-b923-7fec23aa1373.webp |
| nani-g4-b-l06/1gei0u4 | nani-g4-b-l06 | 生字句子圖 | 生活情境：這條路平坦又好走 | 512x512 | 57164 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-0b81f01f-cb25-4595-85c8-3ea764e94907.webp |
| nani-g4-b-l06/1el017m | nani-g4-b-l06 | 生字句子圖 | 生活情境：站在懸崖邊十分危險 | 512x512 | 50734 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-9022e311-452f-4d77-9e46-31d56397fb06.webp |
| nani-g4-b-l06/1fxwmo6 | nani-g4-b-l06 | 生字句子圖 | 生活情境：吊橋在風中輕輕搖晃 | 512x512 | 54744 | 61440 | 60 | media-generation-3d-claymation-square-full-blee-0-a76b76ea-fa55-456f-b5d7-44a7baa6c3c1.webp |
| nani-g4-b-l06/1wp18wb | nani-g4-b-l06 | 生字句子圖 | 生活情境：哥哥壯著膽子走進山洞 | 512x512 | 53724 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-29111720-7a8e-4820-8f1f-51b408d3c8d1.webp |
| nani-g4-b-l06/0nrwsqa | nani-g4-b-l06 | 生字句子圖 | 生活情境：他的膽子很大不怕黑 | 512x512 | 48440 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ce1f827a-ae0d-4915-aa02-4d90c66e5d84.webp |
| nani-g4-b-l06/04i9uue | nani-g4-b-l06 | 生字句子圖 | 生活情境：跑完步後我的腿好痠 | 512x512 | 54756 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4bae624d-f7eb-4d2a-80ea-f719525b786e.webp |
| nani-g4-b-l06/094rkxy | nani-g4-b-l06 | 生字句子圖 | 生活情境：這張沙發又軟又舒服 | 512x512 | 58828 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-e73bac90-9917-49e0-b520-b0b1ff5a114a.webp |
| nani-g4-b-l06/0t5ft0h | nani-g4-b-l06 | 生字句子圖 | 生活情境：工人扛著木材走上樓 | 512x512 | 52138 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-ba11a8b0-8bcf-4171-8921-7ffe0148a35d.webp |
| nani-g4-b-l06/1o4qz9n | nani-g4-b-l06 | 生字句子圖 | 生活情境：她的字跡清晰又整齊 | 512x512 | 34844 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4400a9e5-5704-403a-becc-5136388ecf1c.webp |
| nani-g4-b-l06/142tf12 | nani-g4-b-l06 | 生字句子圖 | 生活情境：他克服了對黑暗的恐懼 | 512x512 | 46270 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-1178b0b7-5ba3-46e4-9deb-65df08c251a1.webp |
| nani-g4-b-l06/0bvdxxi | nani-g4-b-l06 | 測驗圖 | 生活情境：通知 | 512x512 | 41578 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-81a13187-fd1b-466d-81c8-55dc9df4c3c8.webp |
| nani-g4-b-l06/1fuf3v5 | nani-g4-b-l06 | 測驗圖 | 生活情境：我在字典裡找到付，把它的意思抄進筆記本 | 512x512 | 47924 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-18579647-02e4-4ff3-bf37-66adabb7dc76.webp |
| nani-g4-b-l06/0dy0hr7 | nani-g4-b-l06 | 測驗圖 | 生活情境：學校通知家長開會的時間 | 512x512 | 50996 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-8059867e-a492-4315-a068-acbc7ed18ed7.webp |
| nani-g4-b-l06/0mq8kys | nani-g4-b-l06 | 測驗圖 | 生活情境：我把應付抄在語詞卡上，背面還畫了小圖 | 512x512 | 38438 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-ee30d142-85bc-4707-b2f0-dbb4686b81e3.webp |
| nani-g4-b-l06/1t9ey2f | nani-g4-b-l06 | 測驗圖 | 生活情境：老師問通知是什麼意思，大家紛紛舉手回答 | 512x512 | 41060 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-7a8a21a8-1bbd-4d7a-8c61-9cc4f44f1d6d.webp |
| nani-g4-b-l06/0mz0oa0 | nani-g4-b-l06 | 測驗圖 | 生活情境：模糊 | 512x512 | 45712 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-6ae673c5-eb19-40a6-ae8b-9f504be4ec0f.webp |
| nani-g4-b-l06/1140b0t | nani-g4-b-l06 | 測驗圖 | 生活情境：圖書館的海報上有一個大大的坦，遠遠就看得見 | 512x512 | 42958 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-27417fc4-a10b-44a2-8d51-edc55e91068d.webp |
| nani-g4-b-l06/08wgwd0 | nani-g4-b-l06 | 測驗圖 | 生活情境：吊橋 | 512x512 | 55366 | 61440 | 60 | media-generation-3d-claymation-square-full-blee-0-ec3ad166-0a3f-4510-9898-ad45961834d1.webp |
| nani-g4-b-l06/0miq7s5 | nani-g4-b-l06 | 測驗圖 | 生活情境：照片太模糊看不清楚 | 512x512 | 44646 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-c35df209-41d5-4d41-b6b2-3ce1a95e9b6d.webp |
| nani-g4-b-l06/1h1zs93 | nani-g4-b-l06 | 測驗圖 | 生活情境：海報上的平坦字體很大，站在走廊也看得清楚 | 512x512 | 44238 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-4219c432-4f47-4aa6-b70b-e13e9b365db1.webp |
| nani-g4-b-l06/0yvfp2f | nani-g4-b-l06 | 測驗圖 | 生活情境：在馬路上玩耍很危險 | 512x512 | 52570 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-98853964-6fda-4ae9-939b-2efb8d18d0eb.webp |
| nani-g4-b-l06/1k6pgrt | nani-g4-b-l06 | 測驗圖 | 生活情境：這次寫作我用了吊橋，老師在旁邊畫了一個圈 | 512x512 | 37948 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a7e8c82a-812a-4634-a172-107f350422ae.webp |
| nani-g4-b-l06/1y6cobm | nani-g4-b-l06 | 測驗圖 | 生活情境：弟弟聽不懂危險，我用生活中的例子解釋給他聽 | 512x512 | 48498 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-39c36825-7b99-44b6-bd1d-a3514be57950.webp |
| nani-g4-b-l06/0k2vesd | nani-g4-b-l06 | 測驗圖 | 生活情境：老師請大家用壯造一個短句，阿哲想了想才舉手 | 512x512 | 43160 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-bf6aa680-f61d-481d-976a-1e7b8abd402c.webp |
| nani-g4-b-l06/0lvghfm | nani-g4-b-l06 | 測驗圖 | 生活情境：兩腿發軟 | 512x512 | 50682 | 61440 | 70 | media-generation-3d-claymation-square-full-blee-0-e44e06e3-5d8a-448b-af20-b2bdbcced496.webp |
| nani-g4-b-l06/0ewl9ua | nani-g4-b-l06 | 測驗圖 | 生活情境：寫軟的時候，我先看清楚部件，再一筆一筆完成 | 512x512 | 42234 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a3583425-297b-49cc-a379-6942f4b14bef.webp |
| nani-g4-b-l06/0tjd6s6 | nani-g4-b-l06 | 測驗圖 | 生活情境：朋友陪我壯膽去看牙醫 | 512x512 | 47488 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-a4762d40-48f7-444d-9e04-93f8e3cd5630.webp |
| nani-g4-b-l06/0lon70z | nani-g4-b-l06 | 測驗圖 | 生活情境：老師把兩腿發軟寫在白板上，請我們一起讀兩遍 | 512x512 | 40376 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-43fc25e4-318c-4d02-8c93-e5d539d05b2e.webp |
| nani-g4-b-l06/1cl6e0y | nani-g4-b-l06 | 測驗圖 | 生活情境：清晰 | 512x512 | 56600 | 61440 | 60 | media-generation-3d-claymation-square-full-blee-0-6d13ed0b-bc68-4943-87f6-ab8343749fb5.webp |
| nani-g4-b-l06/18v6g2d | nani-g4-b-l06 | 測驗圖 | 生活情境：我在字典裡找到懼，把它的意思抄進筆記本 | 512x512 | 40604 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-732d3257-3b42-4be7-b1b7-79f3fb4a6787.webp |
| nani-g4-b-l06/0hpig28 | nani-g4-b-l06 | 測驗圖 | 生活情境：他的聲音清晰又響亮 | 512x512 | 38558 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-55c62566-98b3-42aa-b246-ccaa1019c166.webp |
| nani-g4-b-l06/0ds7v6h | nani-g4-b-l06 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了恐懼這個詞 | 512x512 | 34540 | 61440 | 80 | media-generation-3d-claymation-square-full-blee-0-9f22af74-66af-4093-9be6-5a9b5f37c893.webp |
| nani-g4-b-l06/0vqmjoy | nani-g4-b-l06 | 故事圖 | 故事《走過吊橋》第1頁：老師通知大家，校外教學要走過一座吊橋。小芬一聽就兩腿發軟，心裡充滿恐懼。 | 512x512 | 44296 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-2849f581-69a1-4c5d-8b12-2f15fa2859c6.webp |
| nani-g4-b-l06/0la3ugm | nani-g4-b-l06 | 故事圖 | 故事《走過吊橋》第2頁：到了溪邊，她看見橋面有些木板裂開，遠方的山路模糊不清，更不敢前進。 | 512x512 | 64984 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-35822bf7-ae9d-49ed-9388-2be96ed5760f.webp |
| nani-g4-b-l06/0ntx4b4 | nani-g4-b-l06 | 故事圖 | 故事《走過吊橋》第3頁：好朋友阿哲關心地扛著她的背包，笑著說：「我陪你壯膽，一步一步慢慢走。」 | 512x512 | 70620 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-1a4f5de1-b8c4-4c56-8dfa-3ead9af93f89.webp |
| nani-g4-b-l06/1q1ytnn | nani-g4-b-l06 | 故事圖 | 故事《走過吊橋》第4頁：小芬扶著欄杆，覺得每一步都很危險，腿也軟得不聽使喚。可是走過吊橋後，前面的路變得平坦， | 512x512 | 67870 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-0170a095-e128-4740-9aa3-5fe6ad5c75bc.webp |
| nani-g4-b-l06/1j3sl9j | nani-g4-b-l06 | 故事圖 | 故事《走過吊橋》第5頁：溪水的聲音也清晰起來。她回頭望著吊橋，發現自己已經學會應付害怕，開心地笑了。 | 512x512 | 71068 | 122880 | 80 | media-generation-3d-claymation-story-illustrati-0-af1102bf-3c06-4d5d-a669-6541ee262892.webp |
| bg/map-nani-g4-b-l01-tablet | nani-g4-b-l01 | 背景圖 | 《𪹚龍慶元宵》課程地圖全螢幕背景（iPad 橫向 4:3）：𪹚龍慶元宵：鞭炮聲裡的熱鬧節慶主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 139314 | 256000 | 80 | media-generation-3d-claymation-course-map-backg-0-56a27a71-47e4-4f71-83a3-7be97194e8c7.webp |
| bg/map-nani-g4-b-l01-phone | nani-g4-b-l01 | 背景圖 | 《𪹚龍慶元宵》課程地圖全螢幕背景（手機直向 9:19.5）：𪹚龍慶元宵：鞭炮聲裡的熱鬧節慶主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 112848 | 184320 | 80 | media-generation-3d-claymation-course-map-backg-0-9c6ed583-3f83-4c69-8125-ab932ff29a78.webp |
| bg/map-nani-g4-b-l02-tablet | nani-g4-b-l02 | 背景圖 | 《看戲》課程地圖全螢幕背景（iPad 橫向 4:3）：看戲：演員扮裝、手勢傳情主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 139190 | 256000 | 80 | media-generation-3d-claymation-course-map-backg-0-944cffb4-4138-4f7c-8bb8-687eadb38b06.webp |
| bg/map-nani-g4-b-l02-phone | nani-g4-b-l02 | 背景圖 | 《看戲》課程地圖全螢幕背景（手機直向 9:19.5）：看戲：演員扮裝、手勢傳情主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 100978 | 184320 | 80 | media-generation-3d-claymation-course-map-backg-0-6ba18140-a405-4162-ae09-f3f9a93b1458.webp |
| bg/map-nani-g4-b-l03-tablet | nani-g4-b-l03 | 背景圖 | 《舞吧！小飛魚》課程地圖全螢幕背景（iPad 橫向 4:3）：舞吧小飛魚：勇敢跳出自己的舞主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 109668 | 256000 | 80 | media-generation-3d-claymation-course-map-backg-0-5097fbe6-4adc-4318-b9a9-e891592ae6d0.webp |
| bg/map-nani-g4-b-l03-phone | nani-g4-b-l03 | 背景圖 | 《舞吧！小飛魚》課程地圖全螢幕背景（手機直向 9:19.5）：舞吧小飛魚：勇敢跳出自己的舞主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 75652 | 184320 | 80 | media-generation-3d-claymation-course-map-backg-0-28b2340c-4dc3-4395-a79b-215b19a41c19.webp |
| bg/map-nani-g4-b-l04-tablet | nani-g4-b-l04 | 背景圖 | 《蝶之生》課程地圖全螢幕背景（iPad 橫向 4:3）：蝶之生：毛毛蟲蛻變成蝴蝶主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 126084 | 256000 | 80 | media-generation-3d-claymation-course-map-backg-0-9e98b583-6a3a-4833-bd55-f0dc27d748a3.webp |
| bg/map-nani-g4-b-l04-phone | nani-g4-b-l04 | 背景圖 | 《蝶之生》課程地圖全螢幕背景（手機直向 9:19.5）：蝶之生：毛毛蟲蛻變成蝴蝶主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 84758 | 184320 | 80 | media-generation-3d-claymation-course-map-backg-0-16e79095-7b93-49a2-9aa7-2c7e5243bfe9.webp |
| bg/map-nani-g4-b-l05-tablet | nani-g4-b-l05 | 背景圖 | 《活出生命奇蹟》課程地圖全螢幕背景（iPad 橫向 4:3）：活出生命奇蹟：不放棄的勇氣主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 87948 | 256000 | 80 | media-generation-3d-claymation-course-map-backg-0-2a0171ea-d679-41bf-a7df-c87935b453f8.webp |
| bg/map-nani-g4-b-l05-phone | nani-g4-b-l05 | 背景圖 | 《活出生命奇蹟》課程地圖全螢幕背景（手機直向 9:19.5）：活出生命奇蹟：不放棄的勇氣主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 67228 | 184320 | 80 | media-generation-3d-claymation-course-map-backg-0-0fdd998a-fd09-4ca5-a33b-63c070391f59.webp |
| bg/map-nani-g4-b-l06-tablet | nani-g4-b-l06 | 背景圖 | 《走過就知道》課程地圖全螢幕背景（iPad 橫向 4:3）：走過就知道：吊橋上一步一步向前主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 127122 | 256000 | 80 | media-generation-3d-claymation-course-map-backg-0-d8a4dc6d-c0b8-42ef-a59c-668684c46f66.webp |
| bg/map-nani-g4-b-l06-phone | nani-g4-b-l06 | 背景圖 | 《走過就知道》課程地圖全螢幕背景（手機直向 9:19.5）：走過就知道：吊橋上一步一步向前主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 85752 | 184320 | 80 | media-generation-3d-claymation-course-map-backg-0-4fb86054-fc32-4cd2-b29b-13bff0836f44.webp |
# 看板 #216 批次D（下冊 l07-l12）美術來源登錄

- 生成：media image 工具 AI 生成，3D黏土風、點點眼、無文字/注音/數字/emoji/浮水印；原圖 768x768（bg tablet 1024x768、phone 576x1024），存於 ~/workspace/task216/raw-d/<序號>/
- 產出：repo/public/art/<id>.webp.b64（base64 文字，解碼為 WebP）；一般圖 512x512、bg tablet 1024x768、phone 576x1024，quality 約80（超限降質），每張 ≤ manifest maxBytes（已逐張驗證解碼/尺寸/大小）
- 總數：276 張，WebP 總大小 14099132 bytes
- 逐課：nani-g4-b-l07 45張；nani-g4-b-l08 45張；nani-g4-b-l09 47張；nani-g4-b-l10 46張；nani-g4-b-l11 45張；nani-g4-b-l12 48張
- 重生：3 張（039 手部異常、077 春聯背景有字、095 白底非全幅，095 共重生2次含編輯換背景）
- 限流補生：028/029/034/035/162-167 共10張初次限流，冷卻後補齊
- 檢查：逐張以聯絡表（每張384px）檢查角色/點點眼/無文字/完整身體；九蛙封面放大確認9隻

| 序號 | id | 課 | 類別 | art | 尺寸 | quality | bytes | maxBytes | 原圖 |
|---|---|---|---|---|---|---|---|---|---|
| 0 | nani-g4-b-l07/cover | nani-g4-b-l07 | 課卡圖示 | 《不一樣的母親花》課卡圖：不一樣的母親花：花瓣裡的思念 | 512x512 | 80 | 60078 | 81920 | media-generation-3d-claymation-children-s-textb-0-d01050a8-b28e-4ce8-9ad2-034046128267.webp |
| 1 | nani-g4-b-l08/cover | nani-g4-b-l08 | 課卡圖示 | 《屋頂上的小貓》課卡圖：屋頂上的小貓：撒嬌的小貓和善意 | 512x512 | 80 | 60466 | 81920 | media-generation-3d-claymation-children-s-textb-0-72b18082-8b23-4333-8ac7-a3539dfbbbfa.webp |
| 2 | nani-g4-b-l09/cover | nani-g4-b-l09 | 課卡圖示 | 《用一公斤愛嘉明湖》課卡圖：用一公斤愛嘉明湖：背下山林的垃圾 | 512x512 | 80 | 56506 | 81920 | media-generation-3d-claymation-children-s-textb-0-06df6388-1090-4485-8ead-00b55b207b68.webp |
| 3 | nani-g4-b-l10/cover | nani-g4-b-l10 | 課卡圖示 | 《想像與發明》課卡圖：想像與發明：用智慧開啟新世界 | 512x512 | 80 | 51550 | 81920 | media-generation-3d-claymation-children-s-textb-0-ef86f5c3-cb24-418f-be04-d0c9ffaef2a5.webp |
| 4 | nani-g4-b-l11/cover | nani-g4-b-l11 | 課卡圖示 | 《小事物 大驚奇》課卡圖：小事物大驚奇：生活裡的小小發現 | 512x512 | 80 | 53058 | 81920 | media-generation-3d-claymation-kids-textbook-ar-0-39bc1633-c2dc-4f58-a162-ee2179ae9131.webp |
| 5 | nani-g4-b-l12/cover | nani-g4-b-l12 | 課卡圖示 | 《九蛙傳奇》課卡圖：九蛙傳奇：湖邊九隻青蛙的故事 | 512x512 | 80 | 46674 | 81920 | media-generation-3d-claymation-kids-textbook-ar-0-a5dc1422-c41c-4071-8ae7-4b05fee95a95.webp |
| 6 | nani-g4-b-l07/1svt1vh | nani-g4-b-l07 | 生字句子圖 | 生活情境：這朵花的花瓣是粉紅色的 | 512x512 | 80 | 38570 | 61440 | media-generation-3d-claymation-kids-textbook-ar-0-cfccf217-1ac8-4ff2-a4b9-cd68c15d57c5.webp |
| 7 | nani-g4-b-l07/1rofk1t | nani-g4-b-l07 | 生字句子圖 | 生活情境：她用絹布做了一條手帕 | 512x512 | 80 | 47554 | 61440 | media-generation-3d-claymation-kids-textbook-ar-0-28a593e5-8aac-470d-b35b-066908a99fbf.webp |
| 8 | nani-g4-b-l07/0vlhfgc | nani-g4-b-l07 | 生字句子圖 | 生活情境：桌上放著一束新鮮的玫瑰 | 512x512 | 80 | 48578 | 61440 | media-generation-3d-claymation-kids-textbook-ar-0-988635ed-ade2-4cad-9e70-b00d7d1e80e3.webp |
| 9 | nani-g4-b-l07/1f3s2bl | nani-g4-b-l07 | 生字句子圖 | 生活情境：這株植物的莖又細又長 | 512x512 | 80 | 58906 | 61440 | media-generation-3d-claymation-kids-textbook-ar-0-530ac0de-b59a-4472-87a8-740ca449b847.webp |
| 10 | nani-g4-b-l07/1niq2bq | nani-g4-b-l07 | 生字句子圖 | 生活情境：政府在公園旁蓋了圖書館 | 512x512 | 75 | 55020 | 61440 | media-generation-3d-claymation-kids-textbook-ar-0-54bda280-8b75-4f03-8f02-d1d5c240c0c5.webp |
| 11 | nani-g4-b-l07/1mk8vzw | nani-g4-b-l07 | 生字句子圖 | 生活情境：大家開會討論這個提議 | 512x512 | 80 | 37634 | 61440 | media-generation-3d-claymation-kids-textbook-ar-0-a632297c-649a-4cc6-a30c-dd927dd86cdb.webp |
| 12 | nani-g4-b-l07/1cqf03f | nani-g4-b-l07 | 生字句子圖 | 生活情境：他向老師鞠躬致意 | 512x512 | 80 | 38560 | 61440 | media-generation-3d-claymation-bright-saturated-0-fa733308-4aee-428a-9fbd-dd422591d8bf.webp |
| 13 | nani-g4-b-l07/041pz3x | nani-g4-b-l07 | 生字句子圖 | 生活情境：橙色的夕陽照亮了山頭 | 512x512 | 80 | 56506 | 61440 | media-generation-3d-claymation-bright-saturated-0-d8c03ef2-6e2e-41d0-b1e8-3c172c36b80c.webp |
| 14 | nani-g4-b-l07/12jqjhj | nani-g4-b-l07 | 生字句子圖 | 生活情境：黃昏時鳥兒飛回樹林 | 512x512 | 80 | 54012 | 61440 | media-generation-3d-claymation-bright-saturated-0-33fa8315-fab2-4657-bd6d-b2ef5108dd35.webp |
| 15 | nani-g4-b-l07/1wxbjo8 | nani-g4-b-l07 | 生字句子圖 | 生活情境：花朵凋謝後會結出種子 | 512x512 | 75 | 53300 | 61440 | media-generation-3d-claymation-bright-saturated-0-e4bd65d6-9c89-4efb-b161-464568a019ae.webp |
| 16 | nani-g4-b-l07/01k6nvu | nani-g4-b-l07 | 生字句子圖 | 生活情境：不要憂心，事情會慢慢變好 | 512x512 | 80 | 51526 | 61440 | media-generation-3d-claymation-bright-saturated-0-7044264b-927b-4270-8177-b5a74a127157.webp |
| 17 | nani-g4-b-l07/0d4enbb | nani-g4-b-l07 | 生字句子圖 | 生活情境：她穿著淡雅的洋裝去看展 | 512x512 | 80 | 36688 | 61440 | media-generation-3d-claymation-bright-saturated-0-df41a951-b10c-4010-8596-cf6d3def3ff8.webp |
| 18 | nani-g4-b-l07/1uysvl7 | nani-g4-b-l07 | 生字句子圖 | 生活情境：爸爸喜歡喝熱熱的茶 | 512x512 | 80 | 51296 | 61440 | media-generation-3d-claymation-bright-saturated-0-6be18b17-25db-4963-8fad-f315d5fed2e3.webp |
| 19 | nani-g4-b-l07/1qjhr89 | nani-g4-b-l07 | 生字句子圖 | 生活情境：他跪下來綁好鞋帶 | 512x512 | 80 | 50570 | 61440 | media-generation-3d-claymation-bright-saturated-0-8587a723-9f5e-4f45-beb8-b057cc06164a.webp |
| 20 | nani-g4-b-l07/1y910fd | nani-g4-b-l07 | 生字句子圖 | 生活情境：真誠的笑容最能打動人 | 512x512 | 80 | 53120 | 61440 | media-generation-3d-claymation-bright-saturated-0-3458fca6-e3b3-4ddc-8725-84b1b3accd37.webp |
| 21 | nani-g4-b-l07/10wp4qj | nani-g4-b-l07 | 測驗圖 | 生活情境：絹布 | 512x512 | 75 | 50776 | 61440 | media-generation-3d-claymation-bright-saturated-0-6cd99223-c763-43e8-8c35-afcf38ba0968.webp |
| 22 | nani-g4-b-l07/19yu2wg | nani-g4-b-l07 | 測驗圖 | 生活情境：黑板上只剩下束還沒被圈起來，小文趕快補上 | 512x512 | 80 | 26360 | 61440 | media-generation-3d-claymation-bright-saturated-0-9e74808c-cb73-4023-83cf-051126770809.webp |
| 23 | nani-g4-b-l07/13i84gv | nani-g4-b-l07 | 測驗圖 | 生活情境：風把花瓣吹落在小路上 | 512x512 | 75 | 61438 | 61440 | media-generation-3d-claymation-bright-saturated-0-1f9b1366-a48d-4190-961b-c48f86a9a75e.webp |
| 24 | nani-g4-b-l07/1xkqj7x | nani-g4-b-l07 | 測驗圖 | 生活情境：我把花瓣抄在語詞卡上，背面還畫了小圖 | 512x512 | 80 | 41662 | 61440 | media-generation-3d-claymation-bright-saturated-0-3cbbb8e7-5e90-4cd6-a067-a70bd829b3c3.webp |
| 25 | nani-g4-b-l07/1hzdqf0 | nani-g4-b-l07 | 測驗圖 | 生活情境：政府 | 512x512 | 80 | 48844 | 61440 | media-generation-3d-claymation-bright-saturated-0-6d702132-3252-4482-9e81-55252e15a623.webp |
| 26 | nani-g4-b-l07/0jrbt9l | nani-g4-b-l07 | 測驗圖 | 生活情境：我把議和它的注音一起念給媽媽聽 | 512x512 | 80 | 42270 | 61440 | media-generation-3d-claymation-bright-saturated-0-1a928376-5d7d-4874-9cda-615518100c09.webp |
| 27 | nani-g4-b-l07/1bguit4 | nani-g4-b-l07 | 測驗圖 | 生活情境：橙色 | 512x512 | 75 | 51996 | 61440 | media-generation-3d-claymation-bright-saturated-0-25f4e743-976b-4205-be6c-c162b5d5b8cb.webp |
| 28 | nani-g4-b-l07/1j4wgz2 | nani-g4-b-l07 | 測驗圖 | 生活情境：朗讀比賽前，小文先把政府多練習了幾次 | 512x512 | 80 | 39084 | 61440 | media-generation-3d-claymation-bright-saturated-0-908ba749-3d02-40a8-8f96-683392766df5.webp |
| 29 | nani-g4-b-l07/06ke47k | nani-g4-b-l07 | 測驗圖 | 生活情境：我提議週末去爬山 | 512x512 | 80 | 54750 | 61440 | media-generation-3d-claymation-bright-saturated-0-9906f4f2-e1a5-457f-b8ba-79a7427fd4a2.webp |
| 30 | nani-g4-b-l07/1kcqtuo | nani-g4-b-l07 | 測驗圖 | 生活情境：弟弟聽不懂致意，我用生活中的例子解釋給他聽 | 512x512 | 80 | 45174 | 61440 | media-generation-3d-claymation-bright-saturated-0-f5646eb3-7d48-4c16-a79e-4d5b3331c236.webp |
| 31 | nani-g4-b-l07/16vfxtk | nani-g4-b-l07 | 測驗圖 | 生活情境：我在卡片角落畫了一個小框，裡面端端正正寫著昏 | 512x512 | 80 | 34622 | 61440 | media-generation-3d-claymation-bright-saturated-0-13477cff-badb-4ff4-9800-b7758ffc8125.webp |
| 32 | nani-g4-b-l07/0gpd8t8 | nani-g4-b-l07 | 測驗圖 | 生活情境：忘憂草 | 512x512 | 80 | 60478 | 61440 | media-generation-3d-claymation-bright-saturated-0-13487341-12de-4f85-97e6-549ab53bb75b.webp |
| 33 | nani-g4-b-l07/18uwq8z | nani-g4-b-l07 | 測驗圖 | 生活情境：小組比賽認字時，輪到雅這一張，大家都安靜下來想 | 512x512 | 80 | 32326 | 61440 | media-generation-3d-claymation-bright-saturated-0-b8d40b58-d289-4c0f-8791-92512cc1945a.webp |
| 34 | nani-g4-b-l07/0hj0uy9 | nani-g4-b-l07 | 測驗圖 | 生活情境：黃昏的天空變成橘紅色 | 512x512 | 80 | 60278 | 61440 | media-generation-3d-claymation-bright-saturated-0-9a25cf0a-4685-498d-bf85-c81d7e20a5e4.webp |
| 35 | nani-g4-b-l07/1nub1y0 | nani-g4-b-l07 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出凋謝 | 512x512 | 80 | 42790 | 61440 | media-generation-3d-claymation-bright-saturated-0-50b6fa9a-e264-4fb3-b21d-18116e5454ad.webp |
| 36 | nani-g4-b-l07/15fmzzg | nani-g4-b-l07 | 測驗圖 | 生活情境：花園裡種了幾株忘憂草 | 512x512 | 65 | 58036 | 61440 | media-generation-3d-claymation-bright-saturated-0-4235bbdb-0e40-4407-ae6c-00ea7ff4d729.webp |
| 37 | nani-g4-b-l07/16gjmuj | nani-g4-b-l07 | 測驗圖 | 生活情境：小安在日記裡用了淡雅，句子讀起來很順 | 512x512 | 80 | 41358 | 61440 | media-generation-3d-claymation-bright-saturated-0-79d0a242-d8bf-461f-8067-7b8151791984.webp |
| 38 | nani-g4-b-l07/19xke9a | nani-g4-b-l07 | 測驗圖 | 生活情境：這次寫作我用了黃昏，老師在旁邊畫了一個圈 | 512x512 | 80 | 34064 | 61440 | media-generation-3d-claymation-bright-saturated-0-61ddba00-03a1-4a60-b803-b3df88ffc94f.webp |
| 39 | nani-g4-b-l07/0xtwtv8 | nani-g4-b-l07 | 測驗圖 | 生活情境：跪下 | 512x512 | 80 | 56824 | 61440 | media-generation-3d-claymation-bright-saturated-0-d814b096-49d1-4a5b-8dad-4b9e9729f93c.webp |
| 40 | nani-g4-b-l07/07eavjn | nani-g4-b-l07 | 測驗圖 | 生活情境：黑板上只剩下誠還沒被圈起來，小文趕快補上 | 512x512 | 80 | 28420 | 61440 | media-generation-3d-claymation-bright-saturated-0-3c970c89-37d7-4a9e-8fc3-77dd064018f2.webp |
| 41 | nani-g4-b-l07/0xqrnly | nani-g4-b-l07 | 測驗圖 | 生活情境：奶奶泡了一杯香香的花茶 | 512x512 | 80 | 52058 | 61440 | media-generation-3d-claymation-bright-saturated-0-280d3100-e7b1-4dca-9dde-09afa291d412.webp |
| 42 | nani-g4-b-l07/08asxa5 | nani-g4-b-l07 | 測驗圖 | 生活情境：我在故事書裡看到真誠，馬上把那一頁折起來做記號 | 512x512 | 80 | 45002 | 61440 | media-generation-3d-claymation-bright-saturated-0-b23523dc-a715-48e5-8fad-9e31c07ad31f.webp |
| 43 | nani-g4-b-l07/1k89umj | nani-g4-b-l07 | 故事圖 | 故事《花園裡的心意》第1頁：母親節前，社區要辦花展，政府派人來幫忙整理花園。里長提議用忘憂草當主角，向媽媽們致意。 | 512x512 | 80 | 68162 | 122880 | media-generation-3d-claymation-bright-saturated-0-d23b7243-feb9-4da0-aeed-c985d82563f1.webp |
| 44 | nani-g4-b-l07/19cb8wk | nani-g4-b-l07 | 故事圖 | 故事《花園裡的心意》第2頁：小安把一束橙色的花放在竹籃裡，花瓣上還沾著露水，細細的花莖綁著淡雅的絹帶。 | 512x512 | 80 | 65964 | 122880 | media-generation-3d-claymation-bright-saturated-0-7e63d746-8870-411b-9a83-c070a03e2cc6.webp |
| 45 | nani-g4-b-l07/0q13g24 | nani-g4-b-l07 | 故事圖 | 故事《花園裡的心意》第3頁：黃昏時，一朵花開始凋謝，小安憂心地跪在花圃旁，怕花展來不及。奶奶泡了一壺花茶， | 512x512 | 80 | 52216 | 122880 | media-generation-3d-claymation-bright-saturated-0-efc016e4-95c3-4b3c-b57a-1c569460e1be.webp |
| 46 | nani-g4-b-l07/18ysl4c | nani-g4-b-l07 | 故事圖 | 故事《花園裡的心意》第4頁：笑著說，真誠的心意比花更長久。隔天， | 512x512 | 80 | 65226 | 122880 | media-generation-3d-claymation-bright-saturated-0-10778835-56b7-426b-b241-7dd3d7c3f4f6.webp |
| 47 | nani-g4-b-l07/1f29wbz | nani-g4-b-l07 | 故事圖 | 故事《花園裡的心意》第5頁：花園裡開滿新花，小安把花送給媽媽，媽媽開心地抱住他。 | 512x512 | 80 | 65996 | 122880 | media-generation-3d-claymation-bright-saturated-0-6e742610-4942-4efa-9b84-42714a7d765f.webp |
| 48 | nani-g4-b-l08/1yqdcr0 | nani-g4-b-l08 | 生字句子圖 | 生活情境：教室裡太吵了，請小聲一點 | 512x512 | 80 | 33192 | 61440 | media-generation-3d-claymation-bright-saturated-0-5f6853fc-e27f-4cc1-876a-879652062d27.webp |
| 49 | nani-g4-b-l08/18tahoi | nani-g4-b-l08 | 生字句子圖 | 生活情境：弟弟今年六歲了 | 512x512 | 80 | 42454 | 61440 | media-generation-3d-claymation-bright-saturated-0-7820d25c-c53c-428c-8799-b958b7467c41.webp |
| 50 | nani-g4-b-l08/0uaopha | nani-g4-b-l08 | 生字句子圖 | 生活情境：媽媽安慰哭泣的妹妹 | 512x512 | 80 | 40240 | 61440 | media-generation-3d-claymation-bright-saturated-0-8c1ff46c-0e4d-4fc3-8455-dbd10d1e1e58.webp |
| 51 | nani-g4-b-l08/1xyydo4 | nani-g4-b-l08 | 生字句子圖 | 生活情境：老師制止同學在走廊奔跑 | 512x512 | 80 | 40316 | 61440 | media-generation-3d-claymation-bright-saturated-0-61932580-c854-4f16-8916-749e41d1083a.webp |
| 52 | nani-g4-b-l08/0lowiyn | nani-g4-b-l08 | 生字句子圖 | 生活情境：出門前必須檢查書包 | 512x512 | 80 | 41714 | 61440 | media-generation-3d-claymation-bright-saturated-0-7738b1f2-c506-4448-a55e-0543e2b39f05.webp |
| 53 | nani-g4-b-l08/0sqsxtg | nani-g4-b-l08 | 生字句子圖 | 生活情境：寫字時須坐姿端正 | 512x512 | 80 | 40122 | 61440 | media-generation-3d-claymation-bright-saturated-0-c321b3c4-2935-4e45-add9-8404914ac175.webp |
| 54 | nani-g4-b-l08/0jpclfh | nani-g4-b-l08 | 生字句子圖 | 生活情境：煤球燃燒時會發出熱 | 512x512 | 80 | 48834 | 61440 | media-generation-3d-claymation-bright-saturated-0-5f3693dc-7482-4a68-a16e-e91ea1d155ef.webp |
| 55 | nani-g4-b-l08/00hu212 | nani-g4-b-l08 | 生字句子圖 | 生活情境：她的眼睛晶瑩明亮 | 512x512 | 80 | 57150 | 61440 | media-generation-3d-claymation-bright-saturated-0-a004edeb-4667-4693-9834-2d1ff762fa32.webp |
| 56 | nani-g4-b-l08/0yd3do7 | nani-g4-b-l08 | 生字句子圖 | 生活情境：我們在陽臺養了幾盆花 | 512x512 | 80 | 55672 | 61440 | media-generation-3d-claymation-bright-saturated-0-7cf98605-ab90-45b7-885d-befa3de37784.webp |
| 57 | nani-g4-b-l08/0pg5trv | nani-g4-b-l08 | 生字句子圖 | 生活情境：我代替姐姐去買牛奶 | 512x512 | 80 | 44212 | 61440 | media-generation-3d-claymation-bright-saturated-0-78e090dc-ee58-4619-92c7-40203a4d624b.webp |
| 58 | nani-g4-b-l08/1ewamvv | nani-g4-b-l08 | 生字句子圖 | 生活情境：他跌倒了，膝蓋很疼 | 512x512 | 80 | 47590 | 61440 | media-generation-3d-claymation-bright-saturated-0-46024aed-dc71-4314-88fb-324e9314e2a9.webp |
| 59 | nani-g4-b-l08/0ludb2w | nani-g4-b-l08 | 生字句子圖 | 生活情境：紙箱裡裝滿了舊書 | 512x512 | 80 | 42580 | 61440 | media-generation-3d-claymation-bright-saturated-0-4e5fee7e-aac2-48d9-b3d4-d0e8a4893d75.webp |
| 60 | nani-g4-b-l08/04uldz3 | nani-g4-b-l08 | 生字句子圖 | 生活情境：她把種子撒在泥土裡 | 512x512 | 75 | 53582 | 61440 | media-generation-3d-claymation-bright-saturated-0-72588a52-ba58-4edf-ba4f-2d8eaa751b77.webp |
| 61 | nani-g4-b-l08/1egcukx | nani-g4-b-l08 | 生字句子圖 | 生活情境：小貓撒嬌地蹭著我的腳 | 512x512 | 80 | 42940 | 61440 | media-generation-3d-claymation-bright-saturated-0-dab1d0e2-dbfe-4158-918b-2ea10367e519.webp |
| 62 | nani-g4-b-l08/1aaw0bf | nani-g4-b-l08 | 生字句子圖 | 生活情境：善意的話能讓人開心 | 512x512 | 80 | 47510 | 61440 | media-generation-3d-claymation-bright-saturated-0-d220ff09-ba8c-469b-9bb2-d7739b084274.webp |
| 63 | nani-g4-b-l08/0hp0ih1 | nani-g4-b-l08 | 測驗圖 | 生活情境：歲月 | 512x512 | 65 | 60292 | 61440 | media-generation-3d-claymation-bright-saturated-0-80a41251-0a85-4379-8e72-c6993328acd0.webp |
| 64 | nani-g4-b-l08/0brm3z9 | nani-g4-b-l08 | 測驗圖 | 生活情境：弟弟練習寫慰，雖然歪歪的，還是很得意 | 512x512 | 80 | 40352 | 61440 | media-generation-3d-claymation-bright-saturated-0-e314db90-205a-4e8f-809a-29a449c1a298.webp |
| 65 | nani-g4-b-l08/07am7f8 | nani-g4-b-l08 | 測驗圖 | 生活情境：朋友安慰我不要難過 | 512x512 | 80 | 48532 | 61440 | media-generation-3d-claymation-bright-saturated-0-33808bde-d426-4ff4-a83d-ba4c6d538dba.webp |
| 66 | nani-g4-b-l08/0uacaia | nani-g4-b-l08 | 測驗圖 | 生活情境：海報上的制止字體很大，站在走廊也看得清楚 | 512x512 | 80 | 39414 | 61440 | media-generation-3d-claymation-bright-saturated-0-6bd93689-9e26-4e75-8e32-6f26807bc927.webp |
| 67 | nani-g4-b-l08/1aqsyxs | nani-g4-b-l08 | 測驗圖 | 生活情境：朗讀比賽前，小文先把安慰多練習了幾次 | 512x512 | 80 | 35008 | 61440 | media-generation-3d-claymation-bright-saturated-0-b69b749c-90dd-43f4-84c7-0b3f3e9ad92b.webp |
| 68 | nani-g4-b-l08/1m0azre | nani-g4-b-l08 | 測驗圖 | 生活情境：必須 | 512x512 | 80 | 51426 | 61440 | media-generation-3d-claymation-bright-saturated-0-8ddc7c4d-7e84-497f-a166-31851822694c.webp |
| 69 | nani-g4-b-l08/1lha7sp | nani-g4-b-l08 | 測驗圖 | 生活情境：小安在生字簿上慢慢寫須，寫完還檢查了一次筆畫 | 512x512 | 80 | 38762 | 61440 | media-generation-3d-claymation-bright-saturated-0-61b5c586-09bd-458d-b1e2-3b3d2a41743f.webp |
| 70 | nani-g4-b-l08/12r2vby | nani-g4-b-l08 | 測驗圖 | 生活情境：晶瑩 | 512x512 | 80 | 49260 | 61440 | media-generation-3d-claymation-bright-saturated-0-1b0023dc-48f7-4bf8-80d2-75d092f8b17e.webp |
| 71 | nani-g4-b-l08/1c07txb | nani-g4-b-l08 | 測驗圖 | 生活情境：過馬路必須看紅綠燈 | 512x512 | 80 | 46906 | 61440 | media-generation-3d-claymation-bright-saturated-0-6858b892-8c12-4b1f-aadd-0152566d79be.webp |
| 72 | nani-g4-b-l08/0y9b2vf | nani-g4-b-l08 | 測驗圖 | 生活情境：這次寫作我用了煤球，老師在旁邊畫了一個圈 | 512x512 | 80 | 40658 | 61440 | media-generation-3d-claymation-bright-saturated-0-e7011e7a-70ab-4992-9eb6-41d62d065b69.webp |
| 73 | nani-g4-b-l08/113m05u | nani-g4-b-l08 | 測驗圖 | 生活情境：葉子上的露珠晶瑩透亮 | 512x512 | 80 | 50182 | 61440 | media-generation-3d-claymation-bright-saturated-0-e3f075ed-8b8f-4dcf-91f0-5c383e8568c5.webp |
| 74 | nani-g4-b-l08/08w1it1 | nani-g4-b-l08 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出晶瑩 | 512x512 | 80 | 39302 | 61440 | media-generation-3d-claymation-bright-saturated-0-5783d1b6-0af2-4e8b-aa53-60f6b5142e9c.webp |
| 75 | nani-g4-b-l08/1ppgov8 | nani-g4-b-l08 | 測驗圖 | 生活情境：妹妹指著招牌上的養，開心地說她認得這個字 | 512x512 | 80 | 39464 | 61440 | media-generation-3d-claymation-bright-saturated-0-a9ed568c-1233-4a55-a9ec-2fae0c3a26aa.webp |
| 76 | nani-g4-b-l08/0x7vl0w | nani-g4-b-l08 | 測驗圖 | 生活情境：心疼 | 512x512 | 80 | 40256 | 61440 | media-generation-3d-claymation-bright-saturated-0-e8c2c272-ba37-4fe1-9781-04924cd80b58.webp |
| 77 | nani-g4-b-l08/179qlhq | nani-g4-b-l08 | 測驗圖 | 生活情境：爺爺把箱寫在春聯紙上，字跡又大又清楚 | 512x512 | 80 | 45844 | 61440 | media-generation-3d-claymation-bright-saturated-0-ef84776c-4930-4ec3-a86a-90232ea51987.webp |
| 78 | nani-g4-b-l08/148mlf8 | nani-g4-b-l08 | 測驗圖 | 生活情境：老師把代替寫在白板上，請我們一起讀兩遍 | 512x512 | 80 | 27454 | 61440 | media-generation-3d-claymation-bright-saturated-0-944294c6-b4d8-4b17-835b-f0743e657089.webp |
| 79 | nani-g4-b-l08/1w5y8xs | nani-g4-b-l08 | 測驗圖 | 生活情境：媽媽心疼生病的弟弟 | 512x512 | 80 | 42832 | 61440 | media-generation-3d-claymation-bright-saturated-0-a7181f13-6d0b-4f1e-ac75-73ffb4dd113a.webp |
| 80 | nani-g4-b-l08/1d66lrn | nani-g4-b-l08 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了紙箱這個詞 | 512x512 | 80 | 43188 | 61440 | media-generation-3d-claymation-bright-saturated-0-66a3f8bb-f39b-4dd2-91dd-538073cb93bc.webp |
| 81 | nani-g4-b-l08/0w7lfrt | nani-g4-b-l08 | 測驗圖 | 生活情境：撒嬌 | 512x512 | 80 | 45604 | 61440 | media-generation-3d-claymation-bright-saturated-0-94ebb00b-f08c-4791-9b31-907597a05f63.webp |
| 82 | nani-g4-b-l08/03tcy1l | nani-g4-b-l08 | 測驗圖 | 生活情境：弟弟練習寫善，雖然歪歪的，還是很得意 | 512x512 | 80 | 40280 | 61440 | media-generation-3d-claymation-bright-saturated-0-9be07bb4-bbb9-404f-8286-abadce440244.webp |
| 83 | nani-g4-b-l08/0lo9mth | nani-g4-b-l08 | 測驗圖 | 生活情境：妹妹向媽媽撒嬌要抱抱 | 512x512 | 80 | 43668 | 61440 | media-generation-3d-claymation-bright-saturated-0-8a6f77cf-4332-4be6-82ca-90a28c72496a.webp |
| 84 | nani-g4-b-l08/0wq2mmu | nani-g4-b-l08 | 測驗圖 | 生活情境：妹妹學會善意以後，回家就說給奶奶聽 | 512x512 | 80 | 51914 | 61440 | media-generation-3d-claymation-bright-saturated-0-9a6720da-e8f0-4151-8390-e294446b576d.webp |
| 85 | nani-g4-b-l08/13ed4k9 | nani-g4-b-l08 | 故事圖 | 故事《屋頂上的新朋友》第1頁：阿哲家屋頂上常有一隻三歲的小貓，夜裡牠吵得大家睡不好。爸爸說必須想辦法制止牠半夜跑跳，又怕牠受傷。 | 512x512 | 80 | 50366 | 122880 | media-generation-3d-claymation-bright-saturated-0-f8ba4488-bd07-4661-821c-d9b3ece8d19b.webp |
| 86 | nani-g4-b-l08/1i7smk2 | nani-g4-b-l08 | 故事圖 | 故事《屋頂上的新朋友》第2頁：媽媽在屋簷下放了一個紙箱，裡面鋪著舊毛衣，代替冰冷的瓦片。 | 512x512 | 80 | 51278 | 122880 | media-generation-3d-claymation-bright-saturated-0-930c7e01-e623-41e7-a51d-d61d1957daef.webp |
| 87 | nani-g4-b-l08/0pn15ur | nani-g4-b-l08 | 故事圖 | 故事《屋頂上的新朋友》第3頁：小貓的眼睛晶瑩發亮，像兩顆小煤球，牠慢慢鑽進紙箱，撒嬌地喵了一聲。 | 512x512 | 80 | 44326 | 122880 | media-generation-3d-claymation-bright-saturated-0-d6daffc7-361b-4214-bed5-7f98d70ead76.webp |
| 88 | nani-g4-b-l08/00e2kdw | nani-g4-b-l08 | 故事圖 | 故事《屋頂上的新朋友》第4頁：阿哲心疼牠沒東西吃，每天放一碗水和飼料，養成了照顧牠的習慣。 | 512x512 | 80 | 48730 | 122880 | media-generation-3d-claymation-bright-saturated-0-c7438e23-4e61-41a9-bd44-d9ffca55aed8.webp |
| 89 | nani-g4-b-l08/0va490c | nani-g4-b-l08 | 故事圖 | 故事《屋頂上的新朋友》第5頁：鄰居阿姨笑著安慰大家，說小貓感受到善意，以後就不會吵了。果然，屋頂安靜了，小貓也成了全家的朋友。 | 512x512 | 80 | 56234 | 122880 | media-generation-3d-claymation-bright-saturated-0-f1956577-f23b-490e-a575-019b7c9365a8.webp |
| 90 | nani-g4-b-l09/1umnrkj | nani-g4-b-l09 | 生字句子圖 | 生活情境：山裡的湖泊平靜又美麗 | 512x512 | 80 | 56904 | 61440 | media-generation-3d-claymation-bright-saturated-0-17987973-5700-49c3-a4e4-3ce58f963f83.webp |
| 91 | nani-g4-b-l09/0k56ohl | nani-g4-b-l09 | 生字句子圖 | 生活情境：這座山的海拔很高 | 512x512 | 75 | 59732 | 61440 | media-generation-3d-claymation-bright-saturated-0-07704d61-306c-4283-ac15-c39607c4d9f3.webp |
| 92 | nani-g4-b-l09/0ht7lew | nani-g4-b-l09 | 生字句子圖 | 生活情境：溪水清澈見底 | 512x512 | 65 | 59080 | 61440 | media-generation-3d-claymation-bright-saturated-0-6056b506-c038-4f5d-bd1c-3e4defe98093.webp |
| 93 | nani-g4-b-l09/1r5uhu2 | nani-g4-b-l09 | 生字句子圖 | 生活情境：湛藍的天空沒有一朵雲 | 512x512 | 80 | 50572 | 61440 | media-generation-3d-claymation-bright-saturated-0-9cc26fcd-a442-4dc3-8234-d05667a98ea2.webp |
| 94 | nani-g4-b-l09/1wlmvgb | nani-g4-b-l09 | 生字句子圖 | 生活情境：昨晚我做了一個有趣的夢 | 512x512 | 80 | 47772 | 61440 | media-generation-3d-claymation-bright-saturated-0-8d5b55ae-2d15-4e06-989a-2d9aaa7d4b49.webp |
| 95 | nani-g4-b-l09/1lmnr11 | nani-g4-b-l09 | 生字句子圖 | 生活情境：魔術師的表演像幻術一樣 | 512x512 | 75 | 59312 | 61440 | media-generation-edit-the-first-image-keep-the-0-57da4fac-c30f-4b3c-a379-fcf62acd1630.webp |
| 96 | nani-g4-b-l09/0j8rj2j | nani-g4-b-l09 | 生字句子圖 | 生活情境：我希望友誼能永遠長久 | 512x512 | 75 | 52434 | 61440 | media-generation-3d-claymation-bright-saturated-0-b0c500bd-7371-41dd-a54f-c41fef603ddd.webp |
| 97 | nani-g4-b-l09/17awcjv | nani-g4-b-l09 | 生字句子圖 | 生活情境：我們登上山頂看日出 | 512x512 | 80 | 53936 | 61440 | media-generation-3d-claymation-bright-saturated-0-9b275f1a-c062-498b-8917-3568954766f3.webp |
| 98 | nani-g4-b-l09/1bsnx5e | nani-g4-b-l09 | 生字句子圖 | 生活情境：他踏著輕快的步伐回家 | 512x512 | 80 | 57480 | 61440 | media-generation-3d-claymation-bright-saturated-0-e9a29341-6c12-4b92-bc19-7085fddbe6de.webp |
| 99 | nani-g4-b-l09/01wks55 | nani-g4-b-l09 | 生字句子圖 | 生活情境：請把名字填在表格上 | 512x512 | 80 | 31844 | 61440 | media-generation-3d-claymation-bright-saturated-0-a4b080eb-80a4-4254-b661-a29246cd3d0d.webp |
| 100 | nani-g4-b-l09/1wtfyqw | nani-g4-b-l09 | 生字句子圖 | 生活情境：媽媽呼喚我回家吃飯 | 512x512 | 80 | 59008 | 61440 | media-generation-3d-claymation-bright-saturated-0-5c9f8cb9-46f5-4f24-88fa-439c0a347322.webp |
| 101 | nani-g4-b-l09/0c83o4i | nani-g4-b-l09 | 生字句子圖 | 生活情境：這條小路曲折難走 | 512x512 | 75 | 60984 | 61440 | media-generation-3d-claymation-bright-saturated-0-442551b5-47aa-4589-bf36-3ba9b5036bf6.webp |
| 102 | nani-g4-b-l09/16xolzm | nani-g4-b-l09 | 生字句子圖 | 生活情境：他跑得汗流浹背 | 512x512 | 80 | 52398 | 61440 | media-generation-3d-claymation-bright-saturated-0-c048979b-4386-4cf5-8ab3-b116b67e6a43.webp |
| 103 | nani-g4-b-l09/17ujk00 | nani-g4-b-l09 | 生字句子圖 | 生活情境：爬完樓梯他喘得說不出話 | 512x512 | 80 | 47328 | 61440 | media-generation-3d-claymation-bright-saturated-0-f65dd4d5-874e-4f02-a515-da42a3824a91.webp |
| 104 | nani-g4-b-l09/10nf8vg | nani-g4-b-l09 | 生字句子圖 | 生活情境：隔天我們又去公園玩 | 512x512 | 80 | 49660 | 61440 | media-generation-3d-claymation-bright-saturated-0-0188d783-1aa0-426e-85bd-40b44f92e4be.webp |
| 105 | nani-g4-b-l09/0ld1v1o | nani-g4-b-l09 | 測驗圖 | 生活情境：海拔 | 512x512 | 80 | 55262 | 61440 | media-generation-3d-claymation-bright-saturated-0-0ec7736d-56cb-441e-8d75-afe80e82db83.webp |
| 106 | nani-g4-b-l09/1co355f | nani-g4-b-l09 | 測驗圖 | 生活情境：圖書館的海報上有一個大大的澈，遠遠就看得見 | 512x512 | 80 | 49056 | 61440 | media-generation-3d-claymation-bright-saturated-0-2bdb1f1a-d803-4211-9382-62975cae1cb7.webp |
| 107 | nani-g4-b-l09/0id93lu | nani-g4-b-l09 | 測驗圖 | 生活情境：湖泊邊有許多水鳥 | 512x512 | 75 | 60774 | 61440 | media-generation-3d-claymation-bright-saturated-0-17c508ff-9b1a-4653-8f1f-7bd597a77d74.webp |
| 108 | nani-g4-b-l09/1f9f08e | nani-g4-b-l09 | 測驗圖 | 生活情境：弟弟聽不懂海拔，我用生活中的例子解釋給他聽 | 512x512 | 80 | 54530 | 61440 | media-generation-3d-claymation-bright-saturated-0-8157d78c-b29d-45c4-920b-6651e9f5241f.webp |
| 109 | nani-g4-b-l09/09ch6hy | nani-g4-b-l09 | 測驗圖 | 生活情境：清澈的河水裡有小魚 | 512x512 | 70 | 57696 | 61440 | media-generation-3d-claymation-bright-saturated-0-0bfb9bde-570a-4e23-a87f-282cb8e00c4e.webp |
| 110 | nani-g4-b-l09/1bwvjw8 | nani-g4-b-l09 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出湛藍 | 512x512 | 80 | 46006 | 61440 | media-generation-3d-claymation-bright-saturated-0-52687838-e524-45fb-8f7e-c5bcd18ffffb.webp |
| 111 | nani-g4-b-l09/0qutl6y | nani-g4-b-l09 | 測驗圖 | 生活情境：海報上的湖泊字體很大，站在走廊也看得清楚 | 512x512 | 80 | 24200 | 61440 | media-generation-3d-claymation-bright-saturated-0-0784483c-a7ea-453d-b453-37384a992462.webp |
| 112 | nani-g4-b-l09/0gj12zw | nani-g4-b-l09 | 測驗圖 | 生活情境：夢幻 | 512x512 | 75 | 56926 | 61440 | media-generation-3d-claymation-bright-saturated-0-53c20971-9aae-4e5d-9d52-20df116bc645.webp |
| 113 | nani-g4-b-l09/1nljlpd | nani-g4-b-l09 | 測驗圖 | 生活情境：老師請大家用幻造一個短句，阿哲想了想才舉手 | 512x512 | 80 | 32688 | 61440 | media-generation-3d-claymation-bright-saturated-0-00eb4ff3-2044-458d-93a2-b8dec2495459.webp |
| 114 | nani-g4-b-l09/0uumyrj | nani-g4-b-l09 | 測驗圖 | 生活情境：登山 | 512x512 | 80 | 58532 | 61440 | media-generation-3d-claymation-bright-saturated-0-afcd3305-13f4-4d31-b3aa-a5f4dec44d88.webp |
| 115 | nani-g4-b-l09/07rqt2b | nani-g4-b-l09 | 測驗圖 | 生活情境：燈光讓夜晚變得夢幻 | 512x512 | 75 | 53922 | 61440 | media-generation-3d-claymation-bright-saturated-0-68c717f2-d9f6-49d2-b86d-845f05147f50.webp |
| 116 | nani-g4-b-l09/03g1mdh | nani-g4-b-l09 | 測驗圖 | 生活情境：小安在日記裡用了永續，句子讀起來很順 | 512x512 | 80 | 41572 | 61440 | media-generation-3d-claymation-bright-saturated-0-1a8a9b0e-6e71-4cb1-ad7b-6acd6d90a29a.webp |
| 117 | nani-g4-b-l09/0lc30ma | nani-g4-b-l09 | 測驗圖 | 生活情境：寫踏的時候，我先看清楚部件，再一筆一筆完成 | 512x512 | 80 | 43230 | 61440 | media-generation-3d-claymation-bright-saturated-0-a38e98c0-d20c-4272-881b-7f5fdc613da5.webp |
| 118 | nani-g4-b-l09/0k4hs75 | nani-g4-b-l09 | 測驗圖 | 生活情境：呼喚 | 512x512 | 75 | 55968 | 61440 | media-generation-3d-claymation-bright-saturated-0-867d7d6a-95bf-4f4e-b161-ea2a59b18fe5.webp |
| 119 | nani-g4-b-l09/1j27mdt | nani-g4-b-l09 | 測驗圖 | 生活情境：我在字典裡找到折，把它的意思抄進筆記本 | 512x512 | 80 | 41646 | 61440 | media-generation-3d-claymation-bright-saturated-0-a2d3b92d-b5c5-41a5-a1cc-788bf9320c69.webp |
| 120 | nani-g4-b-l09/1r97b1p | nani-g4-b-l09 | 測驗圖 | 生活情境：不要踩踏草地上的花 | 512x512 | 75 | 51166 | 61440 | media-generation-3d-claymation-bright-saturated-0-8a37f57a-84ef-4ef9-9970-375be878731c.webp |
| 121 | nani-g4-b-l09/05yxany | nani-g4-b-l09 | 測驗圖 | 生活情境：我在故事書裡看到呼喚，馬上把那一頁折起來做記號 | 512x512 | 80 | 46296 | 61440 | media-generation-3d-claymation-bright-saturated-0-3c7178ac-8dfd-4c4a-8f40-4b84fce24c0c.webp |
| 122 | nani-g4-b-l09/0fe4tm4 | nani-g4-b-l09 | 測驗圖 | 生活情境：曲折的山路要小心駕駛 | 512x512 | 75 | 54298 | 61440 | media-generation-3d-claymation-bright-saturated-0-65d8e820-f04d-4c6f-b3a7-fbd90f664874.webp |
| 123 | nani-g4-b-l09/0avab8x | nani-g4-b-l09 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了踩踏這個詞 | 512x512 | 80 | 50260 | 61440 | media-generation-3d-claymation-bright-saturated-0-50de9fba-c1ee-42c5-bc35-8b0bb5a7c89e.webp |
| 124 | nani-g4-b-l09/0w4u3v7 | nani-g4-b-l09 | 測驗圖 | 生活情境：氣喘如牛 | 512x512 | 75 | 51558 | 61440 | media-generation-3d-claymation-bright-saturated-0-53da8ecf-853f-4f13-a88c-c5405b00c397.webp |
| 125 | nani-g4-b-l09/0qes5jr | nani-g4-b-l09 | 測驗圖 | 生活情境：圖書館的海報上有一個大大的隔，遠遠就看得見 | 512x512 | 80 | 49184 | 61440 | media-generation-3d-claymation-bright-saturated-0-baa418cd-415f-4637-88c9-d00dcf951486.webp |
| 126 | nani-g4-b-l09/1i7dvd3 | nani-g4-b-l09 | 測驗圖 | 生活情境：老師問汗流浹背是什麼意思，大家紛紛舉手回答 | 512x512 | 80 | 36670 | 61440 | media-generation-3d-claymation-bright-saturated-0-f760773d-9863-4168-abad-14b1ec304819.webp |
| 127 | nani-g4-b-l09/1srgj21 | nani-g4-b-l09 | 測驗圖 | 生活情境：跑完步他氣喘如牛 | 512x512 | 80 | 47826 | 61440 | media-generation-3d-claymation-bright-saturated-0-6dc904c3-457b-4dda-9792-daa29314b89a.webp |
| 128 | nani-g4-b-l09/0nbakqe | nani-g4-b-l09 | 測驗圖 | 生活情境：朗讀比賽前，小文先把隔天多練習了幾次 | 512x512 | 80 | 47488 | 61440 | media-generation-3d-claymation-bright-saturated-0-97834ec7-9cf7-439f-bfe6-61c35fc54729.webp |
| 129 | nani-g4-b-l09/1vzx947 | nani-g4-b-l09 | 故事圖 | 故事《把垃圾帶下山》第1頁：暑假，小芸跟著登山隊去看高山湖泊。山路曲折， | 512x512 | 80 | 68434 | 122880 | media-generation-3d-claymation-bright-saturated-0-68bc2a1f-2711-4e31-9d66-aea256a653c9.webp |
| 130 | nani-g4-b-l09/10ulxhw | nani-g4-b-l09 | 故事圖 | 故事《把垃圾帶下山》第2頁：海拔越來越高，她走得汗流浹背，氣喘如牛， | 512x512 | 80 | 66232 | 122880 | media-generation-3d-claymation-bright-saturated-0-ce85a18a-b15f-4117-9009-be90d766c225.webp |
| 131 | nani-g4-b-l09/0tq13pz | nani-g4-b-l09 | 故事圖 | 故事《把垃圾帶下山》第3頁：差點想放棄。領隊呼喚大家停下來休息，填好登山紀錄，再慢慢踏穩每一步。隔天清晨， | 512x512 | 80 | 61936 | 122880 | media-generation-3d-claymation-bright-saturated-0-208b1686-051f-43f3-afa1-8d7461b1e967.webp |
| 132 | nani-g4-b-l09/0l3acv5 | nani-g4-b-l09 | 故事圖 | 故事《把垃圾帶下山》第4頁：他們終於到了湖邊，清澈的湖水映著湛藍的天空，美得像夢幻的圖畫。小芸想起老師說的永續， | 512x512 | 80 | 61422 | 122880 | media-generation-3d-claymation-bright-saturated-0-02cbef64-2970-4f00-b579-ef1ce68f3868.webp |
| 133 | nani-g4-b-l09/0oqfxpa | nani-g4-b-l09 | 故事圖 | 故事《把垃圾帶下山》第5頁：把地上的垃圾撿進袋子，帶下山去。她希望這片湖能永遠乾淨，讓後來的人也看見同樣的美景。 | 512x512 | 80 | 70068 | 122880 | media-generation-3d-claymation-bright-saturated-0-c99323ae-5543-4cc1-86b8-866b0af579ce.webp |
| 134 | nani-g4-b-l10/0f2kh6c | nani-g4-b-l10 | 生字句子圖 | 生活情境：聰慧的她很快想出辦法 | 512x512 | 80 | 39262 | 61440 | media-generation-3d-claymation-bright-saturated-0-7eda46f1-ff32-41ee-a8e5-3165bc9fdfeb.webp |
| 135 | nani-g4-b-l10/01ekzvl | nani-g4-b-l10 | 生字句子圖 | 生活情境：營火在夜裡慢慢燃燒 | 512x512 | 75 | 50836 | 61440 | media-generation-3d-claymation-bright-saturated-0-bf35df69-5286-4961-a6bb-3ee2c6087e3d.webp |
| 136 | nani-g4-b-l10/0m7mh5a | nani-g4-b-l10 | 生字句子圖 | 生活情境：小貓在紙箱裡誕生了 | 512x512 | 80 | 28796 | 61440 | media-generation-3d-claymation-bright-saturated-0-0e5a8b4f-f631-4ae2-9c47-d1522676a2e8.webp |
| 137 | nani-g4-b-l10/1978ybd | nani-g4-b-l10 | 生字句子圖 | 生活情境：請啟動這台小機器 | 512x512 | 80 | 46026 | 61440 | media-generation-3d-claymation-bright-saturated-0-14869ede-2bff-42b9-b26b-8e848a941107.webp |
| 138 | nani-g4-b-l10/10c0ak0 | nani-g4-b-l10 | 生字句子圖 | 生活情境：山裡的環境十分安靜 | 512x512 | 75 | 59704 | 61440 | media-generation-3d-claymation-bright-saturated-0-ce62776e-c0f8-420e-bb9a-ccd0d2dfd434.webp |
| 139 | nani-g4-b-l10/01tup8o | nani-g4-b-l10 | 生字句子圖 | 生活情境：考試前要把文具準備好 | 512x512 | 80 | 43490 | 61440 | media-generation-3d-claymation-bright-saturated-0-117cbba1-07fd-4a3a-b6f9-62cf4f8a95cb.webp |
| 140 | nani-g4-b-l10/1t763vw | nani-g4-b-l10 | 生字句子圖 | 生活情境：這張桌子是木材做的 | 512x512 | 80 | 48678 | 61440 | media-generation-3d-claymation-bright-saturated-0-d799d0b1-2f81-4cab-99aa-38af44035bc9.webp |
| 141 | nani-g4-b-l10/145y2me | nani-g4-b-l10 | 生字句子圖 | 生活情境：出門記得攜帶雨傘 | 512x512 | 80 | 43882 | 61440 | media-generation-3d-claymation-bright-saturated-0-2811bbbf-5007-45e6-ac06-6a27bd243054.webp |
| 142 | nani-g4-b-l10/1fdfdrw | nani-g4-b-l10 | 生字句子圖 | 生活情境：我和朋友保持聯繫 | 512x512 | 80 | 43010 | 61440 | media-generation-3d-claymation-bright-saturated-0-528904e7-ffe9-4d3d-aabb-1d9b9476d959.webp |
| 143 | nani-g4-b-l10/1db4ipu | nani-g4-b-l10 | 生字句子圖 | 生活情境：聯絡簿要每天給家長簽名 | 512x512 | 80 | 34626 | 61440 | media-generation-3d-claymation-bright-saturated-0-67125426-148c-4570-a268-dbc1aaeea63f.webp |
| 144 | nani-g4-b-l10/0x8k52y | nani-g4-b-l10 | 生字句子圖 | 生活情境：他們彼此互相照顧 | 512x512 | 80 | 49506 | 61440 | media-generation-3d-claymation-bright-saturated-0-0f2b6f67-e005-4fe5-8b96-6e452e773b58.webp |
| 145 | nani-g4-b-l10/161x7wj | nani-g4-b-l10 | 生字句子圖 | 生活情境：漁夫把網撒向海面 | 512x512 | 75 | 52146 | 61440 | media-generation-3d-claymation-bright-saturated-0-6a1f92c8-0ef1-4ff3-a7d2-62bb6e9fb6fc.webp |
| 146 | nani-g4-b-l10/1n93fpe | nani-g4-b-l10 | 生字句子圖 | 生活情境：我們計畫週末去爬山 | 512x512 | 80 | 50070 | 61440 | media-generation-3d-claymation-bright-saturated-0-27e65df6-80ce-4064-850b-05f5daa74aaa.webp |
| 147 | nani-g4-b-l10/1lmnv2j | nani-g4-b-l10 | 生字句子圖 | 生活情境：按下這個鍵就能開燈 | 512x512 | 80 | 38444 | 61440 | media-generation-3d-claymation-bright-saturated-0-b91de5f1-c928-4f5d-a6fd-f3c755e5ea76.webp |
| 148 | nani-g4-b-l10/12r3l60 | nani-g4-b-l10 | 測驗圖 | 生活情境：點燃 | 512x512 | 80 | 45348 | 61440 | media-generation-3d-claymation-bright-saturated-0-764b5393-3086-400c-8f4e-89190371b2f6.webp |
| 149 | nani-g4-b-l10/06two6i | nani-g4-b-l10 | 測驗圖 | 生活情境：我把誕和它的注音一起念給媽媽聽 | 512x512 | 80 | 46354 | 61440 | media-generation-3d-claymation-bright-saturated-0-9b09a82a-be58-4379-b179-f0bd1cac55e9.webp |
| 150 | nani-g4-b-l10/1xghz32 | nani-g4-b-l10 | 測驗圖 | 生活情境：遇到困難時要用智慧解決 | 512x512 | 80 | 50418 | 61440 | media-generation-3d-claymation-bright-saturated-0-f80a7843-0809-41df-b30f-e737bbe96549.webp |
| 151 | nani-g4-b-l10/06oo48t | nani-g4-b-l10 | 測驗圖 | 生活情境：這次寫作我用了點燃，老師在旁邊畫了一個圈 | 512x512 | 80 | 36326 | 61440 | media-generation-3d-claymation-bright-saturated-0-39e77264-8f8e-43f1-b5ac-bff866b970eb.webp |
| 152 | nani-g4-b-l10/02ks1yi | nani-g4-b-l10 | 測驗圖 | 生活情境：新的小生命在春天誕生 | 512x512 | 75 | 52866 | 61440 | media-generation-3d-claymation-bright-saturated-0-96c04d0e-fd2a-449d-b74a-7a3b0d4a0c90.webp |
| 153 | nani-g4-b-l10/0nxjyv0 | nani-g4-b-l10 | 測驗圖 | 生活情境：老師把開啟寫在白板上，請我們一起讀兩遍 | 512x512 | 80 | 29206 | 61440 | media-generation-3d-claymation-bright-saturated-0-d9b7e347-1d7f-414a-94f0-0d6281213bd7.webp |
| 154 | nani-g4-b-l10/0xskzqi | nani-g4-b-l10 | 測驗圖 | 生活情境：弟弟聽不懂智慧，我用生活中的例子解釋給他聽 | 512x512 | 80 | 44034 | 61440 | media-generation-3d-claymation-bright-saturated-0-8da0d324-c606-492b-b42b-d5f07717d177.webp |
| 155 | nani-g4-b-l10/14a1apu | nani-g4-b-l10 | 測驗圖 | 生活情境：困境 | 512x512 | 75 | 51320 | 61440 | media-generation-3d-claymation-bright-saturated-0-ac0a016a-90a0-4378-b078-5c3efc5bf4c2.webp |
| 156 | nani-g4-b-l10/165d9rg | nani-g4-b-l10 | 測驗圖 | 生活情境：我在卡片角落畫了一個小框，裡面端端正正寫著考 | 512x512 | 80 | 34674 | 61440 | media-generation-3d-claymation-bright-saturated-0-6f87ee52-6bf3-47db-b4a8-55dfa42caee0.webp |
| 157 | nani-g4-b-l10/0q4z7sl | nani-g4-b-l10 | 測驗圖 | 生活情境：攜帶 | 512x512 | 80 | 61094 | 61440 | media-generation-3d-claymation-bright-saturated-0-27166bcf-450a-4311-8075-cc39ce2ee759.webp |
| 158 | nani-g4-b-l10/17sl6qe | nani-g4-b-l10 | 測驗圖 | 生活情境：身處困境也不能放棄希望 | 512x512 | 75 | 56078 | 61440 | media-generation-3d-claymation-bright-saturated-0-7cf504ac-ec2f-4bfc-8728-9b32a5551cca.webp |
| 159 | nani-g4-b-l10/1m0b335 | nani-g4-b-l10 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了思考這個詞 | 512x512 | 80 | 35128 | 61440 | media-generation-3d-claymation-bright-saturated-0-9f009ec9-7420-49b0-9c81-1b656531cd6c.webp |
| 160 | nani-g4-b-l10/1hv3ot3 | nani-g4-b-l10 | 測驗圖 | 生活情境：做風箏需要準備材料 | 512x512 | 80 | 45532 | 61440 | media-generation-3d-claymation-bright-saturated-0-e318484c-8a45-48e2-b4e5-fd265c249463.webp |
| 161 | nani-g4-b-l10/1nfz68z | nani-g4-b-l10 | 測驗圖 | 生活情境：妹妹學會攜帶以後，回家就說給奶奶聽 | 512x512 | 80 | 46730 | 61440 | media-generation-3d-claymation-bright-saturated-0-f5959c06-d46d-44f9-9f3a-9b8f02a7073a.webp |
| 162 | nani-g4-b-l10/0t21flx | nani-g4-b-l10 | 測驗圖 | 生活情境：我在故事書裡看到材料，馬上把那一頁折起來做記號 | 512x512 | 80 | 44850 | 61440 | media-generation-3d-claymation-bright-saturated-0-c86a0e18-9706-41fb-a538-1a9e0c0e5e26.webp |
| 163 | nani-g4-b-l10/0r8ydup | nani-g4-b-l10 | 測驗圖 | 生活情境：小組比賽認字時，輪到聯這一張，大家都安靜下來想 | 512x512 | 80 | 41668 | 61440 | media-generation-3d-claymation-bright-saturated-0-f088a8ec-c83d-4ae4-b863-68c5fb561119.webp |
| 164 | nani-g4-b-l10/09uxce7 | nani-g4-b-l10 | 測驗圖 | 生活情境：彼此 | 512x512 | 80 | 56354 | 61440 | media-generation-3d-claymation-bright-saturated-0-1d1f4ea4-250e-4666-804c-23c00b70fe4f.webp |
| 165 | nani-g4-b-l10/037g0ik | nani-g4-b-l10 | 測驗圖 | 生活情境：有事請打電話聯絡我 | 512x512 | 80 | 50624 | 61440 | media-generation-3d-claymation-bright-saturated-0-fc9e48ce-d624-4a53-ade5-76d42f30ba01.webp |
| 166 | nani-g4-b-l10/1b1zh65 | nani-g4-b-l10 | 測驗圖 | 生活情境：我把彼此抄在語詞卡上，背面還畫了小圖 | 512x512 | 80 | 45166 | 61440 | media-generation-3d-claymation-bright-saturated-0-6d4a0858-fc36-47eb-a317-e131e7e55bc6.webp |
| 167 | nani-g4-b-l10/1v7biqx | nani-g4-b-l10 | 測驗圖 | 生活情境：黑板上只剩下網還沒被圈起來，小文趕快補上 | 512x512 | 80 | 25968 | 61440 | media-generation-3d-claymation-bright-saturated-0-b6b52da4-2237-485d-9dad-cf317cb90a0e.webp |
| 168 | nani-g4-b-l10/1hf1drw | nani-g4-b-l10 | 測驗圖 | 生活情境：關鍵 | 512x512 | 80 | 44044 | 61440 | media-generation-3d-claymation-bright-saturated-0-94abe1a5-24bc-41de-a0fe-1567bb02e49d.webp |
| 169 | nani-g4-b-l10/0itg89u | nani-g4-b-l10 | 測驗圖 | 生活情境：網路讓我們查資料更方便 | 512x512 | 80 | 42506 | 61440 | media-generation-3d-claymation-bright-saturated-0-9e511f84-55a0-4e5e-b040-ee3ac21e308e.webp |
| 170 | nani-g4-b-l10/16v4o52 | nani-g4-b-l10 | 測驗圖 | 生活情境：海報上的計算機字體很大，站在走廊也看得清楚 | 512x512 | 80 | 34314 | 61440 | media-generation-3d-claymation-bright-saturated-0-e55b55ab-ae04-4440-8b45-7784ca46be93.webp |
| 171 | nani-g4-b-l10/12ujtwl | nani-g4-b-l10 | 測驗圖 | 生活情境：努力練習是成功的關鍵 | 512x512 | 80 | 59028 | 61440 | media-generation-3d-claymation-bright-saturated-0-c1982b50-0d8b-4a27-84c9-b6b14aea3797.webp |
| 172 | nani-g4-b-l10/0hyfvcc | nani-g4-b-l10 | 故事圖 | 故事《小燈塔的誕生》第1頁：阿哲的爺爺住在山裡，晚上常因停電陷入困境。阿哲想用智慧幫忙， | 512x512 | 80 | 56152 | 122880 | media-generation-3d-claymation-bright-saturated-0-b09325ec-bba1-42e2-aafc-a2f41e73bce9.webp |
| 173 | nani-g4-b-l10/1xfsgp8 | nani-g4-b-l10 | 故事圖 | 故事《小燈塔的誕生》第2頁：他點燃小蠟燭，開啟筆記本思考：能不能做一盞不用插電的燈？ | 512x512 | 80 | 46884 | 122880 | media-generation-3d-claymation-bright-saturated-0-74aff398-32fe-48fd-9c82-9570cbad6ea8.webp |
| 174 | nani-g4-b-l10/1s3t6zu | nani-g4-b-l10 | 故事圖 | 故事《小燈塔的誕生》第3頁：他收集舊材料，攜帶工具到爺爺家，還用網路聯絡表姐，請她用計算機幫忙算電量。 | 512x512 | 80 | 62374 | 122880 | media-generation-3d-claymation-bright-saturated-0-a34c50a1-b59f-4886-abed-f43928909926.webp |
| 175 | nani-g4-b-l10/0qgm8ny | nani-g4-b-l10 | 故事圖 | 故事《小燈塔的誕生》第4頁：彼此討論後，關鍵在於太陽能板的角度。幾天後，一盞小燈塔誕生了，按下開關鍵，暖光照亮院子。爺爺笑著說， | 512x512 | 80 | 47594 | 122880 | media-generation-3d-claymation-bright-saturated-0-902864ae-f102-4240-bd12-9891f7a509fc.webp |
| 176 | nani-g4-b-l10/1hbt2n4 | nani-g4-b-l10 | 故事圖 | 故事《小燈塔的誕生》第5頁：這是全家最棒的發明。從那天起，每到夜晚，小燈塔就陪爺爺讀書、喝茶，也提醒阿哲：好點子常常來自生活裡的小困擾。 | 512x512 | 80 | 45416 | 122880 | media-generation-3d-claymation-bright-saturated-0-3ba33e5b-6974-44e3-8f1d-4869b3df094a.webp |
| 177 | nani-g4-b-l11/0sswpas | nani-g4-b-l11 | 生字句子圖 | 生活情境：她照著樂譜練習鋼琴 | 512x512 | 80 | 51416 | 61440 | media-generation-3d-claymation-bright-saturated-0-a7dd4fd5-1550-4541-8933-df64e20cf1fa.webp |
| 178 | nani-g4-b-l11/13jlea1 | nani-g4-b-l11 | 生字句子圖 | 生活情境：欄杆旁種著一排小花 | 512x512 | 80 | 61342 | 61440 | media-generation-3d-claymation-bright-saturated-0-ba9b0c02-3923-4ae4-a862-c6b0136eafe9.webp |
| 179 | nani-g4-b-l11/1n0q7pd | nani-g4-b-l11 | 生字句子圖 | 生活情境：媽媽煎了一盤香香的魚 | 512x512 | 80 | 51922 | 61440 | media-generation-3d-claymation-bright-saturated-0-86d4b7bc-7b54-4fac-8a3a-d4ca2a30805f.webp |
| 180 | nani-g4-b-l11/1dp1oz1 | nani-g4-b-l11 | 生字句子圖 | 生活情境：廚房裡飄出飯菜香 | 512x512 | 75 | 57514 | 61440 | media-generation-3d-claymation-bright-saturated-0-435a6a26-45ef-4d83-a0a7-4efd7c340335.webp |
| 181 | nani-g4-b-l11/1kuavfp | nani-g4-b-l11 | 生字句子圖 | 生活情境：他在草地裡尋找鑰匙 | 512x512 | 75 | 56144 | 61440 | media-generation-3d-claymation-bright-saturated-0-6dc4a2e3-74b4-4f7e-a66e-06da31c01846.webp |
| 182 | nani-g4-b-l11/051rnu8 | nani-g4-b-l11 | 生字句子圖 | 生活情境：小狗的耳朵很靈敏 | 512x512 | 80 | 55308 | 61440 | media-generation-3d-claymation-bright-saturated-0-6ef6240d-24f8-4598-a951-9fa9e345a5eb.webp |
| 183 | nani-g4-b-l11/02o2nr6 | nani-g4-b-l11 | 生字句子圖 | 生活情境：烏龜把頭縮進殼裡 | 512x512 | 75 | 51020 | 61440 | media-generation-3d-claymation-bright-saturated-0-04c3bb47-99b5-4465-9bf6-1c4a4717dbb5.webp |
| 184 | nani-g4-b-l11/0kthdgm | nani-g4-b-l11 | 生字句子圖 | 生活情境：我們這一組負責打掃 | 512x512 | 80 | 43294 | 61440 | media-generation-3d-claymation-bright-saturated-0-00e7987e-ca79-40e9-be4a-1d7aedf3c741.webp |
| 185 | nani-g4-b-l11/10jn0yf | nani-g4-b-l11 | 生字句子圖 | 生活情境：木匠把椅子修好了 | 512x512 | 80 | 47684 | 61440 | media-generation-3d-claymation-bright-saturated-0-ff43575b-c2b2-4863-9edf-9b16cd335fe0.webp |
| 186 | nani-g4-b-l11/1lqcuc9 | nani-g4-b-l11 | 生字句子圖 | 生活情境：大樹下有一片涼爽的樹蔭 | 512x512 | 75 | 54084 | 61440 | media-generation-3d-claymation-bright-saturated-0-0bf0d75b-5621-4154-acd4-cf40617cf9b4.webp |
| 187 | nani-g4-b-l11/0k5n68z | nani-g4-b-l11 | 生字句子圖 | 生活情境：他悠閒地在公園散步 | 512x512 | 80 | 60982 | 61440 | media-generation-3d-claymation-bright-saturated-0-902529cf-db0a-4e88-ae74-224d8f738c52.webp |
| 188 | nani-g4-b-l11/1k341ww | nani-g4-b-l11 | 生字句子圖 | 生活情境：這座橋的結構很堅固 | 512x512 | 65 | 61428 | 61440 | media-generation-3d-claymation-bright-saturated-0-51265192-3372-4e7b-a958-b45925fa3833.webp |
| 189 | nani-g4-b-l11/1djdjaa | nani-g4-b-l11 | 生字句子圖 | 生活情境：大家集合在操場中央 | 512x512 | 80 | 47360 | 61440 | media-generation-3d-claymation-bright-saturated-0-6732cea8-cc87-4dc1-a334-da6882149062.webp |
| 190 | nani-g4-b-l11/1no87ke | nani-g4-b-l11 | 生字句子圖 | 生活情境：他決定改掉遲到的習慣 | 512x512 | 80 | 47460 | 61440 | media-generation-3d-claymation-bright-saturated-0-cc91e8e4-c882-49ec-8877-1b2a8b49b9c4.webp |
| 191 | nani-g4-b-l11/1gd7463 | nani-g4-b-l11 | 測驗圖 | 生活情境：跨欄 | 512x512 | 80 | 41828 | 61440 | media-generation-3d-claymation-bright-saturated-0-fce43cd9-4815-4deb-b266-20413f745c09.webp |
| 192 | nani-g4-b-l11/0jra1gf | nani-g4-b-l11 | 測驗圖 | 生活情境：小安在生字簿上慢慢寫煎，寫完還檢查了一次筆畫 | 512x512 | 80 | 43992 | 61440 | media-generation-3d-claymation-bright-saturated-0-4dcf0bf0-5675-4b4a-87df-a51b0d59b7df.webp |
| 193 | nani-g4-b-l11/1tehl7i | nani-g4-b-l11 | 測驗圖 | 生活情境：音符整齊地排在五線譜上 | 512x512 | 80 | 47500 | 61440 | media-generation-3d-claymation-bright-saturated-0-b43ed190-d550-4245-b4d6-dec1d4029e77.webp |
| 194 | nani-g4-b-l11/01foajs | nani-g4-b-l11 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出跨欄 | 512x512 | 80 | 38750 | 61440 | media-generation-3d-claymation-bright-saturated-0-4d5a93b9-43ff-4844-815b-393a4fdb6650.webp |
| 195 | nani-g4-b-l11/1t7fhzo | nani-g4-b-l11 | 測驗圖 | 生活情境：廚師正在準備晚餐 | 512x512 | 80 | 51268 | 61440 | media-generation-3d-claymation-bright-saturated-0-2eb69df4-a93c-46f8-b190-adf56a9133aa.webp |
| 196 | nani-g4-b-l11/1kogkkc | nani-g4-b-l11 | 測驗圖 | 生活情境：這次寫作我用了五線譜，老師在旁邊畫了一個圈 | 512x512 | 80 | 42344 | 61440 | media-generation-3d-claymation-bright-saturated-0-da8531b7-55c5-492a-aaed-e3cd892cf497.webp |
| 197 | nani-g4-b-l11/1gyt0ts | nani-g4-b-l11 | 測驗圖 | 生活情境：找尋 | 512x512 | 75 | 53612 | 61440 | media-generation-3d-claymation-bright-saturated-0-461bbb5e-4a6d-4876-a7a2-ef39cb004cfb.webp |
| 198 | nani-g4-b-l11/17iq5ce | nani-g4-b-l11 | 測驗圖 | 生活情境：妹妹指著招牌上的靈，開心地說她認得這個字 | 512x512 | 80 | 46768 | 61440 | media-generation-3d-claymation-bright-saturated-0-1d02d46a-f25d-4d79-8125-f804e726e039.webp |
| 199 | nani-g4-b-l11/0gne05f | nani-g4-b-l11 | 測驗圖 | 生活情境：組合 | 512x512 | 80 | 42120 | 61440 | media-generation-3d-claymation-bright-saturated-0-9e8b0b7f-dea1-420a-bbc0-455c8bd699d0.webp |
| 200 | nani-g4-b-l11/16e0xq2 | nani-g4-b-l11 | 測驗圖 | 生活情境：小安在日記裡用了找尋，句子讀起來很順 | 512x512 | 80 | 42068 | 61440 | media-generation-3d-claymation-bright-saturated-0-c05cf1eb-dae0-43fd-93db-5d0ff19eb050.webp |
| 201 | nani-g4-b-l11/1pfpozy | nani-g4-b-l11 | 測驗圖 | 生活情境：散步時他忽然有了靈感 | 512x512 | 80 | 47798 | 61440 | media-generation-3d-claymation-bright-saturated-0-dcebcb74-db8e-467f-a6fb-af9634476dfc.webp |
| 202 | nani-g4-b-l11/1r0lxdl | nani-g4-b-l11 | 測驗圖 | 生活情境：我在故事書裡看到縮小，馬上把那一頁折起來做記號 | 512x512 | 80 | 50690 | 61440 | media-generation-3d-claymation-bright-saturated-0-474266fd-a93b-4ea8-a113-67da9646a702.webp |
| 203 | nani-g4-b-l11/1fzodgw | nani-g4-b-l11 | 測驗圖 | 生活情境：把積木組合成立體城堡 | 512x512 | 80 | 40730 | 61440 | media-generation-3d-claymation-bright-saturated-0-86be9552-bff3-42e4-a6b0-b6d55ffb4e7a.webp |
| 204 | nani-g4-b-l11/0zc221h | nani-g4-b-l11 | 測驗圖 | 生活情境：妹妹學會組合以後，回家就說給奶奶聽 | 512x512 | 80 | 44114 | 61440 | media-generation-3d-claymation-bright-saturated-0-310b3bb2-9cb1-4423-ae45-3d85ec5d6b1a.webp |
| 205 | nani-g4-b-l11/1fguu35 | nani-g4-b-l11 | 測驗圖 | 生活情境：爺爺把匠寫在春聯紙上，字跡又大又清楚 | 512x512 | 80 | 42798 | 61440 | media-generation-3d-claymation-bright-saturated-0-f33cc2a9-67a7-4d3b-8ecb-819ec3d4ad10.webp |
| 206 | nani-g4-b-l11/0eazy0l | nani-g4-b-l11 | 測驗圖 | 生活情境：悠閒 | 512x512 | 80 | 55618 | 61440 | media-generation-3d-claymation-bright-saturated-0-1312e136-f1a7-4b9b-bebc-8c77b78eb7b9.webp |
| 207 | nani-g4-b-l11/02g1ym6 | nani-g4-b-l11 | 測驗圖 | 生活情境：老師問匠心獨具是什麼意思，大家紛紛舉手回答 | 512x512 | 80 | 46498 | 61440 | media-generation-3d-claymation-bright-saturated-0-6cd18b62-ca23-462a-8228-18e25bff3eb0.webp |
| 208 | nani-g4-b-l11/1uhlnoo | nani-g4-b-l11 | 測驗圖 | 生活情境：夏天的綠蔭下很涼快 | 512x512 | 80 | 59412 | 61440 | media-generation-3d-claymation-bright-saturated-0-0c5d06e7-6565-48aa-b503-275a95f80833.webp |
| 209 | nani-g4-b-l11/10rj3z8 | nani-g4-b-l11 | 測驗圖 | 生活情境：弟弟練習寫構，雖然歪歪的，還是很得意 | 512x512 | 80 | 36914 | 61440 | media-generation-3d-claymation-bright-saturated-0-ac597d4d-b804-4f10-960f-eaca387bdd7c.webp |
| 210 | nani-g4-b-l11/13saoy8 | nani-g4-b-l11 | 測驗圖 | 生活情境：改變 | 512x512 | 80 | 60044 | 61440 | media-generation-3d-claymation-bright-saturated-0-fe9f1e10-6f35-4443-ae6a-e05c6572b6a3.webp |
| 211 | nani-g4-b-l11/1q5voe1 | nani-g4-b-l11 | 測驗圖 | 生活情境：朗讀比賽前，小文先把構思多練習了幾次 | 512x512 | 80 | 41754 | 61440 | media-generation-3d-claymation-bright-saturated-0-ba774bcc-a179-47b9-a2e1-98477ce5403c.webp |
| 212 | nani-g4-b-l11/0s9bsvo | nani-g4-b-l11 | 測驗圖 | 生活情境：她收集各國的郵票 | 512x512 | 80 | 61416 | 61440 | media-generation-3d-claymation-bright-saturated-0-4d5e3546-7545-4400-a62e-bb6a0af238e3.webp |
| 213 | nani-g4-b-l11/0fj43ju | nani-g4-b-l11 | 測驗圖 | 生活情境：弟弟聽不懂改變，我用生活中的例子解釋給他聽 | 512x512 | 80 | 53350 | 61440 | media-generation-3d-claymation-bright-saturated-0-ff35c5c3-f257-4393-9629-cea13ffd29af.webp |
| 214 | nani-g4-b-l11/10lblxe | nani-g4-b-l11 | 故事圖 | 故事《樹蔭下的小音樂會》第1頁：小芸在綠蔭下收集落葉，想構思一場小音樂會。她把葉子按大小組合，貼在五線譜旁邊當裝飾。 | 512x512 | 80 | 59058 | 122880 | media-generation-3d-claymation-bright-saturated-0-b482beb2-b84a-4067-be3b-49367544dd2f.webp |
| 215 | nani-g4-b-l11/1770ory | nani-g4-b-l11 | 故事圖 | 故事《樹蔭下的小音樂會》第2頁：廚師叔叔煎好蛋餅，端來給大家當點心；跨欄選手阿凱也來幫忙搬椅子。 | 512x512 | 80 | 57388 | 122880 | media-generation-3d-claymation-bright-saturated-0-b4ddffa0-2f78-43cf-a5aa-11620fd9067b.webp |
| 216 | nani-g4-b-l11/15q9hdn | nani-g4-b-l11 | 故事圖 | 故事《樹蔭下的小音樂會》第3頁：忽然一陣風吹來，譜架縮小了似的倒向一邊，小芸找尋靈感，把落葉排成音符的形狀。 | 512x512 | 80 | 60734 | 122880 | media-generation-3d-claymation-bright-saturated-0-f06f8f53-73bd-4595-baaf-e43c5361fd8f.webp |
| 217 | nani-g4-b-l11/18zfqy6 | nani-g4-b-l11 | 故事圖 | 故事《樹蔭下的小音樂會》第4頁：大家覺得匠心獨具，悠閒地坐在樹下聽她吹直笛。小小的改變，讓平凡的下午變得驚奇。 | 512x512 | 80 | 63138 | 122880 | media-generation-3d-claymation-bright-saturated-0-4bd63254-62ee-43dc-be98-a0870f16139e.webp |
| 218 | nani-g4-b-l11/1ehd6xl | nani-g4-b-l11 | 故事圖 | 故事《樹蔭下的小音樂會》第5頁：原來只要用心觀察，身邊的小事物也能帶來大大的快樂，大家約好下週再辦一次。 | 512x512 | 80 | 58118 | 122880 | media-generation-3d-claymation-bright-saturated-0-20b06ae7-f31b-4b9f-b921-187830177077.webp |
| 219 | nani-g4-b-l12/0pqnxsy | nani-g4-b-l12 | 生字句子圖 | 生活情境：故事裡的巫婆住在森林裡 | 512x512 | 75 | 61134 | 61440 | media-generation-3d-claymation-bright-saturated-0-b04a7466-a7f1-42f3-b325-da9f10f90083.webp |
| 220 | nani-g4-b-l12/1561c15 | nani-g4-b-l12 | 生字句子圖 | 生活情境：老樹慢慢衰敗枯萎了 | 512x512 | 60 | 58656 | 61440 | media-generation-3d-claymation-bright-saturated-0-91a9e6cf-b698-4ba4-b04e-4a0fb7aec309.webp |
| 221 | nani-g4-b-l12/0un19an | nani-g4-b-l12 | 生字句子圖 | 生活情境：裁判宣布比賽結果 | 512x512 | 80 | 44340 | 61440 | media-generation-3d-claymation-bright-saturated-0-47bad04e-d960-4032-b2ad-022414620350.webp |
| 222 | nani-g4-b-l12/198iedy | nani-g4-b-l12 | 生字句子圖 | 生活情境：乾旱讓田地裂開了 | 512x512 | 60 | 59214 | 61440 | media-generation-3d-claymation-bright-saturated-0-f491f21c-2bde-4120-a738-91a76a525234.webp |
| 223 | nani-g4-b-l12/0a6l7dz | nani-g4-b-l12 | 生字句子圖 | 生活情境：老師引導我們做實驗 | 512x512 | 80 | 39736 | 61440 | media-generation-3d-claymation-bright-saturated-0-1def61cc-7b2d-44ba-92db-6612cad2d83e.webp |
| 224 | nani-g4-b-l12/0eyh1km | nani-g4-b-l12 | 生字句子圖 | 生活情境：火災發生時要快逃生 | 512x512 | 80 | 46802 | 61440 | media-generation-3d-claymation-bright-saturated-0-7ba80e06-4b00-456b-a9ac-07a549ad69fa.webp |
| 225 | nani-g4-b-l12/09dxwe7 | nani-g4-b-l12 | 生字句子圖 | 生活情境：她把衣服疊得整整齊齊 | 512x512 | 80 | 48300 | 61440 | media-generation-3d-claymation-bright-saturated-0-d0bbcf05-0d84-4e04-a0e4-c598d69c3f4b.webp |
| 226 | nani-g4-b-l12/1v2spqk | nani-g4-b-l12 | 生字句子圖 | 生活情境：車輪陷進泥巴裡了 | 512x512 | 75 | 54984 | 61440 | media-generation-3d-claymation-bright-saturated-0-3503d21b-baaf-45cb-9798-60b9a303d57d.webp |
| 227 | nani-g4-b-l12/13b2cnf | nani-g4-b-l12 | 生字句子圖 | 生活情境：小苗還很弱要小心照顧 | 512x512 | 80 | 53588 | 61440 | media-generation-3d-claymation-bright-saturated-0-6a4091c2-3312-4ccb-974a-c7df561b8025.webp |
| 228 | nani-g4-b-l12/0vn388g | nani-g4-b-l12 | 生字句子圖 | 生活情境：桌子的另一端放著花瓶 | 512x512 | 75 | 55902 | 61440 | media-generation-3d-claymation-bright-saturated-0-2a459219-b825-4a7a-8c51-1babd4ed2bc0.webp |
| 229 | nani-g4-b-l12/1w1pn08 | nani-g4-b-l12 | 生字句子圖 | 生活情境：他的魂魄好像被嚇飛了 | 512x512 | 80 | 53122 | 61440 | media-generation-3d-claymation-bright-saturated-0-98c4293a-c604-43ed-bd22-d5f5da076ee8.webp |
| 230 | nani-g4-b-l12/0uuq35l | nani-g4-b-l12 | 生字句子圖 | 生活情境：同學們聚在一起討論 | 512x512 | 80 | 40214 | 61440 | media-generation-3d-claymation-bright-saturated-0-2ad06440-2fa7-4c83-946c-1b79bd689f96.webp |
| 231 | nani-g4-b-l12/1oxjkze | nani-g4-b-l12 | 生字句子圖 | 生活情境：沿著這條路順著走就到了 | 512x512 | 70 | 58498 | 61440 | media-generation-3d-claymation-bright-saturated-0-c6aca9f9-60e9-416c-84b9-a94a1ef2fb1d.webp |
| 232 | nani-g4-b-l12/0z21rrg | nani-g4-b-l12 | 生字句子圖 | 生活情境：夜晚的村莊十分寧靜 | 512x512 | 75 | 56450 | 61440 | media-generation-3d-claymation-bright-saturated-0-08cd37b6-2747-4e32-a1ed-4cf389d73edb.webp |
| 233 | nani-g4-b-l12/05qfe1s | nani-g4-b-l12 | 生字句子圖 | 生活情境：請詳細說明事情的經過 | 512x512 | 80 | 35468 | 61440 | media-generation-3d-claymation-bright-saturated-0-6a37a7eb-ec9d-485a-9b85-80d05ce7f92c.webp |
| 234 | nani-g4-b-l12/1rt36fw | nani-g4-b-l12 | 測驗圖 | 生活情境：衰老 | 512x512 | 70 | 59484 | 61440 | media-generation-3d-claymation-bright-saturated-0-0747d96a-babb-47f8-b589-6ba9864c2690.webp |
| 235 | nani-g4-b-l12/00c2324 | nani-g4-b-l12 | 測驗圖 | 生活情境：老師請大家用判造一個短句，阿哲想了想才舉手 | 512x512 | 80 | 40050 | 61440 | media-generation-3d-claymation-bright-saturated-0-df8dc51f-1b7b-481a-9a9b-2f82c5f05f46.webp |
| 236 | nani-g4-b-l12/07zgygz | nani-g4-b-l12 | 測驗圖 | 生活情境：衰老的爺爺走路很慢 | 512x512 | 80 | 57086 | 61440 | media-generation-3d-claymation-bright-saturated-0-f610f2e4-8a4f-4a63-a10e-4f58013f548f.webp |
| 237 | nani-g4-b-l12/089hz6r | nani-g4-b-l12 | 測驗圖 | 生活情境：老師把判斷寫在白板上，請我們一起讀兩遍 | 512x512 | 80 | 37734 | 61440 | media-generation-3d-claymation-bright-saturated-0-29e95db7-38a9-4850-a9b1-355be626a71e.webp |
| 238 | nani-g4-b-l12/1pkg28g | nani-g4-b-l12 | 測驗圖 | 生活情境：乾旱使農作物枯死了 | 512x512 | 60 | 60132 | 61440 | media-generation-3d-claymation-bright-saturated-0-ed0ee1f2-44c0-4045-8b11-ca1fbaa3f102.webp |
| 239 | nani-g4-b-l12/00ovuon | nani-g4-b-l12 | 測驗圖 | 生活情境：生病後他的身體很衰弱 | 512x512 | 80 | 40886 | 61440 | media-generation-3d-claymation-bright-saturated-0-42d9494b-5969-4ac1-8d5f-7e20baf5a970.webp |
| 240 | nani-g4-b-l12/1py8z9b | nani-g4-b-l12 | 測驗圖 | 生活情境：小組造詞接力時，輪到我們說出衰老 | 512x512 | 80 | 55204 | 61440 | media-generation-3d-claymation-bright-saturated-0-e7e32b2e-6330-4cb1-b13c-71397cc5eb4f.webp |
| 241 | nani-g4-b-l12/1mpf7ep | nani-g4-b-l12 | 測驗圖 | 生活情境：老師問衰弱是什麼意思，大家紛紛舉手回答 | 512x512 | 80 | 42724 | 61440 | media-generation-3d-claymation-bright-saturated-0-b7820d48-0960-42fd-90bc-e468bb5f2a50.webp |
| 242 | nani-g4-b-l12/1kfy59p | nani-g4-b-l12 | 測驗圖 | 生活情境：導致 | 512x512 | 80 | 44508 | 61440 | media-generation-3d-claymation-bright-saturated-0-e8b768c6-b5b7-431f-a54e-5ffd6acea8e1.webp |
| 243 | nani-g4-b-l12/1igawvc | nani-g4-b-l12 | 測驗圖 | 生活情境：寫災的時候，我先看清楚部件，再一筆一筆完成 | 512x512 | 80 | 43286 | 61440 | media-generation-3d-claymation-bright-saturated-0-110632f2-d69a-4556-8476-031381711e26.webp |
| 244 | nani-g4-b-l12/1kcmwy7 | nani-g4-b-l12 | 測驗圖 | 生活情境：陷入 | 512x512 | 80 | 60730 | 61440 | media-generation-3d-claymation-bright-saturated-0-25595db8-dcd4-462c-8ede-9da6d11a14c7.webp |
| 245 | nani-g4-b-l12/0aid743 | nani-g4-b-l12 | 測驗圖 | 生活情境：我們小組討論時，阿哲提到了導致這個詞 | 512x512 | 80 | 44160 | 61440 | media-generation-3d-claymation-bright-saturated-0-c0e3032d-ba7c-4388-b140-449e84a8ef00.webp |
| 246 | nani-g4-b-l12/117yp9a | nani-g4-b-l12 | 測驗圖 | 生活情境：天災來時要互相幫助 | 512x512 | 75 | 60138 | 61440 | media-generation-3d-claymation-bright-saturated-0-ef435bb6-afda-429a-bb44-44b5324172d3.webp |
| 247 | nani-g4-b-l12/1qrhend | nani-g4-b-l12 | 測驗圖 | 生活情境：妹妹學會陷入以後，回家就說給奶奶聽 | 512x512 | 80 | 45058 | 61440 | media-generation-3d-claymation-bright-saturated-0-3de2f041-7554-4225-b9f7-ac7442158baf.webp |
| 248 | nani-g4-b-l12/125rxpw | nani-g4-b-l12 | 測驗圖 | 生活情境：我在字典裡找到弱，把它的意思抄進筆記本 | 512x512 | 80 | 39918 | 61440 | media-generation-3d-claymation-bright-saturated-0-d173868c-0d38-4f89-87e8-de484249fe86.webp |
| 249 | nani-g4-b-l12/01eyqst | nani-g4-b-l12 | 測驗圖 | 生活情境：靈魂 | 512x512 | 80 | 56880 | 61440 | media-generation-3d-claymation-bright-saturated-0-a6e09281-7283-422a-b646-024514bbc72f.webp |
| 250 | nani-g4-b-l12/1bzu4h5 | nani-g4-b-l12 | 測驗圖 | 生活情境：圖書館的海報上有一個大大的聚，遠遠就看得見 | 512x512 | 80 | 41174 | 61440 | media-generation-3d-claymation-bright-saturated-0-3689bd94-0526-4755-a0dc-17e99949d1ba.webp |
| 251 | nani-g4-b-l12/0eobxem | nani-g4-b-l12 | 測驗圖 | 生活情境：我把頂端抄在語詞卡上，背面還畫了小圖 | 512x512 | 80 | 46680 | 61440 | media-generation-3d-claymation-bright-saturated-0-82f866c9-3cd9-4786-a51b-704888c6c815.webp |
| 252 | nani-g4-b-l12/0lj5du6 | nani-g4-b-l12 | 測驗圖 | 生活情境：音樂能觸動人的靈魂 | 512x512 | 80 | 54896 | 61440 | media-generation-3d-claymation-bright-saturated-0-437d6dfe-3d1a-461e-8e23-cc9ce869b5ed.webp |
| 253 | nani-g4-b-l12/0csv4de | nani-g4-b-l12 | 測驗圖 | 生活情境：海報上的聚集字體很大，站在走廊也看得清楚 | 512x512 | 80 | 29902 | 61440 | media-generation-3d-claymation-bright-saturated-0-4a2c3508-a470-4c46-b452-9ad16de5b8e0.webp |
| 254 | nani-g4-b-l12/03oxd5g | nani-g4-b-l12 | 測驗圖 | 生活情境：寧靜 | 512x512 | 80 | 54556 | 61440 | media-generation-3d-claymation-bright-saturated-0-3b9fd48f-339c-4ed0-93e2-93122d70abe4.webp |
| 255 | nani-g4-b-l12/1nmqm61 | nani-g4-b-l12 | 測驗圖 | 生活情境：老師請大家用詳造一個短句，阿哲想了想才舉手 | 512x512 | 80 | 36218 | 61440 | media-generation-3d-claymation-bright-saturated-0-c3ba25c1-4d69-4cc6-aedc-390793c17c2b.webp |
| 256 | nani-g4-b-l12/1hcvqf6 | nani-g4-b-l12 | 測驗圖 | 生活情境：比賽順利結束了 | 512x512 | 80 | 47232 | 61440 | media-generation-3d-claymation-bright-saturated-0-98160710-d4f0-4573-9490-b6841af4efdd.webp |
| 257 | nani-g4-b-l12/0u8f5y1 | nani-g4-b-l12 | 測驗圖 | 生活情境：這次寫作我用了寧靜，老師在旁邊畫了一個圈 | 512x512 | 80 | 36394 | 61440 | media-generation-3d-claymation-bright-saturated-0-57ab0a22-47ac-438c-b36d-a596c0cbfa5d.webp |
| 258 | nani-g4-b-l12/1hawhqp | nani-g4-b-l12 | 測驗圖 | 生活情境：奶奶安詳地睡著了 | 512x512 | 80 | 52000 | 61440 | media-generation-3d-claymation-bright-saturated-0-15ccc28f-30bf-467e-9de6-34f6c09efe7e.webp |
| 259 | nani-g4-b-l12/0kgbele | nani-g4-b-l12 | 故事圖 | 故事《湖邊的九隻青蛙》第1頁：很久以前，湖邊住著一位衰老的巫婆，她能判斷天氣。有一年乾旱，天災導致湖水變少，青蛙們陷入衰弱。 | 512x512 | 80 | 79004 | 122880 | media-generation-3d-claymation-bright-saturated-0-94c36eed-8840-47a8-9a8a-72ede83c886b.webp |
| 260 | nani-g4-b-l12/0bh8wxd | nani-g4-b-l12 | 故事圖 | 故事《湖邊的九隻青蛙》第2頁：巫婆把石頭疊在湖的頂端，聚集大家一起想辦法。她說，只要彼此守護， | 512x512 | 80 | 70866 | 122880 | media-generation-3d-claymation-bright-saturated-0-a1ff59cb-3b07-4536-978e-de09d7e1cf73.webp |
| 261 | nani-g4-b-l12/0f55w00 | nani-g4-b-l12 | 故事圖 | 故事《湖邊的九隻青蛙》第3頁：靈魂就會安詳。青蛙們順利挖出小水道，雨水慢慢流回湖裡。夜裡湖面寧靜， | 512x512 | 80 | 62034 | 122880 | media-generation-3d-claymation-bright-saturated-0-f59c0155-f4c2-4579-9a6a-2e2bed2d7b7a.webp |
| 262 | nani-g4-b-l12/074ljru | nani-g4-b-l12 | 故事圖 | 故事《湖邊的九隻青蛙》第4頁：九隻青蛙坐在石頭上，望著月亮，感謝這場雨。從此村民學會珍惜水源， | 512x512 | 80 | 49710 | 122880 | media-generation-3d-claymation-bright-saturated-0-93234fd2-1622-43f1-9475-f015dbad1e73.webp |
| 263 | nani-g4-b-l12/1x7z4bm | nani-g4-b-l12 | 故事圖 | 故事《湖邊的九隻青蛙》第5頁：在湖邊種樹、修水道，讓青蛙和人們都能安心生活，湖邊的故事也一代一代傳了下來。 | 512x512 | 80 | 73612 | 122880 | media-generation-3d-claymation-bright-saturated-0-6f4f0314-6afb-4b04-ab29-52110a105ae3.webp |
| 264 | bg/map-nani-g4-b-l07-tablet | nani-g4-b-l07 | 背景圖 | 《不一樣的母親花》課程地圖全螢幕背景（iPad 橫向 4:3）：不一樣的母親花：花瓣裡的思念主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 80 | 139916 | 256000 | media-generation-3d-claymation-bright-saturated-0-24ed7fbd-1463-43f5-bc2d-561a95e3384e.webp |
| 265 | bg/map-nani-g4-b-l07-phone | nani-g4-b-l07 | 背景圖 | 《不一樣的母親花》課程地圖全螢幕背景（手機直向 9:19.5）：不一樣的母親花：花瓣裡的思念主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 80 | 78350 | 184320 | media-generation-3d-claymation-bright-saturated-0-24bc1217-1d05-44bf-89f3-49992c8728d4.webp |
| 266 | bg/map-nani-g4-b-l08-tablet | nani-g4-b-l08 | 背景圖 | 《屋頂上的小貓》課程地圖全螢幕背景（iPad 橫向 4:3）：屋頂上的小貓：撒嬌的小貓和善意主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 80 | 77744 | 256000 | media-generation-3d-claymation-bright-saturated-0-d2f95309-e0d0-4a7f-ba5e-60530a58cf62.webp |
| 267 | bg/map-nani-g4-b-l08-phone | nani-g4-b-l08 | 背景圖 | 《屋頂上的小貓》課程地圖全螢幕背景（手機直向 9:19.5）：屋頂上的小貓：撒嬌的小貓和善意主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 80 | 59304 | 184320 | media-generation-3d-claymation-bright-saturated-0-e0438043-5e00-4fea-9252-a3ba4475b383.webp |
| 268 | bg/map-nani-g4-b-l09-tablet | nani-g4-b-l09 | 背景圖 | 《用一公斤愛嘉明湖》課程地圖全螢幕背景（iPad 橫向 4:3）：用一公斤愛嘉明湖：背下山林的垃圾主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 80 | 128248 | 256000 | media-generation-3d-claymation-bright-saturated-0-433173e6-63c1-440c-935d-bbdf402c7628.webp |
| 269 | bg/map-nani-g4-b-l09-phone | nani-g4-b-l09 | 背景圖 | 《用一公斤愛嘉明湖》課程地圖全螢幕背景（手機直向 9:19.5）：用一公斤愛嘉明湖：背下山林的垃圾主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 80 | 90288 | 184320 | media-generation-3d-claymation-bright-saturated-0-8047dfb9-f15a-434f-a2a5-4893c5fb95bb.webp |
| 270 | bg/map-nani-g4-b-l10-tablet | nani-g4-b-l10 | 背景圖 | 《想像與發明》課程地圖全螢幕背景（iPad 橫向 4:3）：想像與發明：用智慧開啟新世界主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 80 | 94054 | 256000 | media-generation-3d-claymation-bright-saturated-0-bd429f97-836e-4d02-aa00-085bb6491e2c.webp |
| 271 | bg/map-nani-g4-b-l10-phone | nani-g4-b-l10 | 背景圖 | 《想像與發明》課程地圖全螢幕背景（手機直向 9:19.5）：想像與發明：用智慧開啟新世界主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 80 | 66910 | 184320 | media-generation-3d-claymation-bright-saturated-0-865a1931-abdf-4341-8826-895b655793bd.webp |
| 272 | bg/map-nani-g4-b-l11-tablet | nani-g4-b-l11 | 背景圖 | 《小事物 大驚奇》課程地圖全螢幕背景（iPad 橫向 4:3）：小事物大驚奇：生活裡的小小發現主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 80 | 109860 | 256000 | media-generation-3d-claymation-bright-saturated-0-c4455e8b-0bff-4e25-babf-eb8441ace71d.webp |
| 273 | bg/map-nani-g4-b-l11-phone | nani-g4-b-l11 | 背景圖 | 《小事物 大驚奇》課程地圖全螢幕背景（手機直向 9:19.5）：小事物大驚奇：生活裡的小小發現主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 80 | 91438 | 184320 | media-generation-3d-claymation-bright-saturated-0-b4c05858-8bce-412b-af13-0e958604a704.webp |
| 274 | bg/map-nani-g4-b-l12-tablet | nani-g4-b-l12 | 背景圖 | 《九蛙傳奇》課程地圖全螢幕背景（iPad 橫向 4:3）：九蛙傳奇：湖邊九隻青蛙的故事主題的黏土場景，中央留空讓程式畫路線與站點 | 1024x768 | 80 | 120908 | 256000 | media-generation-3d-claymation-bright-saturated-0-d7323b67-56a9-4b56-bc27-fedd642ae0d2.webp |
| 275 | bg/map-nani-g4-b-l12-phone | nani-g4-b-l12 | 背景圖 | 《九蛙傳奇》課程地圖全螢幕背景（手機直向 9:19.5）：九蛙傳奇：湖邊九隻青蛙的故事主題的黏土場景，中央留空讓程式畫路線與站點 | 576x1024 | 80 | 80866 | 184320 | media-generation-3d-claymation-bright-saturated-0-b0f45198-449c-4304-8002-538e243275a0.webp |
