"""看板 #210：南一一年級上下學期課檔產生器。
用法（repo 根目錄）：python3 -I tools/build_nani_g1.py <kids-chinese clone 路徑>
輸入：data/expansion/nani-g1-source.json（教育部教育百科查證的課次/生字分類）、
tools/content_src_nani.py（原創詞語/例句/測驗/故事）、data/zhuyin-dict.json（注音標注）、
kids-chinese（字形：注音/部首/筆畫/筆順，來源與授權見 NOTICE.md）。
輸出：public/content/nani-g1-*.json，並把南一課併入 public/content/index.json
（保留康軒既有課；重跑 build_lessons.py 亦保留南一，見該檔 index 合併段）。
不抄課文：只取課次、課名、生字分類事實，例句/測驗/故事原創。
"""
import json, re, sys, os, glob, importlib.util

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kc = sys.argv[1]
spec = importlib.util.spec_from_file_location('content_src_nani', os.path.join(root, 'tools/content_src_nani.py'))
C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
source = json.load(open(os.path.join(root, 'data/expansion/nani-g1-source.json'), encoding='utf-8'))
D = json.load(open(os.path.join(root, 'data/zhuyin-dict.json'), encoding='utf-8'))
WD = {w: z.split('.') for w, z in D['WD'].items()}
WD.update({'朋友': ['ㄆㄥˊ', '˙ㄧㄡ'], '為什麼': ['ㄨㄟˋ', 'ㄕㄣˊ', '˙ㄇㄜ'], '什麼': ['ㄕㄣˊ', '˙ㄇㄜ'],
           '怎麼': ['ㄗㄣˇ', '˙ㄇㄜ'], '音樂': ['ㄧㄣ', 'ㄩㄝˋ'], '音樂會': ['ㄧㄣ', 'ㄩㄝˋ', 'ㄏㄨㄟˋ'],
           '快樂': ['ㄎㄨㄞˋ', 'ㄌㄜˋ'], '歡樂': ['ㄏㄨㄢ', 'ㄌㄜˋ'], '漂亮': ['ㄆㄧㄠˋ', '˙ㄌㄧㄤ'],
           '睡覺': ['ㄕㄨㄟˋ', 'ㄐㄧㄠˋ'], '覺得': ['ㄐㄩㄝˊ', '˙ㄉㄜ'], '長大': ['ㄓㄤˇ', 'ㄉㄚˋ'],
           '種田': ['ㄓㄨㄥˋ', 'ㄊㄧㄢˊ'], '種子': ['ㄓㄨㄥˇ', '˙ㄗ'], '分享': ['ㄈㄣ', 'ㄒㄧㄤˇ'],
           '天空': ['ㄊㄧㄢ', 'ㄎㄨㄥ'], '空中': ['ㄎㄨㄥ', 'ㄓㄨㄥ'], '看著': ['ㄎㄢˋ', '˙ㄓㄜ'],
           '還是': ['ㄏㄞˊ', 'ㄕˋ'], '還有': ['ㄏㄞˊ', 'ㄧㄡˇ'], '還給': ['ㄏㄨㄢˊ', 'ㄍㄟˇ'],
           '給你': ['ㄍㄟˇ', 'ㄋㄧˇ'], '給我': ['ㄍㄟˇ', 'ㄨㄛˇ'], '卡片': ['ㄎㄚˇ', 'ㄆㄧㄢˋ'],
           '悄悄話': ['ㄑㄧㄠ', 'ㄑㄧㄠ', 'ㄏㄨㄚˋ'], '好像': ['ㄏㄠˇ', 'ㄒㄧㄤˋ'], '大家': ['ㄉㄚˋ', 'ㄐㄧㄚ'],
           '一起': ['ㄧˋ', 'ㄑㄧˇ'], '加油': ['ㄐㄧㄚ', 'ㄧㄡˊ'], '向前': ['ㄒㄧㄤˋ', 'ㄑㄧㄢˊ'],
           '張開': ['ㄓㄤ', 'ㄎㄞ'], '地上': ['ㄉㄧˋ', 'ㄕㄤˋ'], '笑臉': ['ㄒㄧㄠˋ', 'ㄌㄧㄢˇ'],
           '太陽': ['ㄊㄞˋ', 'ㄧㄤˊ'], '冬天': ['ㄉㄨㄥ', 'ㄊㄧㄢ'], '土地': ['ㄊㄨˇ', 'ㄉㄧˋ'],
           '顏色': ['ㄧㄢˊ', 'ㄙㄜˋ'], '綠色': ['ㄌㄩˋ', 'ㄙㄜˋ'], '藍色': ['ㄌㄢˊ', 'ㄙㄜˋ'],
           '彩色': ['ㄘㄞˇ', 'ㄙㄜˋ'], '彩虹': ['ㄘㄞˇ', 'ㄏㄨㄥˊ'], '媽媽': ['ㄇㄚ', '˙ㄇㄚ'],
           '爸爸': ['ㄅㄚˋ', '˙ㄅㄚ'], '奶奶': ['ㄋㄞˇ', '˙ㄋㄞ'], '謝謝': ['ㄒㄧㄝˋ', '˙ㄒㄧㄝ'],
           '知道': ['ㄓ', 'ㄉㄠˋ'], '喜歡': ['ㄒㄧˇ', 'ㄏㄨㄢ'], '沒有': ['ㄇㄟˊ', 'ㄧㄡˇ'],
           '這裡': ['ㄓㄜˋ', 'ㄌㄧˇ'], '我們': ['ㄨㄛˇ', '˙ㄇㄣ'], '你們': ['ㄋㄧˇ', '˙ㄇㄣ'],
           '他們': ['ㄊㄚ', '˙ㄇㄣ'], '她們': ['ㄊㄚ', '˙ㄇㄣ'], '自己': ['ㄗˋ', 'ㄐㄧˇ'],
           '東西': ['ㄉㄨㄥ', '˙ㄒㄧ'], '肚子': ['ㄉㄨˋ', '˙ㄗ'], '尾巴': ['ㄨㄟˇ', '˙ㄅㄚ'],
           '石頭': ['ㄕˊ', '˙ㄊㄡ'], '木頭': ['ㄇㄨˋ', '˙ㄊㄡ'], '裡面': ['ㄌㄧˇ', 'ㄇㄧㄢˋ'],
           '外面': ['ㄨㄞˋ', 'ㄇㄧㄢˋ'], '上面': ['ㄕㄤˋ', 'ㄇㄧㄢˋ'], '下面': ['ㄒㄧㄚˋ', 'ㄇㄧㄢˋ'],
           '早上': ['ㄗㄠˇ', 'ㄕㄤˋ'], '晚上': ['ㄨㄢˇ', 'ㄕㄤˋ'], '學校': ['ㄒㄩㄝˊ', 'ㄒㄧㄠˋ'],
           '老師': ['ㄌㄠˇ', 'ㄕ'], '學生': ['ㄒㄩㄝˊ', 'ㄕㄥ'], '祝福': ['ㄓㄨˋ', 'ㄈㄨˊ'],
           '幸福': ['ㄒㄧㄥˋ', 'ㄈㄨˊ'], '蛋糕': ['ㄉㄢˋ', 'ㄍㄠ'], '青蛙': ['ㄑㄧㄥ', 'ㄨㄚ'],
           '松鼠': ['ㄙㄨㄥ', 'ㄕㄨˇ'], '鴨子': ['ㄧㄚ', '˙ㄗ'], '蜻蜓': ['ㄑㄧㄥ', 'ㄊㄧㄥˊ'],
           '恐龍': ['ㄎㄨㄥˇ', 'ㄌㄨㄥˊ'], '海豚': ['ㄏㄞˇ', 'ㄊㄨㄣˊ'], '氣球': ['ㄑㄧˋ', 'ㄑㄧㄡˊ'],
           '星球': ['ㄒㄧㄥ', 'ㄑㄧㄡˊ'], '星星': ['ㄒㄧㄥ', '˙ㄒㄧㄥ'], '河流': ['ㄏㄜˊ', 'ㄌㄧㄡˊ'],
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
           '一樣': ['ㄧˊ', 'ㄧㄤˋ'], '一邊': ['ㄧˋ', 'ㄅㄧㄢ'], '許多': ['ㄒㄩˇ', 'ㄉㄨㄛ'],
           '不見': ['ㄅㄨˊ', 'ㄐㄧㄢˋ'], '不能': ['ㄅㄨˋ', 'ㄋㄥˊ'], '好吃': ['ㄏㄠˇ', 'ㄔ'],
           '好玩': ['ㄏㄠˇ', 'ㄨㄢˊ'], '好多': ['ㄏㄠˇ', 'ㄉㄨㄛ'], '好不好': ['ㄏㄠˇ', 'ㄅㄨˋ', 'ㄏㄠˇ'],
           '一下子': ['ㄧˊ', 'ㄒㄧㄚˋ', '˙ㄗ'], '外星人': ['ㄨㄞˋ', 'ㄒㄧㄥ', 'ㄖㄣˊ'],
           '哪個': ['ㄋㄚˇ', '˙ㄍㄜ'], '這個': ['ㄓㄜˋ', '˙ㄍㄜ'], '一個': ['ㄧˊ', '˙ㄍㄜ'],
           '兩個': ['ㄌㄧㄤˇ', '˙ㄍㄜ'], '第一': ['ㄉㄧˋ', 'ㄧ'], '招手': ['ㄓㄠ', 'ㄕㄡˇ'],
           '泡泡': ['ㄆㄠˋ', 'ㄆㄠˋ'], '吹泡泡': ['ㄔㄨㄟ', 'ㄆㄠˋ', 'ㄆㄠˋ']})
WDMAX = max(len(w) for w in WD)
ZYT = D['ZYT']
# 單字預設讀音覆寫（一年級脈絡）：著輕聲、給ㄍㄟˇ、嗎/啊/呀輕聲、漂漂亮ㄆㄧㄠˋ
CHAR_DEFAULT = {'著': '˙ㄓㄜ', '給': 'ㄍㄟˇ', '嗎': '˙ㄇㄚ', '啊': '˙ㄚ', '呀': '˙ㄧㄚ',
                '漂': 'ㄆㄧㄠˋ', '還': 'ㄏㄞˊ', '和': 'ㄏㄢˋ', '樂': 'ㄌㄜˋ', '覺': 'ㄐㄧㄠˋ',
                '長': 'ㄓㄤˇ', '種': 'ㄓㄨㄥˇ', '得': 'ㄉㄜˊ', '為': 'ㄨㄟˋ', '空': 'ㄎㄨㄥ',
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

# ---- 字形資料：kids-chinese LV 字庫 + strokes/c 分片 ----
t = open(os.path.join(kc, 'index.html'), encoding='utf-8').read()
dec = json.JSONDecoder()
def const(name):
    i = t.index('const ' + name + '=') + len('const ' + name + '=')
    return dec.raw_decode(t, i)[0]
LV = const('LV'); SRAW = const('SRAW'); OLRAW = const('OLRAW')
glyph, tracks, outl = {}, {}, {}
for lessons in LV.values():
    for L in lessons:
        for c in L['c']:
            glyph.setdefault(c['c'], c)
def add(raw, dst):
    for e in raw.split('|'):
        if e:
            i = e.index(':'); dst.setdefault(e[:i], e[i+1:])
add(SRAW, tracks); add(OLRAW, outl)
for g in range(3, 7):
    p = os.path.join(kc, f'strokes/g{g}.txt')
    if os.path.exists(p):
        lines = open(p, encoding='utf-8').read().split('\n')
        add(lines[0], tracks)
        if len(lines) > 1: add(lines[1], outl)
chunks = {}
for p in sorted(glob.glob(os.path.join(kc, 'strokes/c/*.txt'))):
    for line in open(p, encoding='utf-8').read().split('\n'):
        parts = line.split('|')
        if len(parts) >= 6 and len(parts[0]) == 1:
            chunks[parts[0]] = parts  # 字|筆畫|部首|注音|medians|outlines

b36 = lambda s: int(s, 36)
X = lambda x: round(x * 4)
Y = lambda y: round(900 - y * 4)
def medians_of(raw):
    return [[[X(b36(s[k:k+2])), Y(b36(s[k+2:k+4]))] for k in range(0, len(s), 4)] for s in raw.split(',')]
def paths_of(raw):
    res = []
    for s in raw.split(','):
        i, parts = 0, []
        def n():
            nonlocal i
            v = (b36(s[i:i+2]) / 4, b36(s[i+2:i+4]) / 4); i += 4
            return f'{X(v[0])} {Y(v[1])}'
        while i < len(s):
            cmd = s[i]; i += 1
            k = {'M': 1, 'L': 1, 'Q': 2, 'C': 3}[cmd]
            parts.append(cmd + ' ' + ' '.join(n() for _ in range(k)))
        res.append(' '.join(parts) + ' Z')
    return res

# 課脈絡讀音覆寫（生字頁注音）：(lessonId, 字) -> (注音, otherReadings)
CONTEXT = {
    ('nani-g1-b-l03', '樂'): ('ㄩㄝˋ', [['ㄌㄜˋ', ['快樂', '歡樂']]]),
    ('nani-g1-b-l05', '還'): ('ㄏㄞˊ', [['ㄏㄨㄢˊ', ['還給']]]),
    ('nani-g1-b-l07', '還'): ('ㄏㄞˊ', [['ㄏㄨㄢˊ', ['還給']]]),
    ('nani-g1-b-l07', '漂'): ('ㄆㄧㄠˋ', [['ㄆㄧㄠ', ['漂浮']]]),
    ('nani-g1-b-l07', '啊'): ('˙ㄚ', []),
    ('nani-g1-b-l08', '嗎'): ('˙ㄇㄚ', []),
    ('nani-g1-b-l10', '覺'): ('ㄐㄧㄠˋ', [['ㄐㄩㄝˊ', ['覺得']]]),
    ('nani-g1-b-l11', '呀'): ('˙ㄧㄚ', []),
    ('nani-g1-b-l05', '得'): ('ㄉㄜˊ', [['˙ㄉㄜ', ['跑得快']], ['ㄉㄟˇ', ['得去']]]),
    ('nani-g1-b-l02', '著'): ('˙ㄓㄜ', [['ㄓㄨˋ', ['著名']]]),
    ('nani-g1-b-l12', '種'): ('ㄓㄨㄥˇ', [['ㄓㄨㄥˋ', ['種田', '種花']]]),
    ('nani-g1-b-l08', '長'): ('ㄓㄤˇ', [['ㄔㄤˊ', ['長長的']]]),
    # 當：字形資料多列 ㄉㄤˇ（銳不可當），一字多音審訂表只有 ㄉㄤ/ㄉㄤˋ，移除。
    ('nani-g1-b-l09', '當'): ('ㄉㄤ', [['ㄉㄤˋ', ['當真', '當作']]]),
}

def char_base(lesson_id, ch):
    g = glyph.get(ch)
    if g:
        base = {'char': ch, 'zhuyin': g['z'], 'radical': g['b'], 'strokeCount': g['n'],
                'mainWord': g['p'], 'moreWords': g.get('a') or [], 'textbookWords': g['w'],
                'otherReadings': g['o'], 'gloss': []}
        med_raw, out_raw = tracks.get(ch), outl.get(ch)
    elif ch in chunks:
        p = chunks[ch]
        base = {'char': ch, 'zhuyin': p[3], 'radical': p[2], 'strokeCount': int(p[1]),
                'mainWord': None, 'moreWords': [], 'textbookWords': [],
                'otherReadings': [], 'gloss': []}
        med_raw, out_raw = p[4], p[5]
    else:
        raise SystemExit(f'字形資料缺字：{ch}（{lesson_id}），停下回報，不要編筆順')
    if not med_raw or not out_raw:
        raise SystemExit(f'筆順資料缺字：{ch}（{lesson_id}）')
    hw = {'strokes': paths_of(out_raw), 'medians': medians_of(med_raw)}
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
        errors.append(f'{lid} content_src_nani 缺課'); continue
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
            if len(tiles) > 7: errors.append(f'{lid} {ch} 的例句「{text}」超過 7 個字卡')
            so.append({'text': plain(text), 'ruby': annotate(text, f'{lid} {ch} 例句'), 'pic': pic, 'art': art,
                       'unlearned': sorted(set(c for c in tiles if c not in learned and c not in dict(chars_order)))})
        e = char_base(lid, ch)
        e = {'char': ch, 'kind': kind, **{k: v for k, v in e.items() if k != 'char'}}
        # textbookWords 以來源語詞為準（含本字者）；無則保留字庫造詞
        tw = [w for w in L['words'] if ch in w]
        if tw: e['textbookWords'] = tw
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
    out = {'id': lid, 'version': '南一', 'grade': 1, 'term': term, 'lesson': L['lessonNo'],
           'title': title, 'theme': src['theme'], 'groups': [list(g) for g in src['groups']],
           'chars': chars_out, 'quizzes': quizzes, 'story': story}
    json.dump(out, open(os.path.join(root, f'public/content/{lid}.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    index_entries[term].append({'id': lid, 'term': term, 'lesson': L['lessonNo'], 'title': title,
                                'chars': ''.join(c for c, _ in chars_order), 'ready': True,
                                'theme': src['theme'], 'icon': src.get('icon', '🌱'),
                                'file': f'content/{lid}.json', 'publisher': 'nani'})
    print(lid, title, len(chars_order), '字', len(src['groups']), '組')

# index 合併：保留康軒課（補 publisher），南一版 open，計數為兩版合計
index_path = os.path.join(root, 'public/content/index.json')
index = json.load(open(index_path, encoding='utf-8'))
for v in index['versions']:
    if v['id'] == 'n': v['open'] = True
for grade in index['grades']:
    if grade['grade'] != 1: continue
    total_lessons = total_chars = 0
    for term in grade['terms']:
        kept = []
        for e in term['lessons']:
            if e.get('publisher') == 'nani': continue
            e.setdefault('publisher', 'kangxuan')
            kept.append(e)
        term['lessons'] = kept + index_entries[term['term']]
        total_lessons += len(term['lessons'])
        total_chars += sum(len(e['chars']) for e in term['lessons'])
    grade['lessonCount'] = total_lessons
    grade['charCount'] = total_chars
json.dump(index, open(index_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('index 一年級合計', total_lessons, '課', total_chars, '字（康軒＋南一）')
if REVIEW:
    print('注音預設讀音待人工核對', len(REVIEW), '項：')
    for r in REVIEW[:60]: print(' ', r)
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過')
