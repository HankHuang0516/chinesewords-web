# 組裝收尾（第一課試產定案的規格）：停頓上限 0.7 秒 → -17 LUFS → 成品真峰 ≤ -1.0 dBTP → mp3 24 kHz 單聲道 40 kbps → 量成品
import subprocess, json, numpy as np, librosa; from splice_zy import load, save, SR
FF = '/opt/homebrew/bin/ffmpeg'
def cap(y, lim):
    iv = librosa.effects.split(y, top_db=40, frame_length=1024, hop_length=128)
    if not len(iv): return y
    out = [y[:iv[0][0]]]
    for n, (a, b) in enumerate(iv):
        out.append(y[a:b])
        if n + 1 < len(iv): g = y[b:iv[n + 1][0]]; h = int(lim * SR / 2); out.append(g if len(g) <= 2 * h else np.concatenate([g[:h], g[-h:]]))
        else: out.append(y[b:])
    return np.concatenate(out)
def loud(p): s = subprocess.run([FF, '-hide_banner', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(s[s.rindex('{'):s.rindex('}') + 1]); return float(j['input_i']), float(j['input_tp'])
def enc(raw, out, need, lim): subprocess.run([FF, '-v', 'error', '-y', '-i', raw, '-af', f'volume={need:.2f}dB,alimiter=limit={lim}:level=false', '-ar', '24000', '-ac', '1', '-b:a', '40k', out], check=True)
def finish(seq, out, raw, lim=0.70):
    import os
    save(raw, seq); save(raw, [cap(load(raw), lim)]); need = -17 - loud(raw)[0]
    for l in (.84, .8, .76, .72, .68, .64, .6):
        enc(raw, out, need, l); i, tp = loud(out)
        if i < -17.7: enc(raw, out, need + min(3, -17 - i), l); i, tp = loud(out)
        if tp <= -1.0: break
    y = load(out); iv = librosa.effects.split(y, top_db=40, frame_length=1024, hop_length=128); os.remove(raw)
    return {'sec': round(len(y) / SR, 3), 'lufs': i, 'tp': tp, 'pause': round(max([(b[0] - a[1]) / SR for a, b in zip(iv, iv[1:])] or [0]), 2), 'voiced': round(sum(b - a for a, b in iv) / SR, 2)}
def problems(m, n):
    p = []; per = m['voiced'] / max(1, n)
    if m['pause'] > .85: p.append(f"停頓 {m['pause']} 秒")
    if m['tp'] > -1.0: p.append(f"真峰 {m['tp']}")
    if not -19 <= m['lufs'] <= -16: p.append(f"音量 {m['lufs']}")
    if not .13 <= per <= .60: p.append(f'每字 {per:.2f} 秒')
    return p
