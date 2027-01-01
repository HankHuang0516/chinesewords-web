import json, re, subprocess, hashlib, glob, collections, os, functools
T = os.environ.get('TTS_DIR', '/Volumes/ProjectsData/tts')
REF = os.environ.get('BIND_REF', 'origin/art/b-impl')
W = os.environ.get('BIND_REPO', '/Volumes/ProjectsData/worktrees-voice/cw-ver')
HAN = re.compile('[一-鿿]')
FROZEN = 'e0608593628c29e6975436d541e076bc2571c8bb48733d653d1a9a10d73ce70a'
EXTRA = 'c2c1d43223d0bb7411fe5cb80961c545e80e4d2df8c3e35f416f2ce73aa61c81'
CONTENT = re.compile('public/content/(hanlin|nani)-g\\d-[ab]-l\\d+\\.json$')
RUN = ('一致', '改文')
git = lambda *a: subprocess.check_output(['git', '-C', W, *a])
H = lambda x: hashlib.sha256(x if isinstance(x, bytes) else json.dumps(x, ensure_ascii=False, sort_keys=True).encode()).hexdigest()

def filesha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 22), b''):
            h.update(b)
    return h.hexdigest()

def cats(paths):
    r = subprocess.run(['git', '-C', W, 'cat-file', '--batch'], input='\n'.join(paths).encode() + b'\n', stdout=subprocess.PIPE, check=True).stdout
    o = {}
    i = 0
    for p in paths:
        e = r.index(b'\n', i)
        n = int(r[i:e].split()[2])
        o[p] = r[e + 1:e + 1 + n]
        i = e + 2 + n
    return o

def old():
    o = {}
    for f in sorted(glob.glob(T + '/batch809/manifest/*.jsonl')):
        for l in open(f, encoding='utf-8'):
            r = json.loads(l)
            o[r['id']] = r
    return o

class Now:

    def __init__(s, ref=REF, fetch=False):
        if fetch:
            git('fetch', '-q', 'origin', 'art/b-impl')
        s.commit = git('rev-parse', ref + '^{commit}').decode().strip()
        assert re.fullmatch('[0-9a-f]{40}', s.commit)
        names = git('ls-tree', '-r', '--name-only', s.commit, 'public/voice', 'public/content', 'docs/voice').decode().split('\n')
        s.files = {}
        for p in names:
            m = re.search('public/voice/((?:hanlin|nani)-[^/]+/([^/]+)\\.mp3)(?:\\.b64)?$', p)
            if m:
                s.files[m[2]] = m[1]
        idx = [p for p in names if re.fullmatch('public/voice/[^/]+/index\\.json', p)]
        con = [p for p in names if CONTENT.search(p)]
        B = cats([s.commit + ':' + p for p in idx + con + ['docs/voice/teacher-files-20261225.txt']])
        s.texts = collections.defaultdict(set)
        s.byt = collections.defaultdict(set)
        for p in idx:
            for t, f in json.loads(B[s.commit + ':' + p])['files'].items():
                i = f.split('/')[-1].replace('.mp3.b64', '').replace('.mp3', '')
                s.texts[i].add(t)
                s.byt[t].add(i)
        s.teacher = {l.strip() for l in B[s.commit + ':docs/voice/teacher-files-20261225.txt'].decode().split('\n') if l.strip()}
        s.z = collections.defaultdict(set)
        s.pages = []

        def walk(x):
            if isinstance(x, dict):
                r = x.get('ruby')
                if isinstance(r, list) and r and isinstance(r[0], dict) and ('c' in r[0]):
                    z = tuple((q['z'] for q in r if q.get('z')))
                    c = ''.join((q['c'] for q in r))
                    n = HAN.findall(c)
                    if len(n) == len(z):
                        s.z[''.join(n)].add(z)
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                [walk(v) for v in x]
        s.content = {}
        for p in con:
            d = json.loads(B[s.commit + ':' + p])
            walk(d)
            s.content[p.split('/')[-1][:-5]] = d
            for n, g in enumerate(d['story']['pages'], 1):
                s.pages.append({'lesson': p.split('/')[-1][:-5], 'page': n, 'text': g['text'], 'z': [q['z'] for q in g['ruby'] if q.get('z')]})
        s.old = old()
        assert len(s.old) == 23765, len(s.old)
        s.cls = {}
        for i, r in s.old.items():
            if i in s.files:
                t = s.texts.get(i)
                s.cls[i] = '一致' if t and r['text'] in t else '改文' if t else '有檔無索引'
            else:
                s.cls[i] = '共用' if s.byt.get(r['text'], set()) - {i} else '刪除'
        for i in s.files:
            if i not in s.old:
                s.cls[i] = '新增'
        fz = open(T + '/batch809/frozen-ids.txt', 'rb').read()
        assert H(fz) == FROZEN, '凍結清單被改過'
        s.frozen = FROZEN
        e = T + '/batch809/frozen3-story31.json'
        s.extra = {}
        if os.path.exists(e):
            eb = open(e, 'rb').read()
            assert H(eb) == EXTRA, '31 頁的凍結清單被改過'
            s.extra = {r['id']: r for r in json.loads(eb)['pages']}
        s.list_sha = H(sorted(([i, c, sorted(s.texts.get(i, ())), sorted(map(list, s.zof(i)))] for i, c in s.cls.items())))

    def zof(s, i):
        return {z for t in s.texts.get(i, ()) for z in s.z.get(''.join(HAN.findall(t)), ())}

    def allow(s, i, text, z):
        c = s.cls.get(i, '不在清單')
        x = s.extra.get(i)
        if x and (i not in s.files or c == '新增'):
            if (text, list(z)) != (x['text'], x['z']):
                return (False, '排除：和凍結的補頁不同')
            return (True, '補頁') if any(((p['lesson'], p['page']) == (x['lesson'], x['page']) and p['text'] == text and (p['z'] == list(z)) for p in s.pages)) else (False, '排除：現版這一頁已經換過')
        if c not in RUN:
            return (False, '排除：' + c)
        if text not in s.texts[i]:
            return (False, '排除：現版這個檔念的不是這一句')
        q = s.z.get(''.join(HAN.findall(text)))
        if not q:
            return (False, '排除：現版沒有逐字標音')
        if tuple(z) not in q:
            return (False, '排除：標音和現版不同')
        return (True, c)
MODEL_DIRS = ('models--MediaTek-Research--BreezyVoice', 'models--MediaTek-Research--BreezyVoice-300M')
CACHE = T + '/batch809/bind-model.json'

@functools.lru_cache(None)
def engine(tag):
    C = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    M = {}
    for d in MODEL_DIRS:
        for p in sorted(glob.glob(f'{T}/hf-cache/hub/{d}/snapshots/*/**/*', recursive=True)):
            if not os.path.isfile(p):
                continue
            q = os.path.realpath(p)
            st = os.stat(q)
            k = f'{q}|{st.st_size}|{int(st.st_mtime)}'
            C[k] = C.get(k) or filesha(q)
            M[p.split('/hub/')[1]] = C[k]
    json.dump(C, open(CACHE, 'w'), indent=0)
    P = [T + '/say/fast/gen_auto.py', T + '/say/fast/gen_lean.py', T + '/say/k1029/gen_multi.py', T + '/gen_fast.py', T + '/slowrate.py', T + '/voicelib.py']
    return {'model': H(M), 'ref': filesha(T + '/refs/teacher.wav'), 'params': H([tag, {os.path.basename(p): filesha(p) for p in P}])}

def key(text, z, eng):
    return H({'text': text, 'z': list(z), **eng})

def bind(now, i, text, z, eng, out=None):
    return {'commit': now.commit, 'frozen': now.frozen, 'list': now.list_sha, 'text': text, 'z': list(z), **eng, 'key': key(text, z, eng), 'out': filesha(out) if out else None}

def check(now, i, b, eng, out):
    if not b:
        return '沒有綁來源'
    if b.get('frozen') != now.frozen:
        return '凍結清單不同'
    ok, why = now.allow(i, b['text'], b['z'])
    if not ok:
        return why
    if b['key'] != key(b['text'], b['z'], eng):
        return '模型、參考音或參數換過'
    if not os.path.exists(out):
        return '成品不見'
    if filesha(out) != b['out']:
        return '成品雜湊不符'
    return ''
if __name__ == '__main__':
    n = Now(fetch=True)
    print(n.commit, '當版清單', n.list_sha)
    print(dict(collections.Counter(n.cls.values())))
