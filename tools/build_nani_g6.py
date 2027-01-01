"""看板 #220：南一六年級上下學期課檔產生器。
用法（repo 根目錄）：python3 -I tools/build_nani_g6.py <kids-chinese clone 路徑>
輸入：data/expansion/nani-g6-source.json（#240 來源對照表＋#267 官方部首/筆畫）、
data/expansion/nani-g6-content.json（#253 例句、#265 認字題、#278 故事，詞語補齊）、
data/expansion/nani-g6-stroke-fallback.json（7 個字的筆順，hanzi-writer-data）、
data/zhuyin-dict.json、kids-chinese（部首、筆畫數；筆順由 stroke_source 取課檔現有的）。
輸出：public/content/nani-g6-*.json，並把南一六年級併入 public/content/index.json。
"""
import json, re, sys, os, glob
from shared_data import load_shared_json, update_content_index_volume

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kc = sys.argv[1]
sys.path.insert(0, os.path.join(root, 'tools')); import stroke_source
STROKES = stroke_source.load(root)
source = json.load(open(os.path.join(root, 'data/expansion/nani-g6-source.json'), encoding='utf-8'))
content = json.load(open(os.path.join(root, 'data/expansion/nani-g6-content.json'), encoding='utf-8'))['lessons']
fallback = json.load(open(os.path.join(root, 'data/expansion/nani-g6-stroke-fallback.json'), encoding='utf-8'))
D = load_shared_json('data/zhuyin-dict.json', root)
WD = {w: z.split('.') for w, z in D['WD'].items()}
WD.update({'懲艾': ['ㄔㄥˊ', 'ㄧˋ'], '自怨自艾': ['ㄗˋ', 'ㄩㄢˋ', 'ㄗˋ', 'ㄧˋ'],
           '臊味': ['ㄙㄠ', 'ㄨㄟˋ'], '腥臊': ['ㄒㄧㄥ', 'ㄙㄠ']})
WDMAX = max(len(w) for w in WD)
ZYT = D['ZYT']
CHAR_DEFAULT = {'著': '˙ㄓㄜ', '給': 'ㄍㄟˇ', '嗎': '˙ㄇㄚ', '啊': '˙ㄚ', '呀': '˙ㄧㄚ',
                '還': 'ㄏㄞˊ', '和': 'ㄏㄢˋ', '樂': 'ㄌㄜˋ', '覺': 'ㄐㄧㄠˋ',
                '長': 'ㄔㄤˊ', '種': 'ㄓㄨㄥˇ', '得': 'ㄉㄜˊ', '為': 'ㄨㄟˋ', '空': 'ㄎㄨㄥ',
                '看': 'ㄎㄢˋ', '地': 'ㄉㄧˋ', '的': '˙ㄉㄜ', '了': '˙ㄌㄜ', '麼': '˙ㄇㄜ',
                '呢': '˙ㄋㄜ', '什': 'ㄕㄣˊ', '沒': 'ㄇㄟˊ', '都': 'ㄉㄡ',
                '把': 'ㄅㄚˇ', '分': 'ㄈㄣ', '當': 'ㄉㄤ', '子': 'ㄗˇ', '頭': 'ㄊㄡˊ',
                '行': 'ㄒㄧㄥˊ', '重': 'ㄓㄨㄥˋ', '得': 'ㄉㄜˊ', '著': '˙ㄓㄜ',
                # 注音字典缺字（#240 本課讀音/教育部辭典）：嗩吶、忐忑、害臊、蜿蜒
                '嗩': 'ㄙㄨㄛˇ', '忐': 'ㄊㄢˇ', '忑': 'ㄊㄜˋ', '臊': 'ㄙㄠ', '蜒': 'ㄧㄢˊ'}
isHan = lambda c: '一' <= c <= '鿿'
REVIEW = []

def annotate(text, where):
    chars = list(text)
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
        if ch in ZYT or ch in CHAR_DEFAULT:
            out[i], how[i] = CHAR_DEFAULT[ch] if ch in CHAR_DEFAULT else ZYT[ch][0], 'default'
        i += 1
    for k, ch in enumerate(chars):
        if isHan(ch) and out[k] is None:
            raise SystemExit(f'沒有注音：{ch}（{where}：{text}）')
        if isHan(ch) and how[k] == 'default' and len(ZYT.get(ch, [])) > 1 and ch not in CHAR_DEFAULT:
            REVIEW.append((where, text, ch, out[k]))
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(chars)]

# ---- 注音、部首、筆畫數：kids-chinese 字庫；筆順只用課檔裡已經有的（stroke_source） ----
t = open(os.path.join(kc, 'index.html'), encoding='utf-8').read()
dec = json.JSONDecoder()
def const(name):
    i = t.index('const ' + name + '=') + len('const ' + name + '=')
    return dec.raw_decode(t, i)[0]
LV = const('LV')
glyph = {}
for lessons in LV.values():
    for L in lessons:
        for c in L['c']:
            glyph.setdefault(c['c'], c)
chunks = {}
for p in sorted(glob.glob(os.path.join(kc, 'strokes/c/*.txt'))):
    for line in open(p, encoding='utf-8').read().split('\n'):
        parts = line.split('|')
        if len(parts) >= 6 and len(parts[0]) == 1:
            chunks[parts[0]] = parts

ICONS = ['🌤️', '🐦', '🍵', '🏆', '💡', '🌕', '🧭', '🔥', '⛵', '🎩', '📷', '✍️', '🏍️', '🐻', '👦', '💭', '🌸', '💪', '🪟', '🌱', '🛤️']
errors = []
learned = set()
index_entries = {'上': [], '下': []}
for L in source['lessons']:
    lid = L['id']; term = '上' if L['semester'] == 'a' else '下'
    title = re.sub(r'^第.+?課：', '', L['lesson'])
    src = content[lid]
    if ''.join(src['groups']) != ''.join(L['write']):
        errors.append(f"{lid} 分組與生字順序不同")
    chars_out = []
    for ch in L['write']:
        cs = src['chars'][ch]
        official = L['glyphOfficial'].get(ch, {})
        g = glyph.get(ch)
        if g:
            base = {'mainWord': g['p'], 'moreWords': g.get('a') or [],
                    'otherReadings': g['o'], 'gloss': []}
        elif ch in chunks:
            base = {'mainWord': None, 'moreWords': [], 'otherReadings': [], 'gloss': []}
        elif ch in fallback:
            base = {'mainWord': None, 'moreWords': [], 'otherReadings': [], 'gloss': []}
        else:
            raise SystemExit(f'字形資料缺字：{ch}（{lid}），停下回報，不要編筆順')
        hw = STROKES.get(ch) or fallback.get(ch)
        if not hw:
            raise SystemExit(f'筆順資料缺字：{ch}（{lid}）')
        radical = official.get('radical') or (g['b'] if g else chunks[ch][2])
        stroke_count = official.get('strokeCount') or (g['n'] if g else int(chunks[ch][1]))
        zhuyin = L['zhuyin'][ch]
        # otherReadings：字典其他讀音（排除本課讀音），例詞取字庫
        others = []
        for o in base['otherReadings']:
            if o[0] != zhuyin:
                others.append(o)
        e = {'char': ch, 'kind': 'write', 'zhuyin': zhuyin, 'radical': radical,
             'strokeCount': stroke_count, 'mainWord': base['mainWord'],
             'moreWords': base['moreWords'],
             'textbookWords': [w for w in L['words'] if ch in w] + ([w for w in L['words'] if not any(c in w for c in L['write'])] if ch == L['write'][0] else []),
             'otherReadings': others, 'gloss': [],
             'hanziWriter': hw,
             'strokeCheck': len(hw['strokes']) == len(hw['medians']) == stroke_count,
             'strokeNote': None}
        if not e['strokeCheck']:
            e['strokeNote'] = f"筆順 {len(hw['strokes'])} 筆，字典 {stroke_count} 畫"
        words = cs['words']
        if len(words) != 2: errors.append(f'{lid} {ch} 詞語不是 2 個')
        e['words'] = [{'w': w, 'ruby': annotate(w, f'{lid} {ch} 詞語')} for w in words]
        # 詞語 ruby 中本字讀音須與本課讀音一致（多音字把關）
        for w in e['words']:
            for r in w['ruby']:
                # 詞語實際讀音可輕聲化（枇杷/喉嚨/邋遢），同音節放行；異讀才擋
                base = lambda z: z.replace('˙', '').rstrip('ˊˇˋ')
                if r['c'] == ch and r['z'] != zhuyin and base(r['z']) != base(zhuyin):
                    errors.append(f"{lid} {ch} 詞語「{w['w']}」本字注音 {r['z']} != 本課 {zhuyin}")
        if not e['mainWord']:
            e['mainWord'] = [words[0], '.'.join(r['z'] or '' for r in e['words'][0]['ruby'])]
            e['moreWords'] = [[words[1], '.'.join(r['z'] or '' for r in e['words'][1]['ruby'])]]
        sent = cs['sentence']
        tiles = [c for c in sent if isHan(c)]
        e['sentences'] = [{'text': sent, 'ruby': annotate(sent, f'{lid} {ch} 例句'),
                           'pic': cs['pic'], 'art': cs['art'],
                           'unlearned': sorted(set(c for c in tiles if c not in learned and c not in L['write']))}]
        e['say'] = f"{ch}，{words[0]}的{ch}"
        chars_out.append(e)
    quizzes = []
    for gi, (grp, qs) in enumerate(zip(src['groups'], src['quizzes'])):
        learned |= set(grp)
        items = []
        for q in qs:
            items.append({'sentence': q['sentence'], 'blank': q['blank'], 'answer': q['answer'],
                          'options': q['options'], 'pic': q['pic'], 'art': q['art'],
                          'ruby': annotate(q['sentence'], f'{lid} 測驗')})
        quizzes.append({'afterChars': list(grp), 'items': items})
    story = {'title': src['story']['title'],
             'pages': [{'text': p, 'ruby': annotate(p, f'{lid} 故事書')} for p in src['story']['pages']]}
    out = {'id': lid, 'version': '南一', 'grade': 6, 'term': term, 'lesson': L['lessonNo'],
           'title': title, 'theme': src['theme'], 'groups': [list(g) for g in src['groups']],
           'chars': chars_out, 'quizzes': quizzes, 'story': story}
    json.dump(out, open(os.path.join(root, f'public/content/{lid}.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    index_entries[term].append({'id': lid, 'term': term, 'lesson': L['lessonNo'], 'title': title,
                                'chars': ''.join(L['write']), 'ready': True,
                                'theme': src['theme'], 'icon': ICONS[len(index_entries['上'])+len(index_entries['下'])],
                                'file': f'content/{lid}.json', 'publisher': 'nani'})
    print(lid, title, len(L['write']), '字', len(src['groups']), '組')

# index 合併：六年級開（南一課），保留其他年級/版本既有課
index_path = os.path.join(root, 'public/content/index.json')
index = json.load(open(index_path, encoding='utf-8'))
for grade in index['grades']:
    if grade['grade'] != 6: continue
    grade['open'] = True
    total_lessons = total_chars = 0
    terms = {t['term']: t for t in grade['terms']}
    for term_name in ['上', '下']:
        t = terms.setdefault(term_name, {'term': term_name, 'lessons': []})
        kept = [e for e in t['lessons'] if not (e.get('publisher') == 'nani' and e['id'].startswith('nani-g6-'))]
        t['lessons'] = kept + index_entries[term_name]
        total_lessons += len(t['lessons'])
        total_chars += sum(len(e['chars']) for e in t['lessons'])
    grade['terms'] = [terms['上'], terms['下']]
    grade['lessonCount'] = total_lessons
    grade['charCount'] = total_chars
for _t,_s in (('上','a'),('下','b')): update_content_index_volume('nani-g6-'+_s, index_entries[_t], root)
print('index 六年級合計', total_lessons, '課', total_chars, '字')
if REVIEW:
    print('注音預設讀音待人工核對', len(REVIEW), '項（前 80）：')
    for r in REVIEW[:80]: print(' ', r)
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過')
