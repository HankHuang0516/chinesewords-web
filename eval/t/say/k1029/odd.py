import sys, os, re, subprocess
sys.path.insert(0, '/Volumes/ProjectsData/tts')
import numpy as np, librosa

def times(ps):
    out = {}
    for k in range(0, len(ps), 40):
        for l in subprocess.run(['/Volumes/ProjectsData/tts/asr/asrtime', 'zh-TW'] + ps[k:k + 40], capture_output=True, text=True).stdout.splitlines():
            if '\t' in l:
                a, b = l.split('\t', 1)
                out[a] = [(c, float(s), float(e)) for c, s, e in re.findall('(\\S+)\\s*@([\\d.]+)-([\\d.]+)', b) if not re.match('[，。？！、 ]', c)]
    return out

def noise(p):
    y, sr = librosa.load(p, sr=16000)
    f0, v, _ = librosa.pyin(y, fmin=80, fmax=500, sr=sr, frame_length=1024, hop_length=160)
    r = librosa.feature.rms(y=y, frame_length=1024, hop_length=160)[0]
    S = np.abs(librosa.stft(y, n_fft=1024, hop_length=160))
    c = librosa.feature.spectral_centroid(S=S, sr=sr)[0]
    n = min(len(v), len(r), len(c))
    on = r[:n] > r.max() * 10 ** (-26 / 20)
    bad = on & ~v[:n] & (c[:n] < 1300)
    best = run = 0
    at = 0
    for i, b in enumerate(bad):
        run = run + 1 if b else 0
        if run > best:
            best, at = (run, i - run + 1)
    iv = librosa.effects.split(y, top_db=38, frame_length=1024, hop_length=128)
    return (round(best * 0.01, 2), round(at * 0.01, 2), round(iv[0][0] / sr, 2), round(iv[-1][1] / sr, 2))
if __name__ == '__main__':
    import json, glob
    T = '/Volumes/ProjectsData/tts/batchk1/'
    S = {}
    for l in open(T + 'state.jsonl'):
        r = json.loads(l)
        S[r['id']] = r
    R = [r for r in S.values() if r['status'] == 'ok']
    H = times([T + 'out/' + r['file'] for r in R])
    n = 0
    L = []
    for r in R:
        b = os.path.basename(r['file'])
        z, at, s, e = noise(T + 'out/' + r['file'])
        h = H.get(b) or [('', 9, 9)]
        lead = round(h[0][1] - s, 2)
        L.append((z, lead))
        if z > 0.12 or lead > 0.3:
            print(r['id'], r['text'], '低頻雜音', z, '在', at, '聲音從', s, '第一個字', h[0], '晚', lead, flush=True)
    print(len(R), '雜音分布', sorted((a for a, _ in L), reverse=True)[:12], '晚分布', sorted((b for _, b in L), reverse=True)[:20])
    sys.stdout.flush()
    os._exit(0)
