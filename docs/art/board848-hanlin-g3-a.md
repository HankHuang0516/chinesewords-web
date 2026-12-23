# 看板 #872 拼詞圖 hanlin-g3-a 判定紀錄（#848 子卡）

- 範圍：hanlin-g3-a 首次出現缺圖詞 331（沿用候選 113、無候選 218），一詞一張、各課共用；只加本冊對照列，不改課文 JSON 注音、不動其他冊列。
- 對帳：沿用既有圖 93＋AI 新生成 238＋仍缺 0＝331，未解釋 0。
- 沿用判定：113 候選逐張親看（contact sheet），93 沿用、20 改生成（圖看不出詞義，詞見下表依據欄）。
- 生成：AI 格圖 14 張＋修正單張 2 張（叔叔、徒然重畫，muse-2 退回修正）（5x5 九張、2x2 一張、careful 3x3 一張含備選 2 格跳過、重生 4x3 一張換掉不合格 12 格、山坡單張一張、嚴格重生 4x2 一張換掉符號/行線 8 格），粉彩黏土風、圖上無字、抽象詞畫情境；切格找白色隔線實際位置、每邊內收 2%、512x512；詞↔格號見下表依據欄。
- 白線檢查：故意白邊版 FAIL exit=1；新圖 238 張 PASS 0 FAIL exit=0（scripts/check-word-picture-cuts.py）。
- 對照表 src/art/word-pictures.json 只加本冊 331 列（沿用=既有課圖 id、新生成=word/<詞hash>）；manifest 新增拼詞圖 238 筆（lesson=null，site 登錄 manifestCount 同步 +238）。
- careful 詞照建議畫法：冒火營火無人、冒煙煙囪、反綁椅背緞帶雨窗枯葉、繫綁禮物緞帶、兵器玩具錫兵盾牌旗子棋盤、治病玩偶熊繃帶聽診器、敬酒只畫茶杯；煙囪/煙火沿用既有圖親看合格。

| 詞 | 狀態 | 圖 id / 依據 |
|---|---|---|
| 公寸 | 新生成 | word/0jgageh（grid-01.webp 格1） |
| 勞碌 | 新生成 | word/1p64fhz（grid-01.webp 格2） |
| 反彈 | 新生成 | word/1djwghc（grid-01.webp 格3） |
| 吞沒 | 新生成 | word/0ngxzu1（grid-01.webp 格4） |
| 奔跑 | 沿用例句圖 | nani-g2-b-l01/022ayx8（馬在草原上跑） |
| 它們 | 新生成 | word/137phcp（grid-01.webp 格5；候選圖看不出詞義改生（原候選 k1b-05/0u57635：兩隻小鳥來了）） |
| 它的 | 新生成 | word/08xdima（grid-01.webp 格6） |
| 寸土 | 新生成 | word/0o5o894（grid-01.webp 格7） |
| 彈簧 | 沿用例句圖 | nani-g3-b-l06/0uex3in（生活情境：床墊裡的彈簧讓人睡得很舒服） |
| 忙碌 | 新生成 | word/1oi6ds8（grid-01.webp 格8；候選圖看不出詞義改生（原候選 hanlin-g3-a-l01/1i6dklq：生活情境：媽媽整天忙碌，卻還是陪我讀書）） |
| 悲傷 | 沿用例句圖 | hanlin-g3-a-l01/16xxyrb（生活情境：聽到小鳥受傷，她感到很悲傷） |
| 悲劇 | 新生成 | word/1sebtzq（grid-01.webp 格9） |
| 慢吞吞 | 新生成 | word/0tu6ip9（grid-01.webp 格10） |
| 永久 | 新生成 | word/1tpy61y（grid-01.webp 格11） |
| 永晝 | 新生成 | word/01a44j2（grid-01.webp 格12） |
| 河流 | 新生成 | word/1sh8fg9（grid-01.webp 格13） |
| 流水 | 新生成 | word/0s194dk（grid-01.webp 格14） |
| 牠們 | 沿用例句圖 | nani-g2-a-l06/1anh285（海龜們來了） |
| 牠的 | 新生成 | word/1699k2p（grid-01.webp 格15） |
| 短褲 | 新生成 | word/0mqduda（grid-01.webp 格16） |
| 簧片 | 新生成 | word/1ib5wk3（grid-01.webp 格17） |
| 縮短 | 新生成 | word/13gkkyc（grid-01.webp 格18） |
| 蝸殼 | 新生成 | word/0mkqjfl（grid-01.webp 格19） |
| 蝸牛 | 沿用例句圖 | hanlin-g3-a-l01/1sqa606（生活情境：花盆邊的蝸牛正慢慢往上爬） |
| 迫不及待 | 沿用例句圖 | nani-g2-a-l02/1shljcu（小朋友急著出門） |
| 飛奔 | 新生成 | word/00g50kq（grid-01.webp 格20） |
| 黃牛 | 新生成 | word/1u9y8i3（grid-01.webp 格21） |
| 不勞而獲 | 新生成 | word/1ghbjso（grid-01.webp 格22） |
| 並且 | 新生成 | word/1yzxiyf（grid-01.webp 格23；候選圖看不出詞義改生（原候選 hanlin-g3-a-l02/1b8odtp：生活情境：這件衣服好看，並且很保暖）） |
| 使勁 | 新生成 | word/0ef6w7x（grid-01.webp 格24） |
| 使用 | 沿用例句圖 | hanlin-g3-a-l02/0i3f9v4（生活情境：老師教我們如何使用剪刀） |
| 便條 | 沿用例句圖 | hanlin-g3-a-l02/0sfzerj（生活情境：媽媽寫了一張便條放在桌上） |
| 冰塊 | 新生成 | word/1onrev3（grid-01.webp 格25） |
| 冰箱 | 新生成 | word/05i63lm（grid-02.webp 格1） |
| 分鐘 | 新生成 | word/0bpncc3（grid-02.webp 格2） |
| 剪貼 | 新生成 | word/12yvu1f（grid-02.webp 格3） |
| 原來 | 沿用例句圖 | hanlin-g3-a-l02/13oyoms（生活情境：原來鑰匙就放在我的口袋裡） |
| 原貌 | 新生成 | word/07ilzt2（grid-02.webp 格4） |
| 安排 | 新生成 | word/050rk76（grid-12-redo.webp 格1（重生格）） |
| 排隊 | 沿用例句圖 | nani-g2-b-l09/14tv9vh（小朋友排隊走路） |
| 效果 | 新生成 | word/065wktt（grid-02.webp 格6） |
| 明顯 | 沿用例句圖 | hanlin-g3-a-l02/kt8te0y（生活情境：雨停之後，天邊的彩虹變得明顯了） |
| 有效 | 沿用例句圖 | hanlin-g3-a-l02/06nofx0（生活情境：這個方法很有效，馬上就記住了） |
| 柳條 | 新生成 | word/0op3sct（grid-02.webp 格7） |
| 標準 | 新生成 | word/1jq2pnq（grid-02.webp 格8） |
| 次序 | 新生成 | word/1yz2tp5（grid-02.webp 格9） |
| 浮貼 | 新生成 | word/0q3cet3（grid-02.webp 格10） |
| 準時 | 新生成 | word/0go6l81（grid-02.webp 格11） |
| 皮箱 | 新生成 | word/1ir65hc（grid-02.webp 格12） |
| 睡眠 | 新生成 | word/1jwusis（grid-02.webp 格13） |
| 程序 | 新生成 | word/16mkftr（grid-12-redo.webp 格2（重生格）） |
| 而且 | 新生成 | word/0zi7jzh（grid-02.webp 格15；候選圖看不出詞義改生（原候選 hanlin-g3-a-l02/1rl6dm6：生活情境：他跑得快，而且跳得很高）） |
| 醒目 | 新生成 | word/0y06269（grid-02.webp 格16） |
| 阻隔 | 新生成 | word/14du40a（grid-02.webp 格17） |
| 隔天 | 新生成 | word/15d8t5q（grid-02.webp 格18；候選圖看不出詞義改生（原候選 hanlin-g3-a-l02/ft1gcg1：生活情境：我們約好隔天早上在公園見面）） |
| 顯得 | 新生成 | word/00bwenf（grid-02.webp 格19；候選圖看不出詞義改生（原候選 nani-g5-a-l06/0mqaz72：畫面呈現：夕陽下，山影顯得格外清晰）） |
| 鬧鐘 | 新生成 | word/006b4ai（grid-02.webp 格20） |
| 三角板 | 新生成 | word/00f1urr（grid-02.webp 格21） |
| 傳統 | 沿用例句圖 | nani-g4-a-l07/00v4zay（生活情境：傳統的節慶有許多有趣習俗） |
| 公車票 | 新生成 | word/1kyhroh（grid-14-redo2.webp 格1（重生格）） |
| 剩餘 | 沿用例句圖 | hanlin-g4-b-l04/0dntxtc（插圖：剩餘的飯菜放進冰箱） |
| 匆匆 | 新生成 | word/0iz8g31（grid-02.webp 格23） |
| 匆忙 | 沿用例句圖 | hanlin-g3-a-l03/bf75z7o（生活情境：他匆忙吃完早餐，就趕去上學） |
| 原理 | 新生成 | word/18tjybc（grid-02.webp 格24） |
| 呼喊 | 新生成 | word/0cg4cdf（grid-02.webp 格25） |
| 喊叫 | 沿用例句圖 | nani-g2-b-l03/168d35n（小男孩大聲喊） |
| 因此 | 新生成 | word/1phyn9d（grid-03.webp 格1；候選圖看不出詞義改生（原候選 hanlin-g3-a-l03/0zkvzws：生活情境：因此我們決定提早出發）） |
| 學業 | 新生成 | word/1b3hrvi（grid-03.webp 格2） |
| 完備 | 新生成 | word/15fvree（grid-03.webp 格3） |
| 從此 | 新生成 | word/14y9r9b（grid-03.webp 格4；候選圖看不出詞義改生（原候選 nani-g2-a-l05/1nrse2y：從此變得不一樣）） |
| 情況 | 新生成 | word/0zlh7f7（grid-03.webp 格5；候選圖看不出詞義改生（原候選 hanlin-g3-a-l03/1ymyaqn：生活情境：天氣的情況不好，我們改天再去）） |
| 應該 | 新生成 | word/0f2uh42（grid-03.webp 格6；候選圖看不出詞義改生（原候選 hanlin-g3-a-l03/0d11blu：生活情境：你應該把玩具收拾整齊）） |
| 文具 | 沿用例句圖 | hanlin-g3-a-l03/1spdrmm（生活情境：我的文具盒裡有鉛筆和橡皮擦） |
| 有餘 | 新生成 | word/070a7hw（grid-03.webp 格7；候選圖看不出詞義改生（原候選 hanlin-g3-a-l03/lpe4bsu：生活情境：買完文具後，錢包裡還有餘錢）） |
| 準備 | 沿用例句圖 | hanlin-g3-a-l03/1hbrd5w（生活情境：出發前要準備好水壺和帽子） |
| 滑雪板 | 新生成 | word/0q8crc7（grid-03.webp 格8） |
| 牛角 | 新生成 | word/1hl20fs（grid-03.webp 格9） |
| 統計 | 沿用例句圖 | hanlin-g3-a-l03/093ig7j（生活情境：班長統計了全班的人數） |
| 職業 | 沿用例句圖 | nani-g5-b-l09/02mkpoe（畫面呈現：爸爸的職業是消防員） |
| 英文 | 新生成 | word/1m3fnlt（grid-03.webp 格10） |
| 該生 | 新生成 | word/1a1eita（grid-03.webp 格11） |
| 課本 | 沿用例句圖 | nani-g2-a-l12/00q6luz（課本放進書包裡） |
| 輕易 | 新生成 | word/0ltxryx（grid-03.webp 格12） |
| 近況 | 新生成 | word/1db7bev（grid-03.webp 格13） |
| 鈔票 | 沿用例句圖 | hanlin-g6-a-l08/031m3l2（他掏出鈔票買了一束花送給媽媽） |
| 面具 | 新生成 | word/1phf0eu（grid-03.webp 格14） |
| 休止 | 新生成 | word/1up7nui（grid-03.webp 格15） |
| 冒火 | 新生成 | word/1oj6wfu（grid-11-careful.webp 格1） |
| 冒煙 | 新生成 | word/1sf3jr8（grid-11-careful.webp 格2） |
| 大師傅 | 新生成 | word/0gp0dli（grid-03.webp 格16） |
| 學堂 | 新生成 | word/0izpzdr（grid-03.webp 格17） |
| 師徒 | 新生成 | word/05g6ip4（grid-03.webp 格18） |
| 徒然 | 新生成 | word/1rpg1dl（修正重畫單張：大石滾回坡底、男孩疲憊，徒勞無功情境；原 grid-14-redo2 格2 看不出詞義） |
| 抽空 | 新生成 | word/0hpmeae（grid-03.webp 格20） |
| 揚帆 | 新生成 | word/0p5wrdd（grid-03.webp 格21） |
| 揚湯止沸 | 新生成 | word/1uynwzg（grid-03.webp 格22） |
| 撿拾 | 新生成 | word/1e754gg（grid-03.webp 格23） |
| 撿柴 | 新生成 | word/1gz7s7i（grid-03.webp 格24） |
| 柴扉 | 新生成 | word/0j8561q（grid-03.webp 格25） |
| 歡騰 | 新生成 | word/1wznzf8（grid-04.webp 格1） |
| 沸騰 | 沿用例句圖 | hanlin-g3-a-l04/011pycc（生活情境：鍋裡的水沸騰了，冒著泡泡） |
| 湯圓 | 沿用例句圖 | nani-g2-a-l11/0m3uygv（湯圓圓圓的很甜） |
| 理解 | 新生成 | word/18xjf8u（grid-04.webp 格2） |
| 破釜沉舟 | 新生成 | word/1hh2jm1（grid-04.webp 格3） |
| 舀水 | 沿用例句圖 | hanlin-g3-a-l04/mv7fzpu（生活情境：奶奶舀水澆花，花開得很漂亮） |
| 舀湯 | 新生成 | word/0bw768g（grid-04.webp 格4） |
| 薪水 | 新生成 | word/1laclgr（grid-14-redo2.webp 格3（重生格）；候選圖看不出詞義改生（原候選 hanlin-g3-a-l04/1uqrb3h：生活情境：爸爸每個月都會領到薪水）） |
| 解決 | 新生成 | word/1wzjypk（grid-04.webp 格6） |
| 釜底抽薪 | 沿用例句圖 | hanlin-g3-a-l04/zx5ro15（生活情境：釜底抽薪，先找真正原因） |
| 銅鈴 | 新生成 | word/0avb8yk（grid-04.webp 格7） |
| 鍋子 | 沿用例句圖 | hanlin-g3-a-l04/0y0gp7l（生活情境：媽媽用鍋子煮了一鍋熱湯） |
| 風鈴 | 沿用例句圖 | hanlin-g3-a-l04/140i15t（生活情境：門口的風鈴被風吹得叮噹響） |
| 食堂 | 沿用例句圖 | hanlin-g3-a-l04/1befwp8（生活情境：學校的食堂中午很熱鬧） |
| 飯鍋 | 新生成 | word/1kxfljj（grid-04.webp 格8） |
| 反綁 | 新生成 | word/1xv4f2z（grid-11-careful.webp 格3） |
| 固定 | 新生成 | word/0b0yiad（grid-04.webp 格9） |
| 塑膠 | 沿用例句圖 | nani-g2-a-l06/0hlmp2y（一個塑膠袋） |
| 墨汁 | 沿用例句圖 | nani-g4-a-l01/14pm0mt（生活情境：毛筆沾了墨汁） |
| 夾子 | 沿用例句圖 | hanlin-g3-a-l05/19es40h（生活情境：她用夾子夾住晾乾的衣服） |
| 夾緊 | 新生成 | word/0i2rf8x（grid-04.webp 格10） |
| 撐傘 | 新生成 | word/1pa3nqt（grid-04.webp 格11） |
| 支撐 | 新生成 | word/1qh3y2y（grid-04.webp 格12） |
| 景色 | 新生成 | word/0jopf9g（grid-04.webp 格13） |
| 果汁 | 沿用例句圖 | hanlin-g3-a-l05/1bvp9iu（生活情境：我把柳丁擠成一杯果汁） |
| 水梨 | 新生成 | word/1m7qys1（grid-04.webp 格14） |
| 爛帳 | 新生成 | word/0r8m0a3（grid-04.webp 格15） |
| 甜美 | 新生成 | word/0h8o45r（grid-04.webp 格16） |
| 竹筷 | 新生成 | word/00cd67t（grid-12-redo.webp 格6（重生格）） |
| 筷子 | 沿用例句圖 | hanlin-g3-a-l05/0vgc9d2（生活情境：我用筷子夾起一塊豆腐） |
| 結合 | 新生成 | word/13twfb9（grid-04.webp 格18） |
| 結識 | 新生成 | word/1pnfy45（grid-04.webp 格19） |
| 絲綿 | 新生成 | word/0fmv2xq（grid-04.webp 格20） |
| 綿長 | 新生成 | word/006x857（grid-04.webp 格21） |
| 繫綁 | 新生成 | word/1n5kynl（grid-11-careful.webp 格4） |
| 腐朽 | 沿用例句圖 | nani-g6-a-l06/04nl7ma（《登月先鋒》例句圖：木橋已經腐朽。） |
| 腐爛 | 沿用例句圖 | nani-g3-b-l11/1u060bi（生活情境：腐爛的水果會發出難聞的味道） |
| 膠帶 | 新生成 | word/0pb15d7（grid-04.webp 格22） |
| 遮掩 | 新生成 | word/0fj1fm0（grid-04.webp 格23） |
| 遮雨 | 新生成 | word/0x78luj（grid-04.webp 格24） |
| 雪梨 | 新生成 | word/1ft98en（grid-04.webp 格25） |
| 鞏固 | 新生成 | word/0sxq1n0（grid-05.webp 格1；候選圖看不出詞義改生（原候選 nani-g6-a-l09/0e37iii：《火燒連環船》例句圖：複習鞏固觀念。）） |
| 風景畫 | 新生成 | word/1a6m20p（grid-05.webp 格2） |
| 香甜 | 新生成 | word/1vezvtk（grid-05.webp 格3） |
| 一部分 | 新生成 | word/076fwo9（grid-05.webp 格4） |
| 三明治 | 新生成 | word/0d30erj（grid-05.webp 格5） |
| 不斷 | 新生成 | word/18bl3nh（grid-05.webp 格6） |
| 入口 | 沿用例句圖 | nani-g1-b-l03/1yzu5vu（門口掛著入口牌子） |
| 兵器 | 新生成 | word/1lqc3c8（grid-11-careful.webp 格5） |
| 凹凸不平 | 新生成 | word/1hgj12g（grid-05.webp 格7） |
| 凹地 | 新生成 | word/1ysbmdo（grid-05.webp 格8） |
| 削皮 | 新生成 | word/08ksfk9（grid-05.webp 格9） |
| 另外 | 新生成 | word/0w5ai71（grid-05.webp 格10；候選圖看不出詞義改生（原候選 hanlin-g3-a-l06/1ag60w2：生活情境：我另外準備了一支鉛筆備用）） |
| 另計 | 新生成 | word/0wcoekj（grid-14-redo2.webp 格4（重生格）） |
| 墨綠 | 新生成 | word/0105b4l（grid-05.webp 格12） |
| 放入 | 新生成 | word/077q2a4（grid-05.webp 格13） |
| 斷裂 | 新生成 | word/1pulvfg（grid-05.webp 格14） |
| 機器 | 沿用例句圖 | hanlin-g3-a-l06/07m36to（生活情境：這台機器的聲音好大） |
| 機會 | 新生成 | word/132tx93（grid-05.webp 格15） |
| 水槽 | 沿用例句圖 | hanlin-g3-a-l06/1wjyk0p（生活情境：水槽裡堆滿了待洗的碗盤） |
| 油槽 | 新生成 | word/18fz33f（grid-05.webp 格16） |
| 治病 | 新生成 | word/17ct3d9（grid-11-careful.webp 格6） |
| 燈芯 | 新生成 | word/1r6a0aw（grid-05.webp 格17） |
| 石墨 | 新生成 | word/0gzrpge（grid-05.webp 格18） |
| 筆桿 | 沿用例句圖 | hanlin-g3-a-l06/19c3saz（生活情境：這支筆桿握起來很舒服） |
| 筆芯 | 新生成 | word/0nulwki（grid-05.webp 格19；候選圖看不出詞義改生（原候選 hanlin-g3-a-l06/0z3ge2k：生活情境：鉛筆的筆芯斷了，要再削）） |
| 製作 | 沿用例句圖 | nani-g4-b-l02/0jw0u4t（生活情境：這張卡片是手工製作的） |
| 製成 | 沿用例句圖 | hanlin-g3-a-l06/0k2ywag（生活情境：這件衣服是用棉花製成的） |
| 部分 | 新生成 | word/05y6xoj（grid-05.webp 格20） |
| 電線桿 | 新生成 | word/0wwxub1（grid-05.webp 格21） |
| 乘船 | 新生成 | word/181662i（grid-05.webp 格22） |
| 乘車 | 新生成 | word/0ugidxz（grid-05.webp 格23） |
| 原野 | 新生成 | word/0oomx40（grid-05.webp 格24） |
| 呼吸 | 新生成 | word/0z73c1l（grid-05.webp 格25） |
| 回航 | 新生成 | word/0usw8q9（grid-06.webp 格1） |
| 坡度 | 新生成 | word/1x5lqny（grid-06.webp 格2） |
| 山坡 | 新生成 | word/1ipmvpj（grid-13-shanpo.webp 格1（重生格）；候選圖與既有對照「小山」共用同一 id、對照表不得共用故改生（原候選 hanlin-g3-a-l07/1rqqtrc：生活情境：弟弟跑上小山坡放風箏）） |
| 拉雪橇 | 新生成 | word/1b31tfb（grid-06.webp 格3） |
| 欣喜 | 沿用例句圖 | hanlin-g3-a-l07/0if0obu（生活情境：妹妹欣喜地跳了起來） |
| 欣賞 | 沿用例句圖 | nani-g2-b-l08/0tzl047（小朋友欣賞花朵） |
| 欺瞞 | 新生成 | word/04irseh（grid-06.webp 格4） |
| 深井 | 新生成 | word/1iq0c8b（grid-06.webp 格5） |
| 深呼吸 | 新生成 | word/0nxjxmw（grid-06.webp 格6） |
| 獎賞 | 新生成 | word/0y39uvx（grid-06.webp 格7） |
| 航行 | 沿用例句圖 | nani-g3-b-l08/101vz3q（生活情境：大船在海上航行了好幾天） |
| 蔚為奇觀 | 新生成 | word/1m86vhe（grid-06.webp 格8） |
| 蔚藍 | 沿用例句圖 | hanlin-g3-a-l07/1af74ea（生活情境：蔚藍的天空飄著幾朵白雲） |
| 野外 | 沿用例句圖 | nani-g2-a-l12/1yjrik1（野外有花有草很好玩） |
| 閉上 | 沿用例句圖 | hanlin-g3-a-l07/0n6vxl4（生活情境：睡覺前要閉上眼睛休息） |
| 閉目 | 新生成 | word/0m41v26（grid-06.webp 格9） |
| 隱瞞 | 新生成 | word/02307xi（grid-14-redo2.webp 格5（重生格）） |
| 雪橇 | 沿用例句圖 | hanlin-g3-a-l07/03ciuct（生活情境：雪橇在雪地上滑得很快） |
| 鹹菜 | 新生成 | word/0vcdlvc（grid-06.webp 格11） |
| 鹹魚 | 新生成 | word/1wkdfca（grid-06.webp 格12） |
| 乾淨 | 沿用例句圖 | hanlin-g3-a-l08/11603sg（生活情境：教室被打掃得很乾淨） |
| 人類 | 新生成 | word/1wqw6a1（grid-06.webp 格13） |
| 位子 | 新生成 | word/1egut08（grid-06.webp 格14） |
| 垃圾 | 沿用例句圖 | hanlin-g2-b-l05/1nlf0y9（生活情境：不要把垃圾丟在地上） |
| 垃圾桶 | 新生成 | word/0e9lgba（grid-14-redo2.webp 格6（重生格）） |
| 垃圾車 | 沿用例句圖 | hanlin-g3-a-l08/1go8y7p（生活情境：垃圾車每天晚上來收垃圾） |
| 寄居蟹 | 新生成 | word/1mwncsh（grid-06.webp 格16） |
| 寄託 | 新生成 | word/0lhbsng（grid-06.webp 格17） |
| 居然 | 新生成 | word/0rbz3wi（grid-06.webp 格18） |
| 布幕 | 沿用例句圖 | nani-g3-a-l06/19clgh7（生活情境：舞台的布幕慢慢拉開了） |
| 帳幕 | 新生成 | word/12fyyid（grid-06.webp 格19） |
| 座位 | 新生成 | word/103rbdd（grid-06.webp 格20） |
| 志向 | 新生成 | word/1kb3jr9（grid-14-redo2.webp 格7（重生格）） |
| 志工 | 新生成 | word/0f9ch55（grid-06.webp 格22） |
| 愛護 | 新生成 | word/0jownef（grid-06.webp 格23） |
| 應當 | 新生成 | word/0e57tna（grid-06.webp 格24） |
| 杯子 | 新生成 | word/0aitetm（grid-06.webp 格25） |
| 果殼 | 新生成 | word/0y8v1lx（grid-07.webp 格1） |
| 潔淨 | 新生成 | word/14w8ysx（grid-07.webp 格2） |
| 瓶子 | 新生成 | word/1urgcpn（grid-07.webp 格3） |
| 花瓶 | 新生成 | word/18plvj2（grid-07.webp 格4） |
| 茶杯 | 新生成 | word/02c53wy（grid-07.webp 格5） |
| 蓋子 | 沿用例句圖 | hanlin-g3-a-l08/1g60nes（生活情境：請把杯子的蓋子蓋好） |
| 蛋殼 | 新生成 | word/0m8ngci（grid-07.webp 格6） |
| 覆蓋 | 沿用例句圖 | hanlin-g5-b-l02/1cwmm8s（3D黏土風、兒童友善插圖：雪花覆蓋了整座山頭，圓潤造型、柔和光線、明亮色彩） |
| 類似 | 新生成 | word/166o9hj（grid-07.webp 格7） |
| 一般 | 新生成 | word/1bqnj9l（grid-07.webp 格8；候選圖看不出詞義改生（原候選 nani-g3-a-l09/0lw3prz：生活情境：這件衣服一般大小剛剛好）） |
| 上岸 | 新生成 | word/170cc8v（grid-07.webp 格9） |
| 交代 | 新生成 | word/0p91b00（grid-07.webp 格10） |
| 客棧 | 沿用例句圖 | hanlin-g3-a-l09/dyprc85（生活情境：旅行的人在山邊的客棧休息一晚） |
| 導遊 | 新生成 | word/16kiz7l（grid-07.webp 格11） |
| 岸邊 | 沿用例句圖 | hanlin-g3-a-l09/1rgj3g4（生活情境：小船停靠在河岸邊） |
| 引導 | 沿用例句圖 | nani-g4-b-l12/0a6l7dz（生活情境：老師引導我們做實驗） |
| 戰鬥 | 沿用例句圖 | hanlin-g3-b-l03/0mvjyvv（生活情境：兩隊展開一場激烈的戰鬥） |
| 投入 | 新生成 | word/0ki5uhb（grid-07.webp 格12） |
| 投球 | 新生成 | word/1ajcd55（grid-07.webp 格13） |
| 挑戰 | 新生成 | word/03dllyc（grid-07.webp 格14） |
| 挑燈 | 新生成 | word/1vs0skc（grid-14-redo2.webp 格8（重生格）） |
| 沿路 | 新生成 | word/14pz1o3（grid-07.webp 格16） |
| 沿途 | 沿用例句圖 | hanlin-g4-b-l09/089dwql（插圖：沿途風景美不勝收） |
| 淺水 | 沿用例句圖 | hanlin-g3-a-l09/133k79c（生活情境：淺水區適合小朋友玩水） |
| 淺淺 | 新生成 | word/19jddh1（grid-07.webp 格17） |
| 疊句 | 新生成 | word/18t63zc（grid-07.webp 格18） |
| 繼承 | 新生成 | word/1ytj1u4（grid-07.webp 格19） |
| 繼續 | 沿用例句圖 | nani-g4-a-l12/04qne2d（生活情境：休息後我們繼續寫功課） |
| 續假 | 新生成 | word/0684h50（grid-07.webp 格20） |
| 萬般 | 新生成 | word/0h6i0f9（grid-07.webp 格21） |
| 貨棧 | 新生成 | word/0yyuuz4（grid-07.webp 格22） |
| 踩踏 | 新生成 | word/13a79ap（grid-07.webp 格23） |
| 踩高蹺 | 沿用例句圖 | nani-g2-a-l09/0su93mg（小朋友踩高蹺走路） |
| 重疊 | 新生成 | word/05g5x7a（grid-07.webp 格24） |
| 隨同 | 新生成 | word/16t375t（grid-07.webp 格25） |
| 隨身 | 沿用例句圖 | nani-g2-a-l09/0ukbd1x（東西隨身帶著走） |
| 鳳梨 | 新生成 | word/1xlo2hq（grid-08.webp 格1） |
| 鳳蝶 | 新生成 | word/1il7xr0（grid-08.webp 格2） |
| 互助 | 新生成 | word/1b1bhec（grid-08.webp 格3） |
| 互相 | 沿用例句圖 | hanlin-g3-a-l10/03651k6（生活情境：同學之間要互相幫忙） |
| 代表 | 沿用例句圖 | hanlin-g3-a-l10/1l8r9xt（生活情境：班長代表全班領獎） |
| 參加 | 沿用例句圖 | hanlin-g3-a-l10/03rgsg7（生活情境：我參加了學校的合唱團） |
| 參與 | 沿用例句圖 | hanlin-g4-a-l03/146vvbe（插圖：他積極參與班上的活動） |
| 埋藏 | 新生成 | word/04pmqlb（grid-08.webp 格4） |
| 女郎 | 新生成 | word/00cr06c（grid-08.webp 格5） |
| 婚姻 | 新生成 | word/0hbi3cy（grid-08.webp 格6） |
| 婚禮 | 沿用例句圖 | hanlin-g3-a-l10/1bi69m8（生活情境：姐姐的婚禮在星期六） |
| 家家酒 | 沿用例句圖 | k1b-06/0mwb9sf（小朋友玩家家酒） |
| 幸福 | 沿用例句圖 | hanlin-g3-a-l10/12lf054（生活情境：祝你幸福快樂每一天） |
| 愛惜 | 新生成 | word/1q2p6qa（grid-08.webp 格7） |
| 敬酒 | 新生成 | word/071qdqz（grid-11-careful.webp 格7） |
| 敬重 | 新生成 | word/11aj2cy（grid-08.webp 格8） |
| 新郎 | 沿用例句圖 | hanlin-g3-a-l10/0nbb8d1（生活情境：新郎穿著帥氣的西裝） |
| 服飾 | 新生成 | word/1eu4lhu（grid-08.webp 格9） |
| 朝代 | 新生成 | word/1bxy775（grid-08.webp 格10） |
| 珍惜 | 沿用例句圖 | hanlin-g3-a-l10/0nj6eai（生活情境：要珍惜食物不要浪費） |
| 精神 | 新生成 | word/07e0cbx（grid-08.webp 格11） |
| 精細 | 新生成 | word/1bw39kz（grid-08.webp 格12） |
| 習俗 | 新生成 | word/14vux8m（grid-08.webp 格13） |
| 聲響 | 沿用例句圖 | hanlin-g3-a-l10/1fn0fyh（生活情境：鐘聲響起，該上課了） |
| 裝飾 | 沿用例句圖 | hanlin-g5-a-l10/1a6i6bg（3D黏土風、兒童友善插圖：她用緞帶裝飾禮物盒，圓潤造型、柔和光線、明亮色彩） |
| 連接 | 新生成 | word/0fcud5h（grid-08.webp 格14） |
| 連續 | 新生成 | word/08gwfcq（grid-08.webp 格15） |
| 音響 | 新生成 | word/0s5r2h3（grid-08.webp 格16） |
| 風俗 | 沿用例句圖 | hanlin-g3-a-l10/126p03a（生活情境：每個地方的風俗不同） |
| 休假 | 新生成 | word/03sf601（grid-08.webp 格17） |
| 休息 | 沿用例句圖 | hanlin-g3-a-l11/1vbbfuh（生活情境：累了就休息一下吧） |
| 依附 | 新生成 | word/1bctnac（grid-08.webp 格18） |
| 修容 | 新生成 | word/03tltp4（grid-08.webp 格19） |
| 修飾 | 新生成 | word/0netvml（grid-08.webp 格20） |
| 去除 | 新生成 | word/1riq6xm（grid-08.webp 格21） |
| 喘息 | 新生成 | word/1bkbdso（grid-08.webp 格22） |
| 嬸嬸 | 沿用例句圖 | hanlin-g3-a-l11/1qsxxwy（生活情境：嬸嬸煮了一桌好菜） |
| 嬸母 | 新生成 | word/02wpgzi（grid-08.webp 格23） |
| 工廠 | 沿用例句圖 | hanlin-g3-a-l11/17kcur0（生活情境：工廠裡有許多機器） |
| 幸好 | 新生成 | word/1dp1h8u（grid-08.webp 格24；候選圖看不出詞義改生（原候選 hanlin-g3-a-l11/0mi7f6p：生活情境：幸好雨停了，我們能出門）） |
| 店家 | 新生成 | word/1rt638g（grid-08.webp 格25） |
| 打擾 | 新生成 | word/1iassic（grid-09.webp 格1；候選圖看不出詞義改生（原候選 hanlin-g3-a-l11/cxus82c：生活情境：圖書館要安靜，別打擾別人）） |
| 托球 | 新生成 | word/04k0dkc（grid-09.webp 格2） |
| 托缽 | 新生成 | word/01ssoa6（grid-09.webp 格3） |
| 擺動 | 沿用例句圖 | hanlin-g3-a-l11/imnsy8x（生活情境：風一吹，窗邊的風鈴輕輕擺動） |
| 擺設 | 新生成 | word/1r88wsg（grid-09.webp 格4） |
| 擾人 | 沿用例句圖 | nani-g4-a-l09/1qbj5cm（生活情境：半夜的噪音真擾人清夢） |
| 查對 | 新生成 | word/10xn2xj（grid-09.webp 格5） |
| 檢查 | 沿用例句圖 | hanlin-g3-a-l11/1r2ekrr（生活情境：出門前檢查書包是否帶齊） |
| 檢索 | 新生成 | word/1paogsl（grid-09.webp 格6） |
| 煙囪 | 沿用例句圖 | hanlin-g3-a-l11/19b4fu9（生活情境：煙囪冒出白白的煙） |
| 煙火 | 沿用例句圖 | nani-g4-a-l06/0jrq6n8（生活情境：煙火在夜空中綻放光芒） |
| 理髮店 | 新生成 | word/1e6y9s6（grid-09.webp 格7） |
| 紙廠 | 新生成 | word/0zui8v0（grid-09.webp 格8） |
| 行陣 | 新生成 | word/1vqimzc（grid-09.webp 格9） |
| 關燈 | 新生成 | word/0ltkdbd（grid-12-redo.webp 格10（重生格）） |
| 關門 | 沿用例句圖 | hanlin-g3-a-l11/l2tyj1g（生活情境：睡覺前，記得關門並把門鎖好） |
| 陣陣 | 新生成 | word/1trcjkz（grid-09.webp 格11） |
| 零件 | 新生成 | word/0v9xk8d（grid-09.webp 格12） |
| 零用錢 | 沿用例句圖 | nani-g3-b-l05/11ksidd（生活情境：我把零用錢存進小豬撲滿裡） |
| 剩下 | 沿用例句圖 | hanlin-g3-a-l12/06xhdh5（生活情境：盤子裡剩下兩塊蛋糕） |
| 叔叔 | 新生成 | word/0a8a8fp（修正改生單張：成年叔叔扶小孩騎腳踏車；原候選 hanlin-g3-a-l12/1s77z4d 圖為兩個小孩、無叔叔，muse-2 退回） |
| 叔父 | 新生成 | word/00qozhr（grid-09.webp 格13） |
| 團圓 | 沿用例句圖 | nani-g2-a-l11/0yfjrt1（全家聚在一起團圓） |
| 團扇 | 新生成 | word/1k1zmcg（grid-09.webp 格14） |
| 壓住 | 新生成 | word/1i9mtcn（grid-09.webp 格15） |
| 壓歲錢 | 新生成 | word/1n6zdw6（grid-09.webp 格16） |
| 大樓 | 新生成 | word/1ld2slr（grid-09.webp 格17） |
| 娃娃 | 沿用例句圖 | hanlin-g3-a-l12/09td90g（生活情境：娃娃穿著粉紅色裙子） |
| 嬌娃 | 新生成 | word/039d86w（grid-09.webp 格18） |
| 挑逗 | 新生成 | word/0c69df5（grid-09.webp 格19） |
| 握手 | 新生成 | word/0ntoy3p（grid-09.webp 格20） |
| 握拳 | 新生成 | word/1l4b1ql（grid-09.webp 格21） |
| 樓房 | 新生成 | word/0vlfjdz（grid-09.webp 格22） |
| 穿透 | 新生成 | word/06y8iqb（grid-09.webp 格23） |
| 視訊 | 新生成 | word/1k1qu8p（grid-09.webp 格24） |
| 近視眼 | 新生成 | word/0dstydi（grid-09.webp 格25） |
| 透過 | 沿用例句圖 | nani-g3-a-l06/1r4sv1m（生活情境：陽光透過窗戶照進來） |
| 逗留 | 新生成 | word/1mq5skd（grid-10.webp 格1） |
| 錢幣 | 沿用例句圖 | hanlin-g6-a-l08/11lkm1k（古錢幣上的字跡已經模糊不清） |
| 鏡子 | 沿用例句圖 | nani-g3-a-l08/08im4hc（生活情境：鏡子裡的我笑得很開心） |
| 鏡頭 | 新生成 | word/17otyqb（grid-10.webp 格2） |
| 音訊 | 新生成 | word/0v8ux7c（grid-10.webp 格3） |
| 默讀 | 新生成 | word/09a5aw5（grid-10.webp 格4） |
| 默默 | 沿用例句圖 | hanlin-g3-a-l12/0e78szm（生活情境：他默默地打掃教室） |

- 併車修正（看板 #848）：「喊叫」「腐爛」原分別與「大喊」「腐爛的」共用沿用圖，併車時各另 AI 生成一張，本冊改沿用 91＋新生成 240＝331。粉彩黏土、圖上無字。
