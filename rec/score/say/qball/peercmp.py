import sys, os, json, hashlib
T = '/Volumes/ProjectsData/tts/'
S = T + 'say/'
sys.path[:0] = [S + 'ghrec', S + 'tonesent', S + 'k1029', T]
import numpy as np, importlib.util as _u
_s = _u.spec_from_file_location('peer_', S + 'ghrec/peer.py')
PR = _u.module_from_spec(_s)
_s.loader.exec_module(PR)
FZ = json.load(open(S + 'qball/peer-frozen.json'))
W, TH, MO = (FZ['W'], FZ['th'], FZ['min_other'])
_F = {}

def ft(p):
    if p not in _F:
        q = os.path.dirname(os.path.dirname(p)) + '/feat/' + hashlib.sha1(open(p, 'rb').read()).hexdigest() + '.npz'
        if os.path.exists(q):
            z = np.load(q)
            _F[p] = (z['s'], z['m'])
        else:
            _F[p] = PR.feat(p)
    return _F[p]

def judge(V, ok):
    out = {}
    for k in ok:
        o = [ft(V[q]) for q in ok if q != k]
        if len(o) < MO:
            out[k] = ('沒得比', None)
            continue
        s = float(PR.score(ft(V[k]), o, W))
        out[k] = ('退' if s > TH else '過', round(s, 2))
    return out
CF = S + 'qball/hearcache.json'

def hearc(L, hear, dbl, step=60):
    C = json.load(open(CF)) if os.path.exists(CF) else {}
    HL = S + 'qball/hearlow.jsonl'
    os.path.exists(HL) and [C.setdefault(x['k'], x['v']) for x in map(json.loads, open(HL))]
    key = lambda f: hashlib.sha1(open(f, 'rb').read()).hexdigest()
    K = {f: key(f) for f in L}
    M = [f for f in L if K[f] not in C]
    for i in range(0, len(M), step):
        q = M[i:i + step]
        a, b = (hear.listen(q), dbl.listen(q))
        for f in q:
            n = os.path.basename(f)
            C[K[f]] = [a.get(n, ''), b.get(n, '')]
        json.dump(C, open(CF + '.t', 'w'), ensure_ascii=False)
        os.replace(CF + '.t', CF)
        print('聽寫', i + len(q), '/', len(M), flush=True)
    return [{os.path.basename(f): C[K[f]][j] for f in L} for j in (0, 1)]
tn = lambda z: '0' if '˙' in z else {'ˊ': '2', 'ˇ': '3', 'ˋ': '4'}.get(z[-1], '1')

def shape(G):
    from feat import one
    from odd import times

    def run(L):
        W = {}
        [W.update(times([r['f'] for r in L[i:i + 40]])) for i in range(0, len(L), 40)]
        o = {}
        for r in L:
            w = W.get(os.path.basename(r['f'])) or []
            if len(w) == len(r['z']) and all((len(c[0]) == 1 for c in w)):
                o[r['id']] = {'x': one((r, w))}
        return o
    R = {}
    for v in range(max((len(x[2]) for x in G.values()))):
        for k, x in run([{'id': g, 'f': q[2][v], 'hz': list(q[0]), 'z': q[1]} for g, q in G.items() if len(q[2]) > v]).items():
            R.setdefault(k, []).append(x['x'])
    out = {}
    for g, X in R.items():
        h, z, _ = G[g]
        t = [tn(q) for q in z]
        for i, c in enumerate(h):
            if t[i] == '0' or c in '一不' or (t[i] == '3' and i + 1 < len(t) and (t[i + 1] == '3')):
                continue
            r = []
            for x in X:
                if x[i] is None:
                    r = []
                    break
                l = x[i][:8]
                med = np.median(np.concatenate([q[:8] for q in x if q is not None]))
                e = l[-1] - l[0]
                r.append({'2': e < -2, '4': e > 1, '1': abs(e) > 5, '3': l.mean() > med + 2}[t[i]])
            if len(r) >= 2 and all(r):
                out.setdefault(g, []).append((c, z[i]))
    return out
