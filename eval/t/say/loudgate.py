import sys, os, json, shutil, collections, hashlib, subprocess, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from loudness import fix, gate
S = os.path.dirname(os.path.abspath(__file__)) + '/'
RP = '--report' in sys.argv
a = [x for x in sys.argv[1:] if x != '--report']
k, b = (a[0], a[1:])
rd = lambda p: json.load(open(p, encoding='utf-8'))
C = collections.Counter()
out = []
seen = {}

def wr(p, o):
    if not RP:
        open(p + '.t', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, indent=0))
        os.replace(p + '.t', p)
LED = S + 'loud-ok.jsonl'
sha = lambda B: hashlib.sha1(b'blob %d\x00' % len(B) + B).hexdigest()

def note(f, how):
    with open(LED, 'a', encoding='utf-8') as h:
        h.write(json.dumps({'blob': sha(open(f, 'rb').read()), 'f': f, 'how': how, 't': time.strftime('%m/%d %H:%M')}, ensure_ascii=False) + '\n')

def ship(W, head):
    g = lambda *a: subprocess.run(['git', '-C', W, *a], capture_output=True, check=True).stdout
    base = g('merge-base', 'origin/art/b-impl', head or 'HEAD').decode().strip()
    ok = {json.loads(l)['blob'] for l in open(LED, encoding='utf-8')} if os.path.exists(LED) else set()
    rows = g('diff', '--raw', '--no-renames', '--no-abbrev', '-z', '--diff-filter=AM', *(['--cached', base] if head is None else [base, head]), '--', 'public/voice').decode().split('\x00')
    live = {q.split()[2] for q in g('ls-tree', '-r', base, 'public/voice').decode().split('\n') if q}
    F = [(r.split()[3], f) for r, f in zip(rows[::2], rows[1::2]) if f.endswith('.mp3') and (not f.startswith('public/voice/companions/'))]
    miss = [f for o, f in F if o not in live and o not in ok]
    print(f'音量檢查紀錄：錄音 {len(F)} 支，缺 {len(miss)} 支', *[' ' + f for f in miss[:20]], sep='\n' if miss else ' ')
    raise SystemExit(1 if miss else 0)

def one(f):
    if f in seen:
        return seen[f]
    if not os.path.exists(f):
        raise SystemExit(f'找不到成品 {f}')
    s, w, _ = gate(f)
    st = None
    if not RP and s == '不過':
        d = os.path.dirname(f) + '/pre-loud/'
        os.makedirs(d, exist_ok=True)
        t = d + os.path.basename(f) + '.new'
        try:
            r = fix(f, t)
            st = r['k']
            if st and any(st) and (not r['why']):
                shutil.copy2(f, d + os.path.basename(f))
                os.replace(t, f)
                s, w = ('過', [])
                C['調過才過'] += 1
            else:
                w = r['why'] or w
        except ValueError as e:
            w = [str(e)]
        if os.path.exists(t):
            os.remove(t)
    if s == '過' and (not RP):
        note(f, '過')
    C[s] += 1
    seen[f] = {'ok': s == '過', 'k': st, 'why': w}
    s != '過' and out.append((os.path.basename(f), s, '；'.join(w)))
    return seen[f]
say = lambda r: '音量 ' + '；'.join(r['why'])
if k == 'files':
    print(json.dumps({f: one(f) for f in b}, ensure_ascii=False))
    raise SystemExit(0)
b = b[0]
CW = '/Volumes/ProjectsData/worktrees-voice/cw-ver'
if k == 'diff':
    ship(b, None)
if k == 'pr':
    subprocess.run(['git', '-C', CW, 'fetch', '-q', 'origin', 'art/b-impl', f'+refs/pull/{int(b)}/head:refs/tmp/loud-pr'], check=True)
    ship(CW, 'refs/tmp/loud-pr')
if k == 'qball':
    D = S + f'qball/{b}/'
    F = rd(D + 'final.json')
    R = {r['id'] for r in rd(D + 'rows.json')}
    for q in rd(D + 'q.json'):
        x = F.get(q['q'], {})
        if not x.get('ok'):
            continue
        for f in [D + f"fin/{q['q']}.mp3"] + [D + f'out/{p[1]}.mp3' for p in q['P'] if p[0] == 'row' and p[1] in R]:
            r = one(f)
            if not r['ok']:
                x.update(ok=False, why=say(r))
    skip = sorted({i for q in rd(D + 'q.json') if F.get(q['q'], {}).get('ok') for p in q['P'] if p[0] == 'body' for i in [p[1]['row']] if i in R and os.path.exists(D + f'out/{i}.mp3') and (not one(D + f'out/{i}.mp3')['ok'])})
    wr(D + 'sentskip.json', skip)
    print('例句音量不合、不換', len(skip), skip[:20])
    wr(D + 'final.json', F)
    print(b, '題還過', sum((v['ok'] for v in F.values())), '/', len(F))
elif k == 'ding':
    D = S + f'ding1227/{b}/'
    X = rd(D + 'state.json')
    for i, x in X.items():
        if x.get('ok'):
            r = one(D + f'out/{i}.mp3')
            if not r['ok']:
                x.update(ok=False, why=say(r))
    wr(D + 'state.json', X)
elif k == 'dir':
    D = b.rstrip('/') + '/'
    P = rd(D + 'pages.json')
    for i, x in P.items():
        if not x['why']:
            r = one(D + f'out/{i}.mp3')
            if not r['ok']:
                x['why'] = [say(r)]
    wr(D + 'pages.json', P)
else:
    raise SystemExit('不認得 ' + k)
print('音量驗收', b, dict(C))
[print(' 不放行', *q) for q in out[:60]]
