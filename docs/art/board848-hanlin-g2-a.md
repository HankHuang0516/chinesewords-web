# 看板 #879 拼詞圖 hanlin-g2-a 來源與判定紀錄（#848 子卡）

- 範圍：清單照「課欄第一課所屬冊=hanlin-g2-a」篩得 412 詞（沿用候選 205、無候選 207）。
- 結果：沿用既有圖 178、AI 新生成 234、仍缺 0，178+234+0=412，未解釋 0。
- 沿用判定：205 候選逐張親看（contact sheet 9 張），178 沿用、27 改生成（圖看不出詞義，逐詞依據見下表）。洗澡候選為無人浴缸、肚子候選穿衣摸肚，照 careful 規則沿用。
- 生成：AI 5x5 格圖 12 張（grid1-10 主批、grid11-12 重畫不合格格）切格 512x512、粉彩黏土風、圖上無字、抽象詞畫情境；切格找白色隔線實際位置、每邊內收 3.5%（grid2 圓角白邊內收 6%）。沐浴/澡盆只畫浴缸泡泡毛巾小鴨不畫人、肚皮穿衣摸肚。檔案 public/art/word/<詞hash>.webp.b64，assets.decode 前綴 public/art/ 還原。
- 詞↔格號逐詞見下表，不得假設連續排列：grid11 用 12 格（客家人/清明節/舉起/發胖/一百/搖頭/到底/伸長/事件/只要/改正/那個）、grid12 用 2 格（退步/點睛），其餘格為備選不用；原格不合格跳過：grid2#17,19,21、grid4#18、grid5#10,14,19,21、grid6#21、grid7#9,25、grid8#10,23、grid9#13。
- manifest 新增拼詞圖 234 筆（lesson=null、site 登錄 manifestCount 同步 +234）。

| 詞 | 狀態 | 圖 id / 依據 |
|---|---|---|
| 亮麗 | 新生成 | word/1cg6z2q（grid1 格 1） |
| 傾斜 | 沿用例句圖 | nani-g6-a-l10/1j0geqz（《戲術》例句圖：書架傾斜了。） |
| 傾盆 | 沿用例句圖 | hanlin-g2-a-l01/0f0ziwk（生活情境：傾盆大雨打在屋頂上） |
| 充滿 | 沿用例句圖 | hanlin-g5-a-l01/1uraqdr（3D黏土風、兒童友善插圖：教室裡充滿歡笑聲，圓潤造型、柔和光線、明亮色彩） |
| 充電 | 沿用例句圖 | nani-g1-b-l01/16x1ach（小朋友把充電線插好） |
| 冷冷 | 新生成 | word/0yuye37（grid1 格 2） |
| 出現 | 沿用例句圖 | hanlin-g2-a-l01/024kny6（生活情境：太陽從雲後面出現了） |
| 困難 | 沿用例句圖 | nani-g4-a-l05/11zq2hg（生活情境：遇到困難時，可以請老師幫忙） |
| 密布 | 新生成 | word/1bb1vim（grid1 格 3） |
| 寒冷 | 新生成 | word/1u0bag6（grid1 格 4） |
| 彩虹 | 沿用例句圖 | hanlin-g2-a-l01/0c553pz（生活情境：雨後的彩虹掛在天邊） |
| 放下 | 沿用例句圖 | k1b-05/0bzsb35（小朋友放下種子） |
| 放晴 | 沿用例句圖 | hanlin-g2-a-l01/0326ups（生活情境：雨停了，天空慢慢放晴） |
| 時候 | 沿用例句圖 | hanlin-g2-a-l01/0v6k2es（生活情境：放學的時候，我在校門口等媽媽） |
| 晴天 | 新生成 | word/1sswvge（grid1 格 5） |
| 滿意 | 沿用例句圖 | nani-g2-a-l08/1ipg5tm（小鹿看著倒影很滿意） |
| 烏雲 | 沿用例句圖 | nani-g2-b-l07/12i2a3y（灰灰的烏雲遮住天空） |
| 烏鴉 | 沿用例句圖 | hanlin-g2-a-l01/1h5uzh0（生活情境：烏鴉停在電線桿上叫） |
| 白雲 | 沿用例句圖 | hanlin-g2-a-l01/15u7ovc（生活情境：白雲慢慢飄過山頭） |
| 等候 | 新生成 | word/0t01tc7（grid1 格 6） |
| 臉盆 | 新生成 | word/168pksm（grid1 格 7） |
| 花布 | 沿用例句圖 | hanlin-g2-a-l01/1a1l0pi（生活情境：奶奶用花布做了一個小袋子） |
| 茂密 | 新生成 | word/0qpvghl（grid1 格 8） |
| 虹橋 | 新生成 | word/0iyymy5（grid1 格 9） |
| 躲藏 | 新生成 | word/0tnywry（grid1 格 10） |
| 躲開 | 新生成 | word/1ck79mi（grid1 格 11） |
| 閃亮 | 沿用例句圖 | nani-g2-b-l04/16hu2h7（星星一閃一閃） |
| 閃電 | 新生成 | word/0prcjfv（grid1 格 12） |
| 難過 | 新生成 | word/1n7t9qs（grid1 格 13） |
| 電視 | 新生成 | word/03rxs6c（grid1 格 14） |
| 颳起 | 沿用例句圖 | hanlin-g2-a-l01/1oyu0sc（生活情境：昨晚颳起大風，樹葉飛滿地） |
| 颳風 | 沿用例句圖 | nani-g2-b-l11/1blb6b0（外面颳起大風） |
| 不熟 | 沿用例句圖 | hanlin-g2-a-l02/0m4r0xb（生活情境：這條路我不熟，請你帶路） |
| 卻是 | 新生成 | word/172hgmn（2026-12-23 驗 muse-26 退回重畫：左完整蛋、右破殼小鴨轉折對比，取代 grid1 格 15） |
| 原因 | 新生成 | word/0jsgjbe（grid1 格 16） |
| 因為 | 沿用例句圖 | hanlin-g2-a-l02/0sb7t88（生活情境：因為下雨，操場變濕了） |
| 失去 | 新生成 | word/1wu07hh（grid1 格 17） |
| 始終 | 新生成 | word/10to5eg（grid1 格 18） |
| 希奇 | 新生成 | word/1jrtlj8（grid1 格 19） |
| 希望 | 沿用例句圖 | hanlin-g2-a-l02/12kufgd（生活情境：他滿懷希望地看著天空） |
| 師傅 | 沿用例句圖 | hanlin-g2-a-l02/0nr9044（生活情境：師傅正在修理腳踏車） |
| 忘卻 | 新生成 | word/1d22qtw（grid1 格 20） |
| 怎樣 | 新生成 | word/01eh35i（grid1 格 21） |
| 拉緊 | 新生成 | word/1nb6mi2（grid1 格 22） |
| 掛上 | 新生成 | word/1btzfm8（grid1 格 23） |
| 掛畫 | 新生成 | word/0lgcv2b（grid1 格 24） |
| 新年 | 新生成 | word/0hf3mtd（grid1 格 25） |
| 新衣 | 新生成 | word/0dbugtg（grid2 格 1） |
| 最好 | 新生成 | word/0gaa4w6（grid2 格 2） |
| 最後 | 新生成 | word/0tvm8o9（grid2 格 3） |
| 望遠 | 新生成 | word/0lhym7i（grid2 格 4） |
| 消失 | 沿用例句圖 | hanlin-g2-a-l02/1sbr3at（生活情境：冰塊慢慢消失在水裡） |
| 消息 | 新生成 | word/0czel54（grid2 格 5） |
| 為了 | 新生成 | word/1uquhyp（grid2 格 6） |
| 熟人 | 新生成 | word/0ols7zw（grid2 格 7） |
| 知識 | 新生成 | word/0b36wiw（grid2 格 8） |
| 知道 | 新生成 | word/09nl6q1（grid2 格 9；圖為男孩指路，看不出知道，改生） |
| 緊張 | 新生成 | word/1gg9nqw（grid2 格 10） |
| 練習 | 沿用例句圖 | hanlin-g2-a-l02/0hw2wzi（生活情境：放學後，我練習跳繩） |
| 老人 | 新生成 | word/0od63gi（grid2 格 11） |
| 老師 | 沿用例句圖 | nani-g1-b-l07/0fjgjcv（老師推開門走進教室） |
| 舞蹈 | 新生成 | word/1rvwk2z（grid2 格 12） |
| 跳舞 | 沿用例句圖 | hanlin-g2-a-l02/1e1q9w6（生活情境：姐姐在台上開心地跳舞） |
| 轉彎 | 新生成 | word/02fzaxq（grid2 格 13；車在路口未見轉彎動作，改生） |
| 轉身 | 沿用例句圖 | hanlin-g2-a-l02/1vsd1p6（生活情境：弟弟轉身揮揮手） |
| 辦事 | 新生成 | word/19pj57a（grid2 格 14） |
| 辦法 | 沿用例句圖 | nani-g2-a-l09/1ptosrg（這個辦法真好） |
| 道路 | 沿用例句圖 | k1b-11/1j6nkby（道路很長） |
| 開始 | 沿用例句圖 | hanlin-g2-a-l02/18n2kqp（生活情境：比賽開始了，大家往前跑） |
| 一件 | 新生成 | word/0qv024r（grid2 格 15；女孩澆一朵花，看不出「一件」，改生） |
| 一點 | 新生成 | word/0g294ur（grid2 格 16；桌上草莓，看不出「一點」，改生） |
| 事件 | 新生成 | word/0q8rrsk（grid11 格 11） |
| 享受 | 沿用例句圖 | k1b-04/1sdcg7b（小朋友享受音樂） |
| 分享 | 沿用例句圖 | hanlin-g2-a-l03/04t8bc2（生活情境：分享玩具，大家都開心） |
| 分開 | 新生成 | word/1fxxapi（grid2 格 18） |
| 只有 | 沿用例句圖 | hanlin-g2-a-l03/037g48d（生活情境：桌上只有一顆蘋果） |
| 只要 | 新生成 | word/1iaqf5g（grid11 格 12） |
| 吃驚 | 沿用例句圖 | hanlin-g3-b-l06/0bte8n2（生活情境：突然的巨響讓大家吃驚） |
| 喜歡 | 沿用例句圖 | hanlin-g2-a-l03/1r51ce2（生活情境：我喜歡和朋友踢球） |
| 國家 | 沿用例句圖 | hanlin-g2-a-l03/0qapfsw（生活情境：我愛我的國家和家鄉） |
| 國王 | 新生成 | word/0lms53n（grid2 格 20；城堡遠景，國王太小看不清，改生） |
| 大臣 | 沿用例句圖 | hanlin-g2-a-l03/0p501xx（生活情境：大臣向國王報告事情） |
| 改正 | 新生成 | word/0hr59px（grid11 格 13） |
| 改錯 | 新生成 | word/010da81（grid2 格 22） |
| 方法 | 沿用例句圖 | hanlin-g2-a-l03/1da7vza（生活情境：用這個方法，題目變簡單了） |
| 王子 | 沿用例句圖 | k1-05/1vxe30d（戴皇冠的青蛙） |
| 發現 | 沿用例句圖 | nani-g1-b-l06/0spg6ll（女孩發現枝頭小鳥） |
| 禮讓 | 新生成 | word/1n1ukli（grid2 格 23） |
| 穿上 | 沿用例句圖 | k1b-08/1shsd5x（穿上雨鞋） |
| 臣子 | 新生成 | word/1rs627a（grid2 格 24） |
| 衣袖 | 新生成 | word/16fzqmk（grid2 格 25） |
| 衣領 | 沿用例句圖 | hanlin-g2-a-l03/1n44pmy（生活情境：衣領歪了，我幫你拉好） |
| 袖子 | 新生成 | word/09wexob（grid3 格 1；男孩畫畫，袖子非畫面重點，改生） |
| 計算 | 新生成 | word/0q0zq00（grid3 格 2） |
| 設立 | 新生成 | word/1domj61（grid3 格 3） |
| 設計 | 沿用例句圖 | hanlin-g2-a-l03/0ej2en1（生活情境：我們設計了一張海報） |
| 讓開 | 新生成 | word/1ln3dmz（grid3 格 4；家人坐沙發，看不出讓開，改生） |
| 越來越 | 新生成 | word/00nyccx（grid3 格 5；男孩在床上看日出，看不出越來越，改生） |
| 越過 | 新生成 | word/1rbio6h（grid3 格 6） |
| 領隊 | 新生成 | word/1cr57dj（grid3 格 7） |
| 驚喜 | 沿用例句圖 | hanlin-g2-a-l03/1fca34w（生活情境：生日那天，我收到驚喜） |
| 點心 | 新生成 | word/06d4ova（grid3 格 8） |
| 乖乖 | 沿用例句圖 | nani-g3-a-l09/02d7w0y（生活情境：小狗乖乖坐在門口等我） |
| 乖巧 | 新生成 | word/0m8uumi（grid3 格 9） |
| 分別 | 新生成 | word/0a7w8d0（grid3 格 10） |
| 別的 | 新生成 | word/05gxqr0（grid3 格 11） |
| 呱呱 | 沿用例句圖 | hanlin-g2-a-l04/1ezi3jz（生活情境：小寶寶呱呱墜地，哭得大聲） |
| 如果 | 新生成 | word/0ma5997（grid3 格 12；女孩撐傘走路，看不出如果，改生） |
| 影子 | 沿用例句圖 | hanlin-g2-a-l04/11pq1tu（生活情境：牆上有我的影子） |
| 抓住 | 沿用例句圖 | nani-g2-b-l03/13ttemx（手抓住氣球繩） |
| 抓緊 | 沿用例句圖 | hanlin-g2-a-l04/1yk0cf9（生活情境：我抓緊欄杆，慢慢下樓） |
| 擔心 | 沿用例句圖 | hanlin-g2-a-l04/0fh1464（生活情境：媽媽擔心我淋到雨） |
| 擔水 | 新生成 | word/0v60ij9（grid3 格 13） |
| 新聞 | 新生成 | word/0nky2n7（grid3 格 14） |
| 明天 | 新生成 | word/01g8nfs（grid3 格 15；家人一起看書，看不出明天，改生） |
| 比如 | 新生成 | word/1dbdzrn（grid3 格 16） |
| 水果 | 新生成 | word/01m8vot（grid3 格 17） |
| 猜想 | 新生成 | word/1826baw（grid3 格 18） |
| 猜謎 | 沿用例句圖 | nani-g2-b-l07/158w54r（小朋友猜著有趣的謎語） |
| 瓜子 | 新生成 | word/1vm4pjl（grid3 格 19） |
| 笑聲 | 新生成 | word/05csw22（grid3 格 20） |
| 聽聞 | 新生成 | word/0e8w3sy（grid3 格 21） |
| 腦袋 | 新生成 | word/0hk4ity（grid3 格 22） |
| 蛤蟆 | 新生成 | word/1er3nfz（grid3 格 23） |
| 蝦子 | 沿用例句圖 | hanlin-g2-a-l08/187fa6x（生活情境：盤子裡的蝦子紅通通的） |
| 蝦蟆 | 沿用例句圖 | hanlin-g2-a-l04/1bzp9an（生活情境：蝦蟆躲在水草下面） |
| 袋子 | 新生成 | word/1rqp17y（grid3 格 24） |
| 西瓜 | 沿用例句圖 | hanlin-g2-a-l04/18kw4pz（生活情境：夏天的西瓜又甜又多汁） |
| 證據 | 沿用例句圖 | hanlin-g5-a-l04/0wfj18p（3D黏土風、兒童友善插圖：這份報告有清楚的證據支持，圓潤造型、柔和光線、明亮色彩） |
| 證明 | 新生成 | word/0moee3i（grid3 格 25；櫃檯場景，看不出證明，改生） |
| 附近 | 沿用例句圖 | hanlin-g3-a-l11/1gq7mu2（生活情境：學校附近有一間書店） |
| 電影 | 新生成 | word/1tyerjl（grid4 格 1） |
| 靠著 | 沿用例句圖 | k1b-04/09voy81（小朋友靠著爸爸） |
| 靠近 | 沿用例句圖 | nani-g2-a-l10/1nxf7ha（小朋友靠近小羊） |
| 頂呱呱 | 新生成 | word/16ih9av（grid4 格 2） |
| 頭腦 | 新生成 | word/1v4f8xm（grid4 格 3） |
| 頭頂 | 沿用例句圖 | nani-g2-a-l02/0ybyzzj（小鳥飛過頭頂） |
| 丫頭 | 沿用例句圖 | hanlin-g2-a-l05/16k82qf（生活情境：她是個可愛的小丫頭） |
| 停留 | 新生成 | word/1aemmqu（grid4 格 4） |
| 印章 | 新生成 | word/0klxx99（grid4 格 5） |
| 夕陽 | 沿用例句圖 | hanlin-g2-a-l05/0bj3wnc（生活情境：夕陽把天空染紅了） |
| 大海 | 沿用例句圖 | hanlin-g2-a-l05/1gonr54（生活情境：大海的浪花一波一波來） |
| 很遠 | 新生成 | word/1fwz9bp（grid4 格 6） |
| 挖土 | 新生成 | word/09u0tmq（grid4 格 7） |
| 挖洞 | 新生成 | word/0a1oec5（grid4 格 8） |
| 樹丫 | 新生成 | word/01l5s99（grid4 格 9） |
| 橫排 | 新生成 | word/05gjg14（grid4 格 10） |
| 橫線 | 新生成 | word/1kjsrdc（grid4 格 11；女孩在紙上畫畫，未見橫線，改生） |
| 沙子 | 沿用例句圖 | hanlin-g2-a-l05/04a5k8o（生活情境：沙子從指縫流下來） |
| 沙灘 | 沿用例句圖 | hanlin-g2-a-l05/09ic3qk（生活情境：我們在沙灘上撿貝殼） |
| 注意 | 沿用例句圖 | hanlin-g2-a-l05/0d0lb2w（生活情境：過馬路要注意來車） |
| 注視 | 新生成 | word/1ff0xub（grid4 格 12） |
| 海灘 | 新生成 | word/0izzp62（grid4 格 13） |
| 海邊 | 新生成 | word/14l5xx0（grid4 格 14） |
| 留下 | 沿用例句圖 | nani-g2-a-l06/0hxasx6（沙灘上有腳印） |
| 秀麗 | 新生成 | word/1ajdi6w（grid4 格 15；師生寫字，看不出秀麗，改生） |
| 腳印 | 沿用例句圖 | hanlin-g2-a-l05/1c6e8s2（生活情境：沙地上有小鳥的腳印） |
| 螃蟹 | 沿用例句圖 | hanlin-g2-a-l05/0ejvlhh（生活情境：螃蟹橫著走路，真有趣） |
| 螃蟹腳 | 新生成 | word/0l846o6（grid4 格 16） |
| 蟹黃 | 新生成 | word/1ff52c5（grid4 格 17） |
| 退後 | 沿用例句圖 | nani-g3-a-l12/090pgvq（生活情境：看到危險要趕快退後） |
| 退步 | 新生成 | word/025joy6（grid12 格 1） |
| 遠方 | 沿用例句圖 | hanlin-g2-a-l05/06dpsgk（生活情境：遠方的船慢慢變小） |
| 除夕 | 新生成 | word/0iawbrm（grid4 格 19） |
| 雙腳 | 新生成 | word/1r7euqt（grid4 格 20） |
| 一顆 | 新生成 | word/1m8vsbf（grid4 格 21；一碗葡萄，看不出一顆，改生） |
| 分散 | 新生成 | word/1qyj9f2（grid4 格 22） |
| 奶奶 | 沿用例句圖 | hanlin-g2-a-l06/1reck4p（生活情境：奶奶煮了熱湯給我喝） |
| 小溪 | 沿用例句圖 | hanlin-g2-a-l06/0dgpi0c（生活情境：小溪的水清清涼涼） |
| 屋子 | 新生成 | word/1437wa6（grid4 格 23） |
| 成功 | 新生成 | word/1rraohc（grid4 格 24；女孩彈鋼琴，看不出成功，改生） |
| 房屋 | 新生成 | word/071f1un（grid4 格 25） |
| 晚上 | 沿用例句圖 | hanlin-g2-a-l06/1hp26mz（生活情境：晚上我們一起看星星） |
| 晚飯 | 新生成 | word/1bmwow6（grid5 格 1） |
| 暗暗 | 新生成 | word/0mw5ser（grid5 格 2） |
| 月亮 | 沿用例句圖 | hanlin-g2-a-l06/1lafedl（生活情境：彎彎的月亮掛在夜空中） |
| 樹林 | 沿用例句圖 | hanlin-g2-a-l06/1hpfo3m（生活情境：樹林裡有許多小鳥） |
| 溪水 | 新生成 | word/1u11nzf（grid5 格 3） |
| 牛奶 | 沿用例句圖 | nani-g2-a-l11/16foebp（牛奶白白的很香） |
| 盡力 | 沿用例句圖 | nani-g3-a-l03/1x9mv5b（生活情境：他盡力完成老師交代的事） |
| 盡頭 | 沿用例句圖 | hanlin-g2-a-l06/0goylxb（生活情境：小路的盡頭是小溪） |
| 眼睛 | 新生成 | word/0ck7sv4（grid5 格 4；男孩在床上舉手，眼睛非重點，改生） |
| 竹子 | 沿用例句圖 | hanlin-g2-a-l06/1pu9jww（生活情境：竹子長得又高又直） |
| 竹林 | 新生成 | word/1qgnxi1（grid5 格 5） |
| 聚會 | 新生成 | word/0dmmhmy（grid5 格 6） |
| 聚集 | 新生成 | word/0ub61g1（grid5 格 7） |
| 花叢 | 新生成 | word/1e6zot6（grid5 格 8） |
| 草叢 | 沿用例句圖 | hanlin-g2-a-l06/144tpqu（生活情境：草叢裡有小蟲在叫） |
| 身旁 | 新生成 | word/14kgjjl（grid5 格 9） |
| 那個 | 新生成 | word/16g3umz（grid11 格 15） |
| 那裡 | 沿用例句圖 | k1-06/16u1v1f（指著遠處的花） |
| 雙眼 | 新生成 | word/19b8rnc（grid5 格 11） |
| 頭上 | 沿用例句圖 | k1-06/16fgwk3（女孩頭上戴著一朵花） |
| 顆粒 | 新生成 | word/0hayyb5（grid5 格 12） |
| 黑暗 | 新生成 | word/1fvfze9（grid5 格 13） |
| 點睛 | 新生成 | word/1cgzu3y（grid12 格 2） |
| 不一樣 | 新生成 | word/0lsesa9（grid5 格 15） |
| 便當 | 沿用例句圖 | hanlin-g2-a-l07/1kg93zn（生活情境：媽媽幫我準備了便當） |
| 便當盒 | 新生成 | word/0dgyi4u（grid5 格 16） |
| 保溫 | 新生成 | word/0zlfuu1（grid5 格 17） |
| 保護 | 沿用例句圖 | hanlin-g2-a-l07/1ntj00y（生活情境：我們要保護公園裡的樹） |
| 南方 | 新生成 | word/14dzn3x（grid5 格 18；女孩在陽台吃西瓜，看不出南方，改生） |
| 南瓜 | 沿用例句圖 | nani-g2-a-l11/00pghxj（南瓜顏色黃黃的） |
| 味道 | 沿用例句圖 | hanlin-g2-a-l07/0ja0n4s（生活情境：這碗湯的味道有點鹹） |
| 奇怪 | 沿用例句圖 | hanlin-g2-a-l07/1x5ddbu（生活情境：這顆石頭的形狀真奇怪） |
| 好奇 | 沿用例句圖 | k1b-10/10an1vw（小朋友很好奇） |
| 安全 | 沿用例句圖 | nani-g2-a-l06/0niwe8k（小朋友戴安全帽） |
| 客人 | 沿用例句圖 | hanlin-g2-a-l07/0jl6kr3（生活情境：家裡來了客人，媽媽泡茶招待） |
| 客家人 | 新生成 | word/0fvcwfd（grid11 格 3） |
| 平坦 | 沿用例句圖 | nani-g4-b-l06/1gei0u4（生活情境：這條路平坦又好走） |
| 平安 | 沿用例句圖 | hanlin-g2-a-l07/0pv9zkr（生活情境：妹妹平安回到家了） |
| 捲起 | 沿用例句圖 | hanlin-g2-a-l07/1pdho67（生活情境：妹妹把紙捲起來） |
| 活動 | 新生成 | word/12cdkt9（grid5 格 20） |
| 清明節 | 新生成 | word/0a22l6m（grid11 格 4） |
| 清楚 | 沿用例句圖 | k1b-12/17ygwft（看清楚了） |
| 生活 | 新生成 | word/1m011qn（grid5 格 22） |
| 當心 | 新生成 | word/0qk9n7i（grid5 格 23） |
| 盒子 | 沿用例句圖 | hanlin-g2-a-l07/0t5g34j（生活情境：弟弟把餅乾放進盒子裡） |
| 祖先 | 沿用例句圖 | hanlin-g2-a-l07/1fjwqf1（生活情境：清明節我們會想念祖先） |
| 祖母 | 新生成 | word/13w0s30（grid5 格 24） |
| 竹筒 | 沿用例句圖 | hanlin-g2-a-l07/0jq587h（生活情境：奶奶用竹筒裝香噴噴的飯） |
| 筆筒 | 沿用例句圖 | nani-g3-a-l09/0rszojf（生活情境：筆筒裡插著彩色鉛筆） |
| 節日 | 新生成 | word/18fck0e（grid5 格 25） |
| 粄條 | 新生成 | word/17conyi（grid6 格 1） |
| 美食 | 新生成 | word/0ps5cui（grid6 格 2） |
| 艾粄 | 沿用例句圖 | hanlin-g2-a-l07/1x6akqq（生活情境：阿嬤做的艾粄有草香味） |
| 艾草 | 新生成 | word/09spji0（grid6 格 3） |
| 蛋捲 | 新生成 | word/050uei0（2026-12-23 驗 muse-26 退回重畫：金黃脆皮螺旋捲紋、折斷露同心捲層、無沾醬，取代 grid6 格 4） |
| 郊區 | 新生成 | word/1s6pyw7（grid6 格 5） |
| 郊外 | 沿用例句圖 | hanlin-g2-a-l07/1dlz2hc（生活情境：假日我們去郊外野餐） |
| 食物 | 沿用例句圖 | hanlin-g2-a-l07/0akdhw6（生活情境：午餐時我要慢慢吃食物） |
| 香味 | 新生成 | word/1m7c0yt（grid6 格 6） |
| 香蕉 | 沿用例句圖 | hanlin-g4-a-l01/10r41j5（插圖：香蕉皮滑滑的，走路要小心） |
| 介意 | 新生成 | word/0shvfmn（grid6 格 7） |
| 介紹 | 沿用例句圖 | hanlin-g2-a-l08/1o1xmsv（生活情境：老師請我介紹自己的畫） |
| 各個 | 新生成 | word/1texjbc（grid6 格 8） |
| 各種 | 沿用例句圖 | nani-g2-b-l01/1jzxqnx（許多花一起開） |
| 圓圈 | 新生成 | word/044107y（grid6 格 9） |
| 圓形 | 沿用例句圖 | nani-g2-a-l04/0fzlqwb（一個圓形圖案） |
| 形狀 | 沿用例句圖 | hanlin-g2-a-l08/19lxujq（生活情境：這塊餅乾的形狀像星星） |
| 接到 | 沿用例句圖 | hanlin-g2-a-l08/1e4lgoj（生活情境：我接到同學傳來的球） |
| 接力 | 新生成 | word/17o52e9（grid6 格 10） |
| 搶先 | 沿用例句圖 | nani-g6-b-l05/0c0ez3n（《蒂烈娜》例句圖：他搶先交卷。） |
| 搶答 | 新生成 | word/083dc6f（grid6 格 11） |
| 更加 | 新生成 | word/0qtmzi1（grid6 格 12） |
| 更好 | 新生成 | word/0gjqmt6（grid6 格 13；蘋果滑梯，看不出更好，改生） |
| 材料 | 沿用例句圖 | hanlin-g2-b-l07/1c1x8af（生活情境：畫畫前先準備好材料） |
| 白紙 | 新生成 | word/1u3dkf7（grid6 格 14；紙上已畫滿圖，不是白紙，改生） |
| 白色 | 新生成 | word/06hu6um（grid6 格 15） |
| 種子 | 沿用例句圖 | hanlin-g2-a-l08/138xwmb（生活情境：花盆裡有一顆小種子） |
| 米線 | 新生成 | word/0nr2xs8（grid6 格 16） |
| 米飯 | 新生成 | word/0tuhrbr（grid6 格 17） |
| 紙張 | 新生成 | word/0cthfw3（grid6 格 18） |
| 紹興 | 新生成 | word/1t5oa2c（grid6 格 19） |
| 線條 | 新生成 | word/159r01c（grid6 格 20；玩具火車場景，線條非重點，改生） |
| 舉手 | 沿用例句圖 | hanlin-g2-a-l08/1rm5jpk（生活情境：想說話時要先舉手） |
| 舉起 | 新生成 | word/059tbc9（grid11 格 5） |
| 菜市場 | 新生成 | word/02f133x（grid6 格 22） |
| 蝦仁 | 新生成 | word/0z8p8co（grid6 格 23） |
| 變化 | 沿用例句圖 | k1b-10/01rd83p（雲的變化很多） |
| 變成 | 沿用例句圖 | k1b-07/0k4f1ma（它變成一朵花） |
| 軟糖 | 新生成 | word/191zsbs（grid6 格 24） |
| 青菜 | 沿用例句圖 | k1b-03/0l9zw37（小朋友吃青菜） |
| 食材 | 沿用例句圖 | hanlin-g2-a-l08/00vqnl0（生活情境：這些食材可以煮一鍋湯） |
| 交通 | 新生成 | word/1du8u8b（grid6 格 25） |
| 名字 | 新生成 | word/1amvi1p（grid7 格 1；女孩寫筆記，未見名字，改生） |
| 沐浴 | 新生成 | word/0c6uzj5（grid7 格 2） |
| 沖水 | 新生成 | word/1scz8kn（grid7 格 3） |
| 沖洗 | 新生成 | word/02hfuvu（grid7 格 4） |
| 洗澡 | 沿用例句圖 | hanlin-g2-a-l09/1lq2rm8（生活情境：運動後洗澡最舒服了） |
| 浴室 | 沿用例句圖 | hanlin-g2-a-l09/0ktfova（生活情境：浴室的地板有點滑） |
| 海苔 | 沿用例句圖 | hanlin-g2-a-l09/1do2fwg（生活情境：海苔包飯吃起來脆脆的） |
| 淡水 | 新生成 | word/1rb0408（grid7 格 5） |
| 淡淡 | 新生成 | word/16hw4l3（grid7 格 6；女孩坐在窗邊，看不出淡淡，改生） |
| 澡盆 | 新生成 | word/1g2mfmm（grid7 格 7） |
| 熱水 | 新生成 | word/1onstbs（grid7 格 8） |
| 熱鬧 | 沿用例句圖 | hanlin-g2-b-l12/034qnmr（生活情境：夜市裡人多熱鬧極了） |
| 發胖 | 新生成 | word/1gk7spj（grid11 格 6） |
| 米粒 | 新生成 | word/03rxrg0（grid7 格 10） |
| 紅蘿蔔 | 新生成 | word/12yfs3f（grid7 格 11） |
| 細心 | 新生成 | word/15hnymc（grid7 格 12） |
| 細細 | 新生成 | word/1jl0ifh（grid7 格 13；女孩蓋毯子看窗外，看不出細細，改生） |
| 胖胖 | 沿用例句圖 | hanlin-g2-a-l09/0u2jwkb（生活情境：小貓吃飽後肚子胖胖的） |
| 菠蘿 | 新生成 | word/1nn6lmo（grid7 格 14） |
| 蒸汽 | 新生成 | word/03nhyvi（grid7 格 15） |
| 蒸蛋 | 新生成 | word/0qgv750（grid7 格 16） |
| 蔬果 | 沿用例句圖 | hanlin-g4-a-l03/08vspn3（插圖：多吃蔬果對身體有好處） |
| 蔬菜 | 沿用例句圖 | hanlin-g2-a-l09/04u98nl（生活情境：多吃蔬菜對眼睛很好） |
| 蘿蔔 | 新生成 | word/1fs848e（grid7 格 17；家人喝湯，蘿蔔看不清，改生） |
| 蛋糕 | 沿用例句圖 | hanlin-g3-b-l12/05yd0yi（生活情境：生日蛋糕上有草莓） |
| 通通 | 新生成 | word/14i3cxh（grid7 格 18） |
| 雞蛋 | 新生成 | word/0edg9z2（grid7 格 19） |
| 青苔 | 新生成 | word/0ydv5pv（grid7 格 20） |
| 飄揚 | 新生成 | word/0eiisq3（grid7 格 21） |
| 飄浮 | 沿用例句圖 | hanlin-g2-a-l09/13332vy（生活情境：氣球在天上飄浮） |
| 黃瓜 | 新生成 | word/0w5qley（grid7 格 22） |
| 黃色 | 沿用例句圖 | hanlin-g2-a-l09/1kz3exn（生活情境：香蕉成熟後變成黃色） |
| 黏住 | 沿用例句圖 | hanlin-g2-a-l09/1mpxxou（生活情境：膠水把紙黏住了） |
| 黏土 | 新生成 | word/1dlm1kj（grid7 格 23） |
| 點名 | 新生成 | word/0qw086c（grid7 格 24） |
| 一百 | 新生成 | word/1o738ab（grid11 格 7；騎腳踏車，看不出一百，改生） |
| 口渴 | 沿用例句圖 | hanlin-g2-b-l04/0jmbcny（生活情境：跑完步我覺得非常口渴） |
| 哥哥 | 新生成 | word/0a1cx9b（grid8 格 1；男孩在店裡購物，看不出哥哥，改生） |
| 問題 | 新生成 | word/1tnigdy（grid8 格 2） |
| 嘟嘟 | 新生成 | word/19m6nmr（grid8 格 3） |
| 嘟嘴 | 新生成 | word/138fsoe（grid8 格 4） |
| 嘴唇 | 新生成 | word/03pfk30（grid8 格 5） |
| 嘴巴 | 新生成 | word/0hudlmd（grid8 格 6；女孩在風中跑，嘴巴非重點，改生） |
| 回答 | 沿用例句圖 | hanlin-g2-a-l10/11f7irt（生活情境：請你回答老師的問題） |
| 字謎 | 新生成 | word/1rrl5vs（grid8 格 7） |
| 對錯 | 新生成 | word/1y34xqt（grid8 格 8） |
| 搖晃 | 新生成 | word/0kmqme6（grid8 格 9） |
| 搖頭 | 新生成 | word/1roncjw（grid11 格 8） |
| 數字 | 新生成 | word/03edenk（grid8 格 11） |
| 數學 | 沿用例句圖 | hanlin-g2-a-l10/0lfhy04（生活情境：數學課我們學加法和減法） |
| 朗讀 | 新生成 | word/0s38dya（grid8 格 12） |
| 減少 | 沿用例句圖 | nani-g2-a-l06/1ify3hh（垃圾變少了） |
| 減法 | 新生成 | word/1m29p4t（grid8 格 13） |
| 異口同聲 | 新生成 | word/0bygada（grid8 格 14） |
| 異常 | 新生成 | word/0my7uk5（grid8 格 15） |
| 百貨 | 新生成 | word/1h4m5ij（grid8 格 16） |
| 突出 | 新生成 | word/12th7pe（grid8 格 17） |
| 突然 | 沿用例句圖 | hanlin-g2-a-l10/1w4tm9l（生活情境：突然停電，教室變暗了） |
| 答案 | 沿用例句圖 | nani-g2-b-l07/0t9hmds（紙上寫著答案） |
| 表哥 | 新生成 | word/12p5r1y（grid8 格 18） |
| 表弟 | 新生成 | word/099njvc（grid8 格 19） |
| 認真 | 沿用例句圖 | k1b-09/0kysaql（小朋友認真看） |
| 認識 | 沿用例句圖 | hanlin-g2-a-l10/0mvy9kv（生活情境：我認識新來的同學了） |
| 謎語 | 沿用例句圖 | hanlin-g2-a-l10/02unxy5（生活情境：這個謎語我想了好久） |
| 讀書 | 新生成 | word/12coizp（grid8 格 20） |
| 趕快 | 沿用例句圖 | hanlin-g2-a-l10/1b69cnp（生活情境：公車來了，我們趕快上車） |
| 趕緊 | 新生成 | word/185ep1q（grid8 格 21） |
| 題目 | 沿用例句圖 | hanlin-g2-a-l10/1qrj9m2（生活情境：這道題目我算對了） |
| 主人 | 沿用例句圖 | k1-05/0svewr7（小朋友站在自己家門口） |
| 主播 | 新生成 | word/1bgmbf9（grid8 格 22） |
| 仔細 | 沿用例句圖 | hanlin-g2-a-l11/0kvhvl0（生活情境：仔細看，門上有小圖案） |
| 到底 | 新生成 | word/0flx2dq（grid11 格 9） |
| 力氣 | 沿用例句圖 | nani-g2-a-l01/0ud9wr4（小朋友秀出力氣） |
| 問東問西 | 新生成 | word/1arf2bv（grid8 格 24） |
| 報紙 | 沿用例句圖 | hanlin-g2-a-l11/0q8zkmf（生活情境：爸爸每天早上看報紙） |
| 大門 | 新生成 | word/0hnzar6（grid8 格 25） |
| 妖怪 | 沿用例句圖 | hanlin-g2-a-l11/1i3m5bb（生活情境：故事裡的妖怪其實很善良） |
| 妖精 | 新生成 | word/1vlg46t（grid9 格 1） |
| 小馬 | 沿用例句圖 | k1b-09/1ccobyu（小馬走過來） |
| 尾巴 | 沿用例句圖 | hanlin-g2-b-l04/01fbtq3（生活情境：小狗的尾巴搖個不停） |
| 底下 | 新生成 | word/07iw5r5（grid9 格 2） |
| 悠閒 | 沿用例句圖 | nani-g4-b-l11/0k5n68z（生活情境：他悠閒地在公園散步） |
| 慌張 | 沿用例句圖 | nani-g2-b-l10/1r9rez9（他慌張地看著金子） |
| 扇子 | 沿用例句圖 | nani-g5-b-l02/1138hcu（畫面呈現：奶奶夏天常用扇子輕輕搧風） |
| 播報 | 新生成 | word/1wr70kr（grid9 格 3） |
| 擁擠 | 新生成 | word/1cc2guc（grid9 格 4） |
| 擠進 | 沿用例句圖 | hanlin-g2-a-l11/0mt9ahw（生活情境：小貓擠進紙箱裡） |
| 時刻 | 新生成 | word/1ykgcnu（grid9 格 5） |
| 東邊 | 沿用例句圖 | hanlin-g2-a-l11/15ns8wt（生活情境：太陽從東邊升起來） |
| 牛仔 | 新生成 | word/1j4zwa2（grid9 格 6） |
| 用力 | 沿用例句圖 | nani-g2-a-l01/18xv7vu（小朋友用力吹風車） |
| 發慌 | 沿用例句圖 | hanlin-g2-a-l11/0gv9s15（生活情境：找不到書包時，我有點發慌） |
| 究竟 | 新生成 | word/0tbv5wi（grid9 格 7） |
| 空閒 | 沿用例句圖 | hanlin-g2-a-l11/0fkk6gh（生活情境：星期天我有空閒去公園） |
| 立刻 | 沿用例句圖 | hanlin-g2-a-l11/15f2hbe（生活情境：現在立刻出發還來得及） |
| 站立 | 沿用例句圖 | nani-g2-b-l08/0j0bauk（小朋友站得直直的） |
| 竟然 | 沿用例句圖 | hanlin-g2-a-l11/0n1x4cf（生活情境：他竟然把整本書看完了） |
| 耳朵 | 沿用例句圖 | hanlin-g2-a-l11/10o7av1（生活情境：兔子的耳朵長長的） |
| 耳機 | 新生成 | word/1w7w97r（grid9 格 8） |
| 西邊 | 沿用例句圖 | hanlin-g2-a-l11/0igscuk（生活情境：西邊的天空有晚霞） |
| 門口 | 沿用例句圖 | k1b-04/12irhdg（小朋友站在門口） |
| 闖入 | 新生成 | word/1nbe544（grid9 格 9） |
| 闖關 | 新生成 | word/0yubb73（grid9 格 10） |
| 電扇 | 新生成 | word/1q0s7af（grid9 格 11） |
| 馬路 | 新生成 | word/0jc6b70（grid9 格 12） |
| 一隻 | 沿用例句圖 | hanlin-g2-a-l12/0c7kgma（生活情境：一隻小鳥停在樹枝上） |
| 伸手 | 沿用例句圖 | nani-g2-b-l02/0vziowi（小朋友伸手拿書） |
| 伸長 | 新生成 | word/1lht40g（grid11 格 10） |
| 作業 | 沿用例句圖 | hanlin-g2-a-l12/1ymuh6x（生活情境：我的作業已經寫完了） |
| 倒水 | 新生成 | word/00bixjn（grid9 格 14） |
| 倒立 | 沿用例句圖 | hanlin-g2-a-l12/1bkpwsv（生活情境：他倒立時雙腳靠著牆） |
| 兩隻 | 沿用例句圖 | k1-04/1u0lzto（兩隻青蛙） |
| 工作 | 沿用例句圖 | nani-g1-b-l09/0avsq11（奶奶拿著掃把掃地） |
| 念書 | 新生成 | word/0aj11h4（grid9 格 15） |
| 想念 | 沿用例句圖 | nani-g4-a-l07/1qf8qsn（生活情境：我很想念住在鄉下的奶奶） |
| 手指 | 沿用例句圖 | hanlin-g2-a-l12/169av0b（生活情境：我用手指指著天空的雲） |
| 手掌 | 沿用例句圖 | hanlin-g2-a-l12/127ap7x（生活情境：我的手掌上有五根手指） |
| 指頭 | 新生成 | word/0wn6w41（grid9 格 16） |
| 撥水 | 新生成 | word/1t8r43g（grid9 格 17） |
| 撥開 | 新生成 | word/0zosvg1（grid9 格 18） |
| 曲子 | 新生成 | word/05pj19b（grid9 格 19） |
| 歌曲 | 沿用例句圖 | hanlin-g2-a-l12/0gp4fka（生活情境：這首歌曲的旋律很好聽） |
| 歌詠 | 新生成 | word/0algx3l（grid9 格 20） |
| 歲數 | 新生成 | word/0dopnrr（grid9 格 21） |
| 歲月 | 新生成 | word/1qil31j（grid9 格 22） |
| 水波 | 沿用例句圖 | nani-g1-b-l11/0jzmoyf（水波一圈圈散開） |
| 波浪 | 沿用例句圖 | hanlin-g2-a-l12/1qabnyt（生活情境：湖面上的波浪一圈一圈） |
| 浮起 | 新生成 | word/06e2eya（grid9 格 23） |
| 白鵝 | 沿用例句圖 | hanlin-g2-a-l12/19vj8l6（生活情境：白鵝在池塘裡游） |
| 翻書 | 新生成 | word/0xnpqh2（grid9 格 24） |
| 翻跟頭 | 沿用例句圖 | hanlin-g2-a-l12/0wca1hq（生活情境：弟弟在墊子上翻跟頭） |
| 肚子 | 沿用例句圖 | hanlin-g2-a-l12/1g91n02（生活情境：吃太飽時肚子會不舒服） |
| 肚皮 | 新生成 | word/0j8reah（grid9 格 25） |
| 脖子 | 沿用例句圖 | hanlin-g2-a-l12/11a7qiw（生活情境：長頸鹿的脖子很長） |
| 詠唱 | 沿用例句圖 | hanlin-g2-a-l12/0x00idl（生活情境：我們一起詠唱兒歌） |
| 詩人 | 新生成 | word/1jpvasa（grid10 格 1） |
| 詩歌 | 新生成 | word/1mjf120（grid10 格 2） |
| 身邊 | 新生成 | word/0jcqa5c（grid10 格 3） |
| 身體 | 沿用例句圖 | hanlin-g2-a-l12/1e0v6p1（生活情境：每天運動讓身體更健康） |
| 長脖子 | 新生成 | word/1b4gg40（grid10 格 4） |
| 項目 | 新生成 | word/0kdatwq（grid10 格 5） |
| 項鍊 | 沿用例句圖 | nani-g2-b-l04/0burw9s（美美的項鍊） |
| 首先 | 新生成 | word/1qelann（grid10 格 6） |
| 首都 | 新生成 | word/0n65lj0（grid10 格 7） |
| 體育 | 新生成 | word/14q5n8j（grid10 格 8） |
| 鵝毛 | 新生成 | word/0b6jhwp（grid10 格 9） |
| 鼓掌 | 沿用例句圖 | nani-g2-b-l03/0irzbc8（小朋友拍手） |
