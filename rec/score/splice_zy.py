import numpy as np, librosa, soundfile as sf
SR = 24000
HOP = 120

def load(p, d=None):
    return librosa.load(p, sr=SR, mono=True, duration=d)[0]

def feat(y):
    m = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20, hop_length=HOP, n_fft=600)[1:]
    return (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-06)

def trim(y):
    return librosa.effects.trim(y, top_db=35)[0]

def between(pre, suf, y):
    pre, suf = (trim(pre), trim(suf))
    y0 = librosa.effects.trim(y, top_db=35)[1][0] / SR
    Y = y[int(y0 * SR):]
    n = min(len(Y), int((len(pre) / SR * 1.35 + 0.2) * SR))
    _, wp = librosa.sequence.dtw(feat(pre), feat(Y[:n]), subseq=True, metric='cosine')
    s0 = wp[0][1] * HOP / SR
    w = Y[int((s0 + 0.1) * SR):int((s0 + 0.95) * SR)]
    _, wq = librosa.sequence.dtw(feat(suf[:int(0.32 * SR)]), feat(w), subseq=True, metric='cosine')
    s1 = s0 + 0.1 + wq[-1][1] * HOP / SR
    return (y0 + s0, y0 + s1)

def carry(g, y, ts):
    _, wp = librosa.sequence.dtw(feat(g), feat(y), subseq=True, metric='cosine')
    wp = wp[::-1]
    return [float(np.median([j for i, j in wp if abs(i - t * SR / HOP) <= 1.5]) * HOP / SR) for t in ts]

def quiet(y, t, w=0.06):
    n = int(0.008 * SR)
    a = max(0, int((t - w) * SR))
    b = min(len(y) - n, int((t + w) * SR))
    e = [float(np.sum(y[k:k + n] ** 2)) for k in range(a, b, n // 4)]
    return (a + int(np.argmin(e)) * (n // 4) + n // 2) / SR if e else t

def end_valley(y, t0, t1):
    k = np.arange(int(max(t0 + 0.1, t1 - 0.1) * 1000), int((t1 + 0.07) * 1000), 4) / 1000
    n = int(0.012 * SR)
    e = np.array([20 * np.log10(np.sqrt(np.mean(y[max(0, int(t * SR) - n):int(t * SR) + n] ** 2)) + 1e-07) for t in k])
    e = np.convolve(np.pad(e, 1, mode='edge'), np.ones(3) / 3, 'valid')
    for i in range(1, len(e) - 1):
        if e[i] <= e[i - 1] and e[i] <= e[i + 1] and (e[i:].max() - e[i] >= 1.5) and (e[:i].max() - e[i] >= 3):
            return float(k[i])
    return float(k[int(np.argmin(e))])
rms = lambda y: float(np.sqrt(np.mean(y ** 2)) + 1e-09)

def active(y):
    f = librosa.effects.split(y, top_db=30)
    return np.concatenate([y[a:b] for a, b in f]) if len(f) else y

def fade(y, ms=6):
    n = int(SR * ms / 1000)
    y = y.copy()
    if len(y) > 2 * n:
        r = np.linspace(0, 1, n)
        y[:n] *= r
        y[-n:] *= r[::-1]
    return y

def splice(a_path, c_path, guide_path, pre_path, suf_path, pad=0.0, log=None):
    A, C, G, P, S = (load(a_path), load(c_path), trim(load(guide_path)), load(pre_path), load(suf_path))
    c0, c1 = between(P, S, C)
    g0, g1 = between(P, S, G)
    a0, a1 = carry(G, A, (g0, g1))
    c0, a0 = (quiet(C, c0), quiet(A, a0))
    c1, a1 = (end_valley(C, c0, c1), end_valley(A, a0, a1))
    z = C[int(c0 * SR):int(c1 * SR)]
    z = z * min(3.0, rms(active(A)) / rms(active(z)))
    if log is not None:
        log.update(guide=[round(g0, 3), round(g1, 3)], c=[round(c0, 3), round(c1, 3)], a=[round(a0, 3), round(a1, 3)])
    gap = np.zeros(int(pad * SR))
    return np.concatenate([fade(A[:int(a0 * SR)]), gap, fade(z), gap, fade(A[int(a1 * SR):])])

def save(p, parts):
    y = np.concatenate([x if isinstance(x, np.ndarray) else np.zeros(int(x * SR)) for x in parts])
    y = y / max(1.0, np.abs(y).max() / 0.95)
    sf.write(p, y, SR)
    return len(y) / SR
