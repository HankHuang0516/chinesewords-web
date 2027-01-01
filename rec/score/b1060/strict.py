import sys, pickle
sys.path[:0] = ['/Volumes/ProjectsData/tts/b1060']
import numpy as np
from tone import tone
from strictcal import line
X, M = pickle.load(open('/Volumes/ProjectsData/tts/b1060/strictcal.pkl', 'rb'))
PROB = 0.9
N = {'1': '一', '2': '二', '3': '三', '4': '四'}
sh = 0.7

def feat(l):
    m = l.mean()
    return np.r_[l - m, [m * (1 - sh)]]
F = np.array([feat(x[2]) for x in X] + [feat(m[2]) for m in M])
T = np.array([x[0] for x in X] + ['1'] * len(M))

def fit(F, T):
    G = [t if t != '3' else '3a' if f[7] - f[4:7].min() < 1.5 else '3b' for t, f in zip(T, F)]
    G = np.array(G)
    K = sorted(set(G))
    mu = {g: np.median(F[G == g], 0) for g in K}
    C = {}
    P = np.cov(np.concatenate([F[G == g] - mu[g] for g in K]).T)
    for g in K:
        n = (G == g).sum()
        a = n / (n + 30)
        c = a * np.cov((F[G == g] - mu[g]).T) + (1 - a) * P + np.eye(F.shape[1]) * 0.3
        C[g] = (np.linalg.inv(c), np.linalg.slogdet(c)[1])
    return (mu, C)

def post(f, m):
    mu, C = m
    s = {g: -0.5 * ((f - mu[g]) @ C[g][0] @ (f - mu[g]) + C[g][1]) for g in mu}
    b = max(s.values())
    e = dict.fromkeys('1234', 0.0)
    for g, v in s.items():
        e[g[0]] += np.exp(v - b) * (0.5 if len(g) > 1 else 1)
    q = sum(e.values())
    return {t: v / q for t, v in e.items()}
ALL = fit(F, T)

def check(z, l):
    k = tone(z)
    if k == '0':
        if l is None:
            return '太短量不到音高'
        a, b = (float(l[:2].mean()), float(l[5:].mean()))
        w = []
        if a > 5:
            w.append(f'起音太高 {a:.1f}（像四聲）')
        if b > -1:
            w.append(f'尾巴不夠低 {b:.1f}（像一聲）')
        if b < -12:
            w.append(f'掉太多 {b:.1f}（像重重的四聲）')
        if l[7] - l[3:7].min() > 3:
            w.append('尾巴往上（像二聲、三聲）')
        return '輕聲' + '；'.join(w) if w else ''
    if l is None:
        return '太短量不到音高'
    p = post(feat(l), ALL)
    t = max(p, key=p.get)
    return '' if p[k] >= PROB else f'聲調像{N[t]}聲（{p[t]:.2f}），要{N[k]}聲（{p[k]:.2f}）'
if __name__ == '__main__':
    import collections
    c = collections.Counter()
    bad = []
    w = 0
    n = 0
    for i in range(len(T)):
        k = np.arange(len(T)) != i
        p = post(F[i], fit(F[k], T[k]))
        o = max(p, key=p.get)
        c[T[i], '過' if p[T[i]] >= PROB else '分對但不確定' if o == T[i] else '分錯'] += 1
        if p[T[i]] < PROB:
            bad.append(((X + M)[i][1], o, round(p[T[i]], 2), np.round((X + M)[i][2], 1).tolist()))
        for t in '1234':
            if t != T[i]:
                n += 1
                w += p[t] >= PROB
    print(sorted(c.items()))
    print('假裝標成別的聲調也放行', w, '/', n)
    [print(b) for b in bad[:40]]
