"""生字卡逐張定稿：把 data/card-fixes.json 套到 public/content。

由 tools/fix_ruby.py 呼叫（套用、--check 都會跑到），也可以單獨跑：
  python3 tools/fix_cards.py [根目錄] [--check]

- readings：字卡的音改成例詞的音。mainWord／moreWords／textbookWords 裡跟新的音不合的詞拿掉
  （它們放在「另一個讀音」），代表詞沒了就用第一個拼詞；聽寫註記的音一起改。
- words：拼詞換詞（有寫 only 的只換那一張卡），代表詞、延伸詞、課本詞裡的同一個詞一起換；別張卡延伸詞裡的舊詞也拿掉。
- sentences：例句、同一題測驗、題庫題幹與答案、聽寫一起換。
- unfit：不適合小孩的詞，從代表詞、延伸詞、課本詞拿掉（有寫 new 就換成那個詞）；拼詞裡還有就列出來，
  因為拼詞要有錄音和圖，要用 words 換（recording＝正在等錄音，先不報）。有寫 only 的只管那幾課。
- says：字卡念的那一句（say），全部課裡同一個字、同一句的都換；有寫 lesson 的只換那一課。
只動清單上寫的那幾張；--check 有任何一處不一樣就列出來。
"""
import json, os, sys

norm = lambda z: (z or '').replace('˙', '·')

def _pairs(c):
    return [p for p in [c.get('mainWord')] + list(c.get('moreWords') or []) if p]

def fix_reading(c, row, dictation, look):
    ch, want = row['char'], row['zhuyin']
    def ok(word, z):
        z = (z or look(word) or '').split('.')
        if len(z) != len(word): return True
        return any(norm(z[i]) == norm(want) for i, x in enumerate(word) if x == ch)
    first = c['words'][0]
    pair = [first['w'], '.'.join(r['z'] or '' for r in first['ruby'])]
    moved = {w for _, ws in row['other'] for w in ws}
    own = {w['w']: '.'.join(r['z'] or '' for r in w['ruby']) for w in c['words']}   # 這張卡自己的拼詞怎麼標
    # 詞的注音以查到的字典為準（舊資料把「哪個」標成 ㄍㄜˋ）
    fresh = lambda p: [p[0], look(p[0]) or (p[1] if len(p) > 1 else '')]
    c['zhuyin'] = want
    c['otherReadings'] = [[z, list(ws)] for z, ws in row['other']]
    main = c.get('mainWord')
    c['mainWord'] = fresh(main) if main and main[0] not in moved and ok(*fresh(main)) else pair
    for w in c['words']:
        if w['w'] == row.get('main'): c['mainWord'] = [w['w'], '.'.join(r['z'] or '' for r in w['ruby'])]
    c['moreWords'] = [fresh(p) for p in c.get('moreWords') or [] if p[0] not in moved and ok(*fresh(p))]
    c['textbookWords'] = [w for w in c.get('textbookWords') or [] if w not in moved and ok(w, own.get(w) or look(w))]
    for d in dictation:
        if d.get('target') != ch: continue
        for z, _ in row['other']:
            d['line'] = d['line'].replace(f'（{ch}{z}）', f'（{ch}{want}）')
        if d.get('zhuyin'): d['zhuyin'] = want

def fix_word(lesson, row):
    zs = row['zhuyin'].split('.')
    pair = [row['new'], row['zhuyin']]
    for c in lesson['chars']:
        if c['char'] == row['char']:
            for w in c['words']:
                if w['w'] == row['old']:
                    w['w'] = row['new']; w['ruby'] = [{'c': x, 'z': z} for x, z in zip(row['new'], zs)]
            if (c.get('mainWord') or [None])[0] == row['old']: c['mainWord'] = pair
            more = [pair if m[0] == row['old'] else m for m in c.get('moreWords') or []]
            seen = {(c.get('mainWord') or [None])[0]}
            c['moreWords'] = [m for m in more if not (m[0] in seen or seen.add(m[0]))]
            c['textbookWords'] = [row['new'] if w == row['old'] else w for w in c.get('textbookWords') or []]
    for d in lesson.get('dictation') or []:   # 詞的聽寫註記一起改（呱呱 ㄍㄨ ㄍㄨ -> ㄍㄨㄚ ㄍㄨㄚ）
        if row.get('only') and d.get('target') == row['new'] and d.get('zhuyin'): d['zhuyin'] = ' '.join(zs)

def fix_unfit(c, rows):
    bad = {r['old']: r for r in rows}
    main = c.get('mainWord')
    if main and main[0] in bad:
        first = c['words'][0]
        c['mainWord'] = [first['w'], '.'.join(r['z'] or '' for r in first['ruby'])]
    have = {(c.get('mainWord') or [None])[0]} | {w['w'] for w in c['words']}
    keep = []
    for m in c.get('moreWords') or []:
        r = bad.get(m[0])
        if not r: keep.append(m)
        elif r.get('new') and r['new'] not in have | {k[0] for k in keep}: keep.append([r['new'], r['zhuyin']])
    # 換上來的代表詞本來就在延伸詞裡：不要同一張卡出現兩次
    c['moreWords'] = [m for m in keep if not (main and main[0] in bad and m[0] == c['mainWord'][0])]
    c['textbookWords'] = [w for w in c.get('textbookWords') or [] if w not in bad]
    return [w['w'] for w in c['words'] if w['w'] in bad and not bad[w['w']].get('recording')]

def fix_sentence(lesson, row):
    ch, old, new = row['char'], row['old'], row['new']
    zs = row['zhuyin'].split('.')
    ruby = [{'c': x, 'z': z} for x, z in zip(new, zs)]
    end = lambda s: s[len(old):] if s.startswith(old) else ''
    known = {x['char'] for x in lesson['chars']}
    for c in lesson['chars']:
        for s in c['sentences']:
            if c['char'] == ch and s['text'].startswith(old):
                tail = end(s['text'])
                s['ruby'] = ruby + [{'c': x, 'z': None} for x in tail]
                s['text'] = new + tail
                s['art'] = s['art'].replace(old, new)
                s['unlearned'] = sorted({x for x in new if x not in known})
    for q in lesson['quizzes']:
        for it in q['items']:
            if it['answer'] == ch and it['sentence'].startswith(old):
                tail = end(it['sentence'])
                it['ruby'] = ruby + [{'c': x, 'z': None} for x in tail]
                it['sentence'] = new + tail
                it['blank'] = new.index(ch)
                it['art'] = it['art'].replace(old, new)
    a = row['answer']
    for b in lesson.get('quizBank') or []:
        if b.get('target') == ch and old in b['stem']:
            b['stem'] = b['stem'].replace(old, new)
            b['options'] = [a['new'] if o == a['old'] else o for o in b['options']]
            b['answer'] = a['new'] if b['answer'] == a['old'] else b['answer']
    for d in lesson.get('dictation') or []:
        if d.get('target') == ch: d['line'] = f"{ch}{a['new']}。{new}。"

def run(root='.', check=False):
    from shared_data import load_json_shared
    load = lambda p: load_json_shared(p, root)
    if not os.path.exists(os.path.join(root, 'data/card-fixes.json')): return []   # 測試用的小資料夾沒有這份清單
    spec = load('data/card-fixes.json')
    concised = load('data/ruby-concised.json')['words']; own = load('data/ruby-word-overrides.json'); wd = load('data/zhuyin-dict.json')['WD']
    def look(w):
        z = own.get(w) or concised.get(w) or wd.get(w)
        return z[0] if isinstance(z, list) else z
    gone = {r['old'] for r in spec['words'] if len(r['old']) > 1 and not r.get('only')} - {'枯死'}   # 「死」那張卡還用枯死（老樹枯死了）
    ids = sorted({r['lesson'] for k in ('readings', 'words', 'sentences') for r in spec[k]})
    problems = []
    content = os.path.join(root, 'public/content')
    for name in sorted(os.listdir(content)):
        if not name.endswith('.json') or name in ('index.json', 'search-words.json'): continue
        path = os.path.join(content, name); raw = open(path, encoding='utf-8').read()
        lesson = json.loads(raw)
        if not isinstance(lesson, dict) or 'chars' not in lesson: continue
        before = json.dumps(lesson, ensure_ascii=False)
        mine = lambda k: [r for r in spec[k] if r['lesson'] == lesson['id']]
        for r in mine('sentences'): fix_sentence(lesson, r)
        for r in mine('words'): fix_word(lesson, r)
        for r in mine('readings'):
            for c in lesson['chars']:
                if c['char'] == r['char']: fix_reading(c, r, lesson.get('dictation') or [], look)
        for c in lesson['chars']:
            rows = [r for r in spec.get('unfit', []) if lesson['id'] in r.get('only', [lesson['id']])]
            for w in fix_unfit(c, rows) if rows else []:
                problems.append(f"{name} 「{c['char']}」的拼詞「{w}」不適合小孩，要用 words 換")
            for r in spec.get('says', []):
                if c['char'] == r['char'] and c.get('say') == r['old'] and r.get('lesson', lesson['id']) == lesson['id']: c['say'] = r['new']
            if any(m[0] in gone for m in c.get('moreWords') or []): c['moreWords'] = [m for m in c['moreWords'] if m[0] not in gone]
        if json.dumps(lesson, ensure_ascii=False) == before: continue
        problems.append(f"{name} 生字卡跟 data/card-fixes.json 不一樣")
        if not check:
            line = raw.split('\n')[1] if '\n' in raw else ''
            indent = len(line) - len(line.lstrip()) or 1
            with open(path, 'w', encoding='utf-8') as f:
                f.write(json.dumps(lesson, ensure_ascii=False, indent=indent) + ('\n' if raw.endswith('\n') else ''))
    missing = [i for i in ids if not os.path.exists(os.path.join(content, i + '.json'))]
    return problems + [f'{i} 課檔不存在' for i in missing]

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = run(args[0] if args else '.', '--check' in sys.argv)
    for p in out: print(p)
    print(f"{'FAIL' if out and '--check' in sys.argv else 'PASS'} 生字卡定稿：{len(out)} 課")
    sys.exit(1 if out and '--check' in sys.argv else 0)
