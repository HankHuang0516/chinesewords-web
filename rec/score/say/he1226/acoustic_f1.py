import numpy as np, librosa
SR = 24000

def f1(y):
    y = librosa.resample(y, orig_sr=SR, target_sr=10000)
    n = 300
    out = []
    for s in range(0, len(y) - n, 50):
        x = y[s:s + n] * np.hamming(n)
        x = np.append(x[0], x[1:] - 0.97 * x[:-1])
        if np.sqrt((x ** 2).mean()) < 0.0001:
            continue
        try:
            a = librosa.lpc(x, order=10)
        except Exception:
            continue
        q = np.roots(a)
        q = q[np.imag(q) > 0]
        fr = np.angle(q) * 10000 / 2 / np.pi
        bw = -np.log(np.abs(q)) * 10000 / np.pi
        c = sorted((v for v, b in zip(fr, bw) if 250 < v < 4000 and b < 450))
        if c:
            out.append((s / len(y), c[0], c[1] if len(c) > 1 else np.nan, np.sqrt((x ** 2).mean())))
    return out
