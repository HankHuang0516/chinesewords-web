import sys, os, re, json, glob, time, signal, hashlib, subprocess, collections, argparse
T = os.environ.get('TTS_DIR', '/Volumes/ProjectsData/tts')
sys.path.insert(0, T)
B = T + '/batch809'
PY = T + '/venv-breezy/bin/python'
FF = '/opt/homebrew/bin/ffmpeg'
ENV = {**os.environ, 'HF_HOME': T + '/hf-cache', 'PYTHONUTF8': '1', 'HF_HUB_OFFLINE': '1'}
SEEDS = [41, 42, 43, 777, 2026, 7, 57]
KINDS = ['story', 'sent']
SR = 24000
STATE = B + '/state.jsonl'
[os.makedirs(B + d, exist_ok=True) for d in ('/wav', '/out', '/tmp', '/log', '/slow', '/tmps')]
from slowrate import target
import bind809 as BD
ZH = re.compile('[\\u4e00-\\u9fff]')
SYL = re.compile('˙?[\\u3105-\\u3129]+[ˊˇˋ˙]?')
kind = lambda i: i.split('-')[-2]
lesson = lambda i: i.rsplit('-', 2)[0]
GO = T + '/say/GO-809'
SPEC = 'v2-poly'
spec = lambda r: hashlib.sha256(json.dumps([SPEC + '-slow1', r['text'], r['z']], ensure_ascii=False).encode()).hexdigest()[:16]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()

def state():
    s = {}
    if os.path.exists(STATE):
        for l in open(STATE, encoding='utf-8'):
            try:
                r = json.loads(l)
                s[r['id']] = r
            except ValueError:
                pass
    return s

def put(r):
    r['at'] = time.strftime('%Y-%m-%d %H:%M:%S')
    f = open(STATE, 'a', encoding='utf-8')
    f.write(json.dumps(r, ensure_ascii=False) + '\n')
    f.flush()
    os.fsync(f.fileno())
    f.close()
BARE = lambda z: z.replace('˙', '').rstrip('ˊˇˋ')

def soft(text, a, b):
    h = ZH.findall(text)
    return len(a) == len(b) == len(h) and all((x == y or c in '一不' or ('˙' in x and '˙' in y and (BARE(x) == BARE(y))) or (('˙' in x) != ('˙' in y) and BARE(x) == BARE(y)) for c, x, y in zip(h, a, b)))

def rows():
    src = {}
    for f in glob.glob(T + '/src-manifest/manifest*.json'):
        if 'provenance' in f:
            continue
        o = json.load(open(f))
        it = o if isinstance(o, list) else next((o[k] for k in ('entries', 'items', 'clips', 'voices') if isinstance(o.get(k), list)), None) or [dict(v, id=k) for k, v in o.items() if isinstance(v, dict)]
        for x in it:
            src[x['id']] = x
    q = {re.sub('[^\\u4e00-\\u9fff]', '', d['t']) for d in json.load(open(T + '/ruby-diff.json'))}
    ok829 = set(json.load(open(B + '/cleared-829.json'))) if os.path.exists(B + '/cleared-829.json') else set()
    R = []
    for f in sorted(glob.glob(B + '/manifest/*.jsonl')):
        for l in open(f, encoding='utf-8'):
            r = json.loads(l)
            if kind(r['id']) not in KINDS:
                continue
            z = SYL.findall((src.get(r['id']) or {}).get('zhuyin') or '')
            hz = ZH.findall(r['text'])
            why = ''
            if re.search('[0-9A-Za-z\\u3105-\\u3129□／]', r['text']):
                why = '有數字、英文、注音或空格，要另外處理'
            elif len(z) != len(hz):
                why = '清單沒有逐字標音'
            elif re.match('hanlin-g3-[ab]-l\\d+-story', r['id']):
                why = '24 課故事是同一篇，要重寫（12/25 看畫面第 1 件），寫好再錄'
            elif ''.join(hz) in q and r['id'] not in ok829:
                why = '標音有疑問，等 #829'
            R.append({'id': r['id'], 'text': r['text'], 'file': r['file'], 'z': z, 'held': why})
    F = json.load(open(B + '/final-z.json')) if os.path.exists(B + '/final-z.json') else {}
    for r in R:
        f = F.get(r['id'])
        if not f or f.get('text') != r['text'] or len(f['z']) != len(ZH.findall(r['text'])):
            continue
        if r['held'].startswith(('標音有疑問', '清單沒有逐字標音')):
            r['z'] = f['z']
            r['held'] = ''
            r['second'] = True
        elif not r['held'] and (not soft(r['text'], r['z'], f['z'])):
            r['z'] = f['z']
    R.sort(key=lambda r: (KINDS.index(kind(r['id'])) if False else 0, lesson(r['id']), KINDS.index(kind(r['id'])), r['id']))
    return R
ENG = lambda: BD.engine(SPEC + '-slow1|' + str(SEEDS))

def current(R, now):
    keep, drop = ([], [])
    f = T + '/say/unused-files.json'
    unused = set(json.load(open(f))) if os.path.exists(f) else set()
    for r in R:
        c = now.cls.get(r['id'], '不在清單')
        t = r['text'] if r['text'] in now.texts.get(r['id'], ()) else next(iter(sorted(now.texts.get(r['id'], ()))), r['text'])
        zs = sorted(now.z.get(''.join(ZH.findall(t)), ()))
        z = list(r['z']) if tuple(r['z']) in zs else list(zs[0]) if len(zs) == 1 else r['z']
        ok, why = now.allow(r['id'], t, z)
        if now.files.get(r['id']) in now.teacher:
            ok, why = (False, '線上已是老師錄音，不重錄')
        elif now.files.get(r['id']) in unused:
            ok, why = (False, '程式沒用到（不會播）')
        elif kind(r['id']) == 'story':
            ok, why = (False, '故事由 say/story1202 那七批負責，不重複錄')
        (keep if ok else drop).append({**r, 'text': t, 'z': z, 'cls': c, 'why': '' if ok else why})
    return (keep, drop)

def reuse(now, r, x, eng):
    if x['status'] == 'manual':
        return '' if (x.get('bind') or {}).get('key') == BD.key(r['text'], r['z'], eng) else '沒過的，錄法或標音已換，再試'
    if x['status'] != 'ok':
        return x.get('why') or x['status']
    if (x.get('bind') or {}).get('key') not in (None, BD.key(r['text'], r['z'], eng)):
        return '原文、標音或錄法換過'
    return BD.check(now, r['id'], x.get('bind'), eng, f"{B}/out/{r['file']}")

def frozen(R):
    f = B + '/frozen-ids.txt'
    ids = sorted((r['id'] for r in R if not r['held']))
    if not os.path.exists(f):
        open(f, 'w').write('\n'.join(ids))
    keep = open(f).read()
    assert hashlib.sha256(keep.encode()).hexdigest() == 'e0608593628c29e6975436d541e076bc2571c8bb48733d653d1a9a10d73ce70a', '凍結清單被改過'
    keep = set(keep.split('\n'))
    f2 = B + '/frozen2-ids.txt'
    if os.path.exists(f2):
        keep |= set(open(f2).read().split('\n'))
    return [r for r in R if r['id'] in keep and (not r['held'])]

def split(text, z, most=40):
    parts, cur = ([], '')
    for c in re.split('(?<=[。！？；])|(?<=[：，])', text):
        if cur and (re.search('[。！？；]$', cur) or len(ZH.findall(cur + c)) > most):
            parts.append(cur)
            cur = ''
        cur += c
    if cur:
        parts.append(cur)
    out, k = ([], 0)
    for p in parts:
        n = len(ZH.findall(p))
        if not n:
            if out:
                out[-1]['t'] += p
            continue
        out.append({'t': p, 'z': z[k:k + n], 'gap': 0.45 if re.search('[。！？；」]$', p.strip()) else 0.3})
        k += n
    return out

def homophones():
    D = json.load(open(T + '/zydict.json'))['ZYT']
    C = collections.Counter((c for l in glob.glob(B + '/manifest/*.jsonl') for x in open(l, encoding='utf-8') for c in ZH.findall(json.loads(x)['text'])))
    H = {}
    for c, zs in D.items():
        if len(zs) == 1 and C[c] >= 15:
            H.setdefault(zs[0], []).append(c)
    for z in H:
        H[z] = sorted(H[z], key=lambda c: -C[c])[:4]
    H['ㄓˇ'] = ['紙', '指']
    H['ㄒㄧㄥ'] = ['猩', '腥', '星']
    return H

def feed(p, bad, H, rd=0):
    out, k = ('', 0)
    for c in p['t']:
        if ZH.match(c):
            z = p['z'][k]
            k += 1
            h = [x for x in H.get(z, []) if x != c]
            if h and (c in bad or (c == '只' and z == 'ㄓˇ')):
                c = h[rd % len(h)]
        out += c
    t = re.sub('[「」『』《》（）…—]', '', out).strip()
    return re.sub('[，、：；]$', '。', t) if re.search('[，、：；]$', t) else t if re.search('[。！？]$', t) else t + '。'
LOCKPID = os.path.expanduser('~/.local/share/kids-deploy/cw-deploy.lock/pid')

def deploying(path=None):
    try:
        os.kill(int(open(path or LOCKPID).read().strip()), 0)
        return True
    except PermissionError:
        return True
    except (OSError, ValueError):
        return False

def run_yield(cmd, lock=None, every=3, **kw):
    import polite
    env = {**(kw.pop('env', None) or os.environ), 'HEAVY_LOW': '1'}
    return polite.run('課文配音', cmd, low=True, every=every, env=env, extra_hold=lambda: '兒童 App 部署中' if deploying(lock) else '', **kw)

def run_batch(L, no):
    import numpy as np, hear, librosa
    from splice_zy import load, trim, save
    H = homophones()
    P = {}
    order = {}
    t0 = time.time()
    for r in L:
        order[r['id']] = []
        for n, p in enumerate(split(r['text'], r['z'])):
            k = f"{r['id']}__{n}"
            order[r['id']].append(k)
            P[k] = {**p, 'ok': None, 'bad': set(), 'tries': 0}
    for rd, sd in enumerate(SEEDS):
        if rd == 2:
            for i, ks in order.items():
                for k in list(ks):
                    sub = split(P[k]['t'], P[k]['z'], 1) if not P[k]['ok'] else []
                    if len(sub) < 2:
                        continue
                    new = []
                    for m, q in enumerate(sub):
                        nk = f'{k}.{m}'
                        new.append(nk)
                        P[nk] = {**q, 'gap': P[k]['gap'] if m == len(sub) - 1 else 0.3, 'ok': None, 'bad': set(P[k]['bad']), 'tries': P[k]['tries'] if not m else 0}
                    ks[ks.index(k):ks.index(k) + 1] = new
                    del P[k]
        todo = [k for k, p in P.items() if not p['ok']]
        if not todo:
            break
        J = []
        for k in todo:
            p = P[k]
            fd = feed(p, p['bad'], H, rd)
            take = f"{k}@{sd}-{hashlib.sha1((SPEC + fd + ' '.join(p['z']) + BD.H(L[0]['bind'][1])).encode()).hexdigest()[:6]}"
            J.append({'id': take, 'text': fd, 'seed': sd, 'k': k, 'zhuyin': ' '.join(p['z']), 'annot': 'poly'})
            p['tries'] += 1
        f = f'{B}/tmp/b{no}-r{rd}.jsonl'
        open(f, 'w', encoding='utf-8').write(''.join((json.dumps(x, ensure_ascii=False) + '\n' for x in J)))
        run_yield(['nice', '-n', '10', PY, T + '/gen_fast.py', f, B + '/wav', '--threads', '4'], stdout=open(f'{B}/log/b{no}-r{rd}.log', 'w'), stderr=subprocess.STDOUT, env=ENV)
        sj = f'{B}/tmp/b{no}-r{rd}-slow.json'
        json.dump([{'id': x['id'], 'text': P[x['k']]['t'], 'target': target(x['k'])} for x in J], open(sj, 'w'), ensure_ascii=False)
        subprocess.run(['nice', '-n', '10', PY, T + '/slowrate.py', sj, B + '/wav', B + '/slow'], stdout=open(f'{B}/log/b{no}-r{rd}-slow.log', 'w'), stderr=subprocess.STDOUT, env=ENV)
        J = [x for x in J if os.path.exists(f"{B}/slow/{x['id']}.wav")]
        for x in J:
            o = f"{B}/tmps/{x['id']}.mp3"
            if not os.path.exists(o):
                w = o[:-3] + 'wav'
                save(w, [0.08, load(f"{B}/slow/{x['id']}.wav"), 0.15])
                subprocess.run([FF, '-v', 'error', '-y', '-i', w, '-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '40k', o], check=True)
                os.remove(w)
        got = {q['id']: q for q in hear.check([{'id': x['id'], 'text': re.sub('[^\\u4e00-\\u9fff]', '', P[x['k']]['t']), 'zhuyin': ' '.join(P[x['k']]['z'])} for x in J], B + '/tmps', 'mp3')}
        lost = [x['id'] for x in J if x['id'] not in got]
        if lost:
            print('  辨識漏回', len(lost), lost[:3], flush=True)
        for x in J:
            p, res = (P[x['k']], got.get(x['id']))
            if not res:
                continue
            if res['err'] < 0.3:
                p['ok'] = x
            else:
                p['bad'] |= {b[0] for b in res['bad'] if b[0]}
        print(f"  批 {no} 第 {rd + 1} 輪（種子 {sd}）{len(todo)} 段，過 {sum((bool(p['ok']) for p in P.values()))}/{len(P)}", flush=True)
    import assemble_tools as A
    C = []
    for r in L:
        ks = order[r['id']]
        miss = [P[k]['t'] for k in ks if not P[k]['ok']]
        if miss:
            put({'id': r['id'], 'status': 'manual', 'text': r['text'], 'spec': spec(r), 'bind': BD.bind(*r['bind'][:1], r['id'], r['text'], r['z'], r['bind'][1]), 'why': '念不準：' + '／'.join(miss), 'tries': sum((P[k]['tries'] for k in ks)), 'batch': no})
            continue
        seq = [0.08]
        for n, k in enumerate(ks):
            seq += ([P[ks[n - 1]]['gap']] if n else []) + [load(f"{B}/slow/{P[k]['ok']['id']}.wav")]
        out = f"{B}/out/{r['file']}"
        os.makedirs(os.path.dirname(out), exist_ok=True)
        C.append((r, ks, out, A.finish(seq + [0.15], out, f"{B}/tmp/{r['id']}.wav")))
    if C:
        os.makedirs(B + '/tmp/final', exist_ok=True)
        for r, _, o, _ in C:
            d = f"{B}/tmp/final/{r['id']}.mp3"
            os.path.lexists(d) and os.remove(d)
            os.symlink(o, d)
        got = {q['id']: q for q in hear.check([{'id': r['id'], 'text': re.sub('[^\\u4e00-\\u9fff]', '', r['text']), 'zhuyin': ' '.join(r['z'])} for r, *_ in C], B + '/tmp/final', 'mp3')}
        for r, ks, o, m in C:
            res = got.get(r['id']) or {'err': 9, 'heard': '（沒有辨識結果）'}
            why = A.problems(m, len(r['z'])) + ([f"太快 每字 {m['voiced'] / len(r['z']):.2f} 秒"] if m['voiced'] / len(r['z']) < 0.25 else []) + ([f"整句再聽不同：{res['heard']}"] if res['err'] >= 0.3 else [])
            put({'id': r['id'], 'status': 'manual' if why else 'ok', 'text': r['text'], 'file': r['file'], 'spec': spec(r), 'bind': BD.bind(r['bind'][0], r['id'], r['text'], r['z'], r['bind'][1], o), 'sha256': sha(o), **m, 'heard': res['heard'], 'why': '；'.join(why), 'fed': '｜'.join((P[k]['ok']['text'] for k in ks)), 'seeds': [P[k]['ok']['seed'] for k in ks], 'tries': sum((P[k]['tries'] for k in ks)), 'batch': no})
    s = state()
    n = collections.Counter((s[r['id']]['status'] for r in L))
    print(f"批 {no} 完成：{dict(n)}，{(time.time() - t0) / 60:.1f} 分鐘，{sum((m['sec'] for *_, m in C)):.0f} 秒聲音", flush=True)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['plan', 'run', 'verify', 'second', 'dry'])
    ap.add_argument('--lessons', type=int, default=4)
    ap.add_argument('--batches', type=int, default=1)
    ap.add_argument('--only', default='')
    ap.add_argument('--ids', default='')
    a = ap.parse_args()
    R = rows()
    s = state()
    if a.cmd == 'verify':
        bad = [i for i, r in s.items() if r['status'] == 'ok' and (not os.path.exists(f"{B}/out/{r['file']}") or sha(f"{B}/out/{r['file']}") != r['sha256'])]
        for i in bad:
            put({**s[i], 'status': 'redo', 'why': '檔案不見或雜湊不符'})
        print('已完成', sum((r['status'] == 'ok' for r in s.values())), '壞掉退回重做', len(bad), bad[:5])
        return 1 if bad else 0
    if a.cmd == 'second':
        f2 = B + '/frozen2-ids.txt'
        ids = sorted((r['id'] for r in R if r.get('second')))
        if os.path.exists(f2):
            print('第二批已經凍結過', len(open(f2).read().split('\n')))
            return 1
        open(f2, 'w').write('\n'.join(ids))
        print('第二批', len(ids), '句')
        return 0
    now = BD.Now(fetch=not os.environ.get('BIND_NOFETCH'))
    eng = ENG()
    ready, drop = current(frozen(R), now)
    print('來源', now.commit, '清單', now.list_sha[:9], '可錄', len(ready), '排除', dict(collections.Counter((r['why'] for r in drop))), flush=True)
    if a.cmd == 'plan':
        print('故事＋例句', len(R), '可做', len(ready), '要等', collections.Counter((r['held'] for r in R if r['held'])), '已完成', sum((1 for r in ready if s.get(r['id'], {}).get('status') == 'ok')), '要人看', sum((1 for r in s.values() if r['status'] == 'manual')), '課', len({lesson(r['id']) for r in ready}))
        return 0
    if a.cmd == 'dry':
        return 0
    pick = set(open(a.ids).read().split()) if a.ids else None
    if not os.path.exists(T + '/say/GO-PILOT809' if pick else GO):
        print('沒有放行檔，不錄')
        return 4
    done = 0
    while not os.path.exists(B + '/STOP'):
        todo = []
        for r in ready:
            x = s.get(r['id'])
            if pick is not None and r['id'] not in pick:
                continue
            if a.only and lesson(r['id']) not in a.only.split(','):
                continue
            if x and (not reuse(now, r, x, eng)):
                continue
            todo.append(r)
        ls = list(dict.fromkeys((lesson(r['id']) for r in todo)))[:a.lessons]
        if not ls:
            print('沒有要做的')
            break
        run_batch([{**r, 'bind': (now, eng)} for r in todo if lesson(r['id']) in ls], time.strftime('%m%d%H%M'))
        s = state()
        done += 1
        if a.batches and done >= a.batches:
            break
    return 0
if __name__ == '__main__':
    sys.exit(main())
