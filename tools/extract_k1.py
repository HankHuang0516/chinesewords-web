"""從 kids-chinese（leyleyaiink/kids-chinese）抽出康軒一上第 1～6 課的字庫。
用法：python3 -I tools/extract_k1.py <kids-chinese 的 clone> data/k1-lessons.json
（同一個資料夾也會寫 zhuyin-dict.json：注音詞典，給 build_lessons.py 自動標注音）
只取注音、部首、筆畫數和語詞；筆順由 build_lessons.py 從課檔現有的拿（tools/stroke_source.py）。"""
import json, sys, re
src, out = sys.argv[1], sys.argv[2]
t = open(src + '/index.html', encoding='utf-8').read()
dec = json.JSONDecoder()
def const(name):
    i = t.index('const ' + name + '=') + len('const ' + name + '=')
    return dec.raw_decode(t, i)[0]
LV = const('LV')
GLOSS = const('GLOSS')
lessons = []
for L in LV['k']:
    if L['g'] != 1 or not (1 <= L['l'] <= 6):
        continue
    chars = []
    for c in L['c']:
        ch = c['c']
        gl = GLOSS.get(ch, {}).get(c['z'])
        chars.append({
            'char': ch, 'zhuyin': c['z'], 'radical': c['b'], 'strokeCount': c['n'],
            'mainWord': c['p'], 'moreWords': c.get('a') or [], 'textbookWords': c['w'],
            'otherReadings': c['o'], 'gloss': [g[0] for g in gl[0]][:3] if gl else [],
        })
    m = re.match(r'第(.)課：(.*)', L['t'])
    lessons.append({'id': f"k1-{L['l']:02d}", 'version': '康軒', 'grade': 1, 'term': '上',
                    'lesson': L['l'], 'title': m.group(2) if m else L['t'], 'chars': chars})
meta = {'source': 'https://github.com/leyleyaiink/kids-chinese (commit d77fe5c39, 2026-12-09)',
        'note': '生字表來自教育部教育百科生字詞彙表（115 學年度上學期）；注音、部首、筆畫依《國語小字典》。課文內容不收（有著作權）。'}
json.dump({'meta': meta, 'lessons': lessons}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def lit(prefix):
    i = t.index(prefix) + len(prefix); q = t[i]; j = t.index(q, i + 1); return t[i+1:j]
WD = dict(e.split(':', 1) for e in lit('const WD={};let WDMAX=1;for(const e of ').split('|') if ':' in e)
ZYT = {e[0]: e[1:].split(',') for e in lit('const ZYT={};for(const e of ').split('|') if e}
import os
json.dump({'WD': WD, 'ZYT': ZYT}, open(os.path.join(os.path.dirname(out) or '.', 'zhuyin-dict.json'), 'w', encoding='utf-8'), ensure_ascii=False)
for L in lessons:
    print(L['id'], L['title'], len(L['chars']), ''.join(c['char'] for c in L['chars']))
