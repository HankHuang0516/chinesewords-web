import sys, os, json, subprocess, shutil, numpy as np
from scipy.signal import lfilter, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(HERE + '/loud-rules.json', encoding='utf-8'))
TPL = np.load(HERE + '/loud-ding.npy')
SR = 48000
H = 480
W = 2400
S = 20 * np.log10(2) / 4
FF = shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg'

def dec(f, sr=SR):
    return np.frombuffer(subprocess.run([FF, '-v', 'error', '-i', f, '-ar', str(sr), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)

def K(y):
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], y)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y)

def fr(k, w=W):
    c = np.concatenate([[0], np.cumsum(k * k)])
    i = np.arange(0, max(1, len(k) - w), H)
    return (c[np.minimum(i + w, len(k))] - c[i]) / w
db = lambda x: -0.691 + 10 * np.log10(max(float(x), 1e-12))

def dings(y):
    n = len(TPL)
    out = []
    if len(y) <= n:
        return out
    c = fftconvolve(y, TPL[::-1], mode='valid')
    e = np.sqrt(np.maximum(fftconvolve(y * y, np.ones(n), mode='valid'), 1e-09))
    q = c / (e * np.sqrt((TPL * TPL).sum()))
    while True:
        i = int(np.argmax(q))
        if q[i] <= 0.6:
            return sorted(out)
        w = np.sqrt(np.convolve(y[max(0, i - 1800):i + 960] ** 2, np.ones(120) / 120, 'valid'))
        a = max(0, i - 1800) + int(np.argmax(w > w.max() * 0.25))
        out.append(a)
        q[max(0, i - n):i + n] = 0

def level(m, m1, top):
    on = (m > top * 10 ** (-2.5)) & (m > 1e-06)
    v = round(float(on.sum()) * 0.01, 2)
    if v >= R['min_voiced']:
        return (db(m[on].mean()), v, '平均')
    if v >= R['short_min']:
        return (db(m1.max()) - R['short_offset'], v, '短段')
    return (None, v, '量不準' if v > 0 else '沒聲音')

def measure(f, y=None):
    y = dec(f) if y is None else y
    k = K(y)
    m, m1 = (fr(k), fr(k, 4800))
    m1 = np.pad(m1, (0, max(0, len(m) - len(m1))))
    D = dings(y)
    n = len(TPL)
    mk = np.ones(len(m), bool)
    cut = []
    for d in D:
        a, b = (max(0, (d - W) // H), min(len(m), (d + n) // H + 1))
        mk[a:b] = False
        cut.append((a, b))
    E = [0] + [x for c in cut for x in c] + [len(m)]
    top = m[mk].max()
    G = []
    for a, b in zip(E[::2], E[1::2]):
        if b - a < 3:
            continue
        l, v, h = level(m[a:b], m1[a:b], top)
        h != '沒聲音' and G.append({'a': a * H, 'b': b * H, 'L': l, 'v': v, 'how': h})
    q = m[mk]
    q = q[q > 1e-09]
    low = q[q < top * 10 ** (-3.5)]
    on = (m > top * 10 ** (-2.5)) & (m > 1e-06) & mk
    tot = level(np.where(mk, m, 0), np.where(mk[:len(m1)], m1[:len(m)], 0), top)
    return {'n': len(y), 'peak': 20 * np.log10(np.abs(y).max() + 1e-09), 'L': tot[0], 'v': tot[1], 'how': tot[2], 'seg': G, 'ding': D, 'floor': db(np.median(low)) if len(low) else None}

def why(z):
    bad = []
    un = []
    r = R
    if z['L'] is None:
        un.append('人聲太短')
    else:
        t = r['tol'] if z['how'] == '平均' else r['tol_short']
        abs(z['L'] - r['target']) > t and bad.append(f"整支人聲 {z['L']:.1f}，應在 {r['target']}±{t}")
    if z['peak'] > r['peak'] + 0.05:
        bad.append(f"峰值 {z['peak']:.1f} 太高")
    for a, b in zip(z['seg'], z['seg'][1:]):
        if a['L'] is None or b['L'] is None:
            un.append('叮的旁邊那段太短')
            continue
        t = r['side'] if a['how'] == b['how'] == '平均' else r['side_short']
        d = b['L'] - a['L']
        abs(d) > t and bad.append(f'前後段差 {d:+.1f}，上限 {t}')
    return (bad, un)

def gate(f):
    z = measure(f)
    b, u = why(z)
    return ('不過' if b else '量不準' if u else '過', b + u, z)

def frames(B):
    p = 0
    F = []
    if B[:3] == b'ID3':
        p = 10 + ((B[6] & 127) << 21 | (B[7] & 127) << 14 | (B[8] & 127) << 7 | B[9] & 127)
    BR = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    SF = [22050, 24000, 16000]
    while p + 13 <= len(B):
        if B[p] != 255 or B[p + 1] & 246 != 242 or B[p + 3] >> 6 != 3:
            if B[p:p + 3] == b'TAG':
                break
            raise ValueError('不是 MPEG-2 單聲道 mp3')
        sr = SF[B[p + 2] >> 2 & 3]
        n = 72000 * BR[B[p + 2] >> 4] // sr + (B[p + 2] >> 1 & 1)
        F.append((p, n, 4 if B[p + 1] & 1 else 6))
        p += n
    x = B[F[0][0]:F[0][0] + F[0][1]]
    return (F[1:] if b'Info' in x or b'Xing' in x else F, sr)

def gain(B, F, j, st):
    p, n, h = F[j]
    if h == 6:
        raise ValueError('有檢查碼的 mp3，不改')
    o = p + h
    w = int.from_bytes(B[o:o + 5], 'big')
    g = w >> 2 & 255
    p23 = w >> 19 & 4095
    if not p23:
        return
    q = g + st
    if q > 255:
        raise ValueError('音量欄位超出範圍')
    q = max(q, 0)
    B[o:o + 5] = (w & ~(255 << 2) | q << 2).to_bytes(5, 'big')

def shift(src, out, G):
    B = bytearray(open(src, 'rb').read())
    F, sr = frames(B)
    for j in range(len(F)):
        t = (j * 576 - 418) * SR / sr
        st = [s for a, s in G if a <= t]
        st = st[-1] if st else 0
        st and gain(B, F, j, st)
    t = out + '.t'
    open(t, 'wb').write(B)
    os.replace(t, out)

def fix(src, out, more=0.0):
    if src == out:
        t = out + '.src'
        shutil.copyfile(src, t)
        try:
            return fix(t, out, more)
        finally:
            os.remove(t)
    z = measure(src)
    g = z['seg']
    w0 = why(z)
    r = R
    if any((q['L'] is None for q in g)) or z['L'] is None:
        return {'k': None, 'why': ['量不準，沒有改'] + w0[1], 'z0': z}
    n = len(g)
    y = dec(src)
    pk = []
    for q in g:
        pk.append(20 * np.log10(np.abs(y[q['a']:q['b'] + W]).max() + 1e-09))
    wd = lambda i: (r['side'] if g[i]['how'] == g[i + 1]['how'] == '平均' else r['side_short']) - 0.15 - more
    best = None
    import itertools
    rng = range(-6, 7) if n <= 2 else range(-4, 5) if n <= 4 else range(-2, 3)
    e = np.array([10 ** (q['L'] / 10) * q['v'] for q in g])
    T = r['tol'] if z['how'] == '平均' else r['tol_short']
    tot0 = 10 * np.log10(e.sum() / sum((q['v'] for q in g)))
    for k in itertools.product(rng, repeat=n):
        k = np.array(k)
        L = [q['L'] + S * a for q, a in zip(g, k)]
        if any((abs(L[i + 1] - L[i]) > wd(i) for i in range(n - 1))):
            continue
        if any((a > 0 and p + S * a > r['peak'] for a, p in zip(k, pk))):
            continue
        t = z['L'] + 10 * np.log10((e * 10 ** (S * k / 10)).sum() / e.sum())
        c = (max(0, abs(t - r['target']) - T + 0.1) > 0, round(max(0, abs(t - r['target']) - T + 0.1), 2), int(k.max() - k.min()), int(abs(k).sum()), abs(t - r['target']))
        if best is None or c < best[0]:
            best = (c, [int(a) for a in k])
    if best is None:
        return {'k': None, 'why': ['只調音量做不到（會爆音）'], 'z0': z}
    k = best[1]
    if not any(k):
        if src != out:
            shutil.copyfile(src, out)
        return {'k': k, 'why': w0[0], 'z0': z, 'z1': z}
    G = []
    D = z['ding']
    for q, a in zip(g, k):
        pr = [d for d in D if d <= q['a']]
        nx = [d for d in D if d > q['a']]
        G.append((pr[-1] + len(TPL) + 1056 if pr else -10 ** 9, a))
        nx and G.append((nx[0] - 1056, 0))
    shift(src, out, G)
    z1 = measure(out)
    b, u = why(z1)
    if z1['n'] != z['n']:
        b.append('長度變了')
    if any(('前後段差' in q for q in b)) and more < 1.5:
        return fix(src, out, more + 0.4)
    return {'k': k, 'why': b + u, 'z0': z, 'z1': z1}
if __name__ == '__main__':
    for f in sys.argv[1:]:
        s, b, z = gate(f)
        print(s, os.path.basename(f), '；'.join(b))
