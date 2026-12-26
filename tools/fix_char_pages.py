"""生字頁的「幾畫」、筆順、「另一個讀音」：把定稿套到 public/content。

由 tools/fix_ruby.py 呼叫（套用、--check 都會跑到），也可以單獨跑：
  python3 tools/fix_char_pages.py [根目錄] [--check]

- data/stroke-fixes.json：每個字的標準筆畫數（counts）、要換的筆順（copy 抄別課，copy_same_count 是筆數一樣但字形不同也要抄的；patched 本專案補的）、
  要改的描寫中線（median_fixes）。
  筆數已經相符的筆順不動。套完一定是「幾畫＝筆順筆數」，同一個字全站一樣。
- data/stroke-order.json：筆順的先後和方向照教育部標準（tools/stroke_order.py）。
- data/stroke-shapes.json：字形照標準要改的那幾筆（次的提、化不穿出去、真是「十」頭……），排好先後再換上。
- data/stroke-frozen.json：g0v 筆順現在用在哪些課的哪些字，只減不增；新的字只有 g0v 的會列出來，不自動採用。
- data/other-readings.json：沒有例詞的讀音補例詞或拿掉。
只動 strokeCount／hanziWriter／strokeCheck／strokeNote／otherReadings；--check 有任何一處不一樣就列出來。
"""
import json, os, re, sys

import stroke_order

PATCHED_NOTE = '筆順照教育部標準字體，由 hanzi-writer-data 的筆畫改作（data/stroke-fixes.json）'

def _stale(note, want):
    """「字典 13 畫、筆順 12 筆」這種說明，筆數改對之後就不成立了。"""
    if not note or '字典' not in note: return False
    return any(int(k) != want for k in re.findall(r'\d+', re.sub(r'@[\d.]+|《.*?》', '', note)))

def _load(root, name):
    path = os.path.join(root, name)
    return json.load(open(path, encoding='utf-8')) if os.path.exists(path) else None

def fix_order(c, spec, order, g0v, refs):
    hw = c.get('hanziWriter')
    if not hw or c['char'] in spec['patched']: return
    new = stroke_order.standard(c['char'], hw, order, g0v, refs)
    if isinstance(new, str): return new
    if new[1] != hw['medians']: c['hanziWriter'] = {**hw, 'strokes': new[0], 'medians': new[1]}

def fix_shape(c, shapes):
    """字形照標準的那幾筆，直接換成 data/stroke-shapes.json 裡的（先後排好之後才換，筆號才對得上）。"""
    new = shapes.get(c['char']); hw = c.get('hanziWriter')
    if not new or not hw: return
    strokes, medians = list(hw['strokes']), list(hw['medians'])
    for k, (outline, median) in new.items(): strokes[int(k) - 1], medians[int(k) - 1] = outline, median
    if (strokes, medians) != (hw['strokes'], hw['medians']): c['hanziWriter'] = {**hw, 'strokes': strokes, 'medians': medians}

def fix_strokes(c, spec, counts, copies):
    ch = c['char']; want = counts.get(ch)
    if want is None: return f'{ch} 不在 data/stroke-fixes.json 的 counts，先查《簡編本》筆畫數補上'
    hw = c.get('hanziWriter') or {}
    if len(hw.get('strokes') or []) != want or ch in spec['patched'] or ch in spec['copy_same_count']:
        new = spec['patched'].get(ch) or copies.get(ch)
        if not new or len(new['strokes']) != want: return f'{ch} 標準 {want} 畫，筆順 {len(hw.get("strokes") or [])} 筆，沒有可換的筆順'
        c['hanziWriter'] = {**hw, 'strokes': new['strokes'], 'medians': new['medians']}
        if ch in spec['patched']: c['strokeNote'] = PATCHED_NOTE
    for f in spec['median_fixes']:
        if f['char'] == ch:
            c['hanziWriter']['medians'] = [f['new'] if i == f['stroke'] - 1 and m == f['old'] else m for i, m in enumerate(c['hanziWriter']['medians'])]
    if c['strokeCount'] != want: c['strokeCount'] = want
    if not c.get('strokeCheck'): c['strokeCheck'] = True
    if ch not in spec['patched'] and _stale(c.get('strokeNote'), want): del c['strokeNote']

def fix_other(c, spec):
    out = []
    for o in c.get('otherReadings') or []:
        z, words = (o, []) if isinstance(o, str) else (o[0], list(o[1] or []) if len(o) > 1 else [])
        hit = next((r for r in spec['replace'] if r[:3] == [c['char'], z, words]), None)
        if hit: words = list(hit[3])
        if not words and (hit or z in spec['drop'].get(c['char'], [])): continue
        out.append([z, words or list(spec['fill'].get(c['char'], {}).get(z, []))])
    empty = [z for z, words in out if not words]
    if out != (c.get('otherReadings') or []): c['otherReadings'] = out
    if empty: return f"{c['char']} 另一個讀音 {'、'.join(empty)} 沒有例詞，在 data/other-readings.json 補例詞或拿掉"

def run(root='.', check=False):
    strokes, others = _load(root, 'data/stroke-fixes.json'), _load(root, 'data/other-readings.json')
    order = _load(root, 'data/stroke-order.json'); frozen = _load(root, 'data/stroke-frozen.json')
    shapes = (_load(root, 'data/stroke-shapes.json') or {'chars': {}})['chars']
    if not strokes or not others: return []   # 測試用的小資料夾沒有這兩份清單
    content = os.path.join(root, 'public/content')
    counts = {ch: int(k) for k, chars in strokes['counts'].items() for ch in chars}
    lessons = {}
    for name in sorted(os.listdir(content)):
        if not name.endswith('.json') or name in ('index.json', 'search-words.json'): continue
        raw = open(os.path.join(content, name), encoding='utf-8').read(); lesson = json.loads(raw)
        if isinstance(lesson, dict) and 'chars' in lesson: lessons[name] = (raw, lesson)
    copies = {}
    for ch, src in strokes['copy'].items():
        for c in lessons.get(src + '.json', ('', {'chars': []}))[1]['chars']:
            if c['char'] == ch: copies[ch] = c['hanziWriter']
    g0v, refs = {}, {}
    for _, lesson in lessons.values():
        for c in lesson['chars']:
            m = (c.get('hanziWriter') or {}).get('medians')
            if m and len(m) == counts.get(c['char']): (g0v if stroke_order.from_g0v(m) else refs).setdefault(c['char'], m)
    refs.update(g0v)
    problems = []
    for name, (raw, lesson) in lessons.items():
        before = json.dumps(lesson, ensure_ascii=False); todo = []
        for c in lesson['chars']:
            was = json.dumps(c, ensure_ascii=False)
            todo += [f'{name} {p}' for p in (fix_strokes(c, strokes, counts, copies), order and fix_order(c, strokes, order, g0v, refs), fix_shape(c, shapes), fix_other(c, others)) if p]
            if check and json.dumps(c, ensure_ascii=False) != was: todo.append(f"{name} {c['char']} 幾畫／筆順／另一個讀音跟定稿不一樣")
        extra = [c['char'] for c in lesson['chars'] if stroke_order.from_g0v((c.get('hanziWriter') or {}).get('medians') or [[[1, 0]]]) and c['char'] not in frozen['cards'].get(lesson['id'], '')] if frozen else []
        if extra: todo.append(f"{name} {'、'.join(extra)} 用了 g0v 的筆順，不再增加：先用 hanzi-writer-data，沒有就自己補（tools/build_stroke_fixes.py）")
        problems += todo
        if check or json.dumps(lesson, ensure_ascii=False) == before: continue
        line = raw.split('\n')[1] if '\n' in raw else ''
        with open(os.path.join(content, name), 'w', encoding='utf-8') as f:
            f.write(json.dumps(lesson, ensure_ascii=False, indent=len(line) - len(line.lstrip()) or 1) + ('\n' if raw.endswith('\n') else ''))
        if not todo: problems.append(f'{name} 已套用')
    return problems

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; check = '--check' in sys.argv
    out = run(args[0] if args else '.', check)
    for p in out: print(p)
    bad = [p for p in out if not p.endswith('已套用')]
    print(f"{'FAIL' if bad else 'PASS'} 幾畫、筆順、另一個讀音：{len(bad)} 處要處理")
    sys.exit(1 if bad else 0)
