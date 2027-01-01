import sys, os, json, re
BK = sys.argv.pop(1)
HH = '/Volumes/ProjectsData/tts/say/qball/'
D = HH + BK + '/'
sys.path[:0] = [D, '/Volumes/ProjectsData/tts/say/qb1226', '/Volumes/ProjectsData/tts/b1060']
import rec
from rec import *
from cloze_ding import ding
from splice_zy import quiet
import numpy as np
from voicelib import fade, rms, active
D = HH + BK + '/'
os.makedirs(D + 'fin', exist_ok=True)
B1 = T + '/b1060/'
LV = 0.08
norm = lambda y: y / rms(active(y)) * LV

class Pack:

    def __init__(s, d):
        s.d = d
        s.R = json.load(open(d + 'rows.json'))
        s.BY = {r['id']: r for r in s.R}
        s.PG = json.load(open(d + 'pages.json')) if os.path.exists(d + 'pages.json') else {}
        s.W = times([f"{d}out/{r['id']}.mp3" for r in s.R if s.good(r['id'])])

    def good(s, i):
        return i in s.PG and (not s.PG[i]['why']) and (s.PG[i]['text'] == s.BY[i]['text'])

    def why(s, i):
        return f"{s.BY[i]['text']} {(s.PG.get(i) or {}).get('why', '還沒錄')}"

    def wt(s, i):
        return s.W.get(i + '.mp3') or []

    def load(s, i):
        return load(f'{s.d}out/{i}.mp3')
M = Pack(D)
X = Pack(HH + 'fixed/')
FT = {r['text']: r['id'] for r in X.R}
S = {}
for l in open(B1 + 'state3.jsonl'):
    r = json.loads(l)
    S[r['id']] = r
CUT = json.load(open(B1 + 'cutok.json'))
WEAK = {b[0] for b in json.load(open(B1 + 'strictaudit.json'))}

def syl(z):
    if S.get(z, {}).get('status') == 'ok':
        return norm(load(f'{B1}out3/{z}.mp3'))
    if z in CUT and z not in WEAK:
        for f in (f"{B1}fc/{CUT[z]['n']}.mp3", f"{B1}{CUT[z]['n']}.mp3", f"{B1}alt/{str(CUT[z]['n']).split('/')[-1]}.mp3"):
            if os.path.exists(f):
                return norm(load(f))

def edges(y):
    iv = librosa.effects.split(y, top_db=38, frame_length=1024, hop_length=128)
    return (iv[0][0] / SR, iv[-1][1] / SR)

def piece(y, a, b):
    return norm(fade(y[int(max(0, a) * SR):int(b * SR)].copy(), 10))

def whole(y):
    s, e = edges(y)
    return piece(y, s - 0.03, e + 0.04)
FC = {}
BLOCK = set(open(HH + 'fixed/block.txt', encoding='utf-8').read().split()) if os.path.exists(HH + 'fixed/block.txt') else set()

def fix(t, n):
    if (t, n) in FC:
        return FC[t, n]
    if re.sub('[^一-鿿]', '', t) in BLOCK:
        FC[t, n] = None
        return None
    seg = re.split('八', re.sub('[^一-鿿]', '', t))
    so = f'{HH}fixed/solo/{seg[n]}.mp3'
    if os.path.exists(so):
        FC[t, n] = whole(load(so))
        return FC[t, n]
    i = FT[t]
    y = None
    if X.good(i):
        z = X.BY[i]['z']
        at = [k for k, q in enumerate(z) if q == 'ㄅㄚ' and re.sub('[^一-鿿]', '', t)[k] == '八']
        y0 = X.load(i)
        w = X.wt(i)
        s, e = edges(y0)
        if not at:
            y = piece(y0, s - 0.03, e + 0.04)
        elif len(w) == len(z):
            cut = [(quiet(y0, w[k][1], 0.06), quiet(y0, w[k][2], 0.06)) for k in at]
            a = s - 0.03 if n == 0 else cut[n - 1][1]
            b = cut[n][0] if n < len(cut) else e + 0.04
            y = piece(y0, a, b)
    FC[t, n] = y
    return y

def body(q, qid=None):
    i = q['row']
    bl = [m for m in range(len(q['G']) + 1) if (q['G'][m][0] if m < len(q['G']) else len(q['z'])) > (q['G'][m - 1][1] if m else 0)]
    if qid and all((os.path.exists(f'{D}bl/{qid}-{m}.wav') for m in bl)):
        return ([(norm(load(f'{D}bl/{qid}-{m}.wav')),) if m in bl else None for m in range(len(q['G']) + 1)], '')
    if not M.good(i):
        return (None, '整句還沒過：' + M.why(i))
    y = M.load(i)
    w = M.wt(i)
    n = len(q['z'])
    hz0 = [c for c in q['full'] if ZH.match(c)]
    if len(w) != n or any((len(c[0]) != 1 for c in w)):
        return (None, '逐字時間對不上')
    s, e = edges(y)
    G = q['G']
    out = []
    k0 = 0
    for m in range(len(G) + 1):
        hi = G[m][0] if m < len(G) else n
        z = q['z'][k0:hi]
        hz = hz0[k0:hi]
        own = q['parts'][m]
        if not z:
            out.append(None)
        elif own:
            if not M.good(own):
                return (None, '半句還沒過：' + M.why(own))
            out.append((whole(M.load(own)), hz, z, m))
        else:
            out.append((piece(y, s - 0.03 if k0 == 0 else quiet(y, w[k0 - 1][2], 0.06), e + 0.04 if hi == n else quiet(y, w[hi][1], 0.06)), hz, z, m))
        k0 = G[m][1] if m < len(G) else n
    return (out, '')

def main():
    Q = json.load(open(D + 'q.json'))
    st = {}
    C = []
    F = []
    dg = lambda k: sum([[ding(0.34) * LV * 1.5, Z(0.08)] for _ in range(k)], [])
    for q in Q:
        k = q['q']
        y = [Z(0.06)]
        miss = []
        P = q['P']
        for n, p in enumerate(P):
            nx = P[n + 1][0] if n + 1 < len(P) else ''
            pv = P[n - 1][0] if n else ''
            if p[0] == 'fix':
                a = fix(p[1], p[2])
                miss += ['固定句還沒好 ' + p[1]] if a is None else []
                y += [a] if a is not None else []
                y += [Z(0.16 if nx in ('syl', 'ding') else 0.3)]
            elif p[0] == 'syl':
                a = syl(p[1])
                miss += ['單音還沒過 ' + p[1]] if a is None else []
                y += [a] if a is not None else []
                y += [Z(0.16 if nx == 'fix' else 0.3)]
            elif p[0] == 'ding':
                y += dg(p[1]) + [Z(0.25 if nx == 'body' else 0.06)]
            elif p[0] == 'row':
                if M.good(p[1]):
                    y += [whole(M.load(p[1])), Z(0.3)]
                else:
                    miss.append('還沒過：' + M.why(p[1]))
            else:
                b, why = body(p[1], k)
                if b is None:
                    miss.append(why)
                    continue
                for m, x in enumerate(b):
                    if x:
                        y.append(x[0])
                        x[1:] and len(x[1]) >= 2 and (p[1]['parts'][m] is None) and C.append((k, n, x))
                    if m < len(p[1]['G']):
                        y += [Z(0.08)] + dg(p[1]['G'][m][2])
                y += [Z(0.3)]
        if miss:
            st[k] = {'text': q['text'], 'ok': False, 'why': '；'.join(miss)}
            continue
        while len(y[-1]) and (not np.any(y[-1])):
            y.pop()
        o = f'{D}fin/{k}.mp3'
        l = enc(np.concatenate(y + [Z(0.1)]), o)
        st[k] = {'text': q['text'], 'ok': True, 'why': '', 'lufs': l}
    C = [c for c in C if c[0] in st and st[c[0]]['ok']]
    for k, n, x in C:
        f = f'{D}fin/{k}-p{n}{x[3]}.mp3'
        enc(np.concatenate([Z(0.12), x[0], Z(0.15)]), f)
        F.append(f)
    import dbl
    H = hear.listen(F) if F else {}
    HB = dbl.listen(F)
    R = M.R
    T0 = {r['text']: r['id'] for r in R}
    new = 0
    BYQ = {q['q']: q for q in Q}
    for (k, n, (p, hz, z, m)), f in zip(C, F):
        h = H.get(os.path.basename(f), '')
        e, _ = score(''.join(hz), z, h)
        hb = HB.get(os.path.basename(f), '')
        e2, _ = score(''.join(hz), z, hb)
        h, e = (h, e) if e >= e2 else ('第二組：' + hb, e2)
        d = len(p) / SR / len(hz)
        w = []
        os.remove(f)
        if e >= 0.3:
            w.append(f"「{''.join(hz)}」聽成 {h}")
        if not 0.13 <= d <= 0.6:
            w.append(f"「{''.join(hz)}」每字 {d:.2f} 秒")
        if not w:
            continue
        st[k]['ok'] = False
        st[k]['why'] = '；'.join([st[k]['why']] * bool(st[k]['why']) + w)
        b = BYQ[k]['P'][n][1]
        if m and m == len(b['G']):
            t = ''.join(hz) + '。'
            if t not in T0:
                T0[t] = f"q-{max((int(r['id'].split('-')[1]) for r in R)) + 1:03d}"
                R.append({**R[-1], 'id': T0[t], 'say': t, 'text': t, 'z': z, 'lesson': BYQ[k]['l']})
            b['parts'][m] = T0[t]
            new += 1
    json.dump(st, open(D + 'final.json', 'w'), ensure_ascii=False, indent=0)
    if new:
        json.dump(R, open(D + 'rows.json', 'w'), ensure_ascii=False, indent=0)
        json.dump(Q, open(D + 'q.json', 'w'), ensure_ascii=False, indent=0)
    bad = {k: v['why'] for k, v in st.items() if not v['ok']}
    print(BK, '做好', len(st) - len(bad), '/', len(st), '下一輪另錄', new)
    [print(' ', k, v[:160]) for k, v in list(bad.items())[:60]]
    sys.stdout.flush()
    os._exit(3 if new else 0)
if __name__ == '__main__':
    main()
