import json, os, subprocess, sys
sys.path.insert(0, '/Volumes/ProjectsData/tts')
from splice_zy import *
FF = '/opt/homebrew/bin/ffmpeg'

def lufs(p):
    s = subprocess.run([FF, '-hide_banner', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(json.loads(s[s.rindex('{'):s.rindex('}') + 1])['input_i'])

def enc(y, out):
    t = out + '.wav'
    sf.write(t, y / max(1, np.abs(y).max() / 0.95), SR)
    g = -16 - lufs(t)
    for _ in range(4):
        subprocess.run([FF, '-v', 'error', '-y', '-i', t, '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:level=false', '-ar', '24000', '-ac', '1', '-b:a', '64k', out], check=True)
        d = -16 - lufs(out)
        if abs(d) < 0.4:
            break
        g += d
    os.remove(t)
    return round(lufs(out), 1)

def finish(wav, out):
    y = fade(trim(load(wav)))
    e = np.zeros(int(0.1 * SR))
    return (enc(np.concatenate([e, y, e]), out), round(len(y) / SR, 2))
