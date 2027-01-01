"""看板卡 1547：康軒二下課檔產生器。
用法（repo 根目錄）：python3 -I tools/build_kangxuan_g2.py
輸入：data/expansion/kangxuan-g2-source.json（教育部教育百科查證的課次/生字分類）、
tools/content_src_kangxuan_g2.py（原創詞語/例句/測驗/故事）、data/zhuyin-dict.json（注音標注）、
既有課檔字形事實（注音/部首/筆畫數；筆順由 stroke_source 取課檔現有的，新字見 data/stroke-kangxuan-g2-*.json）。
輸出：public/content/kangxuan-g2-b-*.json，並把康軒二下課併入 public/content/index.json
（保留其他版本既有課；二年級 terms 正規化為上/下兩組、組內含多版，比照其他年級）。
不抄課文：只取課次、課名、生字分類事實，例句/測驗/故事原創。
"""
import json, re, sys, os, glob, importlib.util

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kc = sys.argv[1] if len(sys.argv)>1 else ''
sys.path.insert(0, os.path.join(root, 'tools')); import stroke_source
STROKES = stroke_source.load(root)
spec = importlib.util.spec_from_file_location('content_src_kangxuan_g2', os.path.join(root, 'tools/content_src_kangxuan_g2.py'))
C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
source = json.load(open(os.path.join(root, 'data/expansion/kangxuan-g2-source.json'), encoding='utf-8'))
D = json.load(open(os.path.join(root, 'data/zhuyin-dict.json'), encoding='utf-8'))
WD = {w: z.split('.') for w, z in D['WD'].items()}
WD.update({'朋友': ['ㄆㄥˊ', 'ㄧㄡˇ'], '一定': ['ㄧ', 'ㄉㄧㄥˋ'], '劃破': ['ㄏㄨㄚˊ', 'ㄆㄛˋ'], '興奮': ['ㄒㄧㄥ', 'ㄈㄣˋ'], '差一點': ['ㄔㄚ', 'ㄧ', 'ㄉㄧㄢˇ'], '燕子': ['ㄧㄢˋ', '˙ㄗ'], '燕窩': ['ㄧㄢˋ', 'ㄨㄛ'], '長城': ['ㄔㄤˊ', 'ㄔㄥˊ'], '很長': ['ㄏㄣˇ', 'ㄔㄤˊ'], '長長': ['ㄔㄤˊ', 'ㄔㄤˊ'], '牛奶和麵包': ['ㄋㄧㄡˊ', 'ㄋㄞˇ', 'ㄏㄜˊ', 'ㄇㄧㄢˋ', 'ㄅㄠ'], '為什麼': ['ㄨㄟˋ', 'ㄕㄣˊ', '˙ㄇㄜ'], '什麼': ['ㄕㄣˊ', '˙ㄇㄜ'],
           '怎麼': ['ㄗㄣˇ', '˙ㄇㄜ'], '音樂': ['ㄧㄣ', 'ㄩㄝˋ'], '音樂會': ['ㄧㄣ', 'ㄩㄝˋ', 'ㄏㄨㄟˋ'],
           '快樂': ['ㄎㄨㄞˋ', 'ㄌㄜˋ'], '歡樂': ['ㄏㄨㄢ', 'ㄌㄜˋ'], '漂亮': ['ㄆㄧㄠˋ', 'ㄌㄧㄤˋ'],
           '睡覺': ['ㄕㄨㄟˋ', 'ㄐㄧㄠˋ'], '覺得': ['ㄐㄩㄝˊ', '˙ㄉㄜ'], '長大': ['ㄓㄤˇ', 'ㄉㄚˋ'],
           '種田': ['ㄓㄨㄥˋ', 'ㄊㄧㄢˊ'], '種子': ['ㄓㄨㄥˇ', 'ㄗˇ'], '分享': ['ㄈㄣ', 'ㄒㄧㄤˇ'],
           '天空': ['ㄊㄧㄢ', 'ㄎㄨㄥ'], '空中': ['ㄎㄨㄥ', 'ㄓㄨㄥ'], '看著': ['ㄎㄢˋ', '˙ㄓㄜ'],
           '還是': ['ㄏㄞˊ', 'ㄕˋ'], '還有': ['ㄏㄞˊ', 'ㄧㄡˇ'], '還給': ['ㄏㄨㄢˊ', 'ㄍㄟˇ'],
           '給你': ['ㄍㄟˇ', 'ㄋㄧˇ'], '給我': ['ㄍㄟˇ', 'ㄨㄛˇ'], '卡片': ['ㄎㄚˇ', 'ㄆㄧㄢˋ'],
           '悄悄話': ['ㄑㄧㄠ', 'ㄑㄧㄠ', 'ㄏㄨㄚˋ'], '好像': ['ㄏㄠˇ', 'ㄒㄧㄤˋ'], '大家': ['ㄉㄚˋ', 'ㄐㄧㄚ'],
           '一起': ['ㄧ', 'ㄑㄧˇ'], '加油': ['ㄐㄧㄚ', 'ㄧㄡˊ'], '向前': ['ㄒㄧㄤˋ', 'ㄑㄧㄢˊ'],
           '張開': ['ㄓㄤ', 'ㄎㄞ'], '地上': ['ㄉㄧˋ', 'ㄕㄤˋ'], '笑臉': ['ㄒㄧㄠˋ', 'ㄌㄧㄢˇ'],
           '太陽': ['ㄊㄞˋ', 'ㄧㄤˊ'], '冬天': ['ㄉㄨㄥ', 'ㄊㄧㄢ'], '土地': ['ㄊㄨˇ', 'ㄉㄧˋ'],
           '顏色': ['ㄧㄢˊ', 'ㄙㄜˋ'], '綠色': ['ㄌㄩˋ', 'ㄙㄜˋ'], '藍色': ['ㄌㄢˊ', 'ㄙㄜˋ'],
           '彩色': ['ㄘㄞˇ', 'ㄙㄜˋ'], '彩虹': ['ㄘㄞˇ', 'ㄏㄨㄥˊ'], '媽媽': ['ㄇㄚ', '˙ㄇㄚ'],
           '爸爸': ['ㄅㄚˋ', '˙ㄅㄚ'], '奶奶': ['ㄋㄞˇ', '˙ㄋㄞ'], '謝謝': ['ㄒㄧㄝˋ', '˙ㄒㄧㄝ'],
           '知道': ['ㄓ', 'ㄉㄠˋ'], '喜歡': ['ㄒㄧˇ', 'ㄏㄨㄢ'], '沒有': ['ㄇㄟˊ', 'ㄧㄡˇ'],
           '這裡': ['ㄓㄜˋ', 'ㄌㄧˇ'], '我們': ['ㄨㄛˇ', '˙ㄇㄣ'], '你們': ['ㄋㄧˇ', '˙ㄇㄣ'],
           '他們': ['ㄊㄚ', '˙ㄇㄣ'], '她們': ['ㄊㄚ', '˙ㄇㄣ'], '自己': ['ㄗˋ', 'ㄐㄧˇ'],
           '東西': ['ㄉㄨㄥ', '˙ㄒㄧ'], '肚子': ['ㄉㄨˋ', '˙ㄗ'], '尾巴': ['ㄨㄟˇ', 'ㄅㄚ'],
           '石頭': ['ㄕˊ', '˙ㄊㄡ'], '木頭': ['ㄇㄨˋ', '˙ㄊㄡ'], '裡面': ['ㄌㄧˇ', 'ㄇㄧㄢˋ'],
           '外面': ['ㄨㄞˋ', 'ㄇㄧㄢˋ'], '上面': ['ㄕㄤˋ', 'ㄇㄧㄢˋ'], '下面': ['ㄒㄧㄚˋ', 'ㄇㄧㄢˋ'],
           '早上': ['ㄗㄠˇ', 'ㄕㄤˋ'], '晚上': ['ㄨㄢˇ', 'ㄕㄤˋ'], '學校': ['ㄒㄩㄝˊ', 'ㄒㄧㄠˋ'],
           '老師': ['ㄌㄠˇ', 'ㄕ'], '學生': ['ㄒㄩㄝˊ', 'ㄕㄥ'], '祝福': ['ㄓㄨˋ', 'ㄈㄨˊ'],
           '幸福': ['ㄒㄧㄥˋ', 'ㄈㄨˊ'], '蛋糕': ['ㄉㄢˋ', 'ㄍㄠ'], '青蛙': ['ㄑㄧㄥ', 'ㄨㄚ'],
           '松鼠': ['ㄙㄨㄥ', 'ㄕㄨˇ'], '鴨子': ['ㄧㄚ', '˙ㄗ'], '蜻蜓': ['ㄑㄧㄥ', 'ㄊㄧㄥˊ'],
           '恐龍': ['ㄎㄨㄥˇ', 'ㄌㄨㄥˊ'], '海豚': ['ㄏㄞˇ', 'ㄊㄨㄣˊ'], '氣球': ['ㄑㄧˋ', 'ㄑㄧㄡˊ'],
           '星球': ['ㄒㄧㄥ', 'ㄑㄧㄡˊ'], '星星': ['ㄒㄧㄥ', 'ㄒㄧㄥ'], '河流': ['ㄏㄜˊ', 'ㄌㄧㄡˊ'],
           '金魚': ['ㄐㄧㄣ', 'ㄩˊ'], '魚缸': ['ㄩˊ', 'ㄍㄤ'], '春天': ['ㄔㄨㄣ', 'ㄊㄧㄢ'],
           '秋天': ['ㄑㄧㄡ', 'ㄊㄧㄢ'], '房子': ['ㄈㄤˊ', '˙ㄗ'], '車子': ['ㄔㄜ', '˙ㄗ'],
           '果子': ['ㄍㄨㄛˇ', '˙ㄗ'], '寶貝': ['ㄅㄠˇ', 'ㄅㄟˋ'], '校園': ['ㄒㄧㄠˋ', 'ㄩㄢˊ'],
           '工作': ['ㄍㄨㄥ', 'ㄗㄨㄛˋ'], '當成': ['ㄉㄤ', 'ㄔㄥˊ'], '世界': ['ㄕˋ', 'ㄐㄧㄝˋ'],
           '池塘': ['ㄔˊ', 'ㄊㄤˊ'], '波紋': ['ㄅㄛ', 'ㄨㄣˊ'], '告訴': ['ㄍㄠˋ', 'ㄙㄨˋ'],
           '奇怪': ['ㄑㄧˊ', 'ㄍㄨㄞˋ'], '辛苦': ['ㄒㄧㄣ', 'ㄎㄨˇ'], '收成': ['ㄕㄡ', 'ㄔㄥˊ'],
           '一半': ['ㄧˊ', 'ㄅㄢˋ'], '不止': ['ㄅㄨˋ', 'ㄓˇ'], '可以': ['ㄎㄜˇ', 'ㄧˇ'],
           '可是': ['ㄎㄜˇ', 'ㄕˋ'], '只是': ['ㄓˇ', 'ㄕˋ'], '突然': ['ㄊㄨˊ', 'ㄖㄢˊ'],
           '開始': ['ㄎㄞ', 'ㄕˇ'], '輕輕': ['ㄑㄧㄥ', 'ㄑㄧㄥ'], '常常': ['ㄔㄤˊ', 'ㄔㄤˊ'],
           '發現': ['ㄈㄚ', 'ㄒㄧㄢˋ'], '但是': ['ㄉㄢˋ', 'ㄕˋ'], '鄰居': ['ㄌㄧㄣˊ', 'ㄐㄩ'],
           '小孩': ['ㄒㄧㄠˇ', 'ㄏㄞˊ'], '畫畫': ['ㄏㄨㄚˋ', 'ㄏㄨㄚˋ'], '感謝': ['ㄍㄢˇ', 'ㄒㄧㄝˋ'],
           '布置': ['ㄅㄨˋ', 'ㄓˋ'], '會場': ['ㄏㄨㄟˋ', 'ㄔㄤˇ'], '山坡': ['ㄕㄢ', 'ㄆㄛ'],
           '入口': ['ㄖㄡˋ', 'ㄎㄡˇ'], '冒險': ['ㄇㄠˋ', 'ㄒㄧㄢˇ'], '神奇': ['ㄕㄣˊ', 'ㄑㄧˊ'],
           '歡樂': ['ㄏㄨㄢ', 'ㄌㄜˋ'], '打開': ['ㄉㄚˇ', 'ㄎㄞ'], '下次': ['ㄒㄧㄚˋ', 'ㄘˋ'],
           '青草': ['ㄑㄧㄥ', 'ㄘㄠˇ'], '大哭': ['ㄉㄚˋ', 'ㄎㄨ'], '開心': ['ㄎㄞ', 'ㄒㄧㄣ'],
           '過後': ['ㄍㄨㄛˋ', 'ㄏㄡˋ'], '地方': ['ㄉㄧˋ', 'ㄈㄤ'], '敬上': ['ㄐㄧㄥˋ', 'ㄕㄤˋ'],
           '一樣': ['ㄧ', 'ㄧㄤˋ'], '一邊': ['ㄧˋ', 'ㄅㄧㄢ'], '許多': ['ㄒㄩˇ', 'ㄉㄨㄛ'],
           '不見': ['ㄅㄨˊ', 'ㄐㄧㄢˋ'], '不能': ['ㄅㄨˋ', 'ㄋㄥˊ'], '好吃': ['ㄏㄠˇ', 'ㄔ'],
           '好玩': ['ㄏㄠˇ', 'ㄨㄢˊ'], '好多': ['ㄏㄠˇ', 'ㄉㄨㄛ'], '好不好': ['ㄏㄠˇ', 'ㄅㄨˋ', 'ㄏㄠˇ'],
           '一下子': ['ㄧˊ', 'ㄒㄧㄚˋ', '˙ㄗ'], '外星人': ['ㄨㄞˋ', 'ㄒㄧㄥ', 'ㄖㄣˊ'],
           '哪個': ['ㄋㄚˇ', '˙ㄍㄜ'], '這個': ['ㄓㄜˋ', '˙ㄍㄜ'], '一個': ['ㄧ', '˙ㄍㄜ'],
           '兩個': ['ㄌㄧㄤˇ', '˙ㄍㄜ'], '第一': ['ㄉㄧˋ', 'ㄧ'], '招手': ['ㄓㄠ', 'ㄕㄡˇ'],
           '泡泡': ['ㄆㄠˋ', 'ㄆㄠˋ'], '吹泡泡': ['ㄔㄨㄟ', 'ㄆㄠˋ', 'ㄆㄠˋ']})
WDMAX = max(len(w) for w in WD)
ZYT = D['ZYT']
# 單字預設讀音覆寫（一年級脈絡）：著輕聲、給ㄍㄟˇ、嗎/啊/呀輕聲、漂漂亮ㄆㄧㄠˋ
CHAR_DEFAULT = {'著': '˙ㄓㄜ', '給': 'ㄍㄟˇ', '嗎': '˙ㄇㄚ', '啊': '˙ㄚ', '呀': '˙ㄧㄚ',
                '漂': 'ㄆㄧㄠˋ', '還': 'ㄏㄞˊ', '和': 'ㄏㄜˊ', '樂': 'ㄌㄜˋ', '覺': 'ㄐㄧㄠˋ',
                '長': 'ㄓㄤˇ', '種': 'ㄓㄨㄥˇ', '得': '˙ㄉㄜ', '為': 'ㄨㄟˋ', '空': 'ㄎㄨㄥ',
                '看': 'ㄎㄢˋ', '地': 'ㄉㄧˋ', '的': '˙ㄉㄜ', '了': '˙ㄌㄜ', '麼': '˙ㄇㄜ',
                '呢': '˙ㄋㄜ', '什': 'ㄕㄣˊ', '沒': 'ㄇㄟˊ', '都': 'ㄉㄡ', '吐': 'ㄊㄨˇ',
                '把': 'ㄅㄚˇ', '分': 'ㄈㄣ', '當': 'ㄉㄤ', '圈': 'ㄑㄩㄢ', '肚': 'ㄉㄨˋ',
                '啊': '˙ㄚ', '子': 'ㄗˇ', '頭': 'ㄊㄡˊ'}
SUFFIX_NO = set('君孔孟老莊男女電原分種瓜棋太王公天母父弟才赤夫')
# 預設讀音在本教材脈絡都對的字，不列入人工核對（同 build_lessons.py SAFE 作法）
SAFE = set('日上車泡爸那個們裡有哪句巴紅請不太雨過冒色媽中風跑奇可謝亮吃埋奶校作汗寶西幾告葉朵家要頭子地大好一說字暖落兒聽會放間從勞')
isHan = lambda c: '一' <= c <= '鿿'
REVIEW = []

def annotate(text, where):
    chars, forced = [], {}
    i = 0
    while i < len(text):
        ch = text[i]
        if i + 1 < len(text) and text[i+1] == '{':
            j = text.index('}', i); forced[len(chars)] = text[i+2:j]; chars.append(ch); i = j + 1
        else:
            chars.append(ch); i += 1
    n, out, how = len(chars), [None]*len(chars), ['']*len(chars)
    i = 0
    while i < n:
        hit = 0
        for k in range(min(WDMAX, n-i), 1, -1):
            w = ''.join(chars[i:i+k])
            if w in WD and len(WD[w]) == k:
                for j, z in enumerate(WD[w]): out[i+j], how[i+j] = z, 'word'
                hit = k; break
        if hit: i += hit; continue
        ch = chars[i]
        if ch in ZYT:
            z = CHAR_DEFAULT.get(ch, ZYT[ch][0])
            if ch == '子' and i > 0 and isHan(chars[i-1]) and not (i+1 < n and isHan(chars[i+1])) and chars[i-1] not in SUFFIX_NO:
                z = '˙ㄗ'
            out[i], how[i] = z, 'default'
        i += 1
    for k, z in forced.items(): out[k], how[k] = z, 'manual'
    plain = ''.join(chars)
    for k, ch in enumerate(chars):
        if isHan(ch) and out[k] is None:
            raise SystemExit(f'沒有注音：{ch}（{where}：{plain}）')
        if isHan(ch) and how[k] == 'default' and len(ZYT.get(ch, [])) > 1 and ch not in CHAR_DEFAULT and ch not in SAFE:
            REVIEW.append((where, plain, ch, out[k]))
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(chars)]

plain = lambda s: re.sub(r'\{[^}]*\}', '', s)

# ---- 注音、部首、筆畫數：本專案既有課檔字形事實＋簡編本課脈絡覆寫；筆順 stroke_source＋hanzi-writer-data 補新字 ----
glyph = {}
for _p in sorted(glob.glob(os.path.join(root, 'public/content/*.json'))):
    try: _d = json.load(open(_p, encoding='utf-8'))
    except Exception: continue
    for _c in _d.get('chars', []) if isinstance(_d, dict) else []:
        glyph.setdefault(_c['char'], {'c': _c['char'], 'z': _c.get('zhuyin'), 'b': _c.get('radical'), 'n': _c.get('strokeCount'),
            'p': _c.get('mainWord'), 'a': _c.get('moreWords') or [], 'w': _c.get('textbookWords') or [], 'o': _c.get('otherReadings') or []})
MANUAL = {'桃': ('ㄊㄠˊ','木',10), '燕': ('ㄧㄢˋ','火',16), '舌': ('ㄕㄜˊ','舌',6), '議': ('ㄧˋ','言',20), '鴕': ('ㄊㄨㄛˊ','鳥',16), '帝': ('ㄉㄧˋ','巾',9), '琅': ('ㄌㄤˊ','玉',11), '睜': ('ㄓㄥ','目',13)}
for _ch, (_z,_b,_n) in MANUAL.items():
    # MANUAL 是新字字形定稿，必須覆寫 glyph：glyph 會讀到本產生器自己先前輸出的課檔，
    # 用 setdefault 會把舊筆畫數（如鴕 15）一直帶下去，改了 MANUAL 也不生效。
    if _ch in glyph: glyph[_ch].update({'z':_z,'b':_b,'n':_n})
    else: glyph[_ch] = {'c':_ch,'z':_z,'b':_b,'n':_n,'p':None,'a':[],'w':[],'o':[]}
    if _ch not in STROKES:
        _hw = json.load(open(os.path.join(root, f'data/stroke-kangxuan-g2-{_ch}.json'), encoding='utf-8'))
        STROKES[_ch] = {'strokes': _hw['strokes'], 'medians': _hw['medians']}
chunks = {}
# 課脈絡讀音覆寫（生字頁注音）：(lessonId, 字) -> (注音, otherReadings)
CONTEXT = {}
for _lid,_m in {
 'kangxuan-g2-b-l01': {'顏':'ㄧㄢˊ','池':'ㄔˊ','塘':'ㄊㄤˊ','藍':'ㄌㄢˊ','田':'ㄊㄧㄢˊ','洞':'ㄉㄨㄥˋ','綠':'ㄌㄩˋ','蜜':'ㄇㄧˋ','蜂':'ㄈㄥ','窩':'ㄨㄛ','粉':'ㄈㄣˇ','桃':'ㄊㄠˊ','興':'ㄒㄧㄥˋ','處':'ㄔㄨˋ','景':'ㄐㄧㄥˇ','鼠':'ㄕㄨˇ','燕':'ㄧㄢˋ'},
 'kangxuan-g2-b-l02': {'裳':'˙ㄕㄤ','驚':'ㄐㄧㄥ','所':'ㄙㄨㄛˇ','躲':'ㄉㄨㄛˇ','房':'ㄈㄤˊ','間':'ㄐㄧㄢ','討':'ㄊㄠˇ','論':'ㄌㄨㄣˋ','指':'ㄓˇ','裙':'ㄑㄩㄣˊ','而':'ㄦˊ','且':'ㄑㄧㄝˇ','紫':'ㄗˇ','將':'ㄐㄧㄤ','工':'ㄍㄨㄥ','合':'ㄏㄜˊ','貼':'ㄊㄧㄝ','候':'ㄏㄡˋ','剪':'ㄐㄧㄢˇ','慶':'ㄑㄧㄥˋ'},
 'kangxuan-g2-b-l03': {'座':'ㄗㄨㄛˋ','對':'ㄉㄨㄟˋ','微':'ㄨㄟˊ','表':'ㄅㄧㄠˇ','各':'ㄍㄜˋ','突':'ㄊㄨˊ','強':'ㄑㄧㄤˊ','被':'ㄅㄟˋ','綻':'ㄓㄢˋ','特':'ㄊㄜˋ','舌':'ㄕㄜˊ','賞':'ㄕㄤˇ','果':'ㄍㄨㄛˇ','定':'ㄉㄧㄥˋ','互':'ㄏㄨˋ','換':'ㄏㄨㄢˋ','共':'ㄍㄨㄥˋ','漸':'ㄐㄧㄢˋ','壞':'ㄏㄨㄞˋ','融':'ㄖㄨㄥˊ'},
 'kangxuan-g2-b-l04': {'散':'ㄙㄢˋ','芒':'ㄇㄤˊ','透':'ㄊㄡˋ','暗':'ㄢˋ','照':'ㄓㄠˋ','掛':'ㄍㄨㄚˋ','角':'ㄐㄧㄠˇ','揚':'ㄧㄤˊ','星':'ㄒㄧㄥ','閃':'ㄕㄢˇ','晶':'ㄐㄧㄥ','當':'ㄉㄤ','睡':'ㄕㄨㄟˋ','悄':'ㄑㄧㄠˇ','常':'ㄆㄤˊ','旁':'ㄆㄤˊ','臂':'ㄅㄧˋ','永':'ㄩㄥˇ','窗':'ㄔㄨㄤ','避':'ㄅㄧˋ'},
}.items():
    for _ch,_z in _m.items(): CONTEXT[(_lid,_ch)] = (_z, glyph.get(_ch,{}).get('o',[]))
CONTEXT[('kangxuan-g2-b-l04','常')] = ('ㄔㄤˊ', glyph.get('常',{}).get('o',[]))
# 興：字卡高興 ㄒㄧㄥˋ、拼詞興奮 ㄒㄧㄥ，另一個讀音要列例詞（pinci-words 檢查）
CONTEXT[('kangxuan-g2-b-l01','興')] = ('ㄒㄧㄥˋ', [['ㄒㄧㄥ', ['興奮']]])

def char_base(lesson_id, ch):
    g = glyph.get(ch)
    if g:
        base = {'char': ch, 'zhuyin': g['z'], 'radical': g['b'], 'strokeCount': g['n'],
                'mainWord': g['p'], 'moreWords': g.get('a') or [], 'textbookWords': g['w'],
                'otherReadings': g['o'], 'gloss': []}
    elif ch in chunks:
        p = chunks[ch]
        base = {'char': ch, 'zhuyin': p[3], 'radical': p[2], 'strokeCount': int(p[1]),
                'mainWord': None, 'moreWords': [], 'textbookWords': [],
                'otherReadings': [], 'gloss': []}
    else:
        raise SystemExit(f'字形資料缺字：{ch}（{lesson_id}），停下回報，不要編筆順')
    hw = STROKES.get(ch)
    if not hw:
        raise SystemExit(f'筆順資料缺字：{ch}（{lesson_id}）')
    base['hanziWriter'] = hw
    base['strokeCheck'] = len(hw['strokes']) == len(hw['medians']) == base['strokeCount']
    base['strokeNote'] = None if base['strokeCheck'] else f"筆順 {len(hw['strokes'])} 筆，字典 {base['strokeCount']} 畫"
    if (lesson_id, ch) in CONTEXT:
        base['zhuyin'], base['otherReadings'] = CONTEXT[(lesson_id, ch)]
    return base

errors = []
learned = set()
index_entries = {'上': [], '下': []}
for L in source['lessons']:
    lid = L['id']; term = '上' if L['semester'] == 'a' else '下'
    title = re.sub(r'^第.+?課：', '', L['lesson'])
    chars_order = [(c, 'write') for c in L['write']] + [(c, 'recognize') for c in L['recognize']]
    src = C.LESSONS.get(lid)
    if not src:
        print(lid,'尚未寫，跳過'); continue
    if ''.join(src['groups']) != ''.join(c for c, _ in chars_order):
        errors.append(f"{lid} 分組 {src['groups']} 跟生字順序 {''.join(c for c,_ in chars_order)} 不同")
    if set(src['chars']) != set(c for c, _ in chars_order):
        errors.append(f'{lid} chars 集合與來源不符：多 {set(src["chars"])-set(c for c,_ in chars_order)} 缺 {set(c for c,_ in chars_order)-set(src["chars"])}')
    chars_out = []
    for ch, kind in chars_order:
        words, sents = src['chars'][ch]
        if len(words) != 2: errors.append(f'{lid} {ch} 詞語不是 2 個')
        for w in words:
            if ch not in plain(w): errors.append(f'{lid} {ch} 的詞語「{w}」沒有這個字')
        so = []
        for s in sents:
            text, pic, art = s.split('|')
            if ch not in plain(text): errors.append(f'{lid} {ch} 的例句「{text}」沒有這個字')
            tiles = [c for c in plain(text) if isHan(c)]
            if len(tiles) > 20: errors.append(f'{lid} {ch} 的例句「{text}」超過 20 個字卡')
            so.append({'text': plain(text), 'ruby': annotate(text, f'{lid} {ch} 例句'), 'pic': pic, 'art': art,
                       'unlearned': sorted(set(c for c in tiles if c not in learned and c not in dict(chars_order)))})
        e = char_base(lid, ch)
        e = {'char': ch, 'kind': kind, **{k: v for k, v in e.items() if k != 'char'}}
        if lid == 'kangxuan-g2-b-l01' and ch == '燕':
            e['mainWord'] = ['燕子', 'ㄧㄢˋ.˙ㄗ']; e['moreWords'] = [['燕窩', 'ㄧㄢˋ.ㄨㄛ']]
        # textbookWords 以來源語詞為準（含本字者）；無則保留字庫造詞
        tw = [w for w in L['words'] if ch in w]
        if tw: e['textbookWords'] = tw
        if lid == 'kangxuan-g2-b-l12' and ch == '差': e['textbookWords'] = ['差一點']  # Mac裁示：兒化排版不支援，差點兒改寫差一點
        e['words'] = [{'w': plain(w), 'ruby': annotate(w, f'{lid} {ch} 詞語')} for w in words]
        if not e['mainWord']:
            e['mainWord'] = [e['words'][0]['w'], '.'.join(r['z'] or '' for r in e['words'][0]['ruby'])]
            e['moreWords'] = [[e['words'][1]['w'], '.'.join(r['z'] or '' for r in e['words'][1]['ruby'])]]
        e['sentences'] = so
        e['say'] = f"{ch}，{plain(words[0])}的{ch}"
        chars_out.append(e)
    quizzes = []
    for gi, (g, qs) in enumerate(zip(src['groups'], src['quizzes'])):
        learned |= set(g)
        if len(qs) != 5: errors.append(f'{lid} 第 {gi+1} 次測驗不是 5 題')
        items = []
        for q, ans, opts, pic, art in qs:
            if q.count('＿') != 1: errors.append(f'{lid} 題目要剛好一個空格：{q}')
            if len(opts) != 4 or len(set(opts)) != 4 or ans not in opts:
                errors.append(f'{lid} 選項要 4 個不同字且含答案：{q} {opts}')
            bad = [o for o in opts if o not in learned]
            if bad: errors.append(f'{lid} {q} 的選項用到還沒學的字：{bad}')
            full = q.replace('＿', ans)
            items.append({'sentence': plain(full), 'blank': plain(q).index('＿'), 'answer': ans,
                          'options': list(opts), 'pic': pic, 'art': art,
                          'ruby': annotate(full, f'{lid} 測驗')})
        quizzes.append({'afterChars': list(g), 'items': items})
    story = {'title': src['story']['title'],
             'pages': [{'text': plain(p), 'ruby': annotate(p, f'{lid} 故事書')} for p in src['story']['pages']]}
    if len(story['pages']) != 5: errors.append(f'{lid} 故事不是 5 頁')
    examples = []
    for _c in chars_out:
        _s = _c['sentences'][0]
        examples.append({'id': f"{lid}:example-char:{_c['char']}", 'target': _c['char'],
                         'text': _s['text'], 'ruby': _s['ruby']})
    dictation = []
    for _c in chars_out:
        _s = _c['sentences'][0]
        dictation.append({'id': f"{lid}:dictation-char:{_c['char']}", 'type': 'dictation',
                          'target': _c['char'], 'line': f"{_s['text']}（{_c['char']}{_c['zhuyin']}）",
                          'zhuyin': _c['zhuyin']})
    out = {'id': lid, 'version': '康軒', 'grade': 2, 'term': term, 'lesson': L['lessonNo'],
           'title': title, 'theme': src['theme'], 'groups': [list(g) for g in src['groups']],
           'chars': chars_out, 'quizzes': quizzes, 'story': story,
           'examples': examples, 'dictation': dictation}
    json.dump(out, open(os.path.join(root, f'public/content/{lid}.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    index_entries[term].append({'id': lid, 'term': term, 'lesson': L['lessonNo'], 'title': title,
                                'chars': ''.join(c for c, _ in chars_order), 'ready': False,  # 錄音未齊（看板卡 1544）先不開放，齊了再改 True 重產
                                'theme': src['theme'], 'icon': src.get('icon', '🌱'),
                                'file': f'content/{lid}.json', 'publisher': 'kangxuan'})
    print(lid, title, len(chars_order), '字', len(src['groups']), '組')

# index 合併：保留其他版本課，康軒二下只併入 grade2 下學期一次。
# 二年級 terms 正規化為上/下兩組（組內含多版，比照其他年級）：舊 index 曾有
# [翰林上][翰林下][南一上][南一下] 四組，逐組 append 會把康軒二下重複塞進兩個下組，
# 首頁合併同 term 組後康軒版出現 24 張、check-content 報 duplicate-lesson-id。
index_path = os.path.join(root, 'public/content/index.json')
index = json.load(open(index_path, encoding='utf-8'))
for grade in index['grades']:
    if grade['grade'] != 2: continue
    grade['open'] = True
    kept = {'上': [], '下': []}
    seen_ids = set()
    for term in grade['terms']:
        for e in term['lessons']:
            if e['id'].startswith('kangxuan-g2-b-') or e['id'] in seen_ids: continue
            seen_ids.add(e['id'])
            e.setdefault('publisher', 'kangxuan')
            kept[term['term']].append(e)
    grade['terms'] = [{'term': t, 'lessons': kept[t] + index_entries[t]} for t in ('上', '下')]
    total_lessons = sum(len(t['lessons']) for t in grade['terms'])
    total_chars = sum(len(e['chars']) for t in grade['terms'] for e in t['lessons'])
    grade['lessonCount'] = total_lessons; grade['charCount'] = total_chars
json.dump(index, open(index_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('index 二年級合計', total_lessons, '課', total_chars, '字')
if REVIEW:
    print('注音預設讀音待人工核對', len(REVIEW), '項：')
    for r in REVIEW[:60]: print(' ', r)
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過')
