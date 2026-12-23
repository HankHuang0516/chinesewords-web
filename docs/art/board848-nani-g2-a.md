# 看板 #860 拼詞圖 nani-g2-a 判定紀錄（#848 子卡）

- 口徑：board848-word-pictures-needed.csv「首次出現課所屬冊=nani-g2-a」171 詞。
- 本冊 171 詞：沿用既有圖 50＋AI 新生成 121＋仍缺 0＝171，未解釋 0。
- 沿用判定：59 個同字例句候選逐張親看（3 張 contact sheet），50 沿用、9 改生成（第一次／下午／卻不／樹枝／渴了／瘦瘦的／接著／米粉／糯米：圖看不出詞義或與另一詞無法區分）。
- 生成：AI 5x5 格圖 5 張切格 512x512、粉彩黏土風、圖上無字、抽象詞畫情境；檔案 public/art/word/<詞hash>.webp.b64，assets.decode 前綴 public/art/ 還原。careful-words 本冊 4 詞照建議畫法：燙傷畫繃帶、撞到／相撞畫玩具車／玩具火車輕碰、脫下畫脫外套掛好。
- 切格：找白色隔線實際位置（近白投影 >85%）為格界、每邊內收 2%（夜裡上緣另內收至 25px 修白線 FAIL）、縮 512x512。白線檢查：故意白邊版 FAIL exit=1；新圖 121 PASS / 0 FAIL exit=0（scripts/check-word-picture-cuts.py）。
- manifest 新增拼詞圖 121 筆（lesson=null、site 登錄 manifestCount 159→280 同步）。
- 詞↔格號：下表「格」欄為格圖編號-格號（1–25，左至右、上至下）；第 5 張格圖 22–25 為備選格跳過（第一次／下午／瘦瘦的／米粉備選，未用）。

| 詞 | 狀態 | 圖 id / 格 / 依據 |
|---|---|---|
| 又大又圓 | 新生成 | word/lnuqvyy（格 1-1） |
| 吸氣 | 新生成 | word/sgpmzgk（格 1-2） |
| 哇塞 | 新生成 | word/2lokmmz（格 1-3） |
| 噴水 | 新生成 | word/jlh83ub（格 1-4） |
| 擠一擠 | 沿用例句圖 | nani-g2-a-l01/0j195o2（小朋友擠在一起看書） |
| 用心 | 新生成 | word/iymh3en（格 1-5） |
| 第一名 | 新生成 | word/puw81ry（格 1-6） |
| 第一次 | 新生成 | word/kemj4wm（格 1-7） |
| 美好 | 新生成 | word/tapvn92（格 1-8） |
| 試試看 | 新生成 | word/rkotvxf（格 1-9） |
| 一條線 | 沿用例句圖 | nani-g2-a-l02/1oo5ao8（紙上有一條直線） |
| 人才 | 新生成 | word/e0qasc4（格 1-10） |
| 來得及 | 沿用例句圖 | nani-g2-a-l02/1knsqhp（小朋友及時趕到） |
| 哪一個 | 新生成 | word/xkkfkau（格 1-11） |
| 圖像 | 新生成 | word/xfgdij7（格 1-12） |
| 山頂 | 新生成 | word/z2h1z1k（格 1-13） |
| 待會兒 | 新生成 | word/1yr4a0q（格 1-14） |
| 急迫 | 新生成 | word/gwhapnz（格 1-15） |
| 方格 | 新生成 | word/c583zet（格 1-16） |
| 最高 | 沿用例句圖 | nani-g2-a-l02/0c6tgpj（小朋友爬到最高處） |
| 沿著 | 沿用例句圖 | nani-g2-a-l02/0olglow（小朋友沿著線走） |
| 爬梯子 | 沿用例句圖 | nani-g2-a-l02/0hbxycp（小朋友爬上梯子） |
| 直線 | 新生成 | word/or0tiua（格 1-17） |
| 紙條 | 新生成 | word/0765lnn（格 1-18） |
| 低聲 | 新生成 | word/bkv8x1l（格 1-19） |
| 做完 | 新生成 | word/7l9l7je（格 1-20） |
| 克制 | 新生成 | word/vnqs87d（格 1-21） |
| 大聲 | 新生成 | word/pdnopu4（格 1-22） |
| 害羞 | 新生成 | word/47m53hk（格 1-23） |
| 幾棵 | 新生成 | word/4eofafo（格 1-24） |
| 故意 | 新生成 | word/5oqle4r（格 1-25） |
| 跌一跤 | 新生成 | word/zvhtj7c（格 2-1） |
| 黑夜 | 新生成 | word/vzk0z74（格 2-2） |
| 一塊 | 沿用例句圖 | nani-g2-a-l04/12na2br（一塊圓餅乾） |
| 做功課 | 沿用例句圖 | nani-g2-a-l04/1sshdck（小朋友寫功課） |
| 剩飯 | 新生成 | word/ezr82l6（格 2-3） |
| 包包 | 新生成 | word/m4z0k36（格 2-4） |
| 圓圓的 | 沿用例句圖 | nani-g2-a-l04/1ykqqrf（圓圓的月亮） |
| 戲劇 | 沿用例句圖 | nani-g4-a-l07/1yift7h（生活情境：這齣戲劇的結局很感人） |
| 方塊 | 新生成 | word/0ctg4mo（格 2-5） |
| 芝士 | 新生成 | word/5l67yo0（格 2-6） |
| 芝麻餅 | 新生成 | word/iuxb9s1（格 2-7） |
| 一座山 | 新生成 | word/aijw0of（格 2-8） |
| 下午 | 新生成 | word/3jb53qt（格 2-9） |
| 中午 | 新生成 | word/wezzt8n（格 2-10） |
| 停車 | 新生成 | word/gz8rvpf（格 2-11） |
| 圖片 | 沿用例句圖 | nani-g2-a-l05/1pmroqy（小朋友看圖片） |
| 坐好 | 沿用例句圖 | nani-g2-a-l05/0er1e0b（小朋友坐好） |
| 小橋 | 新生成 | word/5gmwm0r（格 2-12） |
| 急忙 | 新生成 | word/1wj1da9（格 2-13） |
| 書蟲 | 沿用例句圖 | nani-g2-a-l05/1fiiquv（小蟲子看書） |
| 森林 | 沿用例句圖 | nani-g2-a-l05/152o1oi（大大的森林） |
| 森森 | 新生成 | word/wojvn6p（格 2-14） |
| 橋上 | 沿用例句圖 | nani-g2-a-l05/1bctzww（車子過橋） |
| 此地 | 新生成 | word/n8wvcof（格 2-15） |
| 百科 | 新生成 | word/2y1jzd7（格 2-16） |
| 科學 | 沿用例句圖 | nani-g2-a-l05/0hro3tt（小朋友做實驗） |
| 種花 | 沿用例句圖 | nani-g2-a-l05/16p6jn9（小朋友種花） |
| 管理 | 新生成 | word/tds77p3（格 2-17） |
| 塑像 | 新生成 | word/a7ma1al（格 2-18） |
| 如何 | 新生成 | word/bz1a9gc（格 2-19） |
| 安心 | 新生成 | word/ry87crl（格 2-20） |
| 對了 | 沿用例句圖 | nani-g2-a-l06/1ivxe0r（小朋友答對了） |
| 撿垃圾 | 沿用例句圖 | nani-g2-a-l06/1amy6sg（小朋友撿垃圾） |
| 撿起 | 新生成 | word/vmykkfl（格 2-21） |
| 方便 | 新生成 | word/8n4e1e6（格 2-22） |
| 留給 | 新生成 | word/djhegiz（格 2-23） |
| 眼前 | 沿用例句圖 | nani-g2-a-l06/14wm3ip（眼前一片大海） |
| 膠水 | 新生成 | word/b6e437n（格 2-24） |
| 自然 | 新生成 | word/2ttend9（格 2-25） |
| 該走 | 新生成 | word/siwml3j（格 3-1） |
| 北風 | 沿用例句圖 | nani-g2-a-l07/0yibcz4（北風把樹葉吹落） |
| 夏日 | 新生成 | word/u6ghd8n（格 3-2） |
| 夜裡 | 新生成 | word/y8nnc3z（格 3-3） |
| 大夫 | 新生成 | word/ruxco8e（格 3-4） |
| 幸運 | 沿用例句圖 | nani-g2-a-l07/1sv1swd（小朋友撿到幸運草） |
| 搖動 | 新生成 | word/zqhs2eq（格 3-5） |
| 撞到 | 新生成 | word/zamw9kv（格 3-6） |
| 白兔 | 新生成 | word/fsop25z（格 3-7） |
| 相撞 | 新生成 | word/6u4w4bf（格 3-8） |
| 看守 | 新生成 | word/3lhx6s0（格 3-9） |
| 等一下 | 新生成 | word/fyaxoyn（格 3-10） |
| 耕田 | 沿用例句圖 | nani-g2-a-l07/02vtz8u（農夫在田裡耕種） |
| 耕種 | 新生成 | word/lf7fr47（格 3-11） |
| 趕路 | 沿用例句圖 | nani-g2-a-l07/1ug1np6（農夫快步走回家） |
| 農場 | 新生成 | word/glwsdsf（格 3-12） |
| 倒影 | 沿用例句圖 | nani-g2-a-l08/053vmiv（河水裡有小鹿的倒影） |
| 卻不 | 新生成 | word/7mz9ls4（格 3-13） |
| 喝湯 | 新生成 | word/84pawf4（格 3-14） |
| 小鹿 | 沿用例句圖 | nani-g2-a-l08/15m00ym（小鹿低頭喝河水） |
| 度過 | 新生成 | word/e2viywh（格 3-15） |
| 得救 | 新生成 | word/2wce38b（格 3-16） |
| 掙扎 | 沿用例句圖 | nani-g4-b-l05/16zpgpt（生活情境：小鳥在水裡掙扎著想飛起來） |
| 枝葉 | 新生成 | word/3xz3v9g（格 3-17） |
| 樹枝 | 新生成 | word/6tpa0kb（格 3-18） |
| 渴了 | 新生成 | word/twnrjck（格 3-19） |
| 獅王 | 新生成 | word/hzrud4d（格 3-20） |
| 瘦瘦的 | 新生成 | word/tjjg8is（格 3-21） |
| 直到 | 新生成 | word/xm902s1（格 3-22） |
| 脫下 | 新生成 | word/86no7ts（格 3-23） |
| 被追 | 新生成 | word/kyty58g（格 3-24） |
| 角落 | 新生成 | word/yy3g75x（格 3-25） |
| 追上 | 新生成 | word/j2ltvw0（格 4-1） |
| 驚嚇 | 新生成 | word/la8bc9v（格 4-2） |
| 地毯 | 沿用例句圖 | nani-g2-a-l09/1to9bip（地毯摸起來軟軟的） |
| 壞了 | 沿用例句圖 | nani-g2-a-l09/04l5c1x（鞋子破了一個洞） |
| 想法 | 新生成 | word/4vuhmr0（格 4-3） |
| 更快 | 新生成 | word/2iieine（格 4-4） |
| 毛毯 | 新生成 | word/218a3d8（格 4-5） |
| 涼水 | 新生成 | word/houjfr6（格 4-6） |
| 熱燙 | 新生成 | word/4905sxm（格 4-7） |
| 燙傷 | 新生成 | word/zsph618（格 4-8） |
| 由於 | 新生成 | word/thanejq（格 4-9） |
| 赤紅 | 新生成 | word/i08o4sh（格 4-10） |
| 赤腳 | 沿用例句圖 | nani-g2-a-l09/0s35dit（國王光著腳走路） |
| 踩到 | 新生成 | word/kzvjp0o（格 4-11） |
| 蹺蹺板 | 新生成 | word/phezq2v（格 4-12） |
| 隨便 | 新生成 | word/9v9avu4（格 4-13） |
| 難走 | 沿用例句圖 | nani-g2-a-l09/025srht（石頭路很難走） |
| 馬車 | 沿用例句圖 | nani-g2-a-l09/0gdpt2h（馬車從路上跑來） |
| 一群 | 新生成 | word/zzj3wmg（格 4-14） |
| 不捨 | 新生成 | word/wkxrlzr（格 4-15） |
| 依靠 | 新生成 | word/t0xxjfu（格 4-16） |
| 假日 | 沿用例句圖 | nani-g2-a-l10/03yvsca（假日大家很開心） |
| 堆起 | 新生成 | word/gng2erc（格 4-17） |
| 快慢 | 新生成 | word/bktetjl（格 4-18） |
| 忽地 | 新生成 | word/8hzavi5（格 4-19） |
| 成群 | 新生成 | word/ioy53mp（格 4-20） |
| 抬起 | 新生成 | word/sn6wovb（格 4-21） |
| 抬頭 | 沿用例句圖 | nani-g2-a-l10/1owmdg2（小朋友抬頭看雲） |
| 捨得 | 新生成 | word/ysf1mz9（格 4-22） |
| 放假 | 沿用例句圖 | nani-g2-a-l10/0ay68jn（放假到農場玩） |
| 近處 | 新生成 | word/g9hdasf（格 4-23） |
| 遠處 | 沿用例句圖 | nani-g2-a-l10/0g9nq1d（遠處看得見大山） |
| 非要 | 新生成 | word/4i4v103（格 4-24） |
| 風景 | 沿用例句圖 | nani-g2-a-l10/017cq5t（農場的風景真美） |
| 上升 | 新生成 | word/mbup3ms（格 4-25） |
| 今年 | 沿用例句圖 | nani-g2-b-l10/17874n9（今年又長大一歲） |
| 冬至 | 沿用例句圖 | nani-g2-a-l11/1y7aw4x（冬至這天吃湯圓） |
| 呵呵笑 | 新生成 | word/orflndv（格 5-1） |
| 姐妹 | 新生成 | word/f74uqrd（格 5-2） |
| 接著 | 新生成 | word/4sf9okf（格 5-3） |
| 改變 | 新生成 | word/t2qxr8w（格 5-4） |
| 日期 | 新生成 | word/3uahcef（格 5-5） |
| 期待 | 沿用例句圖 | nani-g2-a-l11/1kr17kn（小朋友期待吃湯圓） |
| 水牛 | 新生成 | word/uo576iy（格 5-6） |
| 湯團 | 新生成 | word/d452b08（格 5-7） |
| 白米 | 新生成 | word/rpv2uyv（格 5-8） |
| 盯住 | 新生成 | word/xc60mle（格 5-9） |
| 盯著 | 沿用例句圖 | nani-g2-a-l11/1vyxyvg（妹妹盯著湯圓看） |
| 真是 | 沿用例句圖 | nani-g2-a-l11/0ajctt5（湯圓真是太好吃） |
| 笑呵呵 | 沿用例句圖 | nani-g2-a-l11/1jclhmd（大家笑呵呵很開心） |
| 米粉 | 新生成 | word/v991orh（格 5-10） |
| 糯米 | 新生成 | word/bqqgt6p（格 5-11） |
| 糯米粉 | 新生成 | word/n0mom9p（格 5-12） |
| 金黃 | 新生成 | word/mxx7on7（格 5-13） |
| 兒童 | 沿用例句圖 | nani-g4-b-l03/19fqazq（生活情境：兒童節有許多活動） |
| 本子 | 新生成 | word/fyqmqh5（格 5-14） |
| 模樣 | 新生成 | word/0ld1zmy（格 5-15） |
| 活生生 | 沿用例句圖 | nani-g2-a-l12/1oj0kho（湖裡有活生生的魚） |
| 湖水 | 新生成 | word/0194kkf（格 5-16） |
| 湖邊 | 沿用例句圖 | nani-g2-a-l12/10envll（湖邊游著小魚） |
| 田野 | 新生成 | word/zn79tjk（格 5-17） |
| 畫筆 | 沿用例句圖 | nani-g2-a-l12/1cc7iw7（小朋友用畫筆畫畫） |
| 蜂蜜 | 新生成 | word/vw0mgix（格 5-18） |
| 蝴蝶結 | 新生成 | word/ct4t5si（格 5-19） |
| 蝶舞 | 新生成 | word/cl2upxl（格 5-20） |
| 調色 | 沿用例句圖 | nani-g2-a-l12/1255w8f（調色盤上有許多顏色） |
| 迷宮 | 沿用例句圖 | nani-g2-a-l12/19aur4s（迷宮裡走來走去） |
| 迷路 | 新生成 | word/ink6ad1（格 5-21） |
| 逛逛 | 沿用例句圖 | nani-g2-a-l12/132ygtf（到野外逛逛看看） |
