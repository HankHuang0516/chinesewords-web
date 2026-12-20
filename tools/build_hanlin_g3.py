"""看板 #284：翰林三年級上下學期課檔產生器。
用法（repo 根目錄）：python3 -I tools/build_hanlin_g3.py <kids-chinese clone 路徑>
輸入：data/expansion/hanlin-g3-source.json（#235 來源對照）、
data/expansion/hanlin-g3-content.json（#248 例句／#260 測驗／#273 故事聽寫）、
data/zhuyin-dict.json、kids-chinese（字形：部首/筆畫/筆順，見 NOTICE.md）。
輸出：public/content/hanlin-g3-*.json。不改共用索引/catalog/UI（母卡整合時再接）。
"""
import json, re, sys, os, glob
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kc = sys.argv[1]
source = json.load(open(os.path.join(root, 'data/expansion/hanlin-g3-source.json'), encoding='utf-8'))
content = json.load(open(os.path.join(root, 'data/expansion/hanlin-g3-content.json'), encoding='utf-8'))
# 看板 #453：標桿補齊（每字第2詞；認讀字例句已併入 content sentences）
extra453 = json.load(open(os.path.join(root, 'data/expansion/hanlin-g3-extra453.json'), encoding='utf-8'))['lessons']
D = json.load(open(os.path.join(root, 'data/zhuyin-dict.json'), encoding='utf-8'))
WD = {w: z.split('.') for w, z in D['WD'].items()}
WDMAX = max(len(w) for w in WD); ZYT = D['ZYT']
CHAR_DEFAULT = {'著':'˙ㄓㄜ','給':'ㄍㄟˇ','嗎':'˙ㄇㄚ','啊':'˙ㄚ','呀':'˙ㄧㄚ','還':'ㄏㄞˊ','樂':'ㄌㄜˋ',
 '覺':'ㄐㄧㄠˋ','長':'ㄓㄤˇ','種':'ㄓㄨㄥˇ','得':'ㄉㄜˊ','為':'ㄨㄟˋ','空':'ㄎㄨㄥ','看':'ㄎㄢˋ','地':'ㄉㄧˋ',
 '的':'˙ㄉㄜ','了':'˙ㄌㄜ','麼':'˙ㄇㄜ','呢':'˙ㄋㄜ','什':'ㄕㄣˊ','沒':'ㄇㄟˊ','都':'ㄉㄡ','子':'ㄗˇ','頭':'ㄊㄡˊ','和':'ㄏㄜˊ'}
isHan = lambda c: '一' <= c <= '鿿'
def annotate(text, where, lesson_zhuyin=None):
    n, out = len(text), [None]*len(text); i = 0
    while i < n:
        hit = 0
        for k in range(min(WDMAX, n-i), 1, -1):
            w = text[i:i+k]
            if w in WD and len(WD[w]) == k:
                for j, z in enumerate(WD[w]): out[i+j] = z
                hit = k; break
        if hit: i += hit; continue
        ch = text[i]
        if lesson_zhuyin and ch in lesson_zhuyin: out[i] = lesson_zhuyin[ch]
        elif ch in ZYT: out[i] = CHAR_DEFAULT.get(ch, ZYT[ch][0])
        i += 1
    for k, ch in enumerate(text):
        if isHan(ch) and out[k] is None: raise SystemExit(f'沒有注音：{ch}（{where}：{text}）')
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(text)]

t = open(os.path.join(kc, 'index.html'), encoding='utf-8').read()
dec = json.JSONDecoder()
def const(name):
    i = t.index('const ' + name + '=') + len('const ' + name + '=')
    return dec.raw_decode(t, i)[0]
LV = const('LV'); XL2 = const('XL2'); SRAW = const('SRAW'); OLRAW = const('OLRAW')
glyph, tracks, outl = {}, {}, {}
for lessons in list(LV.values()) + list(XL2.values()):
    for L in lessons:
        for c in L['c']: glyph.setdefault(c['c'], c)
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
        if len(parts) >= 6 and len(parts[0]) == 1: chunks[parts[0]] = parts
b36 = lambda s: int(s, 36); X = lambda x: round(x*4); Y = lambda y: round(900-y*4)
def medians_of(raw):
    return [[[X(b36(s[k:k+2])), Y(b36(s[k+2:k+4]))] for k in range(0, len(s), 4)] for s in raw.split(',')]
def paths_of(raw):
    res = []
    for s in raw.split(','):
        i, parts = 0, []
        def n():
            nonlocal i
            v = (b36(s[i:i+2])/4, b36(s[i+2:i+4])/4); i += 4
            return f'{X(v[0])} {Y(v[1])}'
        while i < len(s):
            cmd = s[i]; i += 1
            k = {'M':1,'L':1,'Q':2,'C':3}[cmd]
            parts.append(cmd + ' ' + ' '.join(n() for _ in range(k)))
        res.append(' '.join(parts) + ' Z')
    return res
# 看板 #571：muse-2 盤點缺 otherReadings 的多音字，逐字補齊（含退回補參ㄙㄢ、骨ㄍㄨ）。
OTHER_READINGS_OVERRIDE = {
 '冒': [['ㄇㄛˋ', ['冒頓']]],
 '結': [['ㄐㄧㄝ', ['結實']]],
 '應': [['ㄧㄥˋ', ['應付', '答應']]],
 '查': [['ㄓㄚ', ['山查']]],
 '參': [['ㄕㄣ', ['參星', '高麗人參']], ['ㄘㄣ', ['參差不齊']], ['ㄙㄢ', ['參拾']]],
 '骨': [['ㄍㄨˊ', ['骨頭']], ['ㄍㄨ', ['花骨朵']]],
 '乾': [['ㄑㄧㄢˊ', ['乾隆']]],
 '無': [['ㄇㄛˊ', ['南無']]],
 '佛': [['ㄈㄨˊ', ['彷彿']]],
}
def char_base(lid, ch, zhuyin):
    g = glyph.get(ch)
    if g:
        base = {'zhuyin': zhuyin, 'radical': g['b'], 'strokeCount': g['n'],
                'mainWord': g.get('p'), 'moreWords': g.get('a') or [], 'textbookWords': g.get('w') or [],
                'otherReadings': [o for o in (g.get('o') or []) if (o[0] if isinstance(o, list) else o) != zhuyin], 'gloss': []}
        med_raw, out_raw = tracks.get(ch), outl.get(ch)
        if (not med_raw or not out_raw) and ch in chunks: med_raw, out_raw = chunks[ch][4], chunks[ch][5]
    elif ch in chunks:
        p = chunks[ch]
        base = {'zhuyin': zhuyin, 'radical': p[2], 'strokeCount': int(p[1]), 'mainWord': None,
                'moreWords': [], 'textbookWords': [], 'otherReadings': [], 'gloss': []}
        med_raw, out_raw = p[4], p[5]
    else: raise SystemExit(f'字形資料缺字：{ch}（{lid}），停下回報，不要編筆順')
    if ch in OTHER_READINGS_OVERRIDE:
        base['otherReadings'] = [o for o in OTHER_READINGS_OVERRIDE[ch] if o[0] != zhuyin]
    if not med_raw or not out_raw:
        base['hanziWriter'] = None; base['strokeCheck'] = False
        base['strokeNote'] = '筆順資料缺（kids-chinese 無此字軌跡，待補）'
        return base
    hw = {'strokes': paths_of(out_raw), 'medians': medians_of(med_raw)}
    base['hanziWriter'] = hw
    base['strokeCheck'] = len(hw['strokes']) == len(hw['medians']) == base['strokeCount']
    base['strokeNote'] = None if base['strokeCheck'] else f"筆順 {len(hw['strokes'])} 筆，字典 {base['strokeCount']} 畫"
    return base

errors = []
quiz_by = {}; story_by = {}; dict_by = {}
for q in content['quiz']: quiz_by.setdefault(q['lesson'], []).append(q)
for x in content['storyDictation']:
    (story_by if 'text' in x else dict_by).setdefault(x['lesson'], []).append(x)
for L in source['lessons']:
    lid = L['id']; sem = L['semester']; term = '上' if sem == 'a' else '下'
    title = re.sub(r'^第.+?課：', '', L['lesson'])
    code = ('A' if sem == 'a' else 'B') + str(L['lessonNo'])
    key = f"三{term}第{L['lessonNo']}課"
    chars_order = [(c, 'write') for c in L['write']] + [(c, 'recognize') for c in L['recognize']]
    sents = content['sentences'].get(code, {})
    chars_out = []
    for ch, kind in chars_order:
        e = {'char': ch, 'kind': kind, **char_base(lid, ch, L['zhuyin'][ch])}
        tw = [w for w in L['words'] if ch in w]
        if tw: e['textbookWords'] = tw
        words = tw[:2] if tw else ([e['mainWord'][0]] if e['mainWord'] else [ch])
        extra_word = extra453.get(lid, {}).get('words', {}).get(ch)
        if extra_word and extra_word not in words and len(words) < 2: words = words + [extra_word]
        e['words'] = [{'w': w, 'ruby': annotate(w, f'{lid} {ch} 詞語', L['zhuyin'])} for w in words]
        if not e['mainWord']:
            e['mainWord'] = [words[0], '.'.join(r['z'] or '' for r in e['words'][0]['ruby'])]
        sent = sents.get('chars', {}).get(ch)
        e['sentences'] = [{'text': sent, 'ruby': annotate(sent, f'{lid} {ch} 例句', L['zhuyin']),
                           'art': '生活情境：' + sent.rstrip('。')}] if sent else []
        e['say'] = f"{ch}，{words[0]}的{ch}"
        chars_out.append(e)
    quizzes = quiz_by.get(key, [])
    art_by_target = {c['char']: c['sentences'][0]['art'] for c in chars_out if c['sentences']}
    for w in L['words']:
        ws = sents.get('words', {}).get(w, '')
        if ws: art_by_target[w] = '生活情境：' + ws.rstrip('。')
    for q in quizzes:
        q['art'] = art_by_target.get(q.get('target'), '')
    stories = story_by.get(key, []); dictation = dict_by.get(key, [])
    if not quizzes: errors.append(f'{lid} 測驗缺課')
    if len(stories) != 1: errors.append(f'{lid} 故事 {len(stories)} 篇')
    expect_dict = len(L['write']) + len(L['words'])
    if len(dictation) != expect_dict: errors.append(f'{lid} 聽寫 {len(dictation)} != {expect_dict}')
    story = stories[0] if stories else {'title': title, 'text': ''}
    pages = [p for p in re.split(r'(?<=。)', story['text']) if p]
    out = {'id': lid, 'version': '翰林', 'grade': 3, 'term': term, 'lesson': L['lessonNo'],
           'title': title, 'theme': title,
           'groups': [[c for c, _ in chars_order[i:i+5]] for i in range(0, len(chars_order), 5)],
           'chars': chars_out,
           'words': [{'w': w, 'sentence': sents.get('words', {}).get(w, ''),
                      'ruby': annotate(w, f'{lid} 語詞', L['zhuyin'])} for w in L['words']],
           'quizzes': quizzes,
           'story': {'title': story.get('title', title), 'text': story['text'],
                     'usedChars': story.get('usedChars', []), 'usedWords': story.get('usedWords', []),
                     'pages': [{'text': p, 'ruby': annotate(p, f'{lid} 故事', L['zhuyin'])} for p in pages]},
           'dictation': dictation}
    json.dump(out, open(os.path.join(root, f'public/content/{lid}.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(lid, title, len(chars_order), '字', len(quizzes), '題', len(dictation), '聽寫')
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過：24 課')
