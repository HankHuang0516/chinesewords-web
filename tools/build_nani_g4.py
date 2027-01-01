#!/usr/bin/env python3
# 看板 #216：南一4年級（上冊115學年度第七冊12課177字/122語詞；
# 下冊114學年度第八冊12課173字/134語詞；認讀0；總350字/256語詞）內容產生器。
# 輸入：data/expansion/nani-g4-content-src.json（子卡 #236 課名/生字/注音/官方語詞、
# #249 例句、#261 測驗654題轉換、#267 部首/總筆畫（教育部簡編本）、#274 聽寫句/故事、
# #280 圖片規格 pic/art 參考，解析整理後的中間資料）+ data/zhuyin-dict.json（WD/ZYT）。
# ruby 注音 annotate 邏輯複用/改寫自 tools/build_nani_g1.py（WD最長詞匹配→
# CHAR_DEFAULT/ZYT預設→{注音}強制→子/頭尾輕聲→一/不變調→REVIEW收集），
# 覆寫表經人工逐脈絡核對（REVIEW 756項核對後歸零；地/得輕聲、教/挑/種/答/背/
# 量/炸/著/處/頭/都等脈絡讀音已加覆寫），REVIEW 非空即失敗停下。
# 筆順：hanzi-writer-data@2.0.1 CDN 逐字下載（快取 tools/hanzi-writer-cache/，
# 可用環境變數 HW_CACHE 指定）；搧、蓆 該版無檔（404），以部件組裝：
# 搧=換前3筆（扌）+煽後10筆（扇）=13筆；蓆=蓮前3筆（艹）+席10筆=13筆
# （簡編艸14畫，差1，strokeNote 註明）。strokeCount 以教育部簡編本總筆畫為準，
# 與筆順筆數不一致時 strokeCheck=false 並寫 strokeNote（示/衣部等計畫慣例）。
# 產出：public/content/nani-g4-{a,b}-l01..l12.json、public/content/index.json
# （只更新 grade4 條目，grade1 不動）、data/expansion/books.json（只更新
# nani-g4-a/b）、data/expansion/nani-g4-source.json。可重跑產出相同檔案。
# 用法（repo 根目錄）：python3 tools/build_nani_g4.py
import json, re, pathlib, os, sys, urllib.request, urllib.parse
from shared_data import load_shared_json, save_volume_patch, update_content_index_volume
ROOT=pathlib.Path(__file__).resolve().parent.parent
D=load_shared_json('data/zhuyin-dict.json', str(ROOT))
WD={w:z.split('.') for w,z in D['WD'].items()}
# g1 build_nani_g1.py overrides (subset relevant) + grade4 additions,人工核對
WD.update({
 '朋友':['ㄆㄥˊ','˙ㄧㄡ'],'為什麼':['ㄨㄟˋ','ㄕㄣˊ','˙ㄇㄜ'],'什麼':['ㄕㄣˊ','˙ㄇㄜ'],'怎麼':['ㄗㄣˇ','˙ㄇㄜ'],
 '音樂':['ㄧㄣ','ㄩㄝˋ'],'樂曲':['ㄩㄝˋ','ㄑㄩˇ'],'快樂':['ㄎㄨㄞˋ','ㄌㄜˋ'],'歡樂':['ㄏㄨㄢ','ㄌㄜˋ'],'漂亮':['ㄆㄧㄠˋ','˙ㄌㄧㄤ'],
 '睡覺':['ㄕㄨㄟˋ','ㄐㄧㄠˋ'],'覺得':['ㄐㄩㄝˊ','˙ㄉㄜ'],'長大':['ㄓㄤˇ','ㄉㄚˋ'],'種田':['ㄓㄨㄥˋ','ㄊㄧㄢˊ'],'種子':['ㄓㄨㄥˇ','˙ㄗ'],
 '分享':['ㄈㄣ','ㄒㄧㄤˇ'],'天空':['ㄊㄧㄢ','ㄎㄨㄥ'],'空中':['ㄎㄨㄥ','ㄓㄨㄥ'],'看著':['ㄎㄢˋ','˙ㄓㄜ'],'還是':['ㄏㄞˊ','ㄕˋ'],
 '還有':['ㄏㄞˊ','ㄧㄡˇ'],'還給':['ㄏㄨㄢˊ','ㄍㄟˇ'],'卡片':['ㄎㄚˇ','ㄆㄧㄢˋ'],'悄悄話':['ㄑㄧㄠ','ㄑㄧㄠ','ㄏㄨㄚˋ'],
 '好像':['ㄏㄠˇ','ㄒㄧㄤˋ'],'大家':['ㄉㄚˋ','ㄐㄧㄚ'],'一起':['ㄧˋ','ㄑㄧˇ'],'加油':['ㄐㄧㄚ','ㄧㄡˊ'],'向前':['ㄒㄧㄤˋ','ㄑㄧㄢˊ'],
 '張開':['ㄓㄤ','ㄎㄞ'],'地上':['ㄉㄧˋ','ㄕㄤˋ'],'太陽':['ㄊㄞˋ','ㄧㄤˊ'],'冬天':['ㄉㄨㄥ','ㄊㄧㄢ'],'土地':['ㄊㄨˇ','ㄉㄧˋ'],
 '顏色':['ㄧㄢˊ','ㄙㄜˋ'],'綠色':['ㄌㄩˋ','ㄙㄜˋ'],'媽媽':['ㄇㄚ','˙ㄇㄚ'],'爸爸':['ㄅㄚˋ','˙ㄅㄚ'],'奶奶':['ㄋㄞˇ','˙ㄋㄞ'],
 '謝謝':['ㄒㄧㄝˋ','˙ㄒㄧㄝ'],'知道':['ㄓ','ㄉㄠˋ'],'喜歡':['ㄒㄧˇ','ㄏㄨㄢ'],'沒有':['ㄇㄟˊ','ㄧㄡˇ'],'這裡':['ㄓㄜˋ','ㄌㄧˇ'],
 '我們':['ㄨㄛˇ','˙ㄇㄣ'],'你們':['ㄋㄧˇ','˙ㄇㄣ'],'他們':['ㄊㄚ','˙ㄇㄣ'],'她們':['ㄊㄚ','˙ㄇㄣ'],'自己':['ㄗˋ','ㄐㄧˇ'],
 '東西':['ㄉㄨㄥ','˙ㄒㄧ'],'肚子':['ㄉㄨˋ','˙ㄗ'],'尾巴':['ㄨㄟˇ','˙ㄅㄚ'],'石頭':['ㄕˊ','˙ㄊㄡ'],'木頭':['ㄇㄨˋ','˙ㄊㄡ'],
 '裡面':['ㄌㄧˇ','ㄇㄧㄢˋ'],'外面':['ㄨㄞˋ','ㄇㄧㄢˋ'],'上面':['ㄕㄤˋ','ㄇㄧㄢˋ'],'下面':['ㄒㄧㄚˋ','ㄇㄧㄢˋ'],'早上':['ㄗㄠˇ','ㄕㄤˋ'],
 '晚上':['ㄨㄢˇ','ㄕㄤˋ'],'學校':['ㄒㄩㄝˊ','ㄒㄧㄠˋ'],'老師':['ㄌㄠˇ','ㄕ'],'學生':['ㄒㄩㄝˊ','ㄕㄥ'],'祝福':['ㄓㄨˋ','ㄈㄨˊ'],
 '幸福':['ㄒㄧㄥˋ','ㄈㄨˊ'],'蛋糕':['ㄉㄢˋ','ㄍㄠ'],'青蛙':['ㄑㄧㄥ','ㄨㄚ'],'松鼠':['ㄙㄨㄥ','ㄕㄨˇ'],'鴨子':['ㄧㄚ','˙ㄗ'],
 '氣球':['ㄑㄧˋ','ㄑㄧㄡˊ'],'星球':['ㄒㄧㄥ','ㄑㄧㄡˊ'],'星星':['ㄒㄧㄥ','˙ㄒㄧㄥ'],'河流':['ㄏㄜˊ','ㄌㄧㄡˊ'],'金魚':['ㄐㄧㄣ','ㄩˊ'],
 '春天':['ㄔㄨㄣ','ㄊㄧㄢ'],'秋天':['ㄑㄧㄡ','ㄊㄧㄢ'],'房子':['ㄈㄤˊ','˙ㄗ'],'車子':['ㄔㄜ','˙ㄗ'],'果子':['ㄍㄨㄛˇ','˙ㄗ'],
 '寶貝':['ㄅㄠˇ','ㄅㄟˋ'],'校園':['ㄒㄧㄠˋ','ㄩㄢˊ'],'工作':['ㄍㄨㄥ','ㄗㄨㄛˋ'],'當成':['ㄉㄤ','ㄔㄥˊ'],'世界':['ㄕˋ','ㄐㄧㄝˋ'],
 '池塘':['ㄔˊ','ㄊㄤˊ'],'告訴':['ㄍㄠˋ','ㄙㄨˋ'],'奇怪':['ㄑㄧˊ','ㄍㄨㄞˋ'],'辛苦':['ㄒㄧㄣ','ㄎㄨˇ'],'收成':['ㄕㄡ','ㄔㄥˊ'],
 '一半':['ㄧˊ','ㄅㄢˋ'],'不止':['ㄅㄨˋ','ㄓˇ'],'可以':['ㄎㄜˇ','ㄧˇ'],'可是':['ㄎㄜˇ','ㄕˋ'],'只是':['ㄓˇ','ㄕˋ'],
 '突然':['ㄊㄨˊ','ㄖㄢˊ'],'開始':['ㄎㄞ','ㄕˇ'],'輕輕':['ㄑㄧㄥ','ㄑㄧㄥ'],'常常':['ㄔㄤˊ','ㄔㄤˊ'],'發現':['ㄈㄚ','ㄒㄧㄢˋ'],
 '但是':['ㄉㄢˋ','ㄕˋ'],'鄰居':['ㄌㄧㄣˊ','ㄐㄩ'],'小孩':['ㄒㄧㄠˇ','ㄏㄞˊ'],'畫畫':['ㄏㄨㄚˋ','ㄏㄨㄚˋ'],'感謝':['ㄍㄢˇ','ㄒㄧㄝˋ'],
 '布置':['ㄅㄨˋ','ㄓˋ'],'會場':['ㄏㄨㄟˋ','ㄔㄤˇ'],'山坡':['ㄕㄢ','ㄆㄛ'],'入口':['ㄖㄨˋ','ㄎㄡˇ'],'冒險':['ㄇㄠˋ','ㄒㄧㄢˇ'],
 '神奇':['ㄕㄣˊ','ㄑㄧˊ'],'打開':['ㄉㄚˇ','ㄎㄞ'],'下次':['ㄒㄧㄚˋ','ㄘˋ'],'青草':['ㄑㄧㄥ','ㄘㄠˇ'],'大哭':['ㄉㄚˋ','ㄎㄨ'],
 '開心':['ㄎㄞ','ㄒㄧㄣ'],'過後':['ㄍㄨㄛˋ','ㄏㄡˋ'],'地方':['ㄉㄧˋ','ㄈㄤ'],'一樣':['ㄧˊ','ㄧㄤˋ'],'一邊':['ㄧˋ','ㄅㄧㄢ'],
 '許多':['ㄒㄩˇ','ㄉㄨㄛ'],'不見':['ㄅㄨˊ','ㄐㄧㄢˋ'],'不能':['ㄅㄨˋ','ㄋㄥˊ'],'好吃':['ㄏㄠˇ','ㄔ'],'好玩':['ㄏㄠˇ','ㄨㄢˊ'],
 '好多':['ㄏㄠˇ','ㄉㄨㄛ'],'好不好':['ㄏㄠˇ','ㄅㄨˋ','ㄏㄠˇ'],'一下子':['ㄧˊ','ㄒㄧㄚˋ','˙ㄗ'],'外星人':['ㄨㄞˋ','ㄒㄧㄥ','ㄖㄣˊ'],
 '哪個':['ㄋㄚˇ','˙ㄍㄜ'],'這個':['ㄓㄜˋ','˙ㄍㄜ'],'一個':['ㄧˊ','˙ㄍㄜ'],'兩個':['ㄌㄧㄤˇ','˙ㄍㄜ'],'第一':['ㄉㄧˋ','ㄧ'],
 '招手':['ㄓㄠ','ㄕㄡˇ'],'泡泡':['ㄆㄠˋ','ㄆㄠˋ'],'吹泡泡':['ㄔㄨㄟ','ㄆㄠˋ','ㄆㄠˋ'],
 # grade4 人工覆寫
 '便宜':['ㄆㄧㄢˊ','ㄧˊ'],'參與':['ㄘㄢ','ㄩˋ'],'與會':['ㄩˋ','ㄏㄨㄟˋ'],'彷彿':['ㄈㄤˇ','ㄈㄨˊ'],'骨頭':['ㄍㄨˇ','˙ㄊㄡ'],
 '排骨':['ㄆㄞˊ','ㄍㄨˇ'],'牙齒':['ㄧㄚˊ','ㄔˇ'],'齒頰留香':['ㄔˇ','ㄐㄧㄚˊ','ㄌㄧㄡˊ','ㄒㄧㄤ'],'面無血色':['ㄇㄧㄢˋ','ㄨˊ','ㄒㄧㄝˇ','ㄙㄜˋ'],
 '血液':['ㄒㄧㄝˇ','ㄧㄝˋ'],'拚命':['ㄆㄢˋ','ㄇㄧㄥˋ'],'不禁':['ㄅㄨˋ','ㄐㄧㄣ'],'禁不住':['ㄐㄧㄣ','ㄅㄨˊ','ㄓㄨˋ'],
 '鬧哄哄':['ㄋㄠˋ','ㄏㄨㄥ','ㄏㄨㄥ'],'哄哄的':['ㄏㄨㄥ','ㄏㄨㄥ','˙ㄉㄜ'],'恐嚇':['ㄎㄨㄥˇ','ㄏㄜˋ'],'恫嚇':['ㄉㄨㄥˋ','ㄏㄜˋ'],
 '便宜行事':['ㄅㄧㄢˋ','ㄧˊ','ㄒㄧㄥˊ','ㄕˋ'],'行走':['ㄒㄧㄥˊ','ㄗㄡˇ'],'銀行':['ㄧㄣˊ','ㄏㄤˊ'],'重要':['ㄓㄨㄥˋ','ㄧㄠˋ'],
 '重量':['ㄓㄨㄥˋ','ㄌㄧㄤˋ'],'重複':['ㄔㄨㄥˊ','ㄈㄨˋ'],'重新':['ㄔㄨㄥˊ','ㄒㄧㄣ'],'得到':['ㄉㄜˊ','ㄉㄠˋ'],'得意':['ㄉㄜˊ','ㄧˋ'],
 '著名':['ㄓㄨˋ','ㄇㄧㄥˊ'],'執著':['ㄓˊ','ㄓㄨㄛˊ'],'土地':['ㄊㄨˇ','ㄉㄧˋ'],'目的':['ㄇㄨˋ','ㄉㄧˋ'],'了解':['ㄌㄧㄠˇ','ㄐㄧㄝˇ'],
 '淹沒':['ㄧㄢ','ㄇㄛˋ'],'都市':['ㄉㄨ','ㄕˋ'],'因為':['ㄧㄣ','ㄨㄟˋ'],'作為':['ㄗㄨㄛˋ','ㄨㄟˊ'],'空氣':['ㄎㄨㄥ','ㄑㄧˋ'],
 '空地':['ㄎㄨㄥˋ','ㄉㄧˋ'],'看見':['ㄎㄢˋ','ㄐㄧㄢˋ'],'看守':['ㄎㄢ','ㄕㄡˇ'],'分鐘':['ㄈㄣ','ㄓㄨㄥ'],'分開':['ㄈㄣ','ㄎㄞ'],
 '當然':['ㄉㄤ','ㄖㄢˊ'],'上當':['ㄕㄤˋ','ㄉㄤˋ'],'圈子':['ㄑㄩㄢ','˙ㄗ'],'羊圈':['ㄧㄤˊ','ㄐㄩㄢˋ'],'頭髮':['ㄊㄡˊ','ㄈㄚˇ'],
 '和平':['ㄏㄜˊ','ㄆㄧㄥˊ'],'溫和':['ㄨㄣ','ㄏㄜˊ'],'和好':['ㄏㄜˊ','ㄏㄠˇ'],'供給':['ㄍㄨㄥ','ㄐㄧˇ'],'漂浮':['ㄆㄧㄠ','ㄈㄨˊ'],
 '漂白':['ㄆㄧㄠˇ','ㄅㄞˊ'],'種花':['ㄓㄨㄥˋ','ㄏㄨㄚ'],'吐氣':['ㄊㄨˇ','ㄑㄧˋ'],'嘔吐':['ㄡˇ','ㄊㄨˋ'],'把手':['ㄅㄚˇ','ㄕㄡˇ'],
 '長長':['ㄔㄤˊ','ㄔㄤˊ'],'長短':['ㄔㄤˊ','ㄉㄨㄢˇ'],'校長':['ㄒㄧㄠˋ','ㄓㄤˇ'],'成長':['ㄔㄥˊ','ㄓㄤˇ'],'生長':['ㄕㄥ','ㄓㄤˇ'],
 '覺悟':['ㄐㄩㄝˊ','ㄨˋ'],'感覺':['ㄍㄢˇ','ㄐㄩㄝˊ'],'還原':['ㄏㄨㄢˊ','ㄩㄢˊ'],'歸還':['ㄍㄨㄟ','ㄏㄨㄢˊ'],'還錢':['ㄏㄨㄢˊ','ㄑㄧㄢˊ'],
 '著急':['ㄓㄠˊ','ㄐㄧˊ'],'穿著':['ㄔㄨㄢ','ㄓㄨㄛˊ'],'沉著':['ㄔㄣˊ','ㄓㄨㄛˊ'],'慢慢地':['ㄇㄢˋ','ㄇㄢˋ','˙ㄉㄜ'],
 '靜靜地':['ㄐㄧㄥˋ','ㄐㄧㄥˋ','˙ㄉㄜ'],'輕輕地':['ㄑㄧㄥ','ㄑㄧㄥ','˙ㄉㄜ'],'好好地':['ㄏㄠˇ','ㄏㄠˇ','˙ㄉㄜ'],
 '兒子':['ㄦˊ','˙ㄗ'],'女兒':['ㄋㄩˇ','˙ㄦ'],'這兒':['ㄓㄜˋ','˙ㄦ'],'那兒':['ㄋㄚˋ','˙ㄦ'],'哪兒':['ㄋㄚˇ','˙ㄦ'],
 '花兒':['ㄏㄨㄚ','˙ㄦ'],'鳥兒':['ㄋㄧㄠˇ','˙ㄦ'],'魚兒':['ㄩˊ','˙ㄦ'],'歌兒':['ㄍㄜ','˙ㄦ'],'門口':['ㄇㄣˊ','ㄎㄡˇ'],
 '窗戶':['ㄔㄨㄤ','ㄏㄨˋ'],'門戶':['ㄇㄣˊ','ㄏㄨˋ'],'戶外教育':['ㄏㄨˋ','ㄨㄞˋ','ㄐㄧㄠˋ','ㄩˋ'],'挨家挨戶':['ㄞ','ㄐㄧㄚ','ㄞ','ㄏㄨˋ'],
 '臺灣':['ㄊㄞˊ','ㄨㄢ'],'欒樹':['ㄌㄨㄢˊ','ㄕㄨˋ'],'𪹚龍':['ㄅㄤˋ','ㄌㄨㄥˊ'],'嘉明湖':['ㄐㄧㄚ','ㄇㄧㄥˊ','ㄏㄨˊ'],
 '地藏':['ㄉㄧˋ','ㄗㄤˋ'],'斗笠':['ㄉㄡˇ','ㄌㄧˋ'],'五味屋':['ㄨˇ','ㄨㄟˋ','ㄨ'],'玉山':['ㄩˋ','ㄕㄢ'],'九蛙':['ㄐㄧㄡˇ','ㄨㄚ'],
 '計算機':['ㄐㄧˋ','ㄙㄨㄢˋ','ㄐㄧ'],'五線譜':['ㄨˇ','ㄒㄧㄢˋ','ㄆㄨˇ'],'丁字褲':['ㄉㄧㄥ','ㄗˋ','ㄎㄨˋ'],
 '原住民族':['ㄩㄢˊ','ㄓㄨˋ','ㄇㄧㄣˊ','ㄗㄨˊ'],'世界紀錄':['ㄕˋ','ㄐㄧㄝˋ','ㄐㄧˋ','ㄌㄨˋ'],'竭盡全力':['ㄐㄧㄝˊ','ㄐㄧㄣˋ','ㄑㄩㄢˊ','ㄌㄧˋ'],
 '目不轉睛':['ㄇㄨˋ','ㄅㄨˋ','ㄓㄨㄢˇ','ㄐㄧㄥ'],'流連忘返':['ㄌㄧㄡˊ','ㄌㄧㄢˊ','ㄨㄤˋ','ㄈㄢˇ'],'招架不住':['ㄓㄠ','ㄐㄧㄚˋ','ㄅㄨˊ','ㄓㄨˋ'],
 '齒頰':['ㄔˇ','ㄐㄧㄚˊ'],'陰森森':['ㄧㄣ','ㄙㄣ','ㄙㄣ'],'苦苦哀求':['ㄎㄨˇ','ㄎㄨˇ','ㄞ','ㄑㄧㄡˊ'],'白茫茫':['ㄅㄞˊ','ㄇㄤˊ','ㄇㄤˊ'],
 '冷絲絲':['ㄌㄥˇ','ㄙ','ㄙ'],'黑漆漆':['ㄏㄟ','ㄑㄧ','ㄑㄧ'],'黏答答':['ㄋㄧㄢˊ','ㄉㄚ','ㄉㄚ'],'多采多姿':['ㄉㄨㄛ','ㄘㄞˇ','ㄉㄨㄛ','ㄗ'],
 '汗流浹背':['ㄏㄢˋ','ㄌㄧㄡˊ','ㄐㄧㄚˊ','ㄅㄟˋ'],'氣喘如牛':['ㄑㄧˋ','ㄔㄨㄢˇ','ㄖㄨˊ','ㄋㄧㄡˊ'],'兩腿發軟':['ㄌㄧㄤˇ','ㄊㄨㄟˇ','ㄈㄚ','ㄖㄨㄢˇ'],
 '匠心獨具':['ㄐㄧㄤˋ','ㄒㄧㄣ','ㄉㄨˊ','ㄐㄩˋ'],'神采飛揚':['ㄕㄣˊ','ㄘㄞˇ','ㄈㄟ','ㄧㄤˊ'],'絡繹不絕':['ㄌㄨㄛˋ','ㄧˋ','ㄅㄨˋ','ㄐㄩㄝˊ'],
})

# 人工核對 REVIEW 後覆寫（2026-12-19）：地/得輕聲、教/挑/種/答/背/量/炸/著/處/頭等脈絡讀音
WD.update({
 '教學':['ㄐㄧㄠˋ','ㄒㄩㄝˊ'],'教室':['ㄐㄧㄠˋ','ㄕˋ'],'教練':['ㄐㄧㄠˋ','ㄌㄧㄢˋ'],'教育':['ㄐㄧㄠˋ','ㄩˋ'],
 '挑選':['ㄊㄧㄠˇ','ㄒㄩㄢˇ'],'種著':['ㄓㄨㄥˋ','˙ㄓㄜ'],'種了':['ㄓㄨㄥˋ','˙ㄌㄜ'],'種花':['ㄓㄨㄥˋ','ㄏㄨㄚ'],'種樹':['ㄓㄨㄥˋ','ㄕㄨˋ'],
 '答應':['ㄉㄚˋ','ㄧㄥˋ'],'背著':['ㄅㄟ','˙ㄓㄜ'],'背包':['ㄅㄟ','ㄅㄠ'],'量地':['ㄌㄧㄤˊ','ㄉㄧˋ'],'丈量':['ㄓㄤˋ','ㄌㄧㄤˊ'],
 '一會兒':['ㄧˋ','ㄏㄨㄟˇ','˙ㄦ'],'都會坐':['ㄉㄡ','ㄏㄨㄟˋ','ㄗㄨㄛˋ'],'倒下':['ㄉㄠˇ','ㄒㄧㄚˋ'],'倒向':['ㄉㄠˇ','ㄒㄧㄤˋ'],
 '結出':['ㄐㄧㄝ','ㄔㄨ'],'擺著手工':['ㄅㄞˇ','˙ㄓㄜ','ㄕㄡˇ','ㄍㄨㄥ'],'掙扎著想':['ㄓㄥ','ㄓㄚˊ','˙ㄓㄜ','ㄒㄧㄤˇ'],
 '身處':['ㄕㄣ','ㄔㄨˇ'],'低下頭':['ㄉㄧ','ㄒㄧㄚˋ','ㄊㄡˊ'],'低頭':['ㄉㄧ','ㄊㄡˊ'],'炸薯條':['ㄓㄚˊ','ㄕㄨˇ','ㄊㄧㄠˊ'],
 '炸雞':['ㄓㄚˊ','ㄐㄧ'],'炸得':['ㄓㄚˊ','˙ㄉㄜ'],'一〇一':['ㄧˋ','ㄌㄧㄥˊ','ㄧ'],
 '感激地':['ㄍㄢˇ','ㄐㄧ','˙ㄉㄜ'],'執著地':['ㄓˊ','ㄓㄨㄛˊ','˙ㄉㄜ'],'悠閒地':['ㄧㄡ','ㄒㄧㄢˊ','˙ㄉㄜ'],'肯定地':['ㄎㄣˇ','ㄉㄧㄥˋ','˙ㄉㄜ'],
 '驕傲地':['ㄐㄧㄠ','ㄠˋ','˙ㄉㄜ'],'十足地':['ㄕˊ','ㄗㄨˊ','˙ㄉㄜ'],'危險地':['ㄨㄟˊ','ㄒㄧㄢˇ','˙ㄉㄜ'],'安詳地':['ㄢ','ㄒㄧㄤˊ','˙ㄉㄜ'],
 '激動地':['ㄐㄧ','ㄉㄨㄥˋ','˙ㄉㄜ'],'害羞地':['ㄏㄞˋ','ㄒㄧㄡ','˙ㄉㄜ'],'憂心地':['ㄧㄡ','ㄒㄧㄣ','˙ㄉㄜ'],'撒嬌地':['ㄙㄚ','ㄐㄧㄠ','˙ㄉㄜ'],
 '巧妙地':['ㄑㄧㄠˇ','ㄇㄧㄠˋ','˙ㄉㄜ'],'耐心地':['ㄋㄞˋ','ㄒㄧㄣ','˙ㄉㄜ'],'拚命地':['ㄆㄢˋ','ㄇㄧㄥˋ','˙ㄉㄜ'],'淺淺地':['ㄑㄧㄢˇ','ㄑㄧㄢˇ','˙ㄉㄜ'],
 '目不轉睛地':['ㄇㄨˋ','ㄅㄨˋ','ㄓㄨㄢˇ','ㄐㄧㄥ','˙ㄉㄜ'],'急促地':['ㄐㄧˊ','ㄘㄨˋ','˙ㄉㄜ'],'關心地':['ㄍㄨㄢ','ㄒㄧㄣ','˙ㄉㄜ'],'整齊地':['ㄓㄥˇ','ㄑㄧˊ','˙ㄉㄜ'],
 '開心地':['ㄎㄞ','ㄒㄧㄣ','˙ㄉㄜ'],'認真地':['ㄖㄣˋ','ㄓㄣ','˙ㄉㄜ'],'靜靜地':['ㄐㄧㄥˋ','ㄐㄧㄥˋ','˙ㄉㄜ'],'慢慢地':['ㄇㄢˋ','ㄇㄢˋ','˙ㄉㄜ'],
 '餓得':['ㄜˋ','˙ㄉㄜ'],'下得':['ㄒㄧㄚˋ','˙ㄉㄜ'],'跑得':['ㄆㄠˇ','˙ㄉㄜ'],'痛得':['ㄊㄨㄥˋ','˙ㄉㄜ'],'俐落得':['ㄌㄧˋ','ㄌㄨㄛˋ','˙ㄉㄜ'],
 '嚇得':['ㄒㄧㄚˋ','˙ㄉㄜ'],'吵得':['ㄔㄠˇ','˙ㄉㄜ'],'美得':['ㄇㄟˇ','˙ㄉㄜ'],'羞得':['ㄒㄧㄡ','˙ㄉㄜ'],'疊得':['ㄉㄧㄝˊ','˙ㄉㄜ'],
 '煉得':['ㄌㄧㄢˋ','˙ㄉㄜ'],'做得':['ㄗㄨㄛˋ','˙ㄉㄜ'],'喘得':['ㄔㄨㄢˇ','˙ㄉㄜ'],'燒得':['ㄕㄠ','˙ㄉㄜ'],'震得':['ㄓㄣˋ','˙ㄉㄜ'],
 '淋得':['ㄌㄧㄣˊ','˙ㄉㄜ'],'變得':['ㄅㄧㄢˋ','˙ㄉㄜ'],'擦得':['ㄘㄚ','˙ㄉㄜ'],'惹得':['ㄖㄜˇ','˙ㄉㄜ'],'漲得':['ㄓㄤˇ','˙ㄉㄜ'],
 '看得':['ㄎㄢˋ','˙ㄉㄜ'],'笑得':['ㄒㄧㄠˋ','˙ㄉㄜ'],'走得':['ㄗㄡˇ','˙ㄉㄜ'],'激動得':['ㄐㄧ','ㄉㄨㄥˋ','˙ㄉㄜ'],'軟得':['ㄖㄨㄢˇ','˙ㄉㄜ'],
 '捨不得':['ㄕㄜˇ','ㄅㄨˋ','˙ㄉㄜ'],'認得':['ㄖㄣˋ','˙ㄉㄜ'],'記得':['ㄐㄧˋ','˙ㄉㄜ'],'覺得':['ㄐㄩㄝˊ','˙ㄉㄜ'],'值得':['ㄓˊ','˙ㄉㄜ'],'曉得':['ㄒㄧㄠˇ','˙ㄉㄜ'],
})
# REVIEW 人工核對後確認預設讀音正確的字（逐脈絡檢查，見報告）

WDMAX=max(len(w) for w in WD)
ZYT=D['ZYT']
CHAR_DEFAULT={'著':'˙ㄓㄜ','給':'ㄍㄟˇ','嗎':'˙ㄇㄚ','啊':'˙ㄚ','呀':'˙ㄧㄚ','漂':'ㄆㄧㄠˋ','還':'ㄏㄞˊ','和':'ㄏㄜˊ','樂':'ㄌㄜˋ','覺':'ㄐㄩㄝˊ','長':'ㄔㄤˊ','種':'ㄓㄨㄥˇ','得':'ㄉㄜˊ','為':'ㄨㄟˋ','空':'ㄎㄨㄥ','看':'ㄎㄢˋ','地':'ㄉㄧˋ','的':'˙ㄉㄜ','了':'˙ㄌㄜ','麼':'˙ㄇㄜ','呢':'˙ㄋㄜ','什':'ㄕㄣˊ','沒':'ㄇㄟˊ','都':'ㄉㄡ','吐':'ㄊㄨˇ','把':'ㄅㄚˇ','分':'ㄈㄣ','當':'ㄉㄤ','圈':'ㄑㄩㄢ','肚':'ㄉㄨˋ','子':'ㄗˇ','頭':'ㄊㄡˊ','吧':'˙ㄅㄚ','喔':'˙ㄛ','哦':'˙ㄛ','們':'˙ㄇㄣ','兒':'ㄦˊ','上':'ㄕㄤˋ','下':'ㄒㄧㄚˋ','裡':'ㄌㄧˇ','面':'ㄇㄧㄢˋ','邊':'ㄅㄧㄢ','行':'ㄒㄧㄥˊ','重':'ㄓㄨㄥˋ','一':'ㄧ','不':'ㄅㄨˋ','乾':'ㄍㄢ','血':'ㄒㄧㄝˇ','泊':'ㄅㄛˊ','扎':'ㄓㄚˊ','喪':'ㄙㄤˋ','撒':'ㄙㄚ','折':'ㄓㄜˊ','寧':'ㄋㄧㄥˊ','父':'ㄈㄨˋ','識':'ㄕˋ','甚':'ㄕㄣˋ','炸':'ㄓㄚˋ','徵':'ㄓㄥ','谷':'ㄍㄨˇ','雅':'ㄧㄚˇ','養':'ㄧㄤˇ','絡':'ㄌㄨㄛˋ','衰':'ㄕㄨㄞ','湛':'ㄓㄢˋ','扛':'ㄎㄤˊ','挨':'ㄞ','蹭':'ㄘㄥˋ','喵':'ㄇㄧㄠ','𪹚':'ㄅㄤˋ','欒':'ㄌㄨㄢˊ','乘':'ㄔㄥˊ','散':'ㄙㄢˋ','衝':'ㄔㄨㄥ','哄':'ㄏㄨㄥ','強':'ㄑㄧㄤˊ','橫':'ㄏㄥˊ','傍':'ㄅㄤ','禁':'ㄐㄧㄣ','嚇':'ㄒㄧㄚˋ','曲':'ㄑㄩˇ','挑':'ㄊㄧㄠˇ','縫':'ㄈㄥˊ','與':'ㄩˇ','彷':'ㄈㄤˇ','骨':'ㄍㄨˇ','處':'ㄔㄨˋ','應':'ㄧㄥ','答':'ㄉㄚˊ','教':'ㄐㄧㄠ','數':'ㄕㄨˋ','量':'ㄌㄧㄤˋ','載':'ㄗㄞˋ','藏':'ㄘㄤˊ','露':'ㄌㄨˋ','薄':'ㄅㄛˊ','盛':'ㄕㄥˋ','鮮':'ㄒㄧㄢ','調':'ㄊㄧㄠˊ','彈':'ㄊㄢˊ','轉':'ㄓㄨㄢˇ','傳':'ㄔㄨㄢˊ','便':'ㄅㄧㄢˋ','假':'ㄐㄧㄚˇ','薄':'ㄅㄛˊ','背':'ㄅㄟˋ','著':'˙ㄓㄜ'}
CHAR_DEFAULT.update({'倒':'ㄉㄠˇ','〇':'ㄌㄧㄥˊ'})
SUFFIX_NO=set('君孔孟老莊男女電原分種瓜棋太王公天母父弟才赤夫')
SAFE=set('日上車泡爸那個們裡有哪句巴紅請太雨過冒色媽中風跑奇可謝亮吃奶校作汗寶西幾告葉朵家要頭子地大好說字暖落兒聽會放間從勞')
SAFE.update(set('讀阿比正遠文身歪號解論同服合語查夫結台鋼角衣粥湯午淺齊平觀喝度參濕法夏息蓋更戲親思員於化滑娘婆無其尺陶鋪膀螞華繁六包洗麗百難差妻龜少咕掃曾區足將勝南弄女屏倒騎炮哈些任蛇鑽蝦泥魄扇鉛嚼旋漲價期食若適委興王單否陸創晃洞瓦繫姐'))
isHan=lambda c:'一'<=c<='鿿' or c in '𪹚〇'
REVIEW=[]
def tone(z):
    if not z: return 0
    if z.startswith('˙'): return 0
    if z.endswith('ˊ'): return 2
    if z.endswith('ˇ'): return 3
    if z.endswith('ˋ'): return 4
    return 1
def annotate(text,where,force=None):
    # force: dict index->zhuyin (for lesson char reading in its sentence/word)
    chars,forced=[],[]
    forced={}
    i=0
    while i<len(text):
        ch=text[i]
        if i+1<len(text) and text[i+1]=='{':
            j=text.index('}',i);forced[len(chars)]=text[i+2:j];chars.append(ch);i=j+1
        else:
            chars.append(ch);i+=1
    if force: forced.update(force)
    n=len(chars);out=[None]*n;how=['']*n;i=0
    while i<n:
        hit=0
        for k in range(min(WDMAX,n-i),1,-1):
            w=''.join(chars[i:i+k])
            if w in WD and len(WD[w])==k:
                for j,z in enumerate(WD[w]): out[i+j],how[i+j]=z,'word'
                hit=k;break
        if hit: i+=hit;continue
        ch=chars[i]
        if ch in ZYT or ch in CHAR_DEFAULT:
            z=CHAR_DEFAULT.get(ch,ZYT[ch][0] if ch in ZYT else None)
            if ch=='子' and i>0 and isHan(chars[i-1]) and not(i+1<n and isHan(chars[i+1])) and chars[i-1] not in SUFFIX_NO: z='˙ㄗ'
            if ch=='頭' and i>0 and chars[i-1] in '石木磚饅': z='˙ㄊㄡ'
            out[i],how[i]=z,'default'
        i+=1
    for k,z in forced.items(): out[k],how[k]=z,'manual'
    # 一/不變調 (only when not manual; ordinal 第一/一月 etc handled by WD/manual)
    plain=''.join(chars)
    for k,ch in enumerate(chars):
        if how[k]=='manual': continue
        # next han
        nxt=None
        for j in range(k+1,n):
            if isHan(chars[j]): nxt=j;break
            if chars[j] in '，。！？；：、': break
        if nxt is None: continue
        if ch=='一' and plain[max(0,k-1):k+2] not in ('第一','一月','一號','一樓','一班','一組') and not (k>0 and chars[k-1] in '第〇'):
            t=tone(out[nxt])
            if t==4: out[k]='ㄧˊ'
            elif t in (1,2,3): out[k]='ㄧˋ'
            # light tone next: keep ㄧ (一個 handled by WD)
        if ch=='不':
            t=tone(out[nxt])
            out[k]='ㄅㄨˊ' if t==4 else 'ㄅㄨˋ'
    for k,ch in enumerate(chars):
        if isHan(ch) and out[k] is None:
            raise SystemExit(f'沒有注音：{ch}（{where}：{plain}）')
        if isHan(ch) and how[k]=='default' and len(ZYT.get(ch,[]))>1 and ch not in CHAR_DEFAULT and ch not in SAFE:
            REVIEW.append((where,plain,ch,out[k],ZYT[ch]))
    return [{'c':ch,'z':out[k]} for k,ch in enumerate(chars)]
plain=lambda s:re.sub(r'\{[^}]*\}','',s)

# ---- 筆順下載/組裝 ----
HW_CACHE=pathlib.Path(os.environ.get("HW_CACHE", ROOT/"tools/hanzi-writer-cache"))
def hw_raw(ch):
    p=HW_CACHE/f"{ch}.json"
    if p.exists(): return json.load(open(p,encoding="utf-8"))
    url="https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/"+urllib.parse.quote(ch)+".json"
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req,timeout=30) as r: data=json.load(r)
    HW_CACHE.mkdir(parents=True,exist_ok=True)
    json.dump(data,open(p,"w",encoding="utf-8"),ensure_ascii=False)
    return data
def hanzi_writer(ch):
    # 搧/蓆 在 hanzi-writer-data@2.0.1 無檔，部件組裝（來源筆順皆為 CDN 原檔）
    if ch=="搧":
        a,b=hw_raw("換"),hw_raw("煽")
        return {"strokes":a["strokes"][:3]+b["strokes"][4:],"medians":a["medians"][:3]+b["medians"][4:]}
    if ch=="蓆":
        a,b=hw_raw("蓮"),hw_raw("席")
        return {"strokes":a["strokes"][:3]+b["strokes"],"medians":a["medians"][:3]+b["medians"]}
    d=hw_raw(ch)
    return {"strokes":d["strokes"],"medians":d["medians"]}

CN=["","一","二","三","四","五","六","七","八","九","十","十一","十二"]
def main():
    src=json.load(open(ROOT/"data/expansion/nani-g4-content-src.json",encoding="utf-8"))
    index=json.load(open(ROOT/"public/content/index.json",encoding="utf-8"))
    books=load_shared_json("data/expansion/books.json",str(ROOT))
    errors=[];stroke_diffs=[]
    # unlearned 語意照 g1：已學=先前課生字（另含 index 既有年級已學字）；
    # 例句中未學且非本課生字者列 unlearned。
    learned=set()
    for g in index["grades"]:
        if g["grade"]==4: continue
        for t in g.get("terms") or []:
            for e in t.get("lessons") or []:
                if e.get("ready"): learned|=set(e.get("chars") or "")
    index_terms={"上":[],"下":[]};source_lessons=[]
    total_quiz=0
    for L in src["lessons"]:
        lid=L["id"];term="上" if L["semester"]=="a" else "下"
        school_year="115" if L["semester"]=="a" else "114"
        chars_order=[c["char"] for c in L["chars"]]
        if [c for g in L["groups"] for c in g]!=chars_order:
            errors.append(f"{lid} groups 與生字順序不符")
        reading={c["char"]:c["zhuyin"] for c in L["chars"]}
        chars_out=[]
        for c in L["chars"]:
            ch=c["char"]
            if len(c["words"])!=2: errors.append(f"{lid} {ch} 詞語不是2個")
            words=[]
            for w in c["words"]:
                if ch not in w: errors.append(f"{lid} {ch} 詞語「{w}」沒有這個字")
                # 詞語中本字首現位置強制本課讀音（婆婆第二字等輕聲不強制）
                words.append({"w":w,"ruby":annotate(w,f"{lid} {ch} 詞語",force={w.index(ch):c["zhuyin"]})})
            text=c["sentence"].rstrip("。！？")
            if ch not in text: errors.append(f"{lid} {ch} 例句沒有這個字：{text}")
            # 例句不強制本課讀音：脈絡讀音為準（如炸薯條ㄓㄚˊ，本課主讀ㄓㄚˋ）
            sent={"text":text,"ruby":annotate(text,f"{lid} {ch} 例句"),"pic":c["pic"],"art":c["art"],
                  "unlearned":sorted({x for x in text if isHan(x) and x not in learned and x not in chars_order})}
            hw=hanzi_writer(ch)
            check=len(hw["strokes"])==len(hw["medians"])==c["strokeCount"]
            if not check: stroke_diffs.append((lid,ch,c["radical"],c["strokeCount"],len(hw["strokes"])))
            chars_out.append({
                "char":ch,"kind":"write","zhuyin":c["zhuyin"],"radical":c["radical"],
                "strokeCount":c["strokeCount"],
                "mainWord":[words[0]["w"],".".join(r["z"] or "" for r in words[0]["ruby"])],
                "moreWords":[[words[1]["w"],".".join(r["z"] or "" for r in words[1]["ruby"])]],
                "textbookWords":c["textbookWords"],"otherReadings":c["otherReadings"],"gloss":[],
                "hanziWriter":hw,"strokeCheck":check,
                "strokeNote":None if check else f"筆順 {len(hw['strokes'])} 筆，字典 {c['strokeCount']} 畫",
                "words":words,"sentences":[sent],"say":f"{ch}，{words[0]['w']}的{ch}"})
        quizzes=[];cum=[]
        for q in L["quizzes"]:
            cum+=q["afterChars"]
            if len(q["items"])<5: errors.append(f"{lid} 測驗組題數 {len(q['items'])} < 5")
            items=[]
            for it in q["items"]:
                total_quiz+=1
                s=it["sentence"]
                if s[it["blank"]]!=it["answer"]: errors.append(f"{lid} 測驗 blank 不符：{s}")
                if len(it["options"])!=4 or len(set(it["options"]))!=4 or it["answer"] not in it["options"]:
                    errors.append(f"{lid} 測驗選項錯誤：{s} {it['options']}")
                bad=[o for o in it["options"] if o not in cum]
                if bad: errors.append(f"{lid} 測驗選項用到還沒學的字：{s} {bad}")
                # 聽寫模板題（單字提及）強制本課讀音；其餘脈絡讀音為準
                force={it["blank"]:reading[it["answer"]]} if it.get("sourceType")=="char_dictation" and it["answer"] in reading else None
                items.append({"sentence":s,"blank":it["blank"],"answer":it["answer"],
                              "options":it["options"],"pic":it["pic"],"art":it["art"],
                              "ruby":annotate(s,f"{lid} 測驗",force=force)})
            quizzes.append({"afterChars":q["afterChars"],"items":items})
        if len(L["story"]["pages"])!=5: errors.append(f"{lid} 故事不是5頁")
        story={"title":L["story"]["title"],
               "pages":[{"text":p,"ruby":annotate(p,f"{lid} 故事")} for p in L["story"]["pages"]]}
        out={"id":lid,"version":"南一","grade":4,"term":term,"lesson":L["lessonNo"],
             "title":L["title"],"theme":L["theme"],"groups":L["groups"],
             "chars":chars_out,"quizzes":quizzes,"story":story}
        json.dump(out,open(ROOT/f"public/content/{lid}.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
        index_terms[term].append({"id":lid,"term":term,"lesson":L["lessonNo"],"title":L["title"],
            "chars":"".join(chars_order),"ready":True,"theme":L["theme"],"icon":L["icon"],
            "file":f"content/{lid}.json","publisher":"nani"})
        text_name_id=f"010204{school_year}0{1 if L['semester']=='a' else 2}{L['lessonNo']:02d}"
        source_lessons.append({"id":lid,"semester":L["semester"],"schoolYear":school_year,
            "lessonNo":L["lessonNo"],"lesson":f"第{CN[L['lessonNo']]}課：{L['title']}",
            "textNameId":text_name_id,
            "sourceUrl":f"https://pedia.cloud.edu.tw/Bookmark/TCollection?TextNameId={text_name_id}",
            "write":chars_order,"recognize":[],"words":L["words"]})
        learned|=set(chars_order)
        print(lid,L["title"],len(chars_order),"字",len(L["words"]),"語詞",sum(len(q["items"]) for q in quizzes),"題")
    # index：只更新 grade4（open、24課/350字、上下各12課），其他年級/versions 不動
    for g in index["grades"]:
        if g["grade"]==4:
            g["open"]=True;g["lessonCount"]=24;g["charCount"]=350
            g["terms"]=[{"term":"上","lessons":index_terms["上"]},{"term":"下","lessons":index_terms["下"]}]
    for _t,_s in (("上","a"),("下","b")): update_content_index_volume("nani-g4-"+_s,index_terms[_t],str(ROOT))
    # books：只更新 nani-g4-a/b
    book_src={
     "nani-g4-a":("115","上",177,"國審字第111006號","1131400492",[]),
     "nani-g4-b":("114","下",173,"國審字第111019號","1131401841",
        ["115 學年度下學期官方清單查證時尚未上架，取最新可查證之 114 學年度，不混版"])}
    for b in books["books"]:
        if b["bookId"] in book_src:
            year,term_cn,char_count,license_no,rev_no,gaps=book_src[b["bookId"]]
            sem=b["semester"];ids=[l["id"] for l in source_lessons if l["semester"]==sem]
            first=[l for l in source_lessons if l["semester"]==sem][0]
            b.update({"status":"live","lessonCount":12,"charCount":char_count,"expectedLessonIds":ids,
              "source":{"status":"verified","schoolYear":year,
                "edition":f"教育部審定本（南一國小國語四年級{term_cn}學期）；刷次未查",
                "url":first["sourceUrl"],
                "bibliography":("教育部教育百科「生字詞彙表」逐課清單（每課 URL 見 data/expansion/nani-g4-source.json）；"
                  f"國家教育研究院審定本清冊輔助確認審定狀態（執照{license_no}、修訂文號{rev_no}）；"
                  "交叉核對 leyleyaiink/kids-chinese commit 6170761f5436e32456e661fe51ab212b3a8f01a2"
                  "（注音來源，教育百科無注音欄；看板 #236 逐課解析課名/字序/書寫分類/官方語詞）"),
                "capturedAt":"2026-12-19","gaps":["刷次未查證"]+gaps}})
    for _v in ("nani-g4-a","nani-g4-b"): save_volume_patch("data/expansion/books.json",_v,{"books":[b for b in books["books"] if b["bookId"]==_v]},str(ROOT))
    # source
    source={"meta":{"publisher":"南一","grade":4,"capturedAt":"2026-12-19",
      "source":"教育部教育百科「生字詞彙表」（教育雲線上字典）逐課查證",
      "note":("四上 115 學年度第七冊 12 課（177 書寫字/122 官方語詞）；四下 114 學年度第八冊 12 課"
        "（173 書寫字/134 官方語詞；115 學年度下學期未上架，查證時以最新可查證版為準，不混版）；認讀 0。"
        "只取課次、課名、生字分類（書寫/認讀）、語詞事實；課文、例句、圖、音不複製，"
        "例句/測驗/故事原創（看板子卡 #249/#261/#274）。部首/總筆畫照教育部《國語辭典簡編本》（看板 #267）。"
        "刷次未查，見 books.json gaps。"),
      "totals":{"lessons":24,"write":350,"recognize":0,"occurrences":350,"uniqueChars":350},
      "crossCheck":{"repo":"https://github.com/leyleyaiink/kids-chinese",
        "commit":"6170761f5436e32456e661fe51ab212b3a8f01a2","checkedAt":"2026-12-19",
        "result":("看板 #236 逐課解析：教育百科課名/生字順序/書寫分類/官方語詞，注音取 kids-chinese"
          "（教育百科無注音欄）；四上 115 學年度、四下 114 學年度，不混版。")}},
     "lessons":source_lessons}
    json.dump(source,open(ROOT/"data/expansion/nani-g4-source.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
    print(f"測驗總題數 {total_quiz}；REVIEW {len(REVIEW)}")
    for r in REVIEW[:50]: print("REVIEW",r)
    print(f"strokeCount 與筆順筆數不一致 {len(stroke_diffs)} 字：")
    for lid,ch,rad,sc,n in stroke_diffs: print(f"  {lid} {ch} 部首{rad} 簡編{sc}畫 筆順{n}筆")
    if REVIEW: errors.append(f"REVIEW 未核對 {len(REVIEW)} 項")
    if errors:
        for e in errors: print("錯誤",e,file=sys.stderr)
        sys.exit(1)
    print("build_nani_g4 完成")
if __name__=="__main__":
    main()
