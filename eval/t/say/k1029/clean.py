import sys
sys.path.insert(0, '/Volumes/ProjectsData/tts')
import numpy as np, librosa
from voicelib import load, fade, SR
from scipy.signal import butter, sosfiltfilt
SOS = butter(4, [250, 9000], 'bandpass', fs=SR, output='sos')
H = 120

def segs(y, db=34, join=0.05):
    r = librosa.feature.rms(y=sosfiltfilt(SOS, y), frame_length=480, hop_length=H)[0]
    on = r > r.max() * 10 ** (-db / 20)
    S = []
    for i, v in enumerate(on):
        if not v:
            continue
        if S and (i - S[-1][1]) * H / SR <= join:
            S[-1][1] = i + 1
        else:
            S.append([i, i + 1])
    return [(a * H / SR, b * H / SR) for a, b in S]

def clean(y, pre=0.08, post=0.09, short=0.14, iso=0.15):
    S = segs(y)
    cut = []
    while len(S) > 1 and S[0][1] - S[0][0] < short and (S[1][0] - S[0][1] >= iso):
        cut.append(('頭', round(S[0][0], 2), round(S[0][1], 2)))
        S.pop(0)
    while len(S) > 1 and S[-1][1] - S[-1][0] < short and (S[-1][0] - S[-2][1] >= iso):
        cut.append(('尾', round(S[-1][0], 2), round(S[-1][1], 2)))
        S.pop()
    a, b = (max(0, S[0][0] - pre), min(len(y) / SR, S[-1][1] + post))
    return (fade(y[int(a * SR):int(b * SR)], 12), cut, (round(a, 2), round(len(y) / SR - b, 2)))
