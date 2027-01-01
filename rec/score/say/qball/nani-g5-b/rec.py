import sys, os, json, time, subprocess, collections, re, hashlib
T = '/Volumes/ProjectsData/tts'
D = os.path.dirname(os.path.abspath(__file__)) + '/'
sys.path[:0] = [T + '/say/k1029', T]
os.environ['HF_HOME'] = T + '/hf-cache'
import dbl, tailgate, numpy as np, librosa, hear, spk
from odd import times
from clean import clean
from voicelib import load, fade, SR, rms, active
import speedrules
from slowrate import target
import batch809 as B9
src = open(T + '/voicelib.py', encoding='utf-8').read().replace('-16 - lufs', '-17 - lufs')
ns = {}
exec(src, ns)
enc = ns['enc']
ns2 = {}
exec(src.replace("'64k'", "'48k'"), ns2)
enc48 = ns2['enc']
GEN = lambda: T + '/say/fast/gen_auto.py'
PY = T + '/venv-breezy/bin/python'
ENV = {**os.environ, 'HF_HOME': T + '/hf-cache', 'PYTHONUTF8': '1', 'HF_HUB_OFFLINE': '1'}
ENV.pop('HEAVY_LOW', None)
log = lambda m: print(time.strftime('%m/%d %H:%M:%S'), m, flush=True)
Z = lambda s: np.zeros(int(s * SR))
ZH = re.compile('[\\u4e00-\\u9fff]')
SEEDS = [41, 7, 19, 131, 271, 433, 601, 877]
CH = 60
[os.makedirs(D + q, exist_ok=True) for q in ('wav', 'log', 'mp3', 'slow', 'out')]
REF = spk.emb(spk.load16(T + '/refs/teacher.wav'))
C = hear.readings()
CN = '零一二三四五六七八九'
sys.path.insert(0, T + '/say/he1226')
import heardfix, hegate
fix = lambda s: heardfix.texts(s)[0]

def he(c, hz, z):
    for t in list(c):
        k = ZH.findall(t)
        if '和' in hz and len(k) == len(hz):
            c.append(''.join(('和' if x == '和' and y == 'ㄏㄢˋ' and (q in '漢汗喊旱翰憾焊') else q for x, y, q in zip(hz, z, k))))
    for t in list(c):
        k = ZH.findall(t)
        if len(k) == len(hz):
            c.append(''.join((x if (x, q) in {('只', '隻'), ('斗', '鬥'), ('舍', '捨'), ('髒', '臟'), ('髮', '發'), ('乾', '幹'), ('杆', '桿'), ('鑽', '鉆')} else q for x, q in zip(hz, k))))
    return c

def score(t, z, h):
    h = h.replace('哦', '喔') if '喔' in t else h
    h = re.sub('2(?=[^\\d]|$)', '兩', h) if '兩' in t and '二' not in t else h
    hz = ZH.findall(t)
    sy = [hear.norm(q) for q in z]
    h, _ = heardfix.ya(h, hz, sy)
    return min((hear.align(list(zip(hz, sy)), ZH.findall(v), C) for v in he(heardfix.texts(h), hz, z)), key=lambda e: e[0])

def cap(y, lim=0.65, to=0.5):
    iv = librosa.effects.split(y, top_db=40, frame_length=1024, hop_length=128)
    cut = []
    for a, b in zip(iv, iv[1:]):
        g = (b[0] - a[1]) / SR
        if g > lim:
            m = (a[1] + b[0]) // 2
            d = int((g - to) * SR / 2)
            cut.append((m - d, m + d))
    for p, q in reversed(cut):
        r = np.linspace(1, 0, 240)
        h, t = (y[:p].copy(), y[q:].copy())
        h[-240:] *= r
        t[:240] *= r[::-1]
        y = np.concatenate([h, t])
    return y

def measure(p, w, n):
    y, sr = librosa.load(p, sr=16000)
    iv = librosa.effects.split(y, top_db=38, frame_length=1024, hop_length=128)
    s, e = (iv[0][0] / sr, iv[-1][1] / sr)
    on = lambda a, b: sum((max(0, min(b, q / sr) - max(a, p / sr)) for p, q in iv))
    long = max([(round(on(a, b), 2), c) for c, a, b in w if len(c) == 1] or [(0, '')])
    return {'sim': round(float(spk.emb(spk.load16(p)) @ REF), 3), 'dur': round(e - s, 2), 'per': round(sum((q - a for a, q in iv)) / sr / n, 3), 'lead': round(w[0][1] - s, 2) if w else 9, 'gap': round(max([(q[0] - a[1]) / sr for a, q in zip(iv, iv[1:])] or [0]), 2), 'long': long}

def gate(err, m, h):
    need = 0.4 if m['dur'] < 1 else 0.5 if m['dur'] <= 2 else 0.6
    w = []
    if err >= 0.3:
        w.append('字音 ' + h)
    if m['sim'] < need:
        w.append(f"聲紋 {m['sim']}<{need}")
    if m['lead'] > 0.3:
        w.append(f"前面多冒音 {m['lead']}")
    if m['gap'] > 0.85:
        w.append(f"停太久 {m['gap']}")
    if m['long'][0] > 0.85:
        w.append(f"「{m['long'][1]}」拖 {m['long'][0]} 秒")
    if not speedrules.in_hard(m['per']):
        w.append(f"每字 {m['per']}")
    return w

def _same2(x, t):
    b = lambda c: {q[:-1] for q in C.get(c) or []}
    return any((c == x or b(c) & b(x) for c in re.findall('([\\u4e00-\\u9fff])\\1', re.sub('[^一-鿿]', '', t)))) or any((p != q and b(p) & b(q) & b(x) for p, q in zip(ZH.findall(t), ZH.findall(t)[1:])))

def undup(h, t):
    return re.sub('([\\u4e00-\\u9fff])([。，\\s]*)\\1', lambda m: m[0] if _same2(m[1], t) else m[1] + m[2], h)

def main():
    R = json.load(open(D + 'rows.json'))
    H = B9.homophones()
    F = D + 'segs.json'
    P = json.load(open(F)) if os.path.exists(F) else {}
    order = {}
    T0 = P.get('_text', {})
    for r in R:
        i = r['id']
        if i in P.get('_order', {}) and T0.get(i, r['text']) == r['text']:
            order[i] = P['_order'][i]
            continue
        old = {(P[k]['t'], ' '.join(P[k]['z'])): P[k] for k in P.get('_order', {}).get(i, []) if P[k].get('ok')}
        for k in P.get('_order', {}).get(i, []):
            P.pop(k, None)
        order[i] = []
        v = hashlib.sha1(r['text'].encode()).hexdigest()[:4]
        for n, p in enumerate(B9.split(r['text'], r['z'])):
            k = f'{i}__{v}{n}'
            order[i].append(k)
            q = old.get((p['t'], ' '.join(p['z'])))
            P[k] = {**p, 'ok': q['ok'] if q else None, 'bad': [], 'tries': 0, 'rd': 0, **({'last': q['last']} if q else {})}
        if old:
            log(f"  {i} 課文改了，重做（沿用 {sum((bool(P[k]['ok']) for k in order[i]))}/{len(order[i])} 段）")
    P['_text'] = {r['id']: r['text'] for r in R}
    P['_order'] = order
    les = {r['id']: r['lesson'] for r in R}
    save = lambda: (json.dump(P, open(F + '.tmp', 'w'), ensure_ascii=False), os.replace(F + '.tmp', F))
    n0 = 0
    segs = lambda: [k for i in order for k in order[i]]

    def finish(i):
        r = next((x for x in R if x['id'] == i))
        ks = order[i]
        if not all((P[k]['ok'] for k in ks)):
            return
        q = []
        for n, k in enumerate(ks):
            y = load(f"{D}mp3/{P[k]['ok']}.wav")
            y = y / rms(active(y)) * 0.08
            q += ([Z(max(0.12, P[ks[n - 1]]['gap'] - 0.12))] if n else []) + [y]
        y = np.concatenate([Z(0.06)] + q + [Z(0.08)])
        o = f'{D}out/{i}.mp3'
        l = (enc48 if len(y) / SR > 22 else enc)(y, o)
        h = hear.listen([o]).get(i + '.mp3', '')
        w = times([o]).get(i + '.mp3') or []
        h = undup(h, r['text'])
        e, bad = score(r['text'], r['z'], h)
        m = measure(o, w, len(r['z']))
        hb = undup(dbl.listen([o]).get(i + '.mp3', ''), r['text'])
        eb, bb = score(r['text'], r['z'], hb)
        bad = list(bad) + (list(bb) if eb >= 0.3 else [])
        r2 = {'id': i, 'text': r['text'], 'heard': h, 'err': round(e, 2), 'bad': bad, **m, 'lufs': l, 'kb': round(os.path.getsize(o) / 1000), 'heard2': hb, 'why': gate(e, m, h) + ([f'字音 第二組：{hb}'] if eb >= 0.3 else [])}
        if r2['why'] and all((q.startswith('字音') for q in r2['why'])):
            cs = {x[0] for x in bad if x[0]}
            ck = [k for k in ks if cs & set(P[k]['t'])] if len(ks) > 1 or cs else []
            for k in ck:
                if P[k].get('pg', 0) < 3 and P[k]['rd'] < len(SEEDS):
                    P[k]['pg'] = P[k].get('pg', 0) + 1
                    P[k]['prev'] = P[k]['ok']
                    P[k]['ok'] = None
        X = json.load(open(D + 'pages.json')) if os.path.exists(D + 'pages.json') else {}
        X[i] = r2
        (json.dump(X, open(D + 'pages.json.tmp', 'w'), ensure_ascii=False, indent=0), os.replace(D + 'pages.json.tmp', D + 'pages.json'))
        log(f"  頁 {i} {('過' if not r2['why'] else '要看：' + '；'.join(r2['why']))} {m['dur']} 秒 每字 {m['per']} 聲紋 {m['sim']} {r2['kb']}KB")
    for i in order:
        X = json.load(open(D + 'pages.json')) if os.path.exists(D + 'pages.json') else {}
        if all((P[k]['ok'] for k in order[i])) and X.get(i, {}).get('text') != P['_text'][i]:
            finish(i)
    save()
    for rd, sd in enumerate(SEEDS):
        if rd == 2:
            for i, ks in order.items():
                for k in list(ks):
                    sub = B9.split(P[k]['t'], P[k]['z'], 1) if not P[k]['ok'] and P[k]['rd'] == 2 and (not P[k].get('pg')) else []
                    if len(sub) < 2:
                        continue
                    new = []
                    for m, q in enumerate(sub):
                        nk = f'{k}.{m}'
                        new.append(nk)
                        P[nk] = {**q, 'gap': P[k]['gap'] if m == len(sub) - 1 else 0.3, 'ok': None, 'bad': P[k]['bad'], 'tries': P[k]['tries'], 'rd': 2}
                    ks[ks.index(k):ks.index(k) + 1] = new
                    del P[k]
            save()
        todo = [k for k in segs() if not P[k]['ok'] and P[k]['rd'] == rd]
        if not todo:
            continue
        log(f"第 {rd + 1} 輪（種子 {sd}）{len(todo)} 段，已過 {sum((bool(P[k]['ok']) for k in segs()))}/{len(segs())}")
        for c in range(0, len(todo), CH):
            if os.path.exists(D + 'STOP'):
                log('看到 STOP，停')
                save()
                return
            J = []
            for k in todo[c:c + CH]:
                p = P[k]
                fd = B9.feed(p, set(p['bad']), H, rd)
                J.append({'id': f"{k}@{sd}-{hashlib.sha1((fd + ' '.join(p['z'])).encode()).hexdigest()[:6]}", 'text': fd, 'zhuyin': ' '.join(p['z']), 'seed': sd, 'annot': 'poly', 'k': k})
            n0 += 1
            g = [j for j in J if not os.path.exists(f"{D}wav/{j['id']}.wav")]
            nm = f"{time.strftime('%d%H%M')}-{n0}"
            if g and rd != 1 and (len(todo) <= 20):
                for r2 in range(rd + 1, min(rd + 3, len(SEEDS)) if rd >= 2 else rd + 2):
                    for j in list(g):
                        if 'k' not in j or j.get('pre'):
                            continue
                        p = P[j['k']]
                        fd = B9.feed(p, set(p['bad']), H, r2)
                        q = f"{j['k']}@{SEEDS[r2]}-{hashlib.sha1((fd + ' '.join(p['z'])).encode()).hexdigest()[:6]}"
                        if not os.path.exists(f'{D}wav/{q}.wav'):
                            g.append({'id': q, 'text': fd, 'zhuyin': ' '.join(p['z']), 'seed': SEEDS[r2], 'annot': 'poly', 'pre': 1})
            if g:
                f = f'{D}log/{nm}.jsonl'
                open(f, 'w', encoding='utf-8').write(''.join((json.dumps(j, ensure_ascii=False) + '\n' for j in g)))
                subprocess.run([PY, GEN(), f, D + 'wav', '--threads', '4'], stdout=open(f'{D}log/{nm}.log', 'w'), stderr=subprocess.STDOUT, env=ENV)
            sj = f'{D}log/{nm}-slow.json'
            json.dump([{'id': j['id'], 'text': P[j['k']]['t'], 'target': target(les[j['k'].split('__')[0]])} for j in J], open(sj, 'w'), ensure_ascii=False)
            subprocess.run([PY, T + '/slowrate.py', sj, D + 'wav', D + 'slow'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=ENV)
            J = [j for j in J if os.path.exists(f"{D}slow/{j['id']}.wav")]
            import soundfile as sf
            for j in J:
                y, cut, _ = clean(load(f"{D}slow/{j['id']}.wav"))
                y = cap(y)
                j['cut'] = cut
                sf.write(f"{D}mp3/{j['id']}.wav", y, SR)
                enc(np.concatenate([Z(0.05), y, Z(0.05)]), f"{D}mp3/{j['id']}.mp3")
            Q = [f"{D}mp3/{j['id']}.mp3" for j in J]
            HH = hear.listen(Q)
            HB = dbl.listen(Q)
            W = times(Q)
            ok = 0
            pages = set()
            for j, q in zip(J, Q):
                p = P[j['k']]
                b = os.path.basename(q)
                h = HH.get(b, '')
                e, bad = score(p['t'], p['z'], h)
                m = measure(q, W.get(b) or [], len(p['z']))
                why = gate(e, m, h)
                hb = undup(HB.get(b, ''), p['t'])
                eb, bb = score(p['t'], p['z'], hb)
                why = why or ([f'字音 第二組：{hb}'] if eb >= 0.3 else [])
                bad = list(bad) + (list(bb) if eb >= 0.3 else [])
                e = max(e, eb)
                why = why or hegate.check(q, p['t'], p['z'], W.get(b)) or tailgate.check(q, p['t'])
                p['tries'] += 1
                p['rd'] = rd + 1
                p['last'] = {'heard': h, 'err': round(e, 2), **m, 'why': why, 'cut': j['cut']}
                if not why:
                    p['ok'] = j['id']
                    ok += 1
                    pages.add(j['k'].split('__')[0])
                else:
                    p['bad'] = sorted(set(p['bad']) | {x[0] for x in bad if x[0]}) if e >= 0.3 else sorted(set(p['bad']) | ({'和'} if any(('和沒念成' in q for q in why)) else set()))
            for j in todo[c:c + CH]:
                if P[j]['rd'] == rd:
                    P[j]['rd'] = rd + 1
            save()
            log(f"  這段 {len(J)} 段過 {ok}；共過 {sum((bool(P[k]['ok']) for k in segs()))}/{len(segs())}")
            for i in sorted(pages):
                finish(i)
    for k in segs():
        if not P[k]['ok'] and P[k].get('prev'):
            P[k]['ok'] = P[k]['prev']
    save()
    X = json.load(open(D + 'pages.json')) if os.path.exists(D + 'pages.json') else {}
    log(f"完成：{len(X)}/{len(R)} 頁做好，三關全過 {sum((not x['why'] for x in X.values()))}；沒過的段 {[(k, P[k]['t'][:20], P[k]['last']['why']) for k in segs() if not P[k]['ok']][:12]}")
if __name__ == '__main__':
    main()
    sys.stdout.flush()
    os._exit(0)
