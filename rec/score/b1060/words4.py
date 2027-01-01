import json, re, collections, sys
T = '/Volumes/ProjectsData/tts/'
M = json.load(open(T + 'moe-concised.f5s5Wz/dict.json'))
DD = json.load(open(T + 'zydict.json'))
ZYT, WD = (DD['ZYT'], DD['WD'])
from tone import tone
norm = lambda s: s.replace('˙', '˙')
BY = collections.defaultdict(list)
seen = set()
Q = collections.Counter()
for w, z in WD.items():
    Q[w] += 5

def add(w, z):
    if len(w) == len(z) == 2 and w not in seen and re.fullmatch('[一-鿿]{2}', w):
        seen.add(w)
        BY[z[-1]].append((w, z))
for w, z in WD.items():
    add(w, z.split('.'))
for x in M:
    if x.get('變體類型 1:變 2:又音 3:語音 4:讀音', '').strip():
        continue
    add(x['字詞名'], (x.get('注音一式') or '').split())
VO = set('ㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄇㄋㄌㄖ')

def pick(z, n=8):
    o = []
    for w, q in BY.get(z, []):
        a, b = q
        if tone(a) == '0' or (tone(z) == '3' and tone(a) == '3') or w[0] == w[1] or (ZYT.get(w[1], [z])[0] != z):
            continue
        s = Q[w] * 1.0 + (2 if ZYT.get(w[0], [''])[0] == a and len(ZYT.get(w[0], [])) == 1 else 0) + (1 if w[0] in ZYT else -3) + (1 if w[1] in ZYT else -3)
        if b[0] in VO and a.strip('ˊˇˋ˙')[-1] == b[0]:
            s -= 4
        o.append((s, w, ' '.join(q)))
    o.sort(key=lambda t: -t[0])
    r = []
    c = collections.Counter()
    for s, w, q in o:
        if c[w[1]] < 4:
            r.append((w, q))
            c[w[1]] += 1
        if len(r) >= n:
            break
    return r
if __name__ == '__main__':
    for z in sys.argv[1:]:
        print(z, pick(z))
