# 看板 #857 拼詞圖 k1b 來源與判定紀錄（#848 子卡）

- 範圍：k1b 首次出現缺圖詞 151 個（沿用候選 102、無候選 49），一詞一張、各課共用；只加本冊對照列，不改課文 JSON、不動其他冊列。
- 對帳：沿用既有圖 93＋AI 新生成 58＋仍缺 0＝151，未解釋 0。
- 沿用判定：102 候選逐張親看（contact sheet 總表），93 沿用、9 改生成（一陣／短短的／才好／每個人／一次／第二次／半天圖看不出詞義；完了與看完、風箏與升上天共用同一候選圖 id，違反不同詞不共用檢查，改生）。
- 生成：AI 格圖 5x5 兩張＋3x3 一張＋單張兩張（脫鞋照 careful-words 建議只畫門邊鞋、不畫人；風箏單張），粉彩黏土風、圖上無字、抽象詞畫情境；找白色隔線實際位置切格、每邊內收 2%、512x512；檔案 public/art/word/<詞hash>.webp.b64，assets.decode 前綴 public/art/ 還原。備選格：grid1 cell11（老爸初版太年輕，改用 grid3 cell6）、grid3 cell8/cell9 跳過不用；grid3 cell7 備選改用於完了。
- 白線檢查：等分直切 45 PASS／11 FAIL exit=1；找隔線正切後 58 PASS／0 FAIL exit=0（scripts/check-word-picture-cuts.py）。
- manifest 新增拼詞圖 58 筆（lesson=null），site 登錄 manifestCount 159→217 同步。

| 詞 | 狀態 | 圖 id / 依據 |
|---|---|---|
| 先看 | 沿用例句圖 | k1b-01/1jowe58（小朋友先看一看） |
| 再看 | 沿用例句圖 | k1b-01/08x3icb（小朋友再看一次） |
| 完了 | 新生成 | word/141bmvr（grid3 cell7） |
| 水花 | 沿用例句圖 | k1b-01/1v4s7jg（水花濺得好高） |
| 水裡 | 沿用例句圖 | k1b-01/0pz6zs3（青蛙在水裡） |
| 看完 | 沿用例句圖 | k1b-01/18qoawd（小朋友看完一本書） |
| 空空的 | 沿用例句圖 | k1b-01/0lm9ogj（一個空空的鳥巢） |
| 蟲子 | 新生成 | word/1s5mae7（grid1 cell1） |
| 要看 | 新生成 | word/14a2jut（grid1 cell2） |
| 雲朵 | 沿用例句圖 | k1b-01/19k8107（天上有兩朵雲） |
| 靜靜的 | 沿用例句圖 | k1b-01/0ds4fwe（小朋友安靜地看著前面） |
| 唱一唱 | 沿用例句圖 | k1b-02/1hgzfru（小朋友拿麥克風唱） |
| 唱著 | 沿用例句圖 | k1b-02/1so6757（小鳥唱著歌） |
| 園子 | 新生成 | word/1p8spbz（grid1 cell3） |
| 好香 | 沿用例句圖 | k1b-02/1rm34aq（花香香的） |
| 快快 | 新生成 | word/06ys103（grid1 cell4） |
| 新的 | 沿用例句圖 | k1b-02/036ctlx（一隻新的小熊） |
| 新芽 | 沿用例句圖 | k1b-02/062l2eu（土裡冒出新芽） |
| 正在 | 沿用例句圖 | k1b-02/07fr6g7（小朋友正在看花） |
| 沒人 | 沿用例句圖 | k1b-02/1oasrjy（花園裡沒有人） |
| 聞一聞 | 沿用例句圖 | k1b-02/1yuocg5（小朋友聞花） |
| 聞到 | 沿用例句圖 | k1b-02/16tmbs6（小朋友聞到香味） |
| 聽一聽 | 沿用例句圖 | k1b-02/14j4q1m（手放在耳朵旁邊聽） |
| 聽歌 | 新生成 | word/09eohd8（grid1 cell5） |
| 花香 | 沿用例句圖 | nani-g2-b-l04/1tlkyv3（花很香） |
| 豆芽 | 沿用例句圖 | k1b-02/1iahvgn（豆芽長高了） |
| 身上 | 沿用例句圖 | k1b-02/06q9vdm（花瓣落在衣服上） |
| 身高 | 沿用例句圖 | k1b-02/1djapey（小朋友量身高） |
| 輕輕的 | 沿用例句圖 | k1b-02/0e70ji2（小朋友輕輕地走） |
| 一陣 | 新生成 | word/1vymat0（grid2 cell24） |
| 吃菜 | 沿用例句圖 | k1b-03/0l9zw37（小朋友吃青菜） |
| 好吃 | 沿用例句圖 | k1b-03/1gu7il9（青菜很好吃） |
| 很重 | 新生成 | word/0q407ta（grid1 cell6） |
| 會唱歌 | 沿用例句圖 | k1b-03/0rcw9vc（小朋友會唱歌） |
| 桌上 | 沿用例句圖 | k1b-03/1ut3vpf（桌上放著花） |
| 短短的 | 新生成 | word/1aeb8pd（grid2 cell25） |
| 過了 | 沿用例句圖 | k1b-03/0ccgua1（風吹過去了） |
| 過來 | 沿用例句圖 | k1b-03/1bwe5uk（招手請你過來） |
| 重重的 | 沿用例句圖 | k1b-03/0yzdqck（一張重重的桌子） |
| 長短 | 新生成 | word/0vyhdq9（grid1 cell7） |
| 音樂 | 沿用例句圖 | k1b-03/1b5couu（小朋友聽音樂） |
| 音樂會 | 新生成 | word/0r7ae2h（grid1 cell8） |
| 一把 | 新生成 | word/03mmqhb（grid1 cell9） |
| 像船 | 新生成 | word/132gccl（grid1 cell10） |
| 溫水 | 沿用例句圖 | k1b-04/0sfoirz（一杯溫水） |
| 老爸 | 新生成 | word/1nd08yk（grid3 cell6） |
| 脫了 | 沿用例句圖 | k1b-04/1joivky（小朋友把鞋脫了） |
| 脫鞋 | 新生成 | word/0q7ytwz（單張） |
| 船上 | 沿用例句圖 | k1b-04/1a435rj（船上坐了好多人） |
| 見到 | 沿用例句圖 | k1b-04/1w5kbmf（小朋友見到爸爸） |
| 進港 | 新生成 | word/0h1yiry（grid1 cell12） |
| 靠一靠 | 新生成 | word/16pcsl3（grid1 cell13） |
| 光光的 | 新生成 | word/1gtlynd（grid1 cell14） |
| 問爸爸 | 沿用例句圖 | k1b-05/1wyjkwh（小朋友問爸爸） |
| 外公 | 沿用例句圖 | k1b-05/1dnh3x9（外公走過來） |
| 它在 | 沿用例句圖 | k1b-05/12fnv7m（小蟲在草裡） |
| 後院 | 新生成 | word/18p81bf（grid1 cell15） |
| 怎麼了 | 沿用例句圖 | k1b-05/0qijykl（小朋友看著種子問） |
| 才好 | 新生成 | word/0ig2qyn（grid3 cell1） |
| 放在 | 沿用例句圖 | k1b-05/1qugkco（花放在桌上） |
| 於是走 | 新生成 | word/0arn6as（grid1 cell16） |
| 種下 | 沿用例句圖 | k1b-05/1dbqp48（小朋友把種子種進土裡） |
| 說話了 | 新生成 | word/1v04vly（grid1 cell17） |
| 需要水 | 沿用例句圖 | k1b-05/0zq3z2c（種子需要水） |
| 一片 | 沿用例句圖 | k1b-06/1wlwl33（一片大大的葉子） |
| 她在 | 沿用例句圖 | k1b-06/1ty5bdr（女孩在花園裡） |
| 寫給 | 沿用例句圖 | k1b-06/183pobh（小朋友寫卡片給奶奶） |
| 床上 | 沿用例句圖 | k1b-06/11qy160（小朋友在床上） |
| 您好 | 沿用例句圖 | k1b-06/0ridh0z（小朋友向奶奶打招呼） |
| 拿來 | 新生成 | word/1oncfdk（grid1 cell18） |
| 拿走 | 新生成 | word/0m8tbq2（grid1 cell19） |
| 歡喜 | 沿用例句圖 | k1b-06/19bh2dj（奶奶開心大笑） |
| 班上 | 沿用例句圖 | k1b-06/0xyceyj（小朋友在班上） |
| 給你 | 沿用例句圖 | k1b-06/1imy3h7（小朋友把花給朋友） |
| 給您 | 沿用例句圖 | k1b-06/08cw0yt（把卡片給奶奶） |
| 起床 | 新生成 | word/0sqdcdw（grid1 cell20） |
| 跟班 | 沿用例句圖 | k1b-06/1g8v8x1（小朋友跟在奶奶後面） |
| 都是 | 新生成 | word/17abl6t（grid1 cell21） |
| 作好夢 | 新生成 | word/0p4ikpc（grid1 cell22） |
| 吃糖 | 新生成 | word/0o3t9bg（grid1 cell23） |
| 夢裡 | 沿用例句圖 | k1b-07/17uiuy6（夢裡有一朵雲） |
| 天亮 | 沿用例句圖 | k1b-07/0ltkhsz（太陽出來天亮了） |
| 好夢 | 沿用例句圖 | k1b-07/140shua（小朋友笑著作夢） |
| 得獎 | 新生成 | word/175ku4o（grid1 cell24） |
| 更大 | 沿用例句圖 | k1b-07/1p00kh7（雲變得更大） |
| 更漂亮 | 沿用例句圖 | k1b-07/13xr5f9（花變得更漂亮） |
| 漂亮的 | 沿用例句圖 | k1b-07/0c33947（漂亮的雲） |
| 變大 | 沿用例句圖 | k1b-07/00e1r7u（雲變得好大） |
| 躺著 | 新生成 | word/09pyfny（grid1 cell25） |
| 黑白 | 新生成 | word/1ly5ndf（grid2 cell1） |
| 黑黑的 | 沿用例句圖 | k1b-07/0w29i8m（一朵黑黑的雲） |
| 兩顆 | 沿用例句圖 | k1b-08/1pxl7ye（兩顆水滴） |
| 大珍珠 | 新生成 | word/0qcdpyb（grid2 cell2） |
| 好戲 | 新生成 | word/0wsm1ym（grid2 cell3） |
| 小珍珠 | 新生成 | word/004cxe3（grid2 cell4） |
| 水面 | 沿用例句圖 | k1b-08/1dfe351（水面上有花） |
| 游來 | 沿用例句圖 | k1b-08/1rqtm2e（魚游來游去） |
| 穿鞋 | 新生成 | word/17l0wpr（grid2 cell5） |
| 落在 | 新生成 | word/0el58e8（grid2 cell6） |
| 金光 | 沿用例句圖 | k1b-08/1el755n（金光在水面上） |
| 雨鞋 | 沿用例句圖 | k1b-08/1gnd10s（妹妹穿著雨鞋） |
| 低下 | 新生成 | word/009d1da（grid2 cell7） |
| 刷子 | 新生成 | word/1ta1qoi（grid2 cell8） |
| 國小 | 沿用例句圖 | k1b-09/1qdxnlo（小朋友上國小） |
| 大彩虹 | 新生成 | word/04vovnw（grid2 cell9） |
| 大樹 | 沿用例句圖 | k1b-09/1ut686d（大樹很高） |
| 大馬 | 新生成 | word/0rnc5b2（grid2 cell10） |
| 太好 | 沿用例句圖 | k1b-09/1ddjitu（小朋友很開心） |
| 掃除 | 沿用例句圖 | k1b-09/0ffzhda（小朋友一起掃除） |
| 洗淨 | 沿用例句圖 | k1b-09/114pf31（手洗乾淨了） |
| 色彩 | 新生成 | word/0c4oylw（grid2 cell11） |
| 送來 | 新生成 | word/01dea4e（grid2 cell12） |
| 除去 | 新生成 | word/19i6ndk（grid2 cell13） |
| 化開 | 新生成 | word/06f0mbq（grid2 cell14） |
| 升上天 | 沿用例句圖 | k1b-10/00t4nx0（風箏升上天） |
| 升起 | 沿用例句圖 | k1b-10/0m9hnna（太陽升起） |
| 大神 | 新生成 | word/14gsmko（grid2 cell15） |
| 大風箏 | 新生成 | word/1m6275r（grid2 cell16） |
| 好有趣 | 沿用例句圖 | k1b-10/1e9eggo（風箏很有趣） |
| 每個人 | 新生成 | word/1ni99zj（grid3 cell2） |
| 笑了 | 沿用例句圖 | k1b-10/0xdjny4（妹妹笑了） |
| 跑來 | 沿用例句圖 | k1b-10/1jflz36（弟弟跑來了） |
| 這件 | 新生成 | word/0rw41dy（grid2 cell17） |
| 長線 | 新生成 | word/10onw5g（grid2 cell18） |
| 風箏 | 新生成 | word/02nhyo8（單張） |
| 風箏線 | 沿用例句圖 | k1b-10/0grl20n（風箏線很長） |
| 一張 | 沿用例句圖 | k1b-11/0rldz1a（一張卡片） |
| 一次 | 新生成 | word/1ei5gnu（grid3 cell3） |
| 上學 | 沿用例句圖 | k1b-11/14na2yn（小朋友上學去） |
| 不知道 | 新生成 | word/0ezxykc（grid2 cell19） |
| 今晚 | 新生成 | word/1fzirlx（grid2 cell20） |
| 多謝 | 沿用例句圖 | k1b-11/0doyhdq（多謝媽媽） |
| 收到 | 沿用例句圖 | k1b-11/10yq8le（我收到卡片） |
| 收好 | 沿用例句圖 | k1b-11/0ygqmps（收好卡片） |
| 是嗎 | 新生成 | word/1bgwo8g（grid2 cell21） |
| 有福 | 沿用例句圖 | k1b-11/02kaxpc（我有福） |
| 祝你 | 沿用例句圖 | k1b-11/0e4mt3d（祝你生日快樂） |
| 第二次 | 新生成 | word/0e9r6y4（grid3 cell4） |
| 記下 | 新生成 | word/0p9zgxw（grid2 cell22） |
| 記得 | 沿用例句圖 | k1b-11/06zgu4z（我記得你） |
| 一半 | 沿用例句圖 | k1b-12/00s7ofl（一半給你） |
| 休一休 | 沿用例句圖 | k1b-12/1n45hiq（休一休再走） |
| 半天 | 新生成 | word/17sapjw（grid3 cell5） |
| 大燈 | 沿用例句圖 | k1b-12/1jxiaam（大燈亮了） |
| 幫你 | 沿用例句圖 | k1b-12/0nq1b0v（我幫你） |
| 想你 | 沿用例句圖 | k1b-12/0jyhk43（我想你了） |
| 慢走 | 沿用例句圖 | k1b-12/0ndznan（慢慢走） |
| 油亮 | 沿用例句圖 | k1b-12/1gy95zg（油亮亮的） |
| 清水 | 新生成 | word/0pqjt0c（grid2 cell23） |
| 燈光 | 沿用例句圖 | k1b-12/0q3j148（燈光很亮） |
| 看清楚 | 沿用例句圖 | k1b-12/019u126（我看清楚） |
