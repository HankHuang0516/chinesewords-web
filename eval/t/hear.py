import sys, os, re, json, subprocess
T = '/Volumes/ProjectsData/tts'
sys.path[:0] = [T + '/shim', T + '/BreezyVoice']
os.environ['TOKENIZERS_PARALLELISM'] = 'false'

def readings():
    cwd = os.getcwd()
    os.chdir(T + '/BreezyVoice')
    from utils.word_utils import char2phn
    os.chdir(cwd)
    return char2phn
SYL = re.compile('˙?[\\u3105-\\u3129]+[ˊˇˋ˙]?')
TONE = {'ˊ': '2', 'ˇ': '3', 'ˋ': '4', '˙': '5'}

def norm(z):
    t = '1'
    if z[0] == '˙':
        z, t = (z[1:], '5')
    elif z[-1] in TONE:
        z, t = (z[:-1], TONE[z[-1]])
    return z + t
DIG = dict(zip('0123456789', '零一二三四五六七八九'))

def hanzi(s):
    return [DIG.get(c, c) for c in re.sub('(?<!\\d)10(?!\\d)', '十', s) if '一' <= c <= '鿿' or c in DIG]

def cost(ph, ch, C, me=None):
    r = C.get(ch) or []
    if ph in r or ch == me:
        return 0
    b, t = (ph[:-1], ph[-1])
    bs = {x[:-1]: x[-1] for x in r}
    if b in bs:
        return 0.1 if t == '5' or any((x[-1] == '5' and x[:-1] == b for x in r)) or (t == '3' and any((x[:-1] == b and x[-1] == '2' for x in r))) else 0.35
    return 1

def align(exp, hyp, C):
    n, m = (len(exp), len(hyp))
    d = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        d[i][0] = i
    for j in range(1, m + 1):
        d[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d[i][j] = min(d[i - 1][j - 1] + cost(exp[i - 1][1], hyp[j - 1], C, exp[i - 1][0]), d[i - 1][j] + 1, d[i][j - 1] + 1)
    i, j, bad = (n, m, [])
    while i or j:
        if i and j and (abs(d[i][j] - (d[i - 1][j - 1] + cost(exp[i - 1][1], hyp[j - 1], C, exp[i - 1][0]))) < 1e-09):
            c = cost(exp[i - 1][1], hyp[j - 1], C, exp[i - 1][0])
            if c >= 0.3:
                bad.append((exp[i - 1][0], exp[i - 1][1], hyp[j - 1], '聲調' if c < 1 else '音'))
            i, j = (i - 1, j - 1)
        elif i and abs(d[i][j] - (d[i - 1][j] + 1)) < 1e-09:
            bad.append((exp[i - 1][0], exp[i - 1][1], '', '漏字'))
            i -= 1
        else:
            bad.append(('', '', hyp[j - 1], '多字'))
            j -= 1
    return (d[n][m], bad[::-1])

def listen(paths, loc='zh-TW'):
    out = {}
    for k in range(0, len(paths), 40):
        r = subprocess.run([T + '/asr/asr', loc] + paths[k:k + 40], capture_output=True, text=True, timeout=600)
        for l in r.stdout.splitlines():
            if '\t' in l:
                a, b = l.split('\t', 1)
                out[a] = b
    return out

def check(rows, folder, ext='wav'):
    C = readings()
    ps = [os.path.join(folder, r['id'] + '.' + ext) for r in rows]
    ex = [(r, p) for r, p in zip(rows, ps) if os.path.exists(p)]
    H = listen([p for _, p in ex])
    res = []
    for r, p in ex:
        hz = hanzi(r['text'])
        sy = [norm(z) for z in SYL.findall(r.get('zhuyin') or '')]
        if len(hz) != len(sy):
            res.append({'id': r['id'], 'text': r['text'], 'heard': '', 'bad': [('', '', '', '清單讀音對不上')], 'err': 9})
            continue
        h = H.get(os.path.basename(p), '')
        e, bad = align(list(zip(hz, sy)), hanzi(h), C)
        res.append({'id': r['id'], 'text': r['text'], 'heard': h, 'bad': bad, 'err': round(e, 2)})
    return res
if __name__ == '__main__':
    rows = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8')]
    res = check(rows, sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'wav')
    hard = [r for r in res if any((b[3] != '聲調' for b in r['bad']))]
    soft = [r for r in res if r['bad'] and r not in hard]
    print(f'檢查 {len(res)} 句：音不對 {len(hard)}、只有聲調疑似 {len(soft)}、全對 {len(res) - len(hard) - len(soft)}')
    for r in hard + soft:
        print(' ', r['id'].replace('hanlin-g3-a-l01-', ''), '|', r['text'][:34], '| 聽到：', r['heard'][:40], '|', '、'.join((f"{b[0]}{b[1]}→{b[2] or '－'}({b[3]})" for b in r['bad'][:6])))
    if '--json' in sys.argv:
        json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False, indent=0)
