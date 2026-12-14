"""從 kids-chinese（leyleyaiink/kids-chinese）抽出康軒一年級（一上國字真簡單＋第 1～6 課、一下第 1～12 課）的字庫。
用法：python3 -I tools/extract_k1.py <kids-chinese 的 clone> data/k1-lessons.json
（同一個資料夾也會寫 zhuyin-dict.json：注音詞典，給 build_lessons.py 自動標注音）
筆順轉成 Hanzi Writer 格式（1024 格、y 向上、基線 900）。"""
import json, sys, re
src, out = sys.argv[1], sys.argv[2]
t = open(src + '/index.html', encoding='utf-8').read()
dec = json.JSONDecoder()
def const(name):
    i = t.index('const ' + name + '=') + len('const ' + name + '=')
    return dec.raw_decode(t, i)[0]
LV = const('LV'); XL2 = const('XL2'); SRAW = const('SRAW'); OLRAW = const('OLRAW')
GLOSS = const('GLOSS')
tracks, outl = {}, {}
def add(raw, dst):
    for e in raw.split('|'):
        if e:
            i = e.index(':'); dst[e[:i]] = e[i+1:]
add(SRAW, tracks); add(OLRAW, outl)
for g in range(3, 7):
    a, b = (open(f'{src}/strokes/g{g}.txt', encoding='utf-8').read().split('\n') + [''])[:2]
    for d, r in ((tracks, a), (outl, b)):
        for e in r.split('|'):
            if e:
                i = e.index(':'); d.setdefault(e[:i], e[i+1:])
# 教育部 4,808 常用字（課本字以外）：strokes/c/XX.txt，一行「字|總筆畫|部首|注音|中線|外框」
import glob
for f in sorted(glob.glob(src + '/strokes/c/*.txt')):
    for line in open(f, encoding='utf-8').read().split('\n'):
        a = line.split('|')
        if len(a) >= 6 and a[0] not in tracks:
            tracks[a[0]] = a[4]; outl[a[0]] = a[5]
b36 = lambda s: int(s, 36)
X = lambda x: round(x * 4)            # 256 格 → 1024 格
Y = lambda y: round(900 - y * 4)      # y 向下 → Hanzi Writer 的 y 向上
def medians(c):
    out = []
    for s in tracks[c].split(','):
        out.append([[X(b36(s[k:k+2])), Y(b36(s[k+2:k+4]))] for k in range(0, len(s), 4)])
    return out
def paths(c):
    res = []
    for s in outl[c].split(','):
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
lessons = []
SRC = [('上', 'k1-%02d', L) for L in LV['k'] if L['g'] == 1] + [('下', 'k1b-%02d', L) for L in XL2['k'] if L['g'] == 1]
for term, idfmt, L in SRC:
    chars = []
    for c in L['c']:
        ch = c['c']
        st = {'strokes': paths(ch), 'medians': medians(ch)} if ch in tracks and ch in outl else None
        gl = GLOSS.get(ch, {}).get(c['z'])
        chars.append({
            'char': ch, 'zhuyin': c['z'], 'radical': c['b'], 'strokeCount': c['n'],
            'mainWord': c.get('p'), 'moreWords': c.get('a') or [], 'textbookWords': c.get('w') or [],
            'otherReadings': c.get('o') or [], 'gloss': [g[0] for g in gl[0]][:3] if gl else [],
            'hanziWriter': st,
            'strokeCheck': (len(st['strokes']) == len(st['medians']) == c['n']) if st else False,
            'strokeNote': ('字典算 %d 畫；部首「示／衣」寫成「礻／衤」時少一筆，筆順是 %d 筆' % (c['n'], len(st['strokes'])))
                          if st and len(st['strokes']) != c['n'] and c['b'] in '示衣' else None,
        })
    m = re.match(r'第.{1,3}課：(.*)', L['t'])
    lessons.append({'id': idfmt % L['l'], 'version': '康軒', 'grade': 1, 'term': term,
                    'lesson': L['l'], 'title': (m.group(1) if m else L['t']).rstrip('?？'), 'chars': chars})
meta = {'source': 'https://github.com/leyleyaiink/kids-chinese (commit d77fe5c39, 2026-12-09)',
        'note': '生字表來自教育部教育百科生字詞彙表（上學期 115 學年度、下學期 114 學年度）；注音、部首、筆畫依《國語小字典》；筆順為 g0v zh-stroke-data。課文內容不收（有著作權）。'}
overview = [{'grade': g, 'lessons': sum(1 for L in LV['k'] if L['g'] == g) + sum(1 for L in XL2['k'] if L['g'] == g), 'chars': sum(len(L['c']) for L in LV['k'] + XL2['k'] if L['g'] == g)} for g in range(1, 7)]
json.dump({'meta': meta, 'grades': overview, 'lessons': lessons}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def lit(prefix):
    i = t.index(prefix) + len(prefix); q = t[i]; j = t.index(q, i + 1); return t[i+1:j]
WD = dict(e.split(':', 1) for e in lit('const WD={};let WDMAX=1;for(const e of ').split('|') if ':' in e)
ZYT = {e[0]: e[1:].split(',') for e in lit('const ZYT={};for(const e of ').split('|') if e}
import os
json.dump({'WD': WD, 'ZYT': ZYT}, open(os.path.join(os.path.dirname(out) or '.', 'zhuyin-dict.json'), 'w', encoding='utf-8'), ensure_ascii=False)
for L in lessons:
    bad = [c['char'] for c in L['chars'] if not c['strokeCheck']]
    print(L['id'], L['term'], L['title'], len(L['chars']), ''.join(c['char'] for c in L['chars']), '筆畫數不符:', bad)
