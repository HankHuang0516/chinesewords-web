"""看板 #809 整批配音（故事、例句先做）。可中斷續跑。
  batch809.py plan                 列出順序、可做、要等的句數
  batch809.py run [--lessons N] [--batches N]   一批 N 課（預設 4）；--batches 0＝一直做到停
  batch809.py verify               重算已完成的每一支 sha256，壞的退回重做
狀態：batch809/state.jsonl 只往後加，每句最後一筆為準：ok（成品 sha256、秒數、LUFS、真峰、停頓、辨識原文、餵的字、種子、生成次數）／held（標音有疑問，等 #829）／manual（7 個種子都沒過，要人看）
續跑：ok 的先重算 sha256，對得上才跳過；半成品片段（檔名含種子）留著直接用；要停就建 batch809/STOP，做完手上這一批才停
過關（都看壓好的 mp3）：辨識逐字讀音全對；停頓 ≤0.85 秒；真峰 ≤-1.0 dBTP；LUFS -19～-16；每字 0.13～0.60 秒"""
import sys, os, re, json, glob, time, signal, hashlib, subprocess, collections, argparse
T = os.environ.get('TTS_DIR','/Volumes/ProjectsData/tts'); sys.path.insert(0, T); B = T + '/batch809'; PY = T + '/venv-breezy/bin/python'; FF = '/opt/homebrew/bin/ffmpeg'
ENV = {**os.environ, 'HF_HOME': T + '/hf-cache', 'PYTHONUTF8': '1', 'HF_HUB_OFFLINE': '1'}; SEEDS = [41, 42, 43, 777, 2026, 7, 57]; KINDS = ['story', 'sent']; SR = 24000
STATE = B + '/state.jsonl'; [os.makedirs(B + d, exist_ok=True) for d in ('/wav', '/out', '/tmp', '/log', '/slow', '/tmps')]; from slowrate import target; import bind809 as BD
ZH = re.compile(r'[\u4e00-\u9fff]'); SYL = re.compile(r'˙?[\u3105-\u3129]+[ˊˇˋ˙]?'); kind = lambda i: i.split('-')[-2]; lesson = lambda i: i.rsplit('-', 2)[0]
GO = T + '/say/GO-809'; SPEC = 'v2-poly'                 # 生成規格改了就換名字：舊規格做的句子會重做
spec = lambda r: hashlib.sha256(json.dumps([SPEC + '-slow1', r['text'], r['z']], ensure_ascii=False).encode()).hexdigest()[:16]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
def state():
    s = {}
    if os.path.exists(STATE):
        for l in open(STATE, encoding='utf-8'):
            try: r = json.loads(l); s[r['id']] = r
            except ValueError: pass          # 寫到一半被中斷的最後一行
    return s
def put(r): r['at'] = time.strftime('%Y-%m-%d %H:%M:%S'); f = open(STATE, 'a', encoding='utf-8'); f.write(json.dumps(r, ensure_ascii=False) + '\n'); f.flush(); os.fsync(f.fileno()); f.close()
BARE = lambda z: z.replace('˙', '').rstrip('ˊˇˋ')
def soft(text, a, b):      # 兩份讀音只差輕聲（早上 ˙ㄕㄤ／ㄕㄤˋ）或一、不的變調 → True
    h = ZH.findall(text); return len(a) == len(b) == len(h) and all(x == y or c in '一不' or ('˙' in x and '˙' in y and BARE(x) == BARE(y)) or ('˙' in x) != ('˙' in y) and BARE(x) == BARE(y) for c, x, y in zip(h, a, b))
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
            elif re.match(r'hanlin-g3-[ab]-l\d+-story', r['id']): why = '24 課故事是同一篇，要重寫（12/25 看畫面第 1 件），寫好再錄'
            elif ''.join(hz) in q and r['id'] not in ok829: why = '標音有疑問，等 #829'
            R.append({'id': r['id'], 'text': r['text'], 'file': r['file'], 'z': z, 'held': why})
    # 12/23 注音照《簡編本》定稿（cw#469）：final-z.json 有的句子用定稿的讀音；以前因為標音有疑問擱著的，定稿後可以做（第二批清單 frozen2-ids.txt）
    #   只差輕聲或「一／不」標不標變調的，念出來和辨識都一樣 → 沿用原來的，不重錄
    F = json.load(open(B + '/final-z.json')) if os.path.exists(B + '/final-z.json') else {}
    for r in R:
        f = F.get(r['id'])
        if not f or f.get('text') != r['text'] or len(f['z']) != len(ZH.findall(r['text'])): continue
        if r['held'].startswith(('標音有疑問', '清單沒有逐字標音')): r['z'] = f['z']; r['held'] = ''; r['second'] = True
        elif not r['held'] and not soft(r['text'], r['z'], f['z']): r['z'] = f['z']
    R.sort(key=lambda r: (KINDS.index(kind(r['id'])) if False else 0, lesson(r['id']), KINDS.index(kind(r['id'])), r['id'])); return R
ENG = lambda: BD.engine(SPEC + '-slow1|' + str(SEEDS))
def current(R, now):     # 12/30 #809：清單以現版為準。只留原 23,765 和現版的交集（一致、改文），改文的換成現版的字和標音；其餘記下排除理由，不錄
    keep, drop = [], []
    for r in R:
        c = now.cls.get(r['id'], '不在清單'); t = r['text'] if r['text'] in now.texts.get(r['id'], ()) else next(iter(sorted(now.texts.get(r['id'], ()))), r['text']); zs = sorted(now.z.get(''.join(ZH.findall(t)), ())); z = list(r['z']) if tuple(r['z']) in zs else list(zs[0]) if len(zs) == 1 else r['z']
        ok, why = now.allow(r['id'], t, z)
        if now.files.get(r['id']) in now.teacher: ok, why = False, '線上已是老師錄音，不重錄'
        elif kind(r['id']) == 'story': ok, why = False, '故事由 say/story1202 那七批負責，不重複錄'
        (keep if ok else drop).append({**r, 'text': t, 'z': z, 'cls': c, 'why': '' if ok else why})
    return keep, drop
def reuse(now, r, x, eng):      # 做過的這一筆能不能沿用 → '' 可以；不然是原因
    if x['status'] == 'manual': return '' if (x.get('bind') or {}).get('key') == BD.key(r['text'], r['z'], eng) else '沒過的，錄法或標音已換，再試'
    if x['status'] != 'ok': return x.get('why') or x['status']
    if (x.get('bind') or {}).get('key') not in (None, BD.key(r['text'], r['z'], eng)): return '原文、標音或錄法換過'
    return BD.check(now, r['id'], x.get('bind'), eng, f"{B}/out/{r['file']}")
def frozen(R):           # 開跑的清單凍結（12/22 Dot 放行 5,285 句）：之後 #829 放行的另開一份，不混進來
    f = B + '/frozen-ids.txt'; ids = sorted(r['id'] for r in R if not r['held'])
    if not os.path.exists(f): open(f, 'w').write('\n'.join(ids))
    keep = open(f).read(); assert hashlib.sha256(keep.encode()).hexdigest() == 'e0608593628c29e6975436d541e076bc2571c8bb48733d653d1a9a10d73ce70a', '凍結清單被改過'
    keep = set(keep.split('\n')); f2 = B + '/frozen2-ids.txt'
    if os.path.exists(f2): keep |= set(open(f2).read().split('\n'))      # 第二批：定稿後放行的，用 batch809.py second 凍結一次
    return [r for r in R if r['id'] in keep and not r['held']]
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
    D = json.load(open(T + '/zydict.json'))['ZYT']; C = collections.Counter(c for l in glob.glob(B + '/manifest/*.jsonl') for x in open(l, encoding='utf-8') for c in ZH.findall(json.loads(x)['text'])); H = {}
    for c, zs in D.items():
        if len(zs) == 1 and C[c] >= 15: H.setdefault(zs[0], []).append(c)
    for z in H: H[z] = sorted(H[z], key=lambda c: -C[c])[:4]
    H['ㄓˇ'] = ['紙', '指']; H['ㄒㄧㄥ'] = ['猩', '腥', '星']; return H
def feed(p, bad, H, rd=0):     # 前一輪念歪的字換同音字；「只」念 ㄓˇ 的一開始就換（12/22 Dot：會念成 ㄓ）
    out, k = '', 0
    for c in p['t']:
        if ZH.match(c):
            z = p['z'][k]; k += 1; h = [x for x in H.get(z, []) if x != c]
            if h and (c in bad or (c == '只' and z == 'ㄓˇ')): c = h[rd % len(h)]
        out += c
    t = re.sub(r'[「」『』《》（）…—]', '', out).strip(); return re.sub(r'[，、：；]$', '。', t) if re.search(r'[，、：；]$', t) else (t if re.search(r'[。！？]$', t) else t + '。')
# 12/22 21:52 兒童 App 部署也用這顆硬碟和 CPU（18:22 演練拖慢它、超過 25 分鐘被停掉）→ 部署在跑就暫停生成，跑完自動繼續
LOCKPID = os.path.expanduser('~/.local/share/kids-deploy/cw-deploy.lock/pid')
def deploying(path=None):
    try: os.kill(int(open(path or LOCKPID).read().strip()), 0); return True
    except PermissionError: return True
    except (OSError, ValueError): return False       # 沒有鎖、鎖是殘留的（那個程式已經不在）
def run_yield(cmd, lock=None, every=3, **kw):   # 12/23：除了部署，muse 頁面卡住、整台負載太高也暫停；有急的錄音就先收掉、之後接著做（polite.py）
    import polite
    env = {**(kw.pop('env', None) or os.environ), 'HEAVY_LOW': '1'}
    return polite.run('課文配音', cmd, low=True, every=every, env=env, extra_hold=lambda: '兒童 App 部署中' if deploying(lock) else '', **kw)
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
        for k in todo: p = P[k]; fd = feed(p, p['bad'], H, rd); take = f"{k}@{sd}-{hashlib.sha1((SPEC + fd + ' '.join(p['z']) + BD.H(L[0]['bind'][1])).encode()).hexdigest()[:6]}"; J.append({'id': take, 'text': fd, 'seed': sd, 'k': k, 'zhuyin': ' '.join(p['z']), 'annot': 'poly'}); p['tries'] += 1
        f = f'{B}/tmp/b{no}-r{rd}.jsonl'; open(f, 'w', encoding='utf-8').write(''.join(json.dumps(x, ensure_ascii=False) + '\n' for x in J))
        run_yield(['nice', '-n', '10', PY, T + '/gen_fast.py', f, B + '/wav', '--threads', '4'], stdout=open(f'{B}/log/b{no}-r{rd}.log', 'w'), stderr=subprocess.STDOUT, env=ENV)
        sj = f'{B}/tmp/b{no}-r{rd}-slow.json'; json.dump([{'id': x['id'], 'text': P[x['k']]['t'], 'target': target(x['k'])} for x in J], open(sj, 'w'), ensure_ascii=False)
        subprocess.run(['nice', '-n', '10', PY, T + '/slowrate.py', sj, B + '/wav', B + '/slow'], stdout=open(f'{B}/log/b{no}-r{rd}-slow.log', 'w'), stderr=subprocess.STDOUT, env=ENV)      # 12/25：先放慢到 App 的速度再聽寫
        J = [x for x in J if os.path.exists(f"{B}/slow/{x['id']}.wav")]
        for x in J:
            o = f"{B}/tmps/{x['id']}.mp3"
            if not os.path.exists(o): w = o[:-3] + 'wav'; save(w, [.08, load(f"{B}/slow/{x['id']}.wav"), .15]); subprocess.run([FF, '-v', 'error', '-y', '-i', w, '-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '40k', o], check=True); os.remove(w)
        got = {q['id']: q for q in hear.check([{'id': x['id'], 'text': re.sub(r'[^\u4e00-\u9fff]', '', P[x['k']]['t']), 'zhuyin': ' '.join(P[x['k']]['z'])} for x in J], B + '/tmps', 'mp3')}     # 用代號對，不用順序
        lost = [x['id'] for x in J if x['id'] not in got]
        if lost: print('  辨識漏回', len(lost), lost[:3], flush=True)
        for x in J:
            p, res = P[x['k']], got.get(x['id'])
            if not res: continue             # 沒有辨識結果就當沒過，下一輪再做
            if res['err'] < .3: p['ok'] = x      # 只差輕聲或變調算過
            else: p['bad'] |= {b[0] for b in res['bad'] if b[0]}
        print(f"  批 {no} 第 {rd + 1} 輪（種子 {sd}）{len(todo)} 段，過 {sum(bool(p['ok']) for p in P.values())}/{len(P)}", flush=True)
    import assemble_tools as A; C = []
    for r in L:
        ks = order[r['id']]; miss = [P[k]['t'] for k in ks if not P[k]['ok']]
        if miss: put({'id': r['id'], 'status': 'manual', 'text': r['text'], 'spec': spec(r), 'bind': BD.bind(*r['bind'][:1], r['id'], r['text'], r['z'], r['bind'][1]), 'why': '念不準：' + '／'.join(miss), 'tries': sum(P[k]['tries'] for k in ks), 'batch': no}); continue
        seq = [.08]
        for n, k in enumerate(ks): seq += ([P[ks[n - 1]]['gap']] if n else []) + [load(f"{B}/slow/{P[k]['ok']['id']}.wav")]
        out = f"{B}/out/{r['file']}"; os.makedirs(os.path.dirname(out), exist_ok=True); C.append((r, ks, out, A.finish(seq + [.15], out, f"{B}/tmp/{r['id']}.wav")))
    if C:
        os.makedirs(B + '/tmp/final', exist_ok=True)
        for r, _, o, _ in C:
            d = f"{B}/tmp/final/{r['id']}.mp3"; os.path.lexists(d) and os.remove(d); os.symlink(o, d)
        got = {q['id']: q for q in hear.check([{'id': r['id'], 'text': re.sub(r'[^\u4e00-\u9fff]', '', r['text']), 'zhuyin': ' '.join(r['z'])} for r, *_ in C], B + '/tmp/final', 'mp3')}
        for r, ks, o, m in C:
            res = got.get(r['id']) or {'err': 9, 'heard': '（沒有辨識結果）'}; why = A.problems(m, len(r['z'])) + ([f"太快 每字 {m['voiced'] / len(r['z']):.2f} 秒"] if m['voiced'] / len(r['z']) < .25 else []) + ([f"整句再聽不同：{res['heard']}"] if res['err'] >= .3 else [])
            put({'id': r['id'], 'status': 'manual' if why else 'ok', 'text': r['text'], 'file': r['file'], 'spec': spec(r), 'bind': BD.bind(r['bind'][0], r['id'], r['text'], r['z'], r['bind'][1], o), 'sha256': sha(o), **m, 'heard': res['heard'], 'why': '；'.join(why), 'fed': '｜'.join(P[k]['ok']['text'] for k in ks), 'seeds': [P[k]['ok']['seed'] for k in ks], 'tries': sum(P[k]['tries'] for k in ks), 'batch': no})
    s = state(); n = collections.Counter(s[r['id']]['status'] for r in L); print(f"批 {no} 完成：{dict(n)}，{(time.time() - t0) / 60:.1f} 分鐘，{sum(m['sec'] for *_, m in C):.0f} 秒聲音", flush=True)
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['plan', 'run', 'verify', 'second', 'dry']); ap.add_argument('--lessons', type=int, default=4); ap.add_argument('--batches', type=int, default=1); ap.add_argument('--only', default=''); a = ap.parse_args(); R = rows(); s = state()
    if a.cmd == 'verify':
        bad = [i for i, r in s.items() if r['status'] == 'ok' and (not os.path.exists(f"{B}/out/{r['file']}") or sha(f"{B}/out/{r['file']}") != r['sha256'])]
        for i in bad: put({**s[i], 'status': 'redo', 'why': '檔案不見或雜湊不符'})
        print('已完成', sum(r['status'] == 'ok' for r in s.values()), '壞掉退回重做', len(bad), bad[:5]); return 1 if bad else 0
    if a.cmd == 'second':
        f2 = B + '/frozen2-ids.txt'; ids = sorted(r['id'] for r in R if r.get('second'))
        if os.path.exists(f2): print('第二批已經凍結過', len(open(f2).read().split('\n'))); return 1
        open(f2, 'w').write('\n'.join(ids)); print('第二批', len(ids), '句'); return 0
    now = BD.Now(fetch=not os.environ.get('BIND_NOFETCH')); eng = ENG(); ready, drop = current(frozen(R), now); print('來源', now.commit, '清單', now.list_sha[:9], '可錄', len(ready), '排除', dict(collections.Counter(r['why'] for r in drop)), flush=True)
    if a.cmd == 'plan': print('故事＋例句', len(R), '可做', len(ready), '要等', collections.Counter(r['held'] for r in R if r['held']), '已完成', sum(1 for r in ready if s.get(r['id'], {}).get('status') == 'ok'), '要人看', sum(1 for r in s.values() if r['status'] == 'manual'), '課', len({lesson(r['id']) for r in ready})); return 0
    if a.cmd == 'dry': return 0
    if not os.path.exists(GO): print('沒有放行檔，不錄'); return 4
    done = 0
    while not os.path.exists(B + '/STOP'):
        todo = []
        for r in ready:
            x = s.get(r['id'])
            if a.only and lesson(r['id']) not in a.only.split(','): continue
            if x and not reuse(now, r, x, eng): continue
            todo.append(r)
        ls = list(dict.fromkeys(lesson(r['id']) for r in todo))[:a.lessons]
        if not ls: print('沒有要做的'); break
        run_batch([{**r, 'bind': (now, eng)} for r in todo if lesson(r['id']) in ls], time.strftime('%m%d%H%M')); s = state(); done += 1
        if a.batches and done >= a.batches: break
    return 0
if __name__ == '__main__': sys.exit(main())
