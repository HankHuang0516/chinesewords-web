"""看板 #809 整批配音（故事、例句先做）。可中斷續跑。
  batch809.py plan                 列出順序、可做、要等的句數
  batch809.py run [--lessons N] [--batches N]   一批 N 課（預設 4）；--batches 0＝一直做到停
  batch809.py verify               重算已完成的每一支 sha256，壞的退回重做
狀態：batch809/state.jsonl 只往後加，每句最後一筆為準：ok（成品 sha256、秒數、LUFS、真峰、停頓、辨識原文、餵的字、種子、生成次數）／held（標音有疑問，等 #829）／manual（7 個種子都沒過，要人看）
續跑：ok 的先重算 sha256，對得上才跳過；半成品片段（檔名含種子）留著直接用；要停就建 batch809/STOP，做完手上這一批才停
過關（都看壓好的 mp3）：辨識逐字讀音全對；停頓 ≤0.85 秒；真峰 ≤-1.0 dBTP；LUFS -19～-16；每字 0.13～0.60 秒"""
import sys, os, re, json, glob, time, hashlib, subprocess, collections, argparse
T = '/Volumes/ProjectsData/tts'; sys.path.insert(0, T); B = T + '/batch809'; PY = T + '/venv-breezy/bin/python'; FF = '/opt/homebrew/bin/ffmpeg'
ENV = {**os.environ, 'HF_HOME': T + '/hf-cache', 'PYTHONUTF8': '1', 'HF_HUB_OFFLINE': '1'}; SEEDS = [41, 42, 43, 777, 2026, 7, 57]; KINDS = ['story', 'sent']; SR = 24000
STATE = B + '/state.jsonl'; [os.makedirs(B + d, exist_ok=True) for d in ('/wav', '/out', '/tmp', '/log')]
ZH = re.compile(r'[\u4e00-\u9fff]'); SYL = re.compile(r'˙?[\u3105-\u3129]+[ˊˇˋ˙]?'); kind = lambda i: i.split('-')[-2]; lesson = lambda i: i.rsplit('-', 2)[0]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
def state():
    s = {}
    if os.path.exists(STATE):
        for l in open(STATE, encoding='utf-8'):
            try: r = json.loads(l); s[r['id']] = r
            except ValueError: pass          # 寫到一半被中斷的最後一行
    return s
def put(r): r['at'] = time.strftime('%Y-%m-%d %H:%M:%S'); f = open(STATE, 'a', encoding='utf-8'); f.write(json.dumps(r, ensure_ascii=False) + '\n'); f.flush(); os.fsync(f.fileno()); f.close()
def rows():
    src = {}
    for f in glob.glob(T + '/src-manifest/manifest*.json'):
        if 'provenance' in f: continue
        o = json.load(open(f)); it = o if isinstance(o, list) else next((o[k] for k in ('entries', 'items', 'clips', 'voices') if isinstance(o.get(k), list)), None) or [dict(v, id=k) for k, v in o.items() if isinstance(v, dict)]
        for x in it: src[x['id']] = x
    q = {re.sub(r'[^\u4e00-\u9fff]', '', d['t']) for d in json.load(open(T + '/ruby-diff.json'))}; ok829 = set(json.load(open(B + '/cleared-829.json'))) if os.path.exists(B + '/cleared-829.json') else set(); R = []
    for f in sorted(glob.glob(B + '/manifest/*.jsonl')):
        for l in open(f, encoding='utf-8'):
            r = json.loads(l)
            if kind(r['id']) not in KINDS: continue
            z = SYL.findall((src.get(r['id']) or {}).get('zhuyin') or ''); hz = ZH.findall(r['text']); why = ''
            if re.search(r'[0-9A-Za-z\u3105-\u3129□／]', r['text']): why = '有數字、英文、注音或空格，要另外處理'
            elif len(z) != len(hz): why = '清單沒有逐字標音'
            elif ''.join(hz) in q and r['id'] not in ok829: why = '標音有疑問，等 #829'
            R.append({'id': r['id'], 'text': r['text'], 'file': r['file'], 'z': z, 'held': why})
    R.sort(key=lambda r: (KINDS.index(kind(r['id'])) if False else 0, lesson(r['id']), KINDS.index(kind(r['id'])), r['id'])); return R
def split(text, z, most=40):      # 先只照句號、問號拆（整句念比較自然）；連兩輪念不準才在逗號拆短（most=1）。拆開的片段一律用句號收尾（停在「的／我」會多冒一個音）
    parts, cur = [], ''
    for c in re.split(r'(?<=[。！？；])|(?<=[：，])', text):
        if cur and (re.search(r'[。！？；]$', cur) or len(ZH.findall(cur + c)) > most): parts.append(cur); cur = ''
        cur += c
    if cur: parts.append(cur)
    out, k = [], 0
    for p in parts:
        n = len(ZH.findall(p))
        if not n:
            if out: out[-1]['t'] += p
            continue
        out.append({'t': p, 'z': z[k:k + n], 'gap': 0.45 if re.search(r'[。！？；」]$', p.strip()) else 0.30}); k += n
    return out
def homophones():        # 讀音 → 常用、只有一個音的字（難念的字餵它；判定還是照原字的讀音）
    D = json.load(open('/Volumes/ProjectsData/tts/zydict.json'))['ZYT']; C = collections.Counter(c for l in glob.glob(B + '/manifest/*.jsonl') for x in open(l, encoding='utf-8') for c in ZH.findall(json.loads(x)['text'])); H = {}
    for c, zs in D.items():
        if len(zs) == 1 and C[c] >= 30 and C[c] > C.get(H.get(zs[0]), 0): H[zs[0]] = c
    H.update({'ㄓˇ': '紙'}); return H
def feed(p, bad, H):     # 前一輪念歪的字換同音字；「只」念 ㄓˇ 的一開始就換（12/22 Dot：會念成 ㄓ）
    out, k = '', 0
    for c in p['t']:
        if ZH.match(c):
            z = p['z'][k]; k += 1; h = H.get(z)
            if h and h != c and (c in bad or (c == '只' and z == 'ㄓˇ')): c = h
        out += c
    t = re.sub(r'[「」『』《》（）…—]', '', out).strip(); return re.sub(r'[，、：；]$', '。', t) if re.search(r'[，、：；]$', t) else (t if re.search(r'[。！？]$', t) else t + '。')
def run_batch(L, no):
    import numpy as np, hear, librosa; from splice_zy import load, trim, save
    H = homophones(); P = {}; order = {}; t0 = time.time()
    for r in L:
        order[r['id']] = []
        for n, p in enumerate(split(r['text'], r['z'])): k = f"{r['id']}__{n}"; order[r['id']].append(k); P[k] = {**p, 'ok': None, 'bad': set(), 'tries': 0}
    for rd, sd in enumerate(SEEDS):
        if rd == 2:                      # 兩輪都念不準：在逗號拆短，只重做拆開的
            for i, ks in order.items():
                for k in list(ks):
                    sub = split(P[k]['t'], P[k]['z'], 1) if not P[k]['ok'] else []
                    if len(sub) < 2: continue
                    new = []
                    for m, q in enumerate(sub): nk = f'{k}.{m}'; new.append(nk); P[nk] = {**q, 'gap': P[k]['gap'] if m == len(sub) - 1 else 0.30, 'ok': None, 'bad': set(P[k]['bad']), 'tries': P[k]['tries'] if not m else 0}
                    ks[ks.index(k):ks.index(k) + 1] = new; del P[k]
        todo = [k for k, p in P.items() if not p['ok']]
        if not todo: break
        J = []
        for k in todo: p = P[k]; fd = feed(p, p['bad'], H); take = f"{k}@{sd}-{hashlib.sha1(fd.encode()).hexdigest()[:6]}"; J.append({'id': take, 'text': fd, 'seed': sd, 'k': k}); p['tries'] += 1
        f = f'{B}/tmp/b{no}-r{rd}.jsonl'; open(f, 'w', encoding='utf-8').write(''.join(json.dumps(x, ensure_ascii=False) + '\n' for x in J))
        subprocess.run([PY, T + '/gen_fast.py', f, B + '/wav', '--threads', '4'], stdout=open(f'{B}/log/b{no}-r{rd}.log', 'w'), stderr=subprocess.STDOUT, env=ENV)
        J = [x for x in J if os.path.exists(f"{B}/wav/{x['id']}.wav")]
        for x in J:
            o = f"{B}/tmp/{x['id']}.mp3"
            if not os.path.exists(o): w = o[:-3] + 'wav'; save(w, [.08, trim(load(f"{B}/wav/{x['id']}.wav")), .15]); subprocess.run([FF, '-v', 'error', '-y', '-i', w, '-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '40k', o], check=True); os.remove(w)
        for x, res in zip(J, hear.check([{'id': x['id'], 'text': re.sub(r'[^\u4e00-\u9fff]', '', P[x['k']]['t']), 'zhuyin': ' '.join(P[x['k']]['z'])} for x in J], B + '/tmp', 'mp3')):
            p = P[x['k']]
            if res['err'] == 0: p['ok'] = x
            else: p['bad'] |= {b[0] for b in res['bad'] if b[0]}
        print(f"  批 {no} 第 {rd + 1} 輪（種子 {sd}）{len(todo)} 段，過 {sum(bool(p['ok']) for p in P.values())}/{len(P)}", flush=True)
    import assemble_tools as A; C = []
    for r in L:
        ks = order[r['id']]; miss = [P[k]['t'] for k in ks if not P[k]['ok']]
        if miss: put({'id': r['id'], 'status': 'manual', 'text': r['text'], 'why': '念不準：' + '／'.join(miss), 'tries': sum(P[k]['tries'] for k in ks), 'batch': no}); continue
        seq = [.08]
        for n, k in enumerate(ks): seq += ([P[ks[n - 1]]['gap']] if n else []) + [trim(load(f"{B}/wav/{P[k]['ok']['id']}.wav"))]
        out = f"{B}/out/{r['file']}"; os.makedirs(os.path.dirname(out), exist_ok=True); C.append((r, ks, out, A.finish(seq + [.15], out, f"{B}/tmp/{r['id']}.wav")))
    if C:
        os.makedirs(B + '/tmp/final', exist_ok=True)
        for r, _, o, _ in C:
            d = f"{B}/tmp/final/{r['id']}.mp3"; os.path.lexists(d) and os.remove(d); os.symlink(o, d)
        for (r, ks, o, m), res in zip(C, hear.check([{'id': r['id'], 'text': re.sub(r'[^\u4e00-\u9fff]', '', r['text']), 'zhuyin': ' '.join(r['z'])} for r, *_ in C], B + '/tmp/final', 'mp3')):
            why = A.problems(m, len(r['z'])) + ([f"整句再聽不同：{res['heard']}"] if res['err'] else [])
            put({'id': r['id'], 'status': 'manual' if why else 'ok', 'text': r['text'], 'file': r['file'], 'sha256': sha(o), **m, 'heard': res['heard'], 'why': '；'.join(why), 'fed': '｜'.join(P[k]['ok']['text'] for k in ks), 'seeds': [P[k]['ok']['seed'] for k in ks], 'tries': sum(P[k]['tries'] for k in ks), 'batch': no})
    s = state(); n = collections.Counter(s[r['id']]['status'] for r in L); print(f"批 {no} 完成：{dict(n)}，{(time.time() - t0) / 60:.1f} 分鐘，{sum(m['sec'] for *_, m in C):.0f} 秒聲音", flush=True)
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['plan', 'run', 'verify']); ap.add_argument('--lessons', type=int, default=4); ap.add_argument('--batches', type=int, default=1); ap.add_argument('--only', default=''); a = ap.parse_args(); R = rows(); s = state()
    if a.cmd == 'verify':
        bad = [i for i, r in s.items() if r['status'] == 'ok' and (not os.path.exists(f"{B}/out/{r['file']}") or sha(f"{B}/out/{r['file']}") != r['sha256'])]
        for i in bad: put({**s[i], 'status': 'redo', 'why': '檔案不見或雜湊不符'})
        print('已完成', sum(r['status'] == 'ok' for r in s.values()), '壞掉退回重做', len(bad), bad[:5]); return 1 if bad else 0
    ready = [r for r in R if not r['held']]
    if a.cmd == 'plan': print('故事＋例句', len(R), '可做', len(ready), '要等', collections.Counter(r['held'] for r in R if r['held']), '已完成', sum(1 for r in ready if s.get(r['id'], {}).get('status') == 'ok'), '要人看', sum(1 for r in s.values() if r['status'] == 'manual'), '課', len({lesson(r['id']) for r in ready})); return 0
    done = 0
    while not os.path.exists(B + '/STOP'):
        todo = []
        for r in ready:
            x = s.get(r['id'])
            if a.only and lesson(r['id']) not in a.only.split(','): continue
            if x and x['status'] == 'manual': continue
            if x and x['status'] == 'ok' and os.path.exists(f"{B}/out/{r['file']}") and sha(f"{B}/out/{r['file']}") == x['sha256']: continue
            todo.append(r)
        ls = list(dict.fromkeys(lesson(r['id']) for r in todo))[:a.lessons]
        if not ls: print('沒有要做的'); break
        run_batch([r for r in todo if lesson(r['id']) in ls], time.strftime('%m%d%H%M')); s = state(); done += 1
        if a.batches and done >= a.batches: break
    return 0
if __name__ == '__main__': sys.exit(main())
