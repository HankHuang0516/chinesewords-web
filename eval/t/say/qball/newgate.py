import sys, os, json
sys.path[:0] = ['/Volumes/ProjectsData/tts/say/qball']
import make_book as MB
from make_book import *
import dbl
import re as _re

def halfok(t, z, h):
    c = ZH.findall(h)
    n = len(z)
    if _re.search('[A-Za-z0-9]', h) or not n <= len(c) <= n + 3:
        return False
    return not score(t, z, ''.join(c[:n]))[1]

def wholeok(t, z, h):
    return not [x for x in score(t, z, h)[1] if x[0]]

def edge(y, w=0.012):
    n = int(w * SR)
    a = rms(active(y))
    return max((20 * np.log10(max(rms(q), 1e-07) / a) for q in (y[:n], y[-n:])))

def drag(y):
    M = librosa.power_to_db(librosa.feature.melspectrogram(y=y.astype(float), sr=SR, n_fft=1024, hop_length=256, n_mels=40), top_db=60)
    r = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    on = r > r.max() * 0.05
    d = np.abs(np.diff(M, axis=1)).mean(0)
    s = b = 0
    for i, a in enumerate(d):
        s = s + 1 if on[min(i + 1, len(on) - 1)] and a < 1.2 else 0
        b = max(b, s)
    return b * 256 / SR

def judge(X, tmp):
    os.makedirs(tmp, exist_ok=True)
    L = []
    for k, x in X.items():
        for i, (t, z, y) in enumerate(x['halves']):
            f = f'{tmp}/{k}_h{i}.mp3'
            enc(np.concatenate([Z(0.12), norm(fade0(y.copy(), 10)), Z(0.15)]), f)
            L.append(f)
        L.append(x['whole'])
    H = [hear.listen(L), dbl.listen(L)]
    out = {}
    g = lambda f: [h.get(os.path.basename(f), '') for h in H]
    for k, x in X.items():
        w = []
        hh = []
        for i, (t, z, y) in enumerate(x['halves']):
            hs = g(f'{tmp}/{k}_h{i}.mp3')
            hh.append(hs)
            a = [halfok(t, z, h) for h in hs]
            e = edge(y)
            d = drag(y)
            per = len(y) / SR / len(z)
            if not all(a):
                w.append(f'半句字不對 {t} {hs}')
            if e > -18:
                w.append(f'切口 {e:.0f}dB')
            if d > 0.45:
                w.append(f'拖長 {d:.2f}')
            if not 0.13 <= per <= 0.6:
                w.append(f'每字 {per:.2f}')
        ws = g(x['whole'])
        all((wholeok(x['t'], x['z'], h) for h in ws)) or w.append(f'整題字不對 {ws}')
        out[k] = (not w, w, {'half': hh, 'whole': ws, 'old': all((min((score(t, z, h)[0] for h in hs)) < 0.3 for (t, z, _), hs in zip(x['halves'], hh)))})
    return out
fade0 = MB.fade
