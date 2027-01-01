import sys, os, json, subprocess, hashlib, shutil, time
_x = os.path.abspath(sys.argv[1]) + '/'
ALL = '--all' in sys.argv
sys.argv = ['x', 'nani-g5-b']
sys.path[:0] = ['/Volumes/ProjectsData/tts/say/qball', '/Volumes/ProjectsData/tts/say/ding1227', '/Volumes/ProjectsData/tts/say']
from newgate import *
from genwait import gen
import peercmp as PC
import soundfile as sf
from speedcheck import judge as sjudge
import importlib.util as _iu
X = _x
B = os.path.basename(X[:-1])
T_ = '/Volumes/ProjectsData/tts/'
O = X + 'peer/'
[os.makedirs(O + d, exist_ok=True) for d in ('wav', 'slow', 'cut', 'orig')]
sys.path.insert(0, T_ + 'say/lines')
import short as SHORT
WHY = {}
SD = [3001, 3011, 3019, 3023, 3037, 3041, 3049, 3061, 3067, 3079, 3083, 3089]
PF = X + 'peer.json'
RF = os.environ.get('REREC', T_ + 'say/ctl/rerec.json')
LF = X + 'peer-loud.json'
_sp = _iu.spec_from_file_location('kxrec', X + 'rec.py')
RC = _iu.module_from_spec(_sp)
_sp.loader.exec_module(RC)
rd = lambda p, d: json.load(open(p, encoding='utf-8')) if os.path.exists(p) else d
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()

def wr(p, o):
    open(p + '.t', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, indent=0))
    os.replace(p + '.t', p)
G = rd(X + 'pages.json', {})
RW = json.load(open(X + 'rows.json'))
HAS = {r['id'] for r in RW if (g := G.get(r['id'])) and g['text'] == r['text'] and (not g['why']) and os.path.exists(f"{X}out/{r['id']}.mp3")}
R = [r for r in RW if ALL or r['id'] in HAS]
old = rd(PF, {})
LO = rd(LF, {})
out = lambda r: f"{X}out/{r['id']}.mp3"
cut = lambda r, s: O + f"cut/{r['id']}-{s}.mp3"
fresh = lambda r: (o := old.get(r['id'])) and o['v'] == '過' and os.path.exists(out(r)) and (o['sha'] == sha(out(r)))
done = dict(old)
left = [r for r in R if not fresh(r)]
n0 = {r['id']: old.get(r['id'], {}).get('tried', 0) for r in left}
NW = lambda r: sum((os.path.exists(O + f"wav/{r['id']}-{s}.wav") for s in SD))
left = [r for r in left if not os.environ.get('EVAL') or NW(r) > old.get(r['id'], {}).get('seen', 0)]
print('要比', len(left), flush=True)
for r in left:
    f = O + f"orig/{r['id']}.mp3"
    r['id'] not in HAS or os.path.exists(f) or shutil.copy2(out(r), f)
EV = bool(os.environ.get('EVAL'))
PREP = bool(os.environ.get('PREP'))
ED = {}
for step in range(1 if EV else 2):
    left = [r for r in left if n0[r['id']] + step < 4]
    if not left:
        break
    L = []
    for r in left:
        k = n0[r['id']] + step
        L += [{'id': f"{r['id']}-{s}", 'text': r['text'], 'zhuyin': ' '.join(r['z']), 'seed': s, 'annot': 'poly', 'r': r} for s in (SD if EV else SD[k * 3:k * 3 + 3]) if not os.path.exists(cut(r, s)) and (not EV or os.path.exists(O + f"wav/{r['id']}-{s}.wav"))]
    if L:
        for c in range(0, 0 if EV else len(L), 90):
            f = O + f'lines{step}-{c}.jsonl'
            open(f, 'w').write(''.join((json.dumps({k: v for k, v in x.items() if k != 'r'}, ensure_ascii=False) + '\n' for x in L[c:c + 90])))
            gen(f, O + 'wav', ENV)
            print(time.strftime('%m/%d %H:%M:%S'), f'補錄第 {step + 1} 輪 {min(c + 90, len(L))}/{len(L)}', flush=True)
        sh = lambda x: len(ZH.findall(x['text'])) <= 4
        for kind, sub in (('s', [x for x in L if not sh(x)]), ('w', [x for x in L if sh(x)])):
            if not sub:
                continue
            sj = O + f'{kind}{step}.json'
            json.dump([{'id': x['id'], 'text': x['text'], **({'take': x['id']} if kind == 'w' else {'target': __import__('speedrules').sentence(x['r']['lesson'])})} for x in sub], open(sj, 'w'), ensure_ascii=False)
            subprocess.run([PY, T_ + ('slowhift.py' if kind == 'w' else 'slowrate.py'), sj, O + 'wav', O + 'slow'], env=ENV, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        F = []
        for x in L:
            y = norm(whole(clean(load(O + f"slow/{x['id']}.wav"))[0]))
            o = O + f"cut/{x['id']}.mp3"
            enc(np.concatenate([Z(0.1), y, Z(0.15)]), o)
            F.append(o)
        for i in range(0, len(F), 40):
            q = subprocess.run([PY, '-W', 'ignore', T_ + 'say/loudgate.py', 'files', *F[i:i + 40]], env=ENV, capture_output=True, text=True, check=True)
            LO.update({os.path.basename(k): v['ok'] for k, v in json.loads(q.stdout.strip().split('\n')[-1]).items()})
        wr(LF, LO)
        if PREP:
            os.makedirs(O + 'feat', exist_ok=True)
            for f in F:
                s_, m_ = PC.PR.feat(f)
                np.savez_compressed(O + 'feat/' + hashlib.sha1(open(f, 'rb').read()).hexdigest() + '.npz', s=s_, m=m_)
            print('備好', len(F), flush=True)
            os._exit(0)
    V = {r['id']: {**({0: O + f"orig/{r['id']}.mp3"} if os.path.exists(O + f"orig/{r['id']}.mp3") else {}), **{s: cut(r, s) for s in (SD if EV else SD[:(n0[r['id']] + step + 1) * 3]) if os.path.exists(cut(r, s))}} for r in left}
    H = PC.hearc([p for v in V.values() for p in v.values()], hear, dbl)
    nx = []
    for r in left:
        v = V[r['id']]
        t = ''.join(ZH.findall(r['text']))
        ok = [s for s, p in v.items() if len(t) == len(r['z']) and all((halfok(t, r['z'], h.get(os.path.basename(p), '')) for h in H))]
        J = PC.judge(v, ok)
        D = {'tried': n0[r['id']] + step + 1, 'heard': sum((1 for _ in ok))}

        def usable(s):
            if s == 0:
                return True
            if not LO.get(os.path.basename(v[s])) or sjudge({'id': r['id'], 'f': v[s], 'text': r['text'], 'lesson': r['lesson']})['kind'] in ('太快', '放太慢'):
                return False
            w_ = SHORT.why(r['text'], O + f"wav/{r['id']}-{s}.wav", [h.get(os.path.basename(v[s]), '') for h in H])
            if w_:
                WHY[r['id']] = w_
                return False
            q = v[s]
            sf.write(q[:-4] + '.wav', load(q), SR)
            w = RC.times([q]).get(os.path.basename(q)) or []
            why = RC.gate(0, RC.measure(q, w, len(r['z'])), '') or RC.hegate.check(q, r['text'], r['z'], w) or RC.tailgate.check(q, r['text']) or (RC.first(q, r['z'], r['text']) if hasattr(RC, 'first') else [])
            if why:
                WHY[r['id']] = str(why)[:120]
            return not why
        if EV:
            ED[r['id']] = {}
            for s, p in v.items():
                WHY.pop(r['id'], None)
                u = usable(s) if J.get(s, ('',))[0] == '過' else None
                ED[r['id']][s] = {'heard': [h.get(os.path.basename(p), '') for h in H], 'ok': s in ok, 'peer': J.get(s), 'loud': LO.get(os.path.basename(p)), 'use': u, 'why': WHY.get(r['id'])}
        P = sorted(((x[1], s) for s, x in J.items() if x[0] == '過'))
        pick = 0 if 0 in v and J.get(0, ('',))[0] == '過' else next((s for _, s in P if usable(s)), None)
        if pick is None:
            D.update(v='聽寫全對的不到 3 個' if len(ok) < 3 else '互比過但語速、音量或音質不合' if P else '全部被退', sha=None, note=WHY.get(r['id']))
            nx.append(r)
        else:
            a = sha(v[pick])
            if not os.path.exists(out(r)) or sha(out(r)) != a:
                shutil.copy2(v[pick], out(r) + '.t')
                os.replace(out(r) + '.t', out(r))
            assert sha(out(r)) == a
            D.update(v='過', take=pick, score=J[pick][1], sha=a)
        if EV:
            D.update(seen=NW(r), tried=max(1, NW(r) // 3))
        done[r['id']] = D
    left = nx
    wr(PF, done)
    EV and wr(X + 'eval.json', ED)
Q = rd(RF, {})
Q[B] = [{'id': r['id'], 'text': r['text'], 'why': done[r['id']]['v'], 'tried': done[r['id']]['tried']} for r in R if done.get(r['id'], {}).get('v', '過') != '過']
Q = {k: v for k, v in Q.items() if v}
wr(RF, Q)
N = [done[r['id']] for r in R if r['id'] in done]
print('同句互比', B, '原版過', sum((d['v'] == '過' and d['take'] == 0 for d in N)), '換成補錄', sum((d['v'] == '過' and d['take'] != 0 for d in N)), '排補錄', len(Q.get(B, [])), dict(collections.Counter((d['v'] for d in N if d['v'] != '過'))))
sys.stdout.flush()
os._exit(0)
