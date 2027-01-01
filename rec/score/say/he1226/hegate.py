import re, sys
T = '/Volumes/ProjectsData/tts'
sys.path[:0] = [T + '/say/k1029', T + '/say/he1226', T + '/polycheck', T]
import tailgate
import numpy as np
from voicelib import load, SR
from acoustic_f1 import f1
NEED = 720

def f1at(y, p):
    F = [x for x in f1(y[max(0, int((p[0] - 0.02) * SR)):int((p[1] + 0.03) * SR)]) if 0.3 < x[0] < 0.85]
    m = max([x[3] for x in F] or [1])
    F = [x[1] for x in F if x[3] > 0.3 * m and x[1] < 1400]
    return float(np.median(F)) if F else 0

def check(mp3, text, z, w):
    import difflib, heardfix
    hz = re.findall('[\\u4e00-\\u9fff]', text)
    q = [i for i, c in enumerate(hz) if c == '和' and z[i] == 'ㄏㄢˋ']
    out = tailgate.check(mp3, text)
    if not q:
        return out
    H = []
    for t, s, e in w or []:
        k = re.findall('[\\u4e00-\\u9fff]', heardfix.texts(t)[0]) or ([] if not re.search('\\w', t) else ['?'])
        d = (e - s) / max(1, len(k))
        H += [(c, s + d * i, s + d * (i + 1)) for i, c in enumerate(k)]
    pos = [None] * len(hz)
    for op, a, b, c, d in difflib.SequenceMatcher(None, hz, [h[0] for h in H], autojunk=False).get_opcodes():
        if b - a == d - c:
            for i in range(b - a):
                pos[a + i] = H[c + i][1:]
        elif b > a and d > c:
            g = (H[d - 1][2] - H[c][1]) / (b - a)
            for i in range(b - a):
                pos[a + i] = (H[c][1] + g * i, H[c][1] + g * (i + 1))
    y = load(mp3)
    for i in q:
        v = f1at(y, pos[i]) if pos[i] else 0
        if v < NEED:
            out.append(f'和沒念成ㄏㄢˋ（{v:.0f}）')
    return out
