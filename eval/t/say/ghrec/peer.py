import json, os, glob, collections, numpy as np, librosa, warnings
warnings.filterwarnings('ignore')
G = '/Volumes/ProjectsData/tts/say/ghrec/'
SR = 16000
HP = 160

def feat(p):
    y, _ = librosa.load(p, sr=SR)
    iv = librosa.effects.split(y, top_db=36, frame_length=1024, hop_length=128)
    y = y[iv[0][0]:iv[-1][1]]
    f, v, _ = librosa.pyin(y, fmin=90, fmax=500, sr=SR, frame_length=1024, hop_length=HP)
    m = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20, n_fft=512, hop_length=HP)[1:]
    m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-06)
    n = min(len(f), m.shape[1])
    s = 12 * np.log2(f[:n])
    return (s - np.nanmedian(s), m[:, :n])

def dist(a, b, W):
    _, wp = librosa.sequence.dtw(a[1], b[1], metric='cosine')
    d = np.full(len(a[0]), np.nan)
    t = collections.defaultdict(list)
    [t[i].append(b[0][j]) for i, j in wp]
    for i in t:
        x = [q for q in t[i] if q == q]
        if x and a[0][i] == a[0][i]:
            d[i] = a[0][i] - np.median(x)
    return d

def score(a, refs, W):
    D = np.array([dist(a, r, W) for r in refs])
    d = np.nanmedian(D, 0)
    w = []
    for i in range(0, max(1, len(d) - W + 1), 2):
        q = d[i:i + W]
        q = q[~np.isnan(q)]
        if len(q) >= W * 0.6:
            w.append(np.mean(np.abs(q)))
    return max(w) if w else 0.0
if __name__ == '__main__':
    R = json.load(open(G + 'mut/result.json'))
    F = {}
    g = lambda p: F.setdefault(p, None) or F.__setitem__(p, feat(p)) or F[p]
    out = []
    seen = set()
    for r in R:
        P = sorted(glob.glob(f"{G}run-86753e8e/cut/{r['src']}-*.mp3"))
        if len(P) < 3:
            continue
        out.append(dict(kind='bad', src=r['src'], heard=r['caught'], **{f's{W}': score(g(r['q']), [g(p) for p in P], W) for W in (8, 12, 18)}))
        if r['src'] in seen:
            continue
        seen.add(r['src'])
        [out.append(dict(kind='good', src=r['src'], heard=None, p=p, **{f's{W}': score(g(p), [g(q) for q in P if q != p], W) for W in (8, 12, 18)})) for p in P]
    json.dump(out, open(G + 'mut/peer.json', 'w'))
    B = [o for o in out if o['kind'] == 'bad']
    K = [o for o in out if o['kind'] == 'good']
    print('放錯', len(B), '正常', len(K))
    for W in (8, 12, 18):
        s = f's{W}'
        print(W, '中位 放錯 %.2f 正常 %.2f' % (np.median([o[s] for o in B]), np.median([o[s] for o in K])))
        for th in (1.5, 2, 2.5, 3, 3.5, 4, 5, 6):
            print('  門檻', th, '單用抓到 %.0f%%' % (100 * np.mean([o[s] > th for o in B])), '加聽寫抓到 %.0f%%' % (100 * np.mean([o[s] > th or o['heard'] for o in B])), '正常誤退 %.0f%%' % (100 * np.mean([o[s] > th for o in K])))
