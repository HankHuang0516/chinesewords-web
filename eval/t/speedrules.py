import json, hashlib, os, sys
SHA = '73e1ab86e176b34cd9edc0416f8a29cdde8fe23875aec4551a62f4ef06b3ca2c'
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'speed-rules.json')

def _stop(m):
    print('語速規則：' + m + '，停止', file=sys.stderr, flush=True)
    raise SystemExit(86)

def _load():
    try:
        b = open(F, 'rb').read()
    except OSError:
        _stop('讀不到 speed-rules.json')
    if hashlib.sha256(b).hexdigest() != SHA:
        _stop('speed-rules.json 被改過（跟固定雜湊不同；要改值得帶 Hank 原話）')
    r = json.loads(b)
    if not all((x.get('Hank 原話') for x in r['改值紀錄'])):
        _stop('改值紀錄沒有 Hank 原話')
    return r
R = _load()
_S = R['句子每字秒數']

def sentence(lesson):
    g = '1' if lesson.startswith('k1') else ('-' + lesson).split('-g', 1)[1][:1] if '-g' in '-' + lesson else ''
    if g not in tuple('123456'):
        _stop(f'「{lesson}」看不出年級')
    return _S['康軒一'] if lesson.startswith('k1') else _S['一年級'] if g == '1' else _S['二年級'] if g == '2' else _S['三到六年級']
WORD_K1 = R['康軒一單詞每字秒數']
SLOWEST = R['句子最多放慢倍率']
SKIP = R['不到幾分之幾才放慢']
SHORT = {int(k): v for k, v in R['短詞每字秒數'].items()}
SHORT_SLOWEST = R['短詞最多放慢倍率']
HARD = R['句子每字秒數硬界線']
ADULT = R['成人片每秒字數']
TOL = R['成品允許誤差']
ALLOWED = {*_S.values(), WORD_K1}

def allowed(v):
    if v not in ALLOWED:
        _stop(f'每字 {v} 秒不在規則裡')
    return v
ADULT_PER = 1 / ADULT['目標']
ALLOWED.add(ADULT_PER)

def in_adult(per):
    return per <= 1 / ADULT['下限']

def in_hard(per):
    return HARD[0] <= per <= HARD[1]
if __name__ == '__main__':
    print('語速規則正確', SHA[:9])
    print(json.dumps(R, ensure_ascii=False, indent=1))
