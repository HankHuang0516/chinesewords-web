#!/usr/bin/env python3
# 看板卡1550：康軒四年級上內容產生器（合併式更新，不洗其他出版社條目）。
# 輸入 data/expansion/kangxuan-g4-a-content-src.json（第1-4課圖文先行已合併版：
# lessons 含 id/lesson/title/theme/chars[char,zhuyin,radical,strokeCount,
# mainWord,moreWords,example]/textbookWords/storyDraft{title,pages5}）；
# 產出 public/content/kangxuan-g4-a-l01..l08.json、data/content-index.d/
# kangxuan-g4-a.json 分片（ready:false，整冊未開放、語音未齊；public/content/
# index.json 不存 git、由 gen-content-index 照分片產生）、books gaps 更新、
# docs/art/manifest.json 本課條目。ruby/筆順複用 build_nani_g4 的
# annotate/hanzi_writer；REVIEW 非空即失敗。注音照簡編本首列與 content-src
# askZhuyinDecisions 定案（muse-15 已核），詞語 ruby 直接用 content-src 給的
# mainWord/moreWords 注音，不另查字典改音。
# 圖檔對應：畫面以 art 描述雜湊找圖（src/art/Art.tsx lessonArtId/storyArtId，
# public/art/<課>/<artHash>.webp），既有圖文先行圖檔是 example-NN/story-N
# 命名、雜湊對不到。本產生器把 example-NN（例句圖，依生字順序）與 story-N
# （故事圖，依頁序）逐張複製成雜湊檔名（同位元組，sha256 相同），manifest
# id/path 指向雜湊檔，課頁例句圖/測驗圖/故事圖才真的顯示既有圖；原
# example-NN/story-N/cover/extra-1..4 保留不刪（extra 為備用圖，未接畫面）。
# groups 每組5字（15字=5/5/5）；quizzes 每字一題、測驗句沿用例句同一句、
# blank 本字、options 同組4字（答案＋同組下3字，位置輪替），符合
# check-content 標桿（每組>=5題、4選項）。
# examples/dictation 照四下法：官方語詞例句取自本課自產句（生字例句或故事
# 句），池裡沒有的語詞用 FALLBACK_EXAMPLES 自產句（水陸、醫療）。
# 重產後必須跑 python3 tools/fix_ruby.py .（套 ruby 語法輕聲＋筆順定稿），
# 再跑 --check 與 check_ruby_dict。錄音等 Mac 統一錄（看板卡1544），未實聽。
import hashlib, json, math, pathlib, re, shutil, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_nani_g4 as base
from shared_data import load_shared_json, save_volume_patch, update_content_index_volume
base.WD.update({
 # askZhuyinDecisions 定案＋本課詞（簡編本首列，看板卡1550）
 '遨遊':['ㄠˊ','ㄧㄡˊ'],'水陸':['ㄕㄨㄟˇ','ㄌㄨˋ'],'招招手':['ㄓㄠ','˙ㄓㄠ','ㄕㄡˇ'],
 '食糧':['ㄕˊ','ㄌㄧㄤˊ'],'不曾':['ㄅㄨˋ','ㄘㄥˊ'],'馬偕':['ㄇㄚˇ','ㄐㄧㄝ'],
 '醫療':['ㄧ','ㄌㄧㄠˊ'],'藥品':['ㄧㄠˋ','ㄆㄧㄣˇ'],'翻山越嶺':['ㄈㄢ','ㄕㄢ','ㄩㄝˋ','ㄌㄧㄥˇ'],
 '捐錢':['ㄐㄩㄢ','ㄑㄧㄢˊ'],'食宿':['ㄕˊ','ㄙㄨˋ'],'濃濃':['ㄋㄨㄥˊ','ㄋㄨㄥˊ'],
 '朋友':['ㄆㄥˊ','ㄧㄡˇ'],'游泳':['ㄧㄡˊ','ㄩㄥˇ'],'游泳池':['ㄧㄡˊ','ㄩㄥˇ','ㄔˊ'],
 '一串':['ㄧ','ㄔㄨㄢˋ'],'一般':['ㄧ','ㄅㄢ'],'姿勢':['ㄗ','ㄕˋ'],'溜冰':['ㄌㄧㄡ','ㄅㄧㄥ'],
 '溜滑梯':['ㄌㄧㄡ','ㄏㄨㄚˊ','ㄊㄧ'],'耳朵':['ㄦˇ','ㄉㄨㄛˇ'],'耳邊':['ㄦˇ','ㄅㄧㄢ'],
 '老鷹':['ㄌㄠˇ','ㄧㄥ'],'滑行':['ㄏㄨㄚˊ','ㄒㄧㄥˊ'],'滑梯':['ㄏㄨㄚˊ','ㄊㄧ'],
 '遨遊太空':['ㄠˊ','ㄧㄡˊ','ㄊㄞˋ','ㄎㄨㄥ'],'緩緩':['ㄏㄨㄢˇ','ㄏㄨㄢˇ'],'陀螺':['ㄊㄨㄛˊ','ㄌㄨㄛˊ'],
 '螺絲':['ㄌㄨㄛˊ','ㄙ'],'轉身':['ㄓㄨㄢˇ','ㄕㄣ'],'轉圈':['ㄓㄨㄢˋ','ㄑㄩㄢ'],
 '跳躍':['ㄊㄧㄠˋ','ㄩㄝˋ'],'歡躍':['ㄏㄨㄢ','ㄩㄝˋ'],'煩惱':['ㄈㄢˊ','ㄋㄠˇ'],
 '多采多姿':['ㄉㄨㄛ','ㄘㄞˇ','ㄉㄨㄛ','ㄗ'],'招手':['ㄓㄠ','ㄕㄡˇ'],'紅豆湯':['ㄏㄨㄥˊ','ㄉㄡˋ','ㄊㄤ'],
 '糧食':['ㄌㄧㄤˊ','ㄕˊ'],'姐姐':['ㄐㄧㄝˇ','˙ㄐㄧㄝ'],'爭吵':['ㄓㄥ','ㄔㄠˇ'],
 '警察':['ㄐㄧㄥˇ','ㄔㄚˊ'],'小偷':['ㄒㄧㄠˇ','ㄊㄡ'],'規則':['ㄍㄨㄟ','ㄗㄜˊ'],
 '跳繩':['ㄊㄧㄠˋ','ㄕㄥˊ'],'依依不捨':['ㄧ','ㄧ','ㄅㄨˋ','ㄕㄜˇ'],'捨不得':['ㄕㄜˇ','ㄅㄨˋ','˙ㄉㄜ'],
 '一束花':['ㄧ','ㄕㄨˋ','ㄏㄨㄚ'],'暫停':['ㄓㄢˋ','ㄊㄧㄥˊ'],'暫時':['ㄓㄢˋ','ㄕˊ'],
 '幸福':['ㄒㄧㄥˋ','ㄈㄨˊ'],'精神食糧':['ㄐㄧㄥ','ㄕㄣˊ','ㄕˊ','ㄌㄧㄤˊ'],
 '社區':['ㄕㄜˋ','ㄑㄩ'],'社團':['ㄕㄜˋ','ㄊㄨㄢˊ'],'邀約':['ㄧㄠ','ㄩㄝ'],'邀請':['ㄧㄠ','ㄑㄧㄥˇ'],
 '參與':['ㄘㄢ','ㄩˋ'],'遙不可及':['ㄧㄠˊ','ㄅㄨˋ','ㄎㄜˇ','ㄐㄧˊ'],'投球':['ㄊㄡˊ','ㄑㄧㄡˊ'],
 '熟能生巧':['ㄕㄡˊ','ㄋㄥˊ','ㄕㄥ','ㄑㄧㄠˇ'],'反彈':['ㄈㄢˇ','ㄊㄢˊ'],'指揮':['ㄓˇ','ㄏㄨㄟ'],
 '此起彼落':['ㄘˇ','ㄑㄧˇ','ㄅㄧˇ','ㄌㄨㄛˋ'],'秒鐘':['ㄇㄧㄠˇ','ㄓㄨㄥ'],'喧鬧':['ㄒㄩㄢ','ㄋㄠˋ'],
 '優美':['ㄧㄡ','ㄇㄟˇ'],'弧線':['ㄏㄨˊ','ㄒㄧㄢˋ'],'籃球':['ㄌㄢˊ','ㄑㄧㄡˊ'],'籃框':['ㄌㄢˊ','ㄎㄨㄤ'],
 '醫生':['ㄧ','ㄕㄥ'],'醫院':['ㄧ','ㄩㄢˋ'],'生命':['ㄕㄥ','ㄇㄧㄥˋ'],'奉獻':['ㄈㄥˋ','ㄒㄧㄢˋ'],
 '治療':['ㄓˋ','ㄌㄧㄠˊ'],'衛生':['ㄨㄟˋ','ㄕㄥ'],'治病':['ㄓˋ','ㄅㄧㄥˋ'],'山嶺':['ㄕㄢ','ㄌㄧㄥˇ'],
 '學堂':['ㄒㄩㄝˊ','ㄊㄤˊ'],'臺灣':['ㄊㄞˊ','ㄨㄢ'],'加拿大':['ㄐㄧㄚ','ㄋㄚˊ','ㄉㄚˋ'],
 # 補語得/副詞地輕聲、連接詞和ㄏㄢˋ（muse-15 event 55877 核回前 head 正確音；
 # 其餘同值覆寫見 data/ruby-word-overrides.d/kangxuan-g4-a.json；轉得別課有ㄓㄨㄢˋ義，只放本產生器）
 '轉得':['ㄓㄨㄢˇ','˙ㄉㄜ'],'接得':['ㄐㄧㄝ','˙ㄉㄜ'],
 '歡躍地':['ㄏㄨㄢ','ㄩㄝˋ','˙ㄉㄜ'],'依依不捨地':['ㄧ','ㄧ','ㄅㄨˋ','ㄕㄜˇ','˙ㄉㄜ'],
 '和朋友':['ㄏㄢˋ','ㄆㄥˊ','ㄧㄡˇ'],'和家人':['ㄏㄢˋ','ㄐㄧㄚ','ㄖㄣˊ'],
 '游泳和溜冰':['ㄧㄡˊ','ㄩㄥˇ','ㄏㄢˋ','ㄌㄧㄡ','ㄅㄧㄥ'],
 # 第5-8課 ask 定案＋本課詞（簡編本首列／查不到照定案，看板卡1550）
 '勵志':['ㄌㄧˋ','ㄓˋ'],'單憑':['ㄉㄢ','ㄆㄧㄥˊ'],'蓓蕾':['ㄅㄟˋ','ㄌㄟˇ'],
 '凱勒':['ㄎㄞˇ','ㄌㄜˋ'],'海倫凱勒':['ㄏㄞˇ','ㄌㄨㄣˊ','ㄎㄞˇ','ㄌㄜˋ'],
 '勒緊':['ㄌㄜˋ','ㄐㄧㄣˇ'],'學業':['ㄒㄩㄝˊ','ㄧㄝˋ'],'作業':['ㄗㄨㄛˋ','ㄧㄝˋ'],
 '鼓勵':['ㄍㄨˇ','ㄌㄧˋ'],'寧靜':['ㄋㄧㄥˊ','ㄐㄧㄥˋ'],'安寧':['ㄢ','ㄋㄧㄥˊ'],
 '視力':['ㄕˋ','ㄌㄧˋ'],'注視':['ㄓㄨˋ','ㄕˋ'],'注意':['ㄓㄨˋ','ㄧˋ'],
 '憑著':['ㄆㄧㄥˊ','˙ㄓㄜ'],'花蓓':['ㄏㄨㄚ','ㄅㄟˋ'],'花蕾':['ㄏㄨㄚ','ㄌㄟˇ'],
 '任何':['ㄖㄣˋ','ㄏㄜˊ'],'何時':['ㄏㄜˊ','ㄕˊ'],'地毯':['ㄉㄧˋ','ㄊㄢˇ'],
 '毛毯':['ㄇㄠˊ','ㄊㄢˇ'],'舒適':['ㄕㄨ','ㄕˋ'],'適合':['ㄕˋ','ㄏㄜˊ'],
 '五彩繽紛':['ㄨˇ','ㄘㄞˇ','ㄅㄧㄣ','ㄈㄣ'],'繽紛':['ㄅㄧㄣ','ㄈㄣ'],
 '盡力':['ㄐㄧㄣˋ','ㄌㄧˋ'],'盡責':['ㄐㄧㄣˋ','ㄗㄜˊ'],'觸覺':['ㄔㄨˋ','ㄐㄩㄝˊ'],
 '冷酷':['ㄌㄥˇ','ㄎㄨˋ'],'谷底':['ㄍㄨˇ','ㄉㄧˇ'],'秀麗':['ㄒㄧㄡˋ','ㄌㄧˋ'],
 '優秀':['ㄧㄡ','ㄒㄧㄡˋ'],'稱讚':['ㄔㄥ','ㄗㄢˋ'],'稱呼':['ㄔㄥ','ㄏㄨ'],
 '開朗':['ㄎㄞ','ㄌㄤˇ'],'晴朗':['ㄑㄧㄥˊ','ㄌㄤˇ'],'攀登':['ㄆㄢ','ㄉㄥ'],
 '登山':['ㄉㄥ','ㄕㄢ'],'肅穆':['ㄙㄨˋ','ㄇㄨˋ'],'穆斯林':['ㄇㄨˋ','ㄙ','ㄌㄧㄣˊ'],
 '瑪瑙':['ㄇㄚˇ','ㄋㄠˇ'],'珠穆朗瑪峰':['ㄓㄨ','ㄇㄨˋ','ㄌㄤˇ','ㄇㄚˇ','ㄈㄥ'],
 '山峰':['ㄕㄢ','ㄈㄥ'],'高峰':['ㄍㄠ','ㄈㄥ'],'母親':['ㄇㄨˇ','ㄑㄧㄣ'],
 '母雞':['ㄇㄨˇ','ㄐㄧ'],'酷熱':['ㄎㄨˋ','ㄖㄜˋ'],'磨練':['ㄇㄛˊ','ㄌㄧㄢˋ'],
 '折磨':['ㄓㄜˊ','ㄇㄛˊ'],'攀爬':['ㄆㄢ','ㄆㄚˊ'],'氧氣':['ㄧㄤˇ','ㄑㄧˋ'],
 '缺氧':['ㄑㄩㄝ','ㄧㄤˇ'],'訓練':['ㄒㄩㄣˋ','ㄌㄧㄢˋ'],'教訓':['ㄐㄧㄠˋ','ㄒㄩㄣˋ'],
 '山谷':['ㄕㄢ','ㄍㄨˇ'],'響亮':['ㄒㄧㄤˇ','ㄌㄧㄤˋ'],'音響':['ㄧㄣ','ㄒㄧㄤˇ'],
 '山明水秀':['ㄕㄢ','ㄇㄧㄥˊ','ㄕㄨㄟˇ','ㄒㄧㄡˋ'],'紀念碑':['ㄐㄧˋ','ㄋㄧㄢˋ','ㄅㄟ'],
 '印度':['ㄧㄣˋ','ㄉㄨˋ'],'甩餅':['ㄕㄨㄞˇ','ㄅㄧㄥˇ'],'薄餅':['ㄅㄠˊ','ㄅㄧㄥˇ'],
 '薄片':['ㄅㄛˊ','ㄆㄧㄢˋ'],'烙餅':['ㄌㄠˋ','ㄅㄧㄥˇ'],'烙印':['ㄌㄠˋ','ㄧㄣˋ'],
 '沾醬':['ㄓㄢ','ㄐㄧㄤˋ'],'沾水':['ㄓㄢ','ㄕㄨㄟˇ'],'咖哩':['ㄎㄚ','ㄌㄧˇ'],
 '咖啡':['ㄎㄚ','ㄈㄟ'],'哩程':['ㄌㄧˇ','ㄔㄥˊ'],'印象':['ㄧㄣˋ','ㄒㄧㄤˋ'],
 '甩開':['ㄕㄨㄞˇ','ㄎㄞ'],'食材':['ㄕˊ','ㄘㄞˊ'],'材料':['ㄘㄞˊ','ㄌㄧㄠˋ'],
 '醬料':['ㄐㄧㄤˋ','ㄌㄧㄠˋ'],'義大利':['ㄧˋ','ㄉㄚˋ','ㄌㄧˋ'],'意義':['ㄧˋ','ㄧˋ'],
 '麵條':['ㄇㄧㄢˋ','ㄊㄧㄠˊ'],'麵包':['ㄇㄧㄢˋ','ㄅㄠ'],'濃郁':['ㄋㄨㄥˊ','ㄩˋ'],
 '郁金香':['ㄩˋ','ㄐㄧㄣ','ㄒㄧㄤ'],'壽司':['ㄕㄡˋ','ㄙ'],'壽命':['ㄕㄡˋ','ㄇㄧㄥˋ'],
 '食醋':['ㄕˊ','ㄘㄨˋ'],'未知':['ㄨㄟˋ','ㄓ'],'未來':['ㄨㄟˋ','ㄌㄞˊ'],
 '居高臨下':['ㄐㄩ','ㄍㄠ','ㄌㄧㄣˊ','ㄒㄧㄚˋ'],'通訊':['ㄊㄨㄥ','ㄒㄩㄣˋ'],
 '吉隆坡':['ㄐㄧˊ','ㄌㄨㄥˊ','ㄆㄛ'],'連通橋':['ㄌㄧㄢˊ','ㄊㄨㄥ','ㄑㄧㄠˊ'],
 '來臨':['ㄌㄞˊ','ㄌㄧㄣˊ'],'大樓':['ㄉㄚˋ','ㄌㄡˊ'],'樓梯':['ㄌㄡˊ','ㄊㄧ'],
 '長頸鹿':['ㄔㄤˊ','ㄐㄧㄥˇ','ㄌㄨˋ'],'脖頸':['ㄅㄛˊ','ㄐㄧㄥˇ'],
 '代表':['ㄉㄞˋ','ㄅㄧㄠˇ'],'現代':['ㄒㄧㄢˋ','ㄉㄞˋ'],'經濟':['ㄐㄧㄥ','ㄐㄧˋ'],
 '救濟':['ㄐㄧㄡˋ','ㄐㄧˋ'],'阻擋':['ㄗㄨˇ','ㄉㄤˇ'],'攔阻':['ㄌㄢˊ','ㄗㄨˇ'],
 '尼龍':['ㄋㄧˊ','ㄌㄨㄥˊ'],'尼泊爾':['ㄋㄧˊ','ㄅㄛˊ','ㄦˇ'],'容器':['ㄖㄨㄥˊ','ㄑㄧˋ'],
 '機器':['ㄐㄧ','ㄑㄧˋ'],'地震':['ㄉㄧˋ','ㄓㄣˋ'],'震動':['ㄓㄣˋ','ㄉㄨㄥˋ'],
 '北京':['ㄅㄟˇ','ㄐㄧㄥ'],'京城':['ㄐㄧㄥ','ㄔㄥˊ'],'晴天':['ㄑㄧㄥˊ','ㄊㄧㄢ'],
 '放晴':['ㄈㄤˋ','ㄑㄧㄥˊ'],'寶塔':['ㄅㄠˇ','ㄊㄚˇ'],'高塔':['ㄍㄠ','ㄊㄚˇ'],
 '訊息':['ㄒㄩㄣˋ','ㄒㄧˊ'],'吉祥':['ㄐㄧˊ','ㄒㄧㄤˊ'],'小橋':['ㄒㄧㄠˇ','ㄑㄧㄠˊ'],
 '雙子塔':['ㄕㄨㄤ','ㄗˇ','ㄊㄚˇ'],'烙得':['ㄌㄠˋ','˙ㄉㄜ'],
 # 第9-12課 ask 定案＋本課詞（簡編本首列／查不到照定案，看板卡1550）
 '佛寺':['ㄈㄛˊ', 'ㄙˋ'],
 '佛教':['ㄈㄛˊ', 'ㄐㄧㄠˋ'],
 '泰國':['ㄊㄞˋ', 'ㄍㄨㄛˊ'],
 '安泰':['ㄢ', 'ㄊㄞˋ'],
 '廟宇':['ㄇㄧㄠˋ', 'ㄩˇ'],
 '宗廟':['ㄗㄨㄥ', 'ㄇㄧㄠˋ'],
 '華麗':['ㄏㄨㄚˊ', 'ㄌㄧˋ'],
 '中華':['ㄓㄨㄥ', 'ㄏㄨㄚˊ'],
 '和尚':['ㄏㄜˊ', 'ㄕㄤˋ'],
 '高尚':['ㄍㄠ', 'ㄕㄤˋ'],
 '逛逛':['ㄍㄨㄤˋ', 'ㄍㄨㄤˋ'],
 '逛街':['ㄍㄨㄤˋ', 'ㄐㄧㄝ'],
 '埃及':['ㄞ', 'ㄐㄧˊ'],
 '塵埃':['ㄔㄣˊ', 'ㄞ'],
 '尼羅河':['ㄋㄧˊ', 'ㄌㄨㄛˊ', 'ㄏㄜˊ'],
 '星羅棋布':['ㄒㄧㄥ', 'ㄌㄨㄛˊ', 'ㄑㄧˊ', 'ㄅㄨˋ'],
 '地勢':['ㄉㄧˋ', 'ㄕˋ'],
 '姿勢':['ㄗ', 'ㄕˋ'],
 '低窪':['ㄉㄧ', 'ㄨㄚ'],
 '水窪':['ㄕㄨㄟˇ', 'ㄨㄚ'],
 '築堤':['ㄓㄨˊ', 'ㄊㄧˊ'],
 '堤防':['ㄊㄧˊ', 'ㄈㄤˊ'],
 '防潮':['ㄈㄤˊ', 'ㄔㄠˊ'],
 '防止':['ㄈㄤˊ', 'ㄓˇ'],
 '浪潮':['ㄌㄤˋ', 'ㄔㄠˊ'],
 '潮水':['ㄔㄠˊ', 'ㄕㄨㄟˇ'],
 '鬱金香':['ㄩˋ', 'ㄐㄧㄣ', 'ㄒㄧㄤ'],
 '憂鬱':['ㄧㄡ', 'ㄩˋ'],
 '划船':['ㄏㄨㄚˊ', 'ㄔㄨㄢˊ'],
 '划水':['ㄏㄨㄚˊ', 'ㄕㄨㄟˇ'],
 '奇幻':['ㄑㄧˊ', 'ㄏㄨㄢˋ'],
 '幻想':['ㄏㄨㄢˋ', 'ㄒㄧㄤˇ'],
 '旋律':['ㄒㄩㄢˊ', 'ㄌㄩˋ'],
 '旋轉':['ㄒㄩㄢˊ', 'ㄓㄨㄢˇ'],
 '扁平':['ㄅㄧㄢˇ', 'ㄆㄧㄥˊ'],
 '扁豆':['ㄅㄧㄢˇ', 'ㄉㄡˋ'],
 '一瞬間':['ㄧ', 'ㄕㄨㄣˋ', 'ㄐㄧㄢ'],
 '瞬間':['ㄕㄨㄣˋ', 'ㄐㄧㄢ'],
 '體驗':['ㄊㄧˇ', 'ㄧㄢˋ'],
 '實驗':['ㄕˊ', 'ㄧㄢˋ'],
 '牙齒':['ㄧㄚˊ', 'ㄔˇ'],
 '門牙':['ㄇㄣˊ', 'ㄧㄚˊ'],
 '芝麻':['ㄓ', 'ㄇㄚˊ'],
 '靈芝':['ㄌㄧㄥˊ', 'ㄓ'],
 '大盜':['ㄉㄚˋ', 'ㄉㄠˋ'],
 '強盜':['ㄑㄧㄤˊ', 'ㄉㄠˋ'],
 '邁開':['ㄇㄞˋ', 'ㄎㄞ'],
 '邁進':['ㄇㄞˋ', 'ㄐㄧㄣˋ'],
 '困擾':['ㄎㄨㄣˋ', 'ㄖㄠˇ'],
 '困住':['ㄎㄨㄣˋ', 'ㄓㄨˋ'],
 '臉龐':['ㄌㄧㄢˇ', 'ㄆㄤˊ'],
 '龐大':['ㄆㄤˊ', 'ㄉㄚˋ'],
 '搓洗':['ㄘㄨㄛ', 'ㄒㄧˇ'],
 '揉搓':['ㄖㄡˊ', 'ㄘㄨㄛ'],
 '光榮':['ㄍㄨㄤ', 'ㄖㄨㄥˊ'],
 '榮華富貴':['ㄖㄨㄥˊ', 'ㄏㄨㄚˊ', 'ㄈㄨˋ', 'ㄍㄨㄟˋ'],
 '富有':['ㄈㄨˋ', 'ㄧㄡˇ'],
 '大富翁':['ㄉㄚˋ', 'ㄈㄨˋ', 'ㄨㄥ'],
 '遍地':['ㄅㄧㄢˋ', 'ㄉㄧˋ'],
 '傳遍':['ㄔㄨㄢˊ', 'ㄅㄧㄢˋ'],
 '背心':['ㄅㄟˋ', 'ㄒㄧㄣ'],
 '背包':['ㄅㄟ', 'ㄅㄠ'],
 '懷錶':['ㄏㄨㄞˊ', 'ㄅㄧㄠˇ'],
 '手錶':['ㄕㄡˇ', 'ㄅㄧㄠˇ'],
 '掉落':['ㄉㄧㄠˋ', 'ㄌㄨㄛˋ'],
 '掉下':['ㄉㄧㄠˋ', 'ㄒㄧㄚˋ'],
 '深呼吸':['ㄕㄣ', 'ㄏㄨ', 'ㄒㄧ'],
 '深不見底':['ㄕㄣ', 'ㄅㄨˋ', 'ㄐㄧㄢˋ', 'ㄉㄧˇ'],
 '上鎖':['ㄕㄤˋ', 'ㄙㄨㄛˇ'],
 '鎖門':['ㄙㄨㄛˇ', 'ㄇㄣˊ'],
 '鑰匙':['ㄧㄠˋ', '˙ㄕ'],
 '金鑰匙':['ㄐㄧㄣ', 'ㄧㄠˋ', '˙ㄕ'],
 '湯匙':['ㄊㄤ', 'ㄔˊ'],
 '果汁':['ㄍㄨㄛˇ', 'ㄓ'],
 '汁液':['ㄓ', 'ㄧㄝˋ'],
 '標示':['ㄅㄧㄠ', 'ㄕˋ'],
 '指示':['ㄓˇ', 'ㄕˋ'],
 '迫不及待':['ㄆㄛˋ', 'ㄅㄨˋ', 'ㄐㄧˊ', 'ㄉㄞˋ'],
 '逼迫':['ㄅㄧ', 'ㄆㄛˋ'],
 '口袋':['ㄎㄡˇ', 'ㄉㄞˋ'],
 '袋子':['ㄉㄞˋ', '˙ㄗ'],
 '哭泣':['ㄎㄨ', 'ㄑㄧˋ'],
 '哭了':['ㄎㄨ', '˙ㄌㄜ'],
 '盒子':['ㄏㄜˊ', '˙ㄗ'],
 '禮盒':['ㄌㄧˇ', 'ㄏㄜˊ'],
 '扇子':['ㄕㄢˋ', '˙ㄗ'],
 '扇風':['ㄕㄢ', 'ㄈㄥ'],
 '遲到':['ㄔˊ', 'ㄉㄠˋ'],
 '遲疑':['ㄔˊ', 'ㄧˊ'],
 '妻子':['ㄑㄧ', '˙ㄗ'],
 '夫妻':['ㄈㄨ', 'ㄑㄧ'],
 '耐心':['ㄋㄞˋ', 'ㄒㄧㄣ'],
 '忍耐':['ㄖㄣˇ', 'ㄋㄞˋ'],
 '皮革':['ㄆㄧˊ', 'ㄍㄜˊ'],
 '革新':['ㄍㄜˊ', 'ㄒㄧㄣ'],
 '賣出':['ㄇㄞˋ', 'ㄔㄨ'],
 '買賣':['ㄇㄞˇ', 'ㄇㄞˋ'],
 '雙倍':['ㄕㄨㄤ', 'ㄅㄟˋ'],
 '加倍':['ㄐㄧㄚ', 'ㄅㄟˋ'],
 '謎團':['ㄇㄧˊ', 'ㄊㄨㄢˊ'],
 '字謎':['ㄗˋ', 'ㄇㄧˊ'],
 '鐘聲':['ㄓㄨㄥ', 'ㄕㄥ'],
 '時鐘':['ㄕˊ', 'ㄓㄨㄥ'],
 '敲打':['ㄑㄧㄠ', 'ㄉㄚˇ'],
 '敲門':['ㄑㄧㄠ', 'ㄇㄣˊ'],
 '小精靈':['ㄒㄧㄠˇ', 'ㄐㄧㄥ', 'ㄌㄧㄥˊ'],
 '靈巧':['ㄌㄧㄥˊ', 'ㄑㄧㄠˇ'],
 '鐵鎚':['ㄊㄧㄝˇ', 'ㄔㄨㄟˊ'],
 '釘鎚':['ㄉㄧㄥ', 'ㄔㄨㄟˊ'],
 '嘖嘖稱奇':['ㄗㄜˊ', 'ㄗㄜˊ', 'ㄔㄥ', 'ㄑㄧˊ'],
 '嘖嘖':['ㄗㄜˊ', 'ㄗㄜˊ'],
 '手舞足蹈':['ㄕㄡˇ', 'ㄨˇ', 'ㄗㄨˊ', 'ㄉㄠˋ'],
 '滿足':['ㄇㄢˇ', 'ㄗㄨˊ'],
 '舞蹈':['ㄨˇ', 'ㄉㄠˋ'],
 '蹦蹦跳跳':['ㄅㄥˋ', 'ㄅㄥˋ', 'ㄊㄧㄠˋ', 'ㄊㄧㄠˋ'],
 '活蹦亂跳':['ㄏㄨㄛˊ', 'ㄅㄥˋ', 'ㄌㄨㄢˋ', 'ㄊㄧㄠˋ'],
 '內心':['ㄋㄟˋ', 'ㄒㄧㄣ'],
 '內容':['ㄋㄟˋ', 'ㄖㄨㄥˊ'],
 '擋住':['ㄉㄤˇ', 'ㄓㄨˋ'],
 '荷蘭':['ㄏㄜˊ', 'ㄌㄢˊ'],
 '扁扁':['ㄅㄧㄢˇ', 'ㄅㄧㄢˇ'],
 '追上':['ㄓㄨㄟ', 'ㄕㄤˋ'],
 '愛麗絲':['ㄞˋ', 'ㄌㄧˋ', 'ㄙ'],
 '奧地利':['ㄠˋ', 'ㄉㄧˋ', 'ㄌㄧˋ'],
 '金字塔':['ㄐㄧㄣ', 'ㄗˋ', 'ㄊㄚˇ'],
 '水上市場':['ㄕㄨㄟˇ', 'ㄕㄤˋ', 'ㄕˋ', 'ㄔㄤˇ'],
})
isHan = base.isHan
def annotate(text, where, force=None):
    # 一、不全站標本調（check_ruby_dict 標準），不標變調
    rows = base.annotate(text, where, force=force)
    for r in rows:
        if r['c'] == '一': r['z'] = 'ㄧ'
        elif r['c'] == '不': r['z'] = 'ㄅㄨˋ'
    return rows

# ---- 筆畫切分（複用 tools/build_stroke_fixes.py 的輪廓切割法）----
def _parse(d):
    t=re.findall(r'[MLQCZ]|-?\d+(?:\.\d+)?',d); i=0; cur=None; subs=[]; segs=None
    while i<len(t):
        c=t[i]; i+=1
        if c=='Z':
            if segs and segs[-1][-1]!=segs[0][0]: segs.append([segs[-1][-1],segs[0][0]])
            continue
        k={'M':1,'L':1,'Q':2,'C':3}[c]; pts=[(float(t[i+2*j]),float(t[i+2*j+1])) for j in range(k)]; i+=2*k
        if c=='M': segs=[]; subs.append(segs); cur=pts[0]
        else:
            if pts[-1]!=cur or k>1: segs.append([cur]+pts)
            cur=pts[-1]
    return subs
def _fmt(segs):
    f=lambda p:f'{round(p[0])} {round(p[1])}'
    return 'M '+f(segs[0][0])+' '+' '.join('LQC'[len(s)-2]+' '+' '.join(f(p) for p in s[1:]) for s in segs)+' Z'
def _at(s,t):
    p=list(s)
    while len(p)>1: p=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for a,b in zip(p,p[1:])]
    return p[0]
def _split(s,t):
    L=[];R=[];p=list(s)
    while p:
        L.append(p[0]);R.append(p[-1]); p=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for a,b in zip(p,p[1:])]
    return L,R[::-1]
def _cut(d,P,Q,bulge=5):
    segs=_parse(d)[0]
    def near(P):
        return min((math.dist(_at(s,k/40),P),i,k/40) for i,s in enumerate(segs) for k in range(41))[1:]
    a,b=sorted([near(P),near(Q)])
    def arc(a,b):
        (i,t),(j,u)=a,b; out=[]
        if i==j and t<=u:
            r=_split(segs[i],t)[1]; out=[_split(r,(u-t)/(1-t) if t<1 else 0)[0]]
        else:
            out=[_split(segs[i],t)[1]]; k=(i+1)%len(segs)
            while k!=j: out.append(segs[k]); k=(k+1)%len(segs)
            out.append(_split(segs[j],u)[0])
        out=[s for s in out if math.dist(s[0],s[-1])>1.2 or len(s)>2]
        return out
    def close(o):
        s,e=o[0][0],o[-1][-1]; m=((s[0]+e[0])/2,(s[1]+e[1])/2); dx,dy=s[0]-e[0],s[1]-e[1]; L=math.hypot(dx,dy) or 1
        P=[p for g in o for p in g]; c=(sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P)); nx,ny=-dy/L,dx/L
        if (m[0]+nx-c[0])*nx+(m[1]+ny-c[1])*ny<0: nx,ny=-nx,-ny
        return o+[[e,(m[0]+nx*bulge*2,m[1]+ny*bulge*2),s]]
    return _fmt(close(arc(a,b))),_fmt(close(arc(b,a)))
def _chord(d,P,ang=None,span=130):
    poly=[_at(s,k/12) for s in _parse(d)[0] for k in range(12)]
    def hit(P,v):
        best=None
        for a,b in zip(poly,poly[1:]+poly[:1]):
            ex,ey=b[0]-a[0],b[1]-a[1]; den=v[0]*ey-v[1]*ex
            if abs(den)<1e-9: continue
            wx,wy=a[0]-P[0],a[1]-P[1]; t=(wx*ey-wy*ex)/den; u=(wx*v[1]-wy*v[0])/den
            if t>0 and 0<=u<=1 and (best is None or t<best): best=t
        return best
    res=[]
    for k in ([ang] if ang is not None else range(0,180,3)):
        v=(math.cos(math.radians(k)),math.sin(math.radians(k))); a=hit(P,v); b=hit(P,(-v[0],-v[1]))
        if a and b: res.append((a+b,(P[0]+v[0]*a,P[1]+v[1]*a),(P[0]-v[0]*b,P[1]-v[1]*b)))
    return [r[1:] for r in sorted(res)]
def _mlen(m): return sum(math.dist(a,b) for a,b in zip(m,m[1:]))
def _mat(m,f):
    T=_mlen(m)*f; s=0
    for i,(a,b) in enumerate(zip(m,m[1:])):
        d=math.dist(a,b)
        if s+d>=T: u=(T-s)/(d or 1); return (a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u),i
        s+=d
    return tuple(m[-1]),len(m)-2
def _inside(d,p):
    poly=[_at(s,k/12) for s in _parse(d)[0] for k in range(12)]; r=False
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: r=not r
    return r
def split_stroke(st,m,f,ang=None):
    P,i=_mat(m,f); r=[round(P[0]),round(P[1])]
    m1=m[:i+1]+[r]; m2=[r]+m[i+1:]
    m1=[q for k,q in enumerate(m1) if k==0 or math.dist(q,m1[k-1])>3]; m2=[q for k,q in enumerate(m2) if k==0 or math.dist(q,m2[k-1])>3]
    for a,b in _chord(st,P,ang):
        p1,p2=_cut(st,a,b)
        for x,y in ((p1,p2),(p2,p1)):
            if all(_inside(x,_mat(m1,t)[0]) for t in (.2,.5,.8)) and all(_inside(y,_mat(m2,t)[0]) for t in (.2,.5,.8)): return (x,m1),(y,m2)
    raise ValueError('no valid cut')
def _frac_to(m,point):
    # 中線走到 point（中線上的點）的長度比例
    total=_mlen(m); acc=0
    for a,b in zip(m,m[1:]):
        if list(b)==list(point): return (acc+math.dist(a,b))/total
        acc+=math.dist(a,b)
    raise ValueError(point)

_hw=base.hanzi_writer
def hanzi_writer(ch, stroke_count):
    # 遨：hanzi-writer-data 13 筆，教育部 15 畫（簡編本筆畫索引 15 畫/辵部）。
    # 土土的豎貫穿一筆切成上豎+下豎（敖部同熬 11 筆），辶的橫折折撇切成
    # 橫折+折撇（辶部同邀 4 筆），照教育部先後重排。
    if ch=="遨":
        h=base.hw_raw(ch); st,md=h["strokes"],h["medians"]
        up,down=split_stroke(st[2],md[2],0.72)
        z1,z2=split_stroke(st[11],md[11],_frac_to(md[11],[228,372]))
        seq=[(st[0],md[0]),up,(st[1],md[1]),down,(st[3],md[3])] \
            +[(st[i],md[i]) for i in range(4,10)] \
            +[(st[10],md[10]),z1,z2,(st[12],md[12])]
        return {"strokes":[s for s,_ in seq],"medians":[m for _,m in seq]}
    # 蓓：艹照教育部 4 筆（豎、橫左、橫右、豎），hanzi-writer 13 筆切成 14
    if ch=="蓓":
        h=base.hw_raw(ch); st,md=h["strokes"],h["medians"]
        def cutx(k,x):
            m=md[k]; T=sum(math.dist(a,b) for a,b in zip(m,m[1:])); acc=0
            for a,b in zip(m,m[1:]):
                if a[0]<=x<=b[0] or b[0]<=x<=a[0]:
                    t=0 if b[0]==a[0] else (x-a[0])/(b[0]-a[0])
                    return split_stroke(st[k],m,(acc+math.dist(a,b)*t)/T,90)
                acc+=math.dist(a,b)
            raise ValueError(x)
        xl=_mat(md[1],0.5)[0][0]; xr=_mat(md[2],0.5)[0][0]; c=(xl+xr)/2; g=min(22,(xr-xl)*.13)
        a=cutx(0,c-g)[0]; b=cutx(0,c+g)[1]
        seq=[(st[1],md[1]),a,b,(st[2],md[2])]+[(st[i],md[i]) for i in range(3,len(st))]
        return {"strokes":[x for x,_ in seq],"medians":[m for _,m in seq]}
    # 郁：右阝照教育部切兩筆，hanzi-writer 8 筆切成 9（同 build_stroke_fixes notch 法）
    if ch=="郁":
        h=base.hw_raw(ch); st,md=h["strokes"],h["medians"]
        m=md[6]; xs=[q[0] for q in m]; i=1
        while not(xs[i]>xs[0]+40 and xs[i+1]<xs[i]): i+=1
        while xs[i+1]<xs[i]: i+=1
        T=sum(math.dist(a,b) for a,b in zip(m,m[1:]))
        f=sum(math.dist(a,b) for a,b in zip(m[:i+1],m[1:i+1]))/T
        a,b=split_stroke(st[6],m,f)
        seq=[(st[k],md[k]) for k in range(6)]+[a,b,(st[7],md[7])]
        return {"strokes":[x for x,_ in seq],"medians":[mm for _,mm in seq]}
    # 鎚：hanzi-writer-data 無檔，部件組裝（金取鐘左部8筆、追取槌右部9筆，合計17）
    if ch=="鎚":
        a,b=base.hw_raw("鐘"),base.hw_raw("槌")
        return {"strokes":a["strokes"][:8]+b["strokes"][4:],"medians":a["medians"][:8]+b["medians"][4:]}
    # 同字全站一致：別課已定稿（含 stroke-shapes 調整，如衛/般/糧）先抄，
    # 沒有才用 CDN 原始筆順；陀/遙筆數不符也走這條。
    for f in sorted((ROOT/"public/content").glob("*.json")):
        if f.name.startswith("kangxuan-g4-a-") or f.name=="index.json": continue
        try: lesson=json.load(open(f,encoding="utf-8"))
        except Exception: continue
        for c in lesson.get("chars") or []:
            if c.get("char")==ch and len(c["hanziWriter"]["strokes"])==stroke_count:
                return c["hanziWriter"]
    return _hw(ch)

def art_hash(s):
    h = 0x811c9dc5
    for ch in s:
        h ^= ord(ch); h = (h * 0x01000193) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"; out = ""
    while h: out = digits[h % 36] + out; h //= 36
    return out.rjust(7, "0")

ICONS = {"kangxuan-g4-a-l01": "🏊", "kangxuan-g4-a-l02": "🎒",
         "kangxuan-g4-a-l03": "🏀", "kangxuan-g4-a-l04": "🏥",
         "kangxuan-g4-a-l05": "🌅", "kangxuan-g4-a-l06": "🏔️",
         "kangxuan-g4-a-l07": "🍛", "kangxuan-g4-a-l08": "🦒",
         "kangxuan-g4-a-l09": "🌏", "kangxuan-g4-a-l10": "🎵",
         "kangxuan-g4-a-l11": "🐰", "kangxuan-g4-a-l12": "👞"}
# 官方語詞在例句/故事池裡找不到時的自產例句（照四下 exampleSentences 法）
FALLBACK_EXAMPLES = {
    "水陸": "水陸小高手游泳和溜冰都很厲害。",
    "醫療": "馬偕到臺灣做醫療服務，幫助生病的人。",
}

def main():
    src = json.load(open(ROOT/"data/expansion/kangxuan-g4-a-content-src.json", encoding="utf-8"))
    books = load_shared_json("data/expansion/books.json", str(ROOT))
    manifest = load_shared_json("docs/art/manifest.json", str(ROOT))
    # 標準筆畫表補本課新字（簡編本總筆畫，content-src strokeCount 已核）
    stroke_path = ROOT/"data/stroke-fixes.json"
    stroke = load_shared_json("data/stroke-fixes.json", str(ROOT))
    counts = {ch: int(k) for k, chars in stroke["counts"].items() for ch in chars}
    # 只改 counts 對應行文字，不整檔重排（patched 筆順是單行壓縮格式）
    stroke_new = {}
    for L in src["lessons"]:
        for c in L["chars"]:
            if c["char"] not in counts:
                stroke_new.setdefault(str(c["strokeCount"]), "")
                if c["char"] not in stroke_new[str(c["strokeCount"])]: stroke_new[str(c["strokeCount"])] += c["char"]
                stroke["counts"][str(c["strokeCount"])] += c["char"]
                counts[c["char"]] = c["strokeCount"]
                print("stroke-fixes 補", c["char"], c["strokeCount"], "畫")
            elif counts[c["char"]] != c["strokeCount"]:
                print(f"錯誤 {L['id']} {c['char']} strokeCount {c['strokeCount']} 與標準 {counts[c['char']]} 不符", file=sys.stderr)
                sys.exit(1)
    if stroke_new: save_volume_patch("data/stroke-fixes.json", "kangxuan-g4-a", {"counts": stroke_new}, str(ROOT))
    # 新字筆順先後逐筆對部件（同四下法）後登錄 checked，fix_ruby 才放行
    order_path = ROOT/"data/stroke-order.json"
    order = load_shared_json("data/stroke-order.json", str(ROOT))
    new_checked = [c["char"] for L in src["lessons"] for c in L["chars"] if c["char"] not in order["checked"]]
    if new_checked:
        save_volume_patch("data/stroke-order.json", "kangxuan-g4-a", {"checked": "".join(new_checked)}, str(ROOT))
        print("stroke-order checked 補", "".join(new_checked))
    errors = []
    # 已學字：照各冊 content-index 分片 ready 課的課檔 chars（index.json 不存 git）
    learned = set()
    for shard_path in sorted((ROOT / "data/content-index.d").glob("*.json")):
        shard = json.load(open(shard_path, encoding="utf-8"))
        if shard["grade"] == 4: continue
        for e in shard["lessons"]:
            if e.get("ready"):
                lesson = json.load(open(ROOT / "public" / e["file"], encoding="utf-8"))
                learned |= {c["char"] for c in lesson["chars"]}
    new_entries = []
    for L in src["lessons"]:
        lid = L["id"]; icon = ICONS[lid]
        order = [c["char"] for c in L["chars"]]
        groups = [order[i:i+5] for i in range(0, len(order), 5)]
        chars_out = []
        for idx, c in enumerate(L["chars"]):
            ch = c["char"]
            word_specs = [c["mainWord"]] + list(c["moreWords"])
            words = []
            for w, z in word_specs:
                if ch not in w: errors.append(f"{lid} {ch} 詞語缺本字 {w}")
                if len(z.split(".")) != len(w): errors.append(f"{lid} {ch} 詞語注音段數不符 {w} {z}")
                words.append({"w": w, "ruby": [{"c": wc, "z": wz} for wc, wz in zip(w, z.split("."))]})
            text = c["example"].rstrip("。！？")
            if ch not in text: errors.append(f"{lid} {ch} 例句缺本字 {text}")
            art = f"生活情境：{text}"
            sent = {"text": text, "ruby": annotate(text, f"{lid} {ch} 例句",
                        force={text.index(ch): c["zhuyin"]}),
                    "pic": icon, "art": art,
                    "unlearned": sorted({x for x in text if isHan(x) and x not in learned and x not in order})}
            hw = hanzi_writer(ch, c["strokeCount"])
            check = len(hw["strokes"]) == len(hw["medians"]) == c["strokeCount"]
            # 另一個讀音：mainWord/moreWords 裡本字讀音與字卡主音不同者
            other = {}
            for w, z in word_specs:
                reading = z.split(".")[w.index(ch)]
                if reading != c["zhuyin"]: other.setdefault(reading, []).append(w)
            chars_out.append({"char": ch, "kind": "write", "zhuyin": c["zhuyin"], "radical": c["radical"],
                "strokeCount": c["strokeCount"],
                "mainWord": c["mainWord"], "moreWords": c["moreWords"],
                "textbookWords": [w for w in L["textbookWords"] if ch in w],
                "otherReadings": [[z, ws] for z, ws in other.items()], "gloss": [],
                "hanziWriter": hw, "strokeCheck": check,
                "strokeNote": None if check else f"筆順 {len(hw['strokes'])} 筆，字典 {c['strokeCount']} 畫",
                "words": words, "sentences": [sent], "say": f"{ch}，{words[0]['w']}的{ch}"})
            # 例句圖：example-NN 複製成 art 雜湊檔名（畫面實際讀的路徑）
            src_img = ROOT/f"public/art/{lid}/example-{idx+1:02d}.webp"
            dst_img = ROOT/f"public/art/{lid}/{art_hash(art)}.webp"
            if not src_img.exists(): errors.append(f"{lid} 例句圖缺檔 {src_img.name}")
            elif not dst_img.exists() or hashlib.sha256(dst_img.read_bytes()).digest() != hashlib.sha256(src_img.read_bytes()).digest():
                shutil.copyfile(src_img, dst_img)
        quizzes = []
        for group in groups:
            items = []
            for pos, ch in enumerate(group):
                c = next(x for x in L["chars"] if x["char"] == ch)
                text = c["example"].rstrip("。！？")
                options = [group[(pos+k) % len(group)] for k in range(4)]
                items.append({"sentence": text, "blank": text.index(ch), "answer": ch,
                    "options": options, "pic": icon, "art": f"生活情境：{text}",
                    "ruby": annotate(text, f"{lid} 測驗", force={text.index(ch): c["zhuyin"]})})
            quizzes.append({"afterChars": group, "items": items})
        story = {"title": L["storyDraft"]["title"],
                 "pages": [{"text": p, "ruby": annotate(p, f"{lid} 故事")} for p in L["storyDraft"]["pages"]]}
        for i, p in enumerate(L["storyDraft"]["pages"]):
            art = f"故事《{L['storyDraft']['title']}》第{i+1}頁：{p}"
            src_img = ROOT/f"public/art/{lid}/story-{i+1}.webp"
            dst_img = ROOT/f"public/art/{lid}/{art_hash(art)}.webp"
            if not src_img.exists(): errors.append(f"{lid} 故事圖缺檔 {src_img.name}")
            elif not dst_img.exists() or hashlib.sha256(dst_img.read_bytes()).digest() != hashlib.sha256(src_img.read_bytes()).digest():
                shutil.copyfile(src_img, dst_img)
        # examples/dictation：官方語詞例句取自本課自產句（生字例句或故事句）
        pool = [c["example"] for c in L["chars"]] + [s for p in L["storyDraft"]["pages"] for s in p.split("。") if s]
        examples, dictation = [], []
        for w in L["textbookWords"]:
            hit = FALLBACK_EXAMPLES.get(w) or next((s if s.endswith("。") else s+"。" for s in pool if w in s), None)
            if not hit: errors.append(f"{lid} 官方語詞無例句 {w}"); continue
            examples.append({"id": f"{lid}:example-word:{w}", "target": w, "text": hit,
                             "ruby": annotate(hit, f"{lid} 語詞例句")})
            dictation.append({"id": f"{lid}:dictation-word:{w}", "type": "dictation", "target": w,
                              "line": hit, "zhuyin": ".".join(r["z"] or "" for r in annotate(w, f"{lid} 語詞"))})
        for c in L["chars"]:
            dictation.append({"id": f"{lid}:dictation-char:{c['char']}", "type": "dictation", "target": c["char"],
                "line": f"{c['example']}。（{c['char']}{c['zhuyin']}）", "zhuyin": c["zhuyin"]})
        out = {"id": lid, "version": "康軒", "grade": 4, "term": "上", "lesson": L["lesson"],
               "title": L["title"], "theme": L["theme"], "groups": groups, "chars": chars_out,
               "quizzes": quizzes, "story": story, "examples": examples, "dictation": dictation}
        json.dump(out, open(ROOT/f"public/content/{lid}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        # 分片只寫 id/file/icon/ready，theme 與課檔相同不寫（gen-content-index 照課檔算）
        new_entries.append({"id": lid, "file": f"content/{lid}.json",
            "icon": icon, "ready": False})
        # art manifest 本課條目（先移除舊的同課條目再加，合併式）
        manifest["entries"] = [e for e in manifest["entries"] if e.get("lesson") != lid]
        def add(eid, kind, art, maxb, screens):
            manifest["entries"].append({"id": eid, "path": f"public/art/{eid}.webp", "kind": kind,
                "lesson": lid, "art": art, "maxBytes": maxb, "screens": screens})
        add(f"{lid}/cover", "課卡圖示", f"《{L['title']}》課卡圖：{L['theme']}", 81920, ["首頁課卡"])
        for c in L["chars"]:
            add(f"{lid}/{art_hash('生活情境：' + c['example'].rstrip('。！？'))}", "生字句子圖",
                f"生活情境：{c['example'].rstrip('。！？')}", 61440, ["生字頁拼句", "小測驗"])
        for i, p in enumerate(L["storyDraft"]["pages"]):
            art = f"故事《{L['storyDraft']['title']}》第{i+1}頁：{p}"
            add(f"{lid}/{art_hash(art)}", "故事圖", art, 122880, ["故事書"])
        for variant, size, maxb in [("tablet","iPad 橫向 4:3",256000),("phone","手機直向 9:19.5",184320)]:
            add(f"bg/map-{lid}-{variant}", "背景圖",
                f"《{L['title']}》課程地圖全螢幕背景（{size}）：{L['theme']}主題的黏土場景，中央留空讓程式畫路線與站點",
                maxb, ["課程地圖"])
        learned |= set(order)
        print(lid, L["title"], len(order), "字", sum(len(q["items"]) for q in quizzes), "題 ready:false")
    # 分片：本冊課次照 content-src 全寫（第9-12課加入 src 後自動補齊），
    # public/content/index.json 不存 git、不寫回（gen-derived 照分片產生）
    shard = {"publisher": "kangxuan", "grade": 4, "term": "上", "group": 0,
             "order": 2, "lessons": new_entries}
    shard_path = ROOT / "data/content-index.d/kangxuan-g4-a.json"
    shard_path.parent.mkdir(parents=True, exist_ok=True)
    json.dump(shard, open(shard_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(shard_path, "a", encoding="utf-8").write("\n")
    for b in books["books"]:
        if b["bookId"] == "kangxuan-g4-a":
            b["status"] = "in-progress"
            b["source"]["gaps"] = ["刷次未查", "語音未接線（等 Mac 統一錄，看板卡1544）"]
    save_volume_patch("data/expansion/books.json", "kangxuan-g4-a", {"books": [b for b in books["books"] if b["bookId"]=="kangxuan-g4-a"]}, str(ROOT))
    counts = {}
    for e in manifest["entries"]: counts[e["kind"]] = counts.get(e["kind"], 0) + 1
    manifest["total"] = len(manifest["entries"]); manifest["counts"] = counts
    save_volume_patch("docs/art/manifest.json", "kangxuan-g4-a", {"entries": [e for e in manifest["entries"] if str(e.get("lesson") or "").startswith("kangxuan-g4-a-") or str(e.get("id") or "").startswith("bg/map-kangxuan-g4-a-")]}, str(ROOT))
    # source-registry 同步：art/kangxuan-g4 manifestCount 照 manifest 實際條目數
    registry_path = ROOT/"docs/source-registry.json"
    registry = load_shared_json("docs/source-registry.json", str(ROOT))
    book_count = sum(1 for e in manifest["entries"] if str(e.get("lesson") or "").startswith("kangxuan-g4-"))
    for d in registry["declarations"]:
        if d.get("kind") == "art" and d.get("book") == "kangxuan-g4" and d.get("manifestCount") != book_count:
            save_volume_patch("docs/source-registry.json", "kangxuan-g4", {"declarations": [{**d, "manifestCount": book_count}]}, str(ROOT))
            print("source-registry art/kangxuan-g4 manifestCount", d["manifestCount"], "->", book_count)
    # 拼詞詞表同步：本課詞不在 word-known（原檔＋本冊 .d 檔合併）的加進
    # 本冊 .d 檔 read（看板卡1571 原檔凍結；詞已逐個讀過、注音照簡編本首列）
    known = json.load(open(ROOT/"data/word-known.json", encoding="utf-8"))
    known_d_path = ROOT/"data/word-known.d/kangxuan-g4-a.json"
    known_d = json.load(open(known_d_path, encoding="utf-8")) if known_d_path.exists() else {"read": []}
    known_set = set(known["dictionary"]) | set(known["read"]) | set(known_d.get("read", []))
    new_words = sorted({w for L in src["lessons"] for c in L["chars"]
                        for w, _ in [c["mainWord"]] + list(c["moreWords"]) if w not in known_set})
    if new_words:
        known_d["read"] = sorted(set(known_d.get("read", [])) | set(new_words))
        known_d_path.parent.mkdir(parents=True, exist_ok=True)
        known_d_path.write_text(json.dumps(known_d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("word-known.d/kangxuan-g4-a read 補", len(new_words), "詞")
    print(f"REVIEW {len(base.REVIEW)}")
    for r in base.REVIEW[:50]: print("REVIEW", r)
    if base.REVIEW: errors.append(f"REVIEW 未核對 {len(base.REVIEW)}")
    if errors:
        for e in errors: print("錯誤", e, file=sys.stderr)
        sys.exit(1)
    print("build_kangxuan_g4_a 完成")
if __name__ == "__main__":
    main()
