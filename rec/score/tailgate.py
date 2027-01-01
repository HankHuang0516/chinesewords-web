import re, librosa

def check(mp3, text):
    y, sr = librosa.load(mp3, sr=16000)
    iv = librosa.effects.split(y, top_db=34, frame_length=1024, hop_length=128) / sr
    if len(iv) < 2:
        return []
    core = re.sub('[。！？」…，、]+$', '', text)
    p = re.split('[，、。！？：；□」「—…]', core)
    out = []
    if iv[-1][0] - iv[-2][1] >= 0.25 and iv[-1][1] - iv[-1][0] < 0.4 and (not (len(p) > 1 and len(p[-1]) <= 2)):
        out.append(f'句尾多冒音（停 {iv[-1][0] - iv[-2][1]:.2f} 秒後）')
    if iv[1][0] - iv[0][1] >= 0.25 and iv[0][1] - iv[0][0] < 0.25 and (not (len(p) > 1 and len(p[0]) <= 2)):
        out.append('句首多冒音')
    return out
