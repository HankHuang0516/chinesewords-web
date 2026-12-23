# 看板 #863 拼詞圖 nani-g3-b 判定紀錄（#848 第二波）

- 本冊 171 詞：沿用既有圖 75、AI 新生成 96、仍缺 0，75+96+0=171，未解釋 0。
- 候選 88 逐張親看（contact sheet）：沿用 75、改生 13（容讓/弄壞/普通/用錢/三樓/令我詞義看不出；袋裡/很薄/小村/洞裡/館裡與同圖重複共用 id；鹹鹹小孩身體特寫；燒柴人靠火爐），無候選 83，新生成共 96。
- 生成：AI 5x5 格圖 4 張切格 512x512、粉彩黏土風、圖上無字、抽象詞畫情境；找白隔線實際位置切、每邊內收 2%（開獎 3%）、白線檢查新圖 96 PASS / 0 FAIL exit=0，故意錯版 FAIL exit=1。格圖第 4 張 cell 22-25 為備選格（彩虹/烏龜/熱氣球/貓頭鷹）跳過未用。
- 檔案 public/art/word/<詞hash>.webp.b64，assets.decode 前綴 public/art/ 還原；manifest 新增拼詞圖 96 筆（lesson=null、site 登錄 manifestCount 同步）。

| 詞 | 狀態 | 圖 id / 依據 |
|---|---|---|
| 吼叫 | 新生成 | word/0ky6434（無候選） |
| 大吼 | 沿用例句圖 | nani-g3-b-l01/1775z0m（生活情境：獅子對著天空大吼了一聲） |
| 手環 | 沿用例句圖 | nani-g3-b-l01/1m4lzz5（生活情境：妹妹手上戴著一圈彩色手環） |
| 搗亂 | 新生成 | word/0qz3w58（無候選） |
| 撐著 | 沿用例句圖 | nani-g3-b-l01/13cbaur（生活情境：下雨時，哥哥撐著傘送我到校門口） |
| 這首 | 沿用例句圖 | nani-g3-b-l01/14yx104（生活情境：這首歌的旋律輕快又好聽） |
| 鼻子 | 沿用例句圖 | nani-g3-b-l01/0nf28ne（生活情境：小狗用鼻子聞了聞地上的落葉） |
| 一碗 | 沿用例句圖 | nani-g3-b-l02/05zwpj9（生活情境：媽媽盛了一碗熱騰騰的湯） |
| 另類 | 新生成 | word/1bcxwhx（無候選） |
| 容讓 | 新生成 | word/05lu5lx（候選圖看不出容讓（笑容情境）） |
| 彎彎 | 沿用例句圖 | nani-g3-b-l02/1bf9y3z（生活情境：山路彎彎曲曲，車子開得很慢） |
| 捲髮 | 新生成 | word/1mhazhd（無候選） |
| 推車 | 新生成 | word/1ekd17r（無候選） |
| 推開 | 沿用例句圖 | nani-g3-b-l02/0sjg2n0（生活情境：大家一起推開沉重的木門） |
| 磁鐵 | 沿用例句圖 | nani-g5-a-l07/1wb925v（畫面呈現：磁鐵能吸住迴紋針，很神奇） |
| 羨慕 | 沿用例句圖 | nani-g3-b-l02/0f3rt1c（生活情境：我羨慕姐姐能彈一手好鋼琴） |
| 鉤子 | 新生成 | word/02mfcbd（無候選） |
| 鐵橋 | 沿用例句圖 | nani-g3-b-l02/1868b8p（生活情境：這座鐵橋橫跨在寬寬的河面上） |
| 魚鉤 | 沿用例句圖 | nani-g3-b-l02/1guqdny（生活情境：漁夫把魚餌掛在魚鉤上） |
| 作品 | 沿用例句圖 | nani-g3-b-l03/0tx8g0t（生活情境：這件作品是他花了三天做的） |
| 容器 | 新生成 | word/1jgbr2s（無候選） |
| 布袋 | 沿用例句圖 | nani-g3-b-l03/0rbjwxm（生活情境：我把書裝進布袋裡帶回家） |
| 很薄 | 新生成 | word/06fiytl（與紙很薄同圖共用 id） |
| 愛玉凍 | 新生成 | word/11a5lho（無候選） |
| 搓揉 | 新生成 | word/1ihs0q9（無候選） |
| 搓洗 | 新生成 | word/13ib9nz（無候選） |
| 晒太陽 | 沿用例句圖 | nani-g3-b-l03/1w4dvf0（生活情境：媽媽把棉被拿出去晒太陽） |
| 暑假時 | 沿用例句圖 | nani-g3-b-l03/197e6bs（生活情境：暑假時我們全家去海邊玩） |
| 果凍 | 新生成 | word/1b80c82（無候選） |
| 瓜籽 | 沿用例句圖 | nani-g3-b-l03/0u3nrhj（生活情境：西瓜籽又黑又小，不能亂吐） |
| 甜品 | 新生成 | word/10cdewe（無候選） |
| 糖水 | 新生成 | word/0hsliav（無候選） |
| 紙很薄 | 沿用例句圖 | nani-g3-b-l03/1ale2j0（生活情境：這張紙很薄，輕輕一撕就破） |
| 綁帶 | 新生成 | word/1gwxbv2（無候選） |
| 綁成 | 沿用例句圖 | nani-g3-b-l03/05sqsco（生活情境：他把鞋帶綁成一個蝴蝶結） |
| 葵花籽 | 新生成 | word/14b0x6y（無候選） |
| 袋裡 | 新生成 | word/0wl2zsh（與布袋同圖共用 id） |
| 點糖 | 沿用例句圖 | nani-g3-b-l03/1jipfax（生活情境：湯裡加一點糖，味道更鮮） |
| 乳酪 | 沿用例句圖 | nani-g3-b-l04/1b134fb（生活情境：乳酪蛋糕是妹妹最愛的點心） |
| 修理 | 新生成 | word/1ggbd3p（無候選） |
| 反應 | 新生成 | word/0ee4n7n（無候選） |
| 回報 | 新生成 | word/0wha61c（無候選） |
| 回應 | 沿用例句圖 | nani-g3-b-l04/1e7p0ty（生活情境：老師點名時，他大聲回應） |
| 奶酪 | 新生成 | word/186mc2h（無候選） |
| 官員 | 沿用例句圖 | nani-g3-b-l04/0mn1nt8（生活情境：官員到學校來參觀我們的展覽） |
| 寬闊 | 沿用例句圖 | nani-g3-b-l04/0tq74k4（生活情境：草原十分寬闊，一眼望不到邊） |
| 才智 | 新生成 | word/0hms9ja（無候選） |
| 曹操 | 新生成 | word/1s83nzv（無候選） |
| 曹植 | 新生成 | word/1agi1kr（無候選） |
| 有名 | 新生成 | word/01uqc23（無候選） |
| 楊修 | 新生成 | word/1fmqyrt（無候選） |
| 楊梅 | 新生成 | word/0qbz03s（無候選） |
| 偷吃 | 新生成 | word/1e72nvz（無候選） |
| 奮鬥 | 新生成 | word/0x9ydfg（無候選） |
| 小偷 | 沿用例句圖 | nani-g3-b-l05/1fk30cn（生活情境：小偷被監視器拍得清清楚楚） |
| 弄壞 | 新生成 | word/04adyt3（候選圖玩具車未見損壞） |
| 普通 | 新生成 | word/06y5tbl（候選圖看不出普通） |
| 用錢 | 新生成 | word/1o7v0xb（候選圖為存錢非用錢） |
| 睜眼 | 新生成 | word/0n8bs11（無候選） |
| 睜開 | 沿用例句圖 | nani-g3-b-l05/1nbf9i5（生活情境：早上睜開眼睛，陽光照進房間） |
| 胡椒 | 沿用例句圖 | nani-g5-a-l08/1hfakrl（畫面呈現：胡椒粉撒在湯裡，香氣更濃） |
| 胡說八道 | 新生成 | word/0kxpti0（無候選） |
| 觀察 | 新生成 | word/0pz2tc0（無候選） |
| 語文 | 新生成 | word/135x29e（無候選） |
| 躬身 | 新生成 | word/1a9a6jk（無候選） |
| 陽光普照 | 新生成 | word/1flhibk（無候選） |
| 鞠躬 | 沿用例句圖 | nani-g3-b-l05/154fjlx（生活情境：表演結束後，他向觀眾鞠躬） |
| 鞠躬行禮 | 新生成 | word/0krh4hv（無候選） |
| 助手 | 新生成 | word/18z2i59（無候選） |
| 吸引 | 新生成 | word/1ocw2za（無候選） |
| 咦了一聲 | 新生成 | word/136397j（無候選） |
| 小村 | 新生成 | word/1ol3vr1（與村莊同圖共用 id） |
| 展覽 | 沿用例句圖 | nani-g3-b-l06/1011fjb（生活情境：學校舉辦了學生作品展覽） |
| 建造 | 沿用例句圖 | nani-g3-b-l06/15n2nqy（生活情境：工人們正在建造一座新橋） |
| 摔了 | 沿用例句圖 | nani-g3-b-l06/0upojgo（生活情境：他不小心摔了一跤，膝蓋破皮） |
| 摔跤 | 新生成 | word/18f23fp（無候選） |
| 村莊 | 沿用例句圖 | nani-g3-b-l06/1iq6rnw（生活情境：這個小村莊被青山包圍著） |
| 直發抖 | 沿用例句圖 | nani-g3-b-l06/0lxflhm（生活情境：天氣太冷，他冷得直發抖） |
| 製造 | 新生成 | word/1ddipaw（無候選） |
| 觀看 | 沿用例句圖 | nani-g3-b-l06/0m4wqq6（生活情境：我們到天文館觀看星星的影片） |
| 一幢 | 沿用例句圖 | nani-g3-b-l07/1ny5ioy（生活情境：山坡上有一幢紅色屋頂的小屋） |
| 一幢樓 | 新生成 | word/03ozk58（無候選） |
| 一抹 | 新生成 | word/08cfz9u（無候選） |
| 九霄 | 新生成 | word/1tx4h44（無候選） |
| 擠滿 | 新生成 | word/1e9doow（無候選） |
| 攪動 | 新生成 | word/1oikwfs（無候選） |
| 教堂 | 新生成 | word/1plvm76（無候選） |
| 禮堂 | 沿用例句圖 | nani-g3-b-l07/1sj7dsb（生活情境：學校的禮堂今天坐滿了學生） |
| 耙子 | 沿用例句圖 | nani-g3-b-l07/10xctoi（生活情境：農夫拿著耙子整理田裡的泥土） |
| 金字塔 | 新生成 | word/0973q0v（無候選） |
| 鐵耙 | 新生成 | word/1yadqaz（無候選） |
| 雕成 | 沿用例句圖 | nani-g3-b-l07/0nx6hgn（生活情境：工匠把木頭雕成一隻小鳥） |
| 雲霄 | 沿用例句圖 | nani-g3-b-l07/0f2lukp（生活情境：飛機飛上雲霄後就不見了） |
| 食鹽 | 新生成 | word/1orr621（無候選） |
| 鹽味 | 沿用例句圖 | nani-g3-b-l07/0vdi895（生活情境：煮湯時加一點鹽味道會更好） |
| 寄給 | 沿用例句圖 | nani-g3-b-l08/0otyt2b（生活情境：姐姐把禮物寄給遠方的朋友） |
| 小丑魚 | 新生成 | word/1ap1qg5（無候選） |
| 小島 | 沿用例句圖 | nani-g3-b-l08/0phls8x（生活情境：那座小島四周都是藍色的海） |
| 很寬 | 沿用例句圖 | nani-g3-b-l08/0i78fee（生活情境：這條馬路很寬可以並排走三個人） |
| 池底 | 沿用例句圖 | nani-g3-b-l08/0xzpva2（生活情境：水池底部鋪著圓圓的小石頭） |
| 浮潛 | 新生成 | word/0gjot7i（無候選） |
| 海底 | 新生成 | word/0xr8z2x（無候選） |
| 漁船 | 沿用例句圖 | nani-g3-b-l08/14dn4zy（生活情境：漁船清晨就出海捕魚去了） |
| 潛水 | 沿用例句圖 | nani-g3-b-l08/0e9g1nx（生活情境：潛水員背著氧氣筒慢慢下水） |
| 綠島 | 新生成 | word/0zqetrf（無候選） |
| 郵筒 | 新生成 | word/1h0ydeu（無候選） |
| 三峽 | 沿用例句圖 | nani-g3-b-l09/13tfnty（生活情境：三峽老街有許多保存良好的老房子） |
| 三樓 | 新生成 | word/1duz89h（候選圖未見三樓） |
| 傻笑 | 新生成 | word/1u19tsh（無候選） |
| 古代 | 沿用例句圖 | nani-g3-b-l11/00xn7v1（生活情境：古代的人用書信代替電話聯絡） |
| 古色古香 | 新生成 | word/0p2pktg（無候選） |
| 很窄 | 沿用例句圖 | nani-g3-b-l09/1u6o00j（生活情境：小巷子很窄只能一個人通過） |
| 拱廊 | 新生成 | word/1et6b36（無候選） |
| 拱門 | 沿用例句圖 | nani-g3-b-l09/12ki1wq（生活情境：石橋的拱門倒映在河水裡） |
| 指示 | 沿用例句圖 | nani-g3-b-l09/0f43e6z（生活情境：交通號誌會指示車輛何時停下） |
| 施展 | 新生成 | word/0owg8zr（無候選） |
| 治理 | 沿用例句圖 | nani-g3-b-l09/1pmiwos（生活情境：社區的環境需要大家一起治理維護） |
| 海峽 | 新生成 | word/18uonm9（無候選） |
| 狹窄 | 新生成 | word/00hs2j4（無候選） |
| 紅燈籠 | 沿用例句圖 | nani-g3-b-l09/1qfil4z（生活情境：元宵節時街上掛滿了紅燈籠） |
| 紅磚 | 新生成 | word/0n44i26（無候選） |
| 裝傻 | 新生成 | word/1g6e3ux（無候選） |
| 路燈 | 沿用例句圖 | nani-g3-b-l09/1u99ajg（生活情境：夜晚的路燈照亮了回家的路） |
| 開獎 | 新生成 | word/1cpibbg（無候選） |
| 隧洞 | 新生成 | word/01onj48（無候選） |
| 騎樓 | 新生成 | word/0vtbeee（無候選） |
| 之一 | 新生成 | word/0ua3k8u（無候選） |
| 之間 | 新生成 | word/1y3swgr（無候選） |
| 令我 | 新生成 | word/0ccm4sm（候選圖為命令情境看不出令我） |
| 山川 | 新生成 | word/02jej9v（無候選） |
| 岩石 | 沿用例句圖 | nani-g3-b-l10/0e8mual（生活情境：山上的岩石經過風吹雨打變了形狀） |
| 很雜 | 沿用例句圖 | nani-g3-b-l10/1f1covr（生活情境：抽屜裡的東西很雜需要整理一下） |
| 日積月累 | 新生成 | word/0dipj0m（無候選） |
| 水質 | 沿用例句圖 | nani-g3-b-l10/129ogvn（生活情境：檢查水質可以知道水是否乾淨） |
| 沖刷 | 新生成 | word/1spsk3e（無候選） |
| 河川 | 沿用例句圖 | nani-g3-b-l10/0rex2so（生活情境：河川兩岸種滿了綠色的樹木） |
| 累積 | 沿用例句圖 | nani-g3-b-l10/1bvz78y（生活情境：知識需要一點一滴累積起來） |
| 蒸發 | 新生成 | word/03wvgip（無候選） |
| 鹹鹹 | 新生成 | word/1nex69j（候選圖小孩身體特寫） |
| 孤零零 | 新生成 | word/0ezjnd7（無候選） |
| 斷掉 | 沿用例句圖 | nani-g3-b-l11/0hi5ocp（生活情境：繩子太舊了用力一拉就斷掉） |
| 枯木 | 新生成 | word/136u2wy（無候選） |
| 柴火 | 新生成 | word/09rnpzs（無候選） |
| 樹洞 | 沿用例句圖 | nani-g3-b-l11/1cioht2（生活情境：小鳥在樹洞裡築了一個窩） |
| 正義 | 新生成 | word/1y3gt9d（無候選） |
| 沉到 | 沿用例句圖 | nani-g3-b-l11/1kejk0b（生活情境：石頭沉到水底後就看不見了） |
| 洞裡 | 新生成 | word/10di0yo（與樹洞同圖共用 id） |
| 燒柴 | 新生成 | word/12se6kz（候選圖人靠火爐） |
| 現代 | 新生成 | word/0z161pi（無候選） |
| 腐爛的 | 沿用例句圖 | nani-g3-b-l11/1u060bi（生活情境：腐爛的水果會發出難聞的味道） |
| 菇類 | 沿用例句圖 | nani-g3-b-l11/19qomjj（生活情境：雨後草地上長出了許多菇類） |
| 適合 | 沿用例句圖 | nani-g3-b-l11/1p73ks9（生活情境：這雙鞋的大小很適合我的腳） |
| 零用 | 沿用例句圖 | nani-g3-b-l11/0zu4si1（生活情境：零用錢要花在需要的地方） |
| 香菇 | 新生成 | word/0h2g6i1（無候選） |
| 鳥巢 | 新生成 | word/0dlet9i（無候選） |
| 中華 | 沿用例句圖 | nani-g3-b-l12/0hza10y（生活情境：中華文化有許多有趣的傳統故事） |
| 側邊 | 沿用例句圖 | nani-g3-b-l12/14yus7m（生活情境：貓咪躺在沙發側邊睡得很熟） |
| 吞進 | 沿用例句圖 | nani-g3-b-l12/046ou7e（生活情境：小魚把食物一口吞進肚子裡） |
| 商品 | 新生成 | word/0urbn1k（無候選） |
| 堆砌 | 新生成 | word/0a2u1f3（無候選） |
| 擋住 | 沿用例句圖 | nani-g3-b-l12/0l3o2yx（生活情境：他用手擋住飛來的球保護臉部） |
| 旗子 | 沿用例句圖 | nani-g3-b-l12/0iho05r（生活情境：校門口的旗子在風中飄揚） |
| 書館 | 沿用例句圖 | nani-g3-b-l12/0tu1inn（生活情境：圖書館裡安靜得可以聽見翻書聲） |
| 淋濕 | 沿用例句圖 | nani-g3-b-l12/05p2gtm（生活情境：大雨淋濕了我的衣服和書包） |
| 砂岩 | 新生成 | word/1ets8lg（無候選） |
| 砌牆 | 新生成 | word/08bt0bb（無候選） |
| 社區 | 沿用例句圖 | nani-g3-b-l12/1fme937（生活情境：學校旁邊的社區公園很熱鬧） |
| 社團 | 新生成 | word/1pfik6z（無候選） |
| 萬華 | 新生成 | word/0y3pcj0（無候選） |
| 遮住 | 沿用例句圖 | nani-g3-b-l12/06zd9lh（生活情境：大樹的葉子遮住了刺眼的陽光） |
| 館裡 | 新生成 | word/0s0g56q（與書館同圖共用 id） |

## 詞↔格號表（grid 0-3，cell 1-25 左到右上到下）

- grid0 cell1: 吼叫
- grid0 cell2: 搗亂
- grid0 cell3: 另類
- grid0 cell4: 容讓
- grid0 cell5: 捲髮
- grid0 cell6: 推車
- grid0 cell7: 鉤子
- grid0 cell8: 容器
- grid0 cell9: 很薄
- grid0 cell10: 愛玉凍
- grid0 cell11: 搓揉
- grid0 cell12: 搓洗
- grid0 cell13: 果凍
- grid0 cell14: 甜品
- grid0 cell15: 糖水
- grid0 cell16: 綁帶
- grid0 cell17: 葵花籽
- grid0 cell18: 袋裡
- grid0 cell19: 修理
- grid0 cell20: 反應
- grid0 cell21: 回報
- grid0 cell22: 奶酪
- grid0 cell23: 才智
- grid0 cell24: 曹操
- grid0 cell25: 曹植
- grid1 cell1: 有名
- grid1 cell2: 楊修
- grid1 cell3: 楊梅
- grid1 cell4: 偷吃
- grid1 cell5: 奮鬥
- grid1 cell6: 弄壞
- grid1 cell7: 普通
- grid1 cell8: 用錢
- grid1 cell9: 睜眼
- grid1 cell10: 胡說八道
- grid1 cell11: 觀察
- grid1 cell12: 語文
- grid1 cell13: 躬身
- grid1 cell14: 陽光普照
- grid1 cell15: 鞠躬行禮
- grid1 cell16: 助手
- grid1 cell17: 吸引
- grid1 cell18: 咦了一聲
- grid1 cell19: 小村
- grid1 cell20: 摔跤
- grid1 cell21: 製造
- grid1 cell22: 一幢樓
- grid1 cell23: 一抹
- grid1 cell24: 九霄
- grid1 cell25: 擠滿
- grid2 cell1: 攪動
- grid2 cell2: 教堂
- grid2 cell3: 金字塔
- grid2 cell4: 鐵耙
- grid2 cell5: 食鹽
- grid2 cell6: 小丑魚
- grid2 cell7: 浮潛
- grid2 cell8: 海底
- grid2 cell9: 綠島
- grid2 cell10: 郵筒
- grid2 cell11: 三樓
- grid2 cell12: 傻笑
- grid2 cell13: 古色古香
- grid2 cell14: 拱廊
- grid2 cell15: 施展
- grid2 cell16: 海峽
- grid2 cell17: 狹窄
- grid2 cell18: 紅磚
- grid2 cell19: 裝傻
- grid2 cell20: 開獎
- grid2 cell21: 隧洞
- grid2 cell22: 騎樓
- grid2 cell23: 之一
- grid2 cell24: 之間
- grid2 cell25: 令我
- grid3 cell1: 山川
- grid3 cell2: 日積月累
- grid3 cell3: 沖刷
- grid3 cell4: 蒸發
- grid3 cell5: 鹹鹹
- grid3 cell6: 孤零零
- grid3 cell7: 枯木
- grid3 cell8: 柴火
- grid3 cell9: 正義
- grid3 cell10: 洞裡
- grid3 cell11: 燒柴
- grid3 cell12: 現代
- grid3 cell13: 香菇
- grid3 cell14: 鳥巢
- grid3 cell15: 商品
- grid3 cell16: 堆砌
- grid3 cell17: 砂岩
- grid3 cell18: 砌牆
- grid3 cell19: 社團
- grid3 cell20: 萬華
- grid3 cell21: 館裡
- grid3 cell22: 備選格跳過
- grid3 cell23: 備選格跳過
- grid3 cell24: 備選格跳過
- grid3 cell25: 備選格跳過
