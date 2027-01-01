import sys, json, os, pickle
sys.path[:0] = ['/Volumes/ProjectsData/tts/b1060', '/Volumes/ProjectsData/tts']
import numpy as np, librosa
from voicelib import load, SR
from concurrent.futures import ProcessPoolExecutor

def meas(p):
    y = load(p) if isinstance(p, str) else p
    iv = librosa.effects.split(y, top_db=36, frame_length=1024, hop_length=128)
    s0, e0 = (iv[0][0], iv[-1][1])
    d = (e0 - s0) / SR
    f, v, pr = librosa.pyin(y, fmin=70, fmax=560, sr=SR, frame_length=1200, hop_length=120)
    e = librosa.feature.rms(y=y, frame_length=1024, hop_length=120)[0][:len(f)]
    f = f[:len(e)]
    ok = ~np.isnan(f) & (e > e.max() * 0.05)
    if ok.sum() < 8:
        return (None, d, 0.0)
    i = np.where(ok)[0]
    s = 12 * np.log2(f[i] / 220)
    from scipy.signal import medfilt
    s = medfilt(s, 5) if len(s) >= 5 else s
    return (np.interp(np.linspace(i[0], i[-1], 8), i, s), round(d, 2), round(ok.sum() * 120 / SR, 2))

def par(ps):
    with ProcessPoolExecutor(3) as x:
        return list(x.map(meas, ps))
if __name__ == '__main__':
    T = lambda z: '0' if z[0] == '˙' else {'ˊ': '2', 'ˇ': '3', 'ˋ': '4'}.get(z[-1], '1')
    L = json.load(open('mj.json'))
    O = []
    for k in 'mt':
        q = [(c, z, f'mj/{k}-{ord(c):x}.wav') for c, z in L]
        q = [x for x in q if os.path.exists(x[2])]
        R = par([os.path.abspath(x[2]) for x in q])
        O += [(k, c, z, r) for (c, z, _), r in zip(q, R)]
        for t in '1234':
            X = [r for (c, z, _), r in zip(q, R) if T(z) == t and r[0] is not None]
            if X:
                A = np.array([x[0] for x in X])
                print(k, t, len(X), np.round(np.median(A, 0), 1), '長', round(np.median([x[1] for x in X]), 2), '有聲', round(np.median([x[2] for x in X]), 2))
    pickle.dump(O, open('mj.pkl', 'wb'))
