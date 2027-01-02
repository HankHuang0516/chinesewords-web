import sys, os, re, time, json, argparse, gc, glob, hashlib, signal
T = '/Volumes/ProjectsData/tts'; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, T + '/shim', T + '/BreezyVoice', T + '/BreezyVoice/third_party/Matcha-TTS']
def used():   # 執行機版：這個程式佔多少 GB
    import resource; return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**20
def crowded(held=False): return ''
def soft(every=3): return 0
def key(r, x, seed, how): return r['id'] + '|' + hashlib.sha1(f"{x}|{seed}|{how}".encode()).hexdigest()[:12]   # 字、注音、種子有改，舊代碼就不會被拿來用
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('lines'); ap.add_argument('out'); ap.add_argument('--threads', type=int, default=4); ap.add_argument('--group', type=int, default=12); ap.add_argument('--tokens', type=int, default=550); ap.add_argument('--seed', type=int, default=41); ap.add_argument('--tok', default=''); ap.add_argument('--usetok', default=''); ap.add_argument('--batch', type=int, default=6 if os.path.exists(H + '/USE_BATCH') else 1); ap.add_argument('--maxgb', type=float, default=14); ap.add_argument('--llm', default='mps' if os.path.exists(H + '/USE_MPS_LLM') else 'cpu'); ap.add_argument('--dev', default='mps' if os.path.exists(H + '/USE_MPS') else 'cpu')
    a = ap.parse_args(); CWD = os.getcwd(); hr = time.localtime().tm_hour
    if os.environ.get('VOICE_AUTO') == '1': a.threads = 8 if hr < 8 else 6; hr < 8 or os.environ.get('LEAN_AGAIN') or os.nice(5)   # 半夜 0～8 點全速；白天和晚上讓 muse 的頁面先用
    a.lines = os.path.abspath(a.lines); a.out = os.path.abspath(a.out); a.tok = a.tok and os.path.abspath(a.tok); a.usetok = a.usetok and os.path.abspath(a.usetok); os.makedirs(a.out, exist_ok=True)
    sys.path.insert(0, T); from polite import acquire, between, guard, stuck; held = False
    while crowded(held):      # 還沒載入模型之前就先等，不佔記憶體
        if not held: print('SOFT', time.strftime('%H:%M:%S'), crowded(), '，先不開始', flush=True); held = True
        time.sleep(20)
    t1 = time.time()
    while time.time() - t1 < 14400 and first_jobs(a.lines): time.sleep(5)      # 有更前面的就讓，最多讓 4 小時
    acquire('錄音 ' + os.path.basename(a.lines))
    if os.environ.get('POLITE_SOFT') == '1': between = lambda: 0; kid = soft()
    else: kid = guard(); between()
    os.chdir(T + '/BreezyVoice'); t0 = time.time()
    import torch, torchaudio; torch.set_num_threads(a.threads)
    from hyperpyyaml import load_hyperpyyaml; from utils.word_utils import word_to_dataset_frequency, char2phn, always_augment_chars; import fastllm
    from say_phones import phones, CustomCosyVoiceFrontEnd, ZhNormalizer
    d = os.path.dirname(glob.glob(T + '/hf-cache/hub/models--MediaTek-Research--BreezyVoice/snapshots/*/cosyvoice.yaml')[0]); base = torch.load(os.environ.get('BASEPT') or H + '/base.pt'); say = lambda *q: print(time.strftime('%H:%M:%S'), *q, flush=True)
    def part(name):   # 只載一個模型；權重直接對應到檔案，記憶體不夠時系統可以丟掉再讀，不用寫進交換空間
        c = load_hyperpyyaml(open(d + '/cosyvoice.yaml'), overrides={k: None for k in ('llm', 'flow', 'hift') if k != name}); m = c[name]; m.load_state_dict(torch.load(f'{d}/{name}.pt', map_location='cpu', mmap=True), assign=True); torch.set_num_threads(a.threads); return m.eval(), c
    top = [0.0]; made = [0]      # made：這一輪真的做出幾批；沒做出東西就不重開，才不會一直重開
    def tidy(where, new=1):   # 每批做完：清掉顯示晶片的快取；還是超過上限就重開自己（至少做完一批才會重開，不會原地打轉）
        gc.collect(); hi = used()
        if 'mps' in (a.dev, a.llm): torch.mps.synchronize(); torch.mps.empty_cache()
        g = used(); top[0] = max(top[0], hi); made[0] += new; print('MEM', time.strftime('%H:%M:%S'), where, round(hi, 1), '→', round(g, 1), 'GB', flush=True)
        if g > a.maxgb and made[0]:
            say(f'佔 {g:.1f} GB，超過 {a.maxgb:g} GB，存好了，重開自己接著做'); sys.stdout.flush(); sys.stderr.flush()
            if kid: 
                try: os.kill(kid, signal.SIGTERM); os.waitpid(kid, 0)
                except OSError: pass
            os.environ['LEAN_AGAIN'] = '1'; os.chdir(CWD); os.execv(sys.executable, [sys.executable, os.path.abspath(__file__), *sys.argv[1:]])
    rows = [json.loads(l) for l in open(a.lines, encoding='utf-8') if l.strip()]; rows = [r for r in rows if not os.path.exists(f"{a.out}/{r['id']}.wav")]
    if not rows: say('沒有要做的'); return
    CF = a.out + '/.codes.pt'; CODE = {}; how = f"{a.llm}-{'b' if a.batch > 1 and a.llm != 'cpu' else '1'}"
    try: CODE = torch.load(CF) if os.path.exists(CF) else {}
    except Exception as e: say('代碼檔讀不到，重念', e)
    def keep():
        torch.save(CODE, CF + '.tmp'); os.replace(CF + '.tmp', CF)
    if a.usetok: K = dict(torch.load(a.usetok)); done = [(r, K[r['id']], {'n': n, 'text': r['text'], 't_llm': 0}) for n, r in enumerate(rows, 1)]; rows = []; llm = fast = c = None
    else: llm, c = part('llm'); fe = CustomCosyVoiceFrontEnd.__new__(CustomCosyVoiceFrontEnd); fe.tokenizer = c['get_tokenizer'](); fe.allowed_special = c['allowed_special']; fe.device = torch.device('cpu'); fe.use_ttsfrd = False; fe.zh_tn_model = ZhNormalizer(remove_erhua=False, full_to_half=False); fast = fastllm.Fast(llm) if a.llm == 'cpu' else __import__('fastbatch').Batch(llm) if a.batch > 1 else __import__('fastgpu').Fast(llm); say('代碼模型載入', round(time.time() - t0, 1), '秒，執行緒', torch.get_num_threads()); done = []
    for n, r in enumerate(rows, 1):
        between(); text = r['text']; s = time.time(); nt = fe.text_normalize_new(text, split=False)
        if r.get('fed'): x = r['fed']
        else:
            ph = phones(text, r['zhuyin'])
            if ph and nt != text:
                hz = lambda q: [k for k in q if '\u4e00' <= k <= '\u9fff']; it = iter([z for z in ph if z]); ph = [next(it) if '\u4e00' <= k <= '\u9fff' else None for k in nt] if hz(nt) == hz(text) else None
            if not ph: say('SKIP 注音對不上', r['id'], text); continue
            nt, ph = zip(*[('漢', None) if k == '和' and z and z.replace('ˋ', '4') == 'ㄏㄢ4' else (k, z) for k, z in zip(nt, ph)])   # 01/01：模型字典的「和」沒有ㄏㄢˋ，標了也常念成ㄏㄜˊ；改餵同音字「漢」（試 20 段對 18，原本 10 段對 1）。只影響發音，文字不變
            x = ''.join(k + (f'[:{z}]' if z and (word_to_dataset_frequency[k] < 500 or (len(char2phn[k]) >= 2 and (z != char2phn[k][0] or k in always_augment_chars))) else '') for k, z in zip(nt, ph))   # 跟 gen_multi.py 的 annot=poly 相同
        ck = key(r, x, r.get('seed', a.seed), how)
        if ck in CODE: done.append([r, [], {'n': n, 'text': text, 'fed': x, 't_llm': 0}, None, [CODE[ck]], ck]); continue
        torch.manual_seed(r.get('seed', a.seed)); toks = []
        if a.batch > 1 and a.llm != 'cpu': done.append([r, [fe._extract_text_token(q) for q in re.split(r'(?<=[？！。.?!])\s*', x) if q], {'n': n, 'text': text, 'fed': x}, torch.get_rng_state(), [], ck]); continue
        try:
            for seg in [p for p in re.split(r'(?<=[？！。.?!])\s*', x) if p]:
                tk, tl = fe._extract_text_token(seg); toks.append(fast.inference(text=tk, text_len=tl, prompt_text=base['prompt_text'], prompt_text_len=base['prompt_text_len'].clone(), prompt_speech_token=base['llm_prompt_speech_token'], prompt_speech_token_len=base['llm_prompt_speech_token_len'], embedding=base['llm_embedding'], beam_size=1, sampling=25, max_token_text_ratio=30, min_token_text_ratio=3))
        except ValueError as e: say('SKIP 放不下，跳過這一句', r['id'], e); continue
        CODE[ck] = torch.concat(toks, 1); done.append([r, [], {'n': n, 'text': text, 'fed': x, 't_llm': round(time.time() - s, 2)}, None, [CODE[ck]], ck])
        if n % 12 == 0: keep(); tidy(f'代碼 {n}/{len(rows)}')
    old = sum(1 for q in done if q[4]) if a.batch > 1 and a.llm != 'cpu' and not a.usetok else 0
    if old: say('代碼已經存過', old, '句，不重念')
    if a.batch > 1 and a.llm != 'cpu' and not a.usetok:   # 長短差不多的一起念；念完照原本順序排回去，後面拼組才會一樣
        order = sorted([q for q in done if not q[4]], key=lambda q: (len(q[1]), sum(int(z[1]) for z in q[1])))
        for k in range(0, len(order), a.batch):
            G = order[k:k + a.batch]; between(); s = time.time()
            for w in range(max(len(q[1]) for q in G)):
                J = [q for q in G if len(q[1]) > w]
                for q, (tk, st) in zip(J, fast.run([(*q[1][w], q[3]) for q in J], base)): q[4].append(tk); q[3] = st
            for q in G: q[2]['t_llm'] = round((time.time() - s) / len(G), 2); CODE[q[5]] = torch.concat(q[4], 1); q[4] = [CODE[q[5]]]
            keep(); tidy(f'代碼 {min(k + a.batch, len(order))}/{len(order)}')
    if not a.usetok: done = [(q[0], torch.concat(q[4], 1), q[2]) for q in done]; CODE and keep()
    t1 = time.time(); say('代碼念完', len(done), '句', sum(q[1].size(1) for q in done), '個，用', round(sum(q[2]['t_llm'] for q in done), 1), '秒'); llm = fast = c = None; tidy('放掉代碼模型', 0)
    if a.tok: torch.save([(r['id'], tk) for r, tk, _ in done], a.tok)
    flow, _ = part('flow'); flow.to(a.dev); D = lambda q: q.to(a.dev)
    if a.dev != 'cpu':   # 雜訊一律在 CPU 抽，跟 CPU 版同一份；只有 flow 用顯示晶片，hift 留在 CPU（12/25 比對：mel 最大差 0.00003）
        torch.randn_like = lambda x, *q, **k: torch.randn(x.shape).to(x.device)
    hift, _ = part('hift'); say('聲音模型載入', round(time.time() - t1, 1), '秒'); items = []; pack = []
    def flush():
        if not pack: return
        between(); q = time.time(); sp = torch.concat([t for _, t, _ in pack], 1); torch.manual_seed(pack[0][0].get('seed', a.seed))
        with torch.inference_mode():
            mel = flow.inference(token=D(sp), token_len=D(torch.tensor([sp.size(1)], dtype=torch.int32)), prompt_token=D(base['flow_prompt_speech_token']), prompt_token_len=D(base['flow_prompt_speech_token_len']), prompt_feat=D(base['prompt_speech_feat']), prompt_feat_len=D(base['prompt_speech_feat_len']), embedding=D(base['flow_embedding'])).cpu(); y = hift.inference(mel=mel).cpu()
        t = time.time() - q; k = 0; n = sp.size(1)
        for r, tk, i in pack:
            e = k + tk.size(1); w = y[:, round(k / n * y.shape[1]):round(e / n * y.shape[1])]; k = e; fp = f"{a.out}/{r['id']}.wav"; torchaudio.save(fp + '.tmp.wav', w, 22050); os.replace(fp + '.tmp.wav', fp)
            i.update(audio=round(w.shape[1] / 22050, 2), t_flow=round(t * tk.size(1) / n, 2), pack=len(pack)); i['sec'] = round(i['t_llm'] + i['t_flow'], 2); items.append(i); print('ITEM', json.dumps(i, ensure_ascii=False), flush=True)
        pack.clear(); del mel, y, sp; tidy(f'聲音 {len(items)}/{len(done)}')
    for q in done:
        if pack and (len(pack) >= a.group or sum(t.size(1) for _, t, _ in pack) + q[1].size(1) > a.tokens): flush()
        pack.append(q)
    flush(); au = sum(i['audio'] for i in items); print('SUM', len(items), '句', round(au, 1), '秒聲音，全部', round(time.time() - t0), '秒，平均一句', round((time.time() - t0) / max(1, len(items)), 1), '代碼', round(sum(i['t_llm'] for i in items)), '聲音', round(sum(i['t_flow'] for i in items)), '負載', round(os.getloadavg()[0]), '記憶體最高', round(top[0], 1), 'GB', flush=True)
    if all(os.path.exists(f"{a.out}/{r['id']}.wav") for r, _, _ in done) and os.path.exists(CF): os.remove(CF)      # 全部有聲音了，代碼不用留
def first_jobs(l): return False
if __name__ == '__main__': main(); sys.stdout.flush(); os._exit(0)
