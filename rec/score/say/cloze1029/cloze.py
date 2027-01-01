import sys, os, re, subprocess
sys.path.insert(0, '/Volumes/ProjectsData/tts/say/neutral1022')
from gate import *
from voicelib import load, fade, SR, quiet, rms, active
ns = {}
exec(open('/Volumes/ProjectsData/tts/voicelib.py', encoding='utf-8').read().replace('-16 - lufs', '-17 - lufs'), ns)
enc = ns['enc']
Z = lambda s: np.zeros(int(s * SR))

def times(p):
    o = subprocess.run(['/Volumes/ProjectsData/tts/asr/asrtime', 'zh-TW', p], capture_output=True, text=True).stdout.split('\t', 1)[1]
    return [(c, float(a), float(b)) for c, a, b in re.findall('(\\S+)@([\\d.]+)-([\\d.]+)', o) if '一' <= c[0] <= '鿿']

def ding(sec=0.34):
    t = np.arange(int(sec * SR)) / SR
    y = (np.sin(2 * np.pi * 880 * t) + 0.35 * np.sin(2 * np.pi * 1760 * t) + 0.12 * np.sin(2 * np.pi * 2640 * t)) * np.exp(-t * 9)
    return fade(y / np.abs(y).max(), 8)

def cloze(p, i, out):
    y = load(p)
    T = times(p)
    assert all((len(c) == 1 for c, _, _ in T)), T
    iv = librosa.effects.split(y, top_db=38, frame_length=1024, hop_length=128)
    s, e = (iv[0][0] / SR, iv[-1][1] / SR)
    a = s - 0.02 if i == 0 else quiet(y, T[i][1], 0.07)
    b = e + 0.02 if i == len(T) - 1 else quiet(y, T[i][2], 0.07)
    w = b - a
    n = max(w, 0.4)
    d = ding(min(0.34, n - 0.06))
    g = rms(active(y)) * 1.5 * d
    gap = n - len(d) / SR
    print(''.join((c for c, _, _ in T)), '換掉', T[i][0], f'{a:.2f}-{b:.2f}（原本 {w:.2f} 秒，提示音那段 {n:.2f} 秒）')
    enc(np.concatenate([Z(0.08) if i == 0 else Z(max(0, 0.08 - s + 0.02)), y[max(0, int((s - 0.02) * SR)):int(a * SR)] if i == 0 else fade(y[max(0, int((s - 0.05) * SR)):int(a * SR)], 10), Z(gap / 2), g, Z(gap / 2), fade(y[int(b * SR):int((e + 0.05) * SR)], 10) if i < len(T) - 1 else Z(0), Z(0.12)]), out)
    return out
if __name__ == '__main__':
    O = '/Volumes/ProjectsData/tts/batchk1/out/voice/'
    D = '/Volumes/ProjectsData/tts/say/cloze1029/'
    P = []
    for f, i, n in (('k1-02/k1-l02-sent-06.mp3', 3, 's1'), ('k1-01/k1-l01-sent-02.mp3', 0, 's2'), ('k1-03/k1-l03-sent-09.mp3', 3, 's3')):
        P += [load(cloze(O + f, i, D + n + '.mp3')), Z(1.5)]
    enc(np.concatenate(P[:-1]), D + 'listen.mp3')
    open('/Volumes/codex_2T/slack-dispatch/listen-cloze-sample.mp3', 'wb').write(open(D + 'listen.mp3', 'rb').read())
    H = hear.listen([D + n + '.mp3' for n in ('s1', 's2', 's3')] + [D + 'listen.mp3'])
    print(H)
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(3, 1, figsize=(11, 8))
    for n, x in zip(('s1', 's2', 's3'), ax):
        y = load(D + n + '.mp3')
        S = librosa.amplitude_to_db(np.abs(librosa.stft(y, n_fft=1024, hop_length=240)), ref=np.max)
        x.imshow(S[:260], origin='lower', aspect='auto', extent=[0, S.shape[1] * 0.01, 0, 260 * SR / 1024], cmap='magma', vmin=-70)
        x.set_title(n)
    plt.tight_layout()
    plt.savefig('/Volumes/ProjectsData/tts/say/kids/cloze.png', dpi=70)
    sys.stdout.flush()
    os._exit(0)
