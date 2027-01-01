import sys, os, json, re, collections
T = '/Volumes/ProjectsData/tts'
sys.path.insert(0, T)
import speedrules as SP

def per(f, text):
    import librosa
    y, _ = librosa.load(f, sr=22050, mono=True)
    iv = librosa.effects.split(y, top_db=40, frame_length=1024, hop_length=128)
    return sum((b - a for a, b in iv)) / 22050 / max(1, len(re.findall('[一-鿿]', text)))

def judge(x):
    n = len(re.findall('[一-鿿]', x['text']))
    if n <= 4:
        return {**x, 'kind': '短詞', 'n': n}
    t = SP.sentence(x['lesson'])
    p = per(x['f'], x['text'])
    d = p / t - 1
    k = '合格'
    if d < -SP.TOL:
        k = '太快'
    elif d > SP.TOL:
        k = '原本就慢' if not x.get('raw') or per(x['raw'], x['text']) >= t * SP.SKIP else '放太慢'
    return {**x, 'n': n, 'per': round(p, 3), 'target': t, 'off': round(d, 3), 'kind': k}
if __name__ == '__main__':
    R = [judge(x) for x in json.load(open(sys.argv[1]))]
    C = collections.Counter((r['kind'] for r in R))
    bad = [r for r in R if r['kind'] in ('太快', '放太慢')]
    json.dump(R, open(sys.argv[1] + '.out', 'w'), ensure_ascii=False, indent=0)
    print('語速驗收', dict(C))
    [print(r['kind'], r['lesson'], f"{r['per']}/{r['target']} 差 {r['off']:+.0%}", r['text'][:24]) for r in bad + [r for r in R if r['kind'] == '原本就慢']][:40]
    sys.exit(0 if '--report' in sys.argv or not bad else 1)
