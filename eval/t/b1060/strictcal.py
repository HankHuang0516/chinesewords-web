import sys, os, json, glob
sys.path[:0] = ['/Volumes/ProjectsData/tts/b1060', '/Volumes/ProjectsData/tts']
import numpy as np, librosa, pickle
from voicelib import load, SR
from tone import tone
D = '/Volumes/ProjectsData/tts/b1060/'

def line(p):
    y = load(p) if isinstance(p, str) else p
    f, v, _ = librosa.pyin(y, fmin=80, fmax=560, sr=SR, frame_length=1024, hop_length=128)
    e = librosa.feature.rms(y=y, frame_length=1024, hop_length=128)[0][:len(f)]
    ok = ~np.isnan(f) & (e > e.max() * 0.06)
    if ok.sum() < 9:
        return None
    i = np.where(ok)[0]
    s = 12 * np.log2(f[i] / 220)
    return np.interp(np.linspace(i[0], i[-1], 8), i, s)
if __name__ == '__main__':
    O = [o for o in json.load(open(D + 'fromcards.json')) if o.get('err') == 0]
    X = [(tone(o['z']), o['z'], line(f"{D}fc/{o['n']}.mp3")) for o in O]
    M = [('1', os.path.basename(f), line(f)) for f in sorted(glob.glob(D + 'moe/*.mp3'))]
    X = [x for x in X if x[2] is not None]
    M = [m for m in M if m[2] is not None]
    pickle.dump((X, M), open(D + 'strictcal.pkl', 'wb'))
    import collections
    print(collections.Counter((x[0] for x in X)), len(M))
    for t in '01234':
        L = np.array([x[2] for x in X if x[0] == t])
        print(t, len(L), *(np.round(np.median(L, 0), 1) if len(L) else []), '散', *(np.round(L.std(0), 1) if len(L) else []))
    print('教', *np.round(np.median([m[2] for m in M], 0), 1))
