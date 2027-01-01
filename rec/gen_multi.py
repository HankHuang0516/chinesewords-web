# BreezyVoice 本機批次生成（#809）：參考音只分析一次；逐句分段計時。演算法和參數與官方 single_inference 相同（beam 1、sampling 25、比例 3～30）
# 看板 #1029 用的整批版：gen_fast.py 每一句都要付一次約 8 秒的 flow 固定成本；這支把 6 句的語音代碼接起來只跑一次，再切回來（gen_fast.py 本身沒動）
# 用法：gen_multi.py <句子檔> <輸出夾> [--llm cpu|mps] [--flow cpu|mps] [--hift cpu|mps] [--threads N] [--seed 41]
import sys, os, re, time, json, argparse
T = '/Volumes/ProjectsData/tts'
sys.path[:0] = [T + '/shim', T + '/BreezyVoice', T + '/BreezyVoice/third_party/Matcha-TTS']
os.environ.setdefault('PYTORCH_ENABLE_MPS_FALLBACK', '1')
import re as _re
_SYL = _re.compile(r'˙?[\u3105-\u3129]+[ˊˇˋ˙]?'); _TONE = {'ˊ': '2', 'ˇ': '3', 'ˋ': '4', '˙': '5'}
def phones(text, zhuyin):
    # 清單每句的注音 → 逐字讀音（BreezyVoice 的寫法：ㄉㄞˋ→ㄉㄞ4、輕聲 5）；對不上就回 None，改用官方的 G2PW
    syl = _SYL.findall(zhuyin or ''); out = []; k = 0; i = 0
    while i < len(text):
        c = text[i]
        if '\u4e00' <= c <= '\u9fff':
            if k >= len(syl): return None
            z = syl[k]; k += 1; t = '1'
            if z[0] == '˙': z, t = z[1:], '5'
            elif z[-1] in _TONE: z, t = z[:-1], _TONE[z[-1]]
            out.append(z + t)
        elif '\u3105' <= c <= '\u3129': return None   # 注音本身不讓 A 念
        else: out.append(None)
        i += 1
    return out if k == len(syl) else None
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('lines'); ap.add_argument('out')
    for k in ('llm', 'flow', 'hift'): ap.add_argument('--' + k, default='cpu')   # 12/22：flow 不要用 mps，子音會變糊（句→區、緞→半）
    ap.add_argument('--threads', type=int, default=0); ap.add_argument('--seed', type=int, default=41); ap.add_argument('--group', type=int, default=6); ap.add_argument('--tokens', type=int, default=550)
    ap.add_argument('--annot', default='rare'); ap.add_argument('--ref', default=T + '/refs/teacher.wav'); ap.add_argument('--reftext', default='')
    a = ap.parse_args(); a.lines = os.path.abspath(a.lines); a.out = os.path.abspath(a.out); os.makedirs(a.out, exist_ok=True)
    sys.path.insert(0, T); from polite import acquire, between, guard; acquire('錄音 ' + os.path.basename(a.lines))   # 12/23：一次只跑一個，課文配音讓路
    guard(); between()   # 12/24：兒童 App 部署做畫面快檢時，載入模型和念到一半都先停，最多 12 分鐘
    os.chdir(T + '/BreezyVoice')
    import torch, torchaudio
    if a.threads: torch.set_num_threads(a.threads)
    from single_inference import CustomCosyVoice, get_bopomofo_rare, word_to_dataset_frequency, char2phn, always_augment_chars
    from cosyvoice.utils.file_utils import load_wav
    from g2pw import G2PWConverter
    REF_TEXT = '我們一起走，從這裡走到那裡。奶奶您好，我喜歡您。九顆球，十根手指，數到十！五根手指，六朵花。'
    REF_TEXT = a.reftext or REF_TEXT
    t = time.time(); cv = CustomCosyVoice('MediaTek-Research/BreezyVoice'); conv = G2PWConverter(); fe, m = cv.frontend, cv.model
    if a.threads: torch.set_num_threads(a.threads)   # 載入過程有套件把執行緒改回 1，載入完要再設一次
    m.llm.to(a.llm); m.flow.to(a.flow); m.hift.to(a.hift); load = time.time() - t
    t = time.time(); wav = load_wav(a.ref, 16000)
    ref = get_bopomofo_rare(fe.text_normalize_new(REF_TEXT, split=False), conv)
    base = fe.frontend_zero_shot('好', ref, wav); prompt = time.time() - t
    print('LOAD', round(load, 1), 'PROMPT', round(prompt, 1), 'THREADS', torch.get_num_threads(), flush=True)
    to = lambda x, d: x.to(d)
    def sync():
        if 'mps' in (a.llm, a.flow, a.hift): torch.mps.synchronize()
    items = []; pack = []
    def flush():
        if not pack: return
        q = time.time(); F = a.flow; sp = torch.concat([t for _, t, _ in pack], dim=1)
        with torch.inference_mode():
            mel = m.flow.inference(token=to(sp, F), token_len=torch.tensor([sp.size(1)], dtype=torch.int32).to(F), prompt_token=to(base['flow_prompt_speech_token'], F),
                prompt_token_len=to(base['flow_prompt_speech_token_len'], F), prompt_feat=to(base['prompt_speech_feat'], F), prompt_feat_len=to(base['prompt_speech_feat_len'], F), embedding=to(base['flow_embedding'], F))
            y = m.hift.inference(mel=to(mel, a.hift)).cpu()
        t = time.time() - q; k = 0; n = sp.size(1)
        for id_, tk, r in pack:
            e = k + tk.size(1); w = y[:, round(k / n * y.shape[1]):round(e / n * y.shape[1])]; k = e; fp = os.path.join(a.out, id_ + '.wav'); torchaudio.save(fp + '.tmp.wav', w, 22050); os.replace(fp + '.tmp.wav', fp)
            r.update(sec=round(r['t_llm'] + t * tk.size(1) / n, 2), audio=round(w.shape[1] / 22050, 2), t_flow=round(t * tk.size(1) / n, 2), pack=len(pack)); items.append(r); print('ITEM', json.dumps(r, ensure_ascii=False), flush=True)
        pack.clear()
    rows = [json.loads(l) if l.lstrip().startswith('{') else {'text': l.strip()} for l in open(a.lines, encoding='utf-8') if l.strip()]
    g2p_miss = 0
    for i, row in enumerate(rows, 1):
        if row.get('id') and os.path.exists(os.path.join(a.out, row['id'] + '.wav')): continue   # 可中斷續跑
        between()
        text = row['text']; ph = phones(text, row.get('zhuyin')) if row.get('zhuyin') else None
        torch.manual_seed(row.get('seed', a.seed)); s = time.time(); st = {'text': 0, 'llm': 0, 'flow': 0, 'hift': 0}
        nt = fe.text_normalize_new(text, split=False)
        if row.get('fed'): ph = None
        if ph and nt != text:   # 正規化會改標點（引號等）：國字沒變就照順序把讀音配回去
            hz = lambda q: [c for c in q if '\u4e00' <= c <= '\u9fff']
            it = iter([z for z in ph if z]); ph = [next(it) if '\u4e00' <= c <= '\u9fff' else None for c in nt] if hz(nt) == hz(text) else None
        if ph and a.annot == 'all': x = ''.join(c + (f'[:{z}]' if z else '') for c, z in zip(nt, ph))   # 每個字都指定讀音
        elif ph and row.get('annot') == 'poly':     # 12/22 Dot #809：辨識只寫字、認不出破音字念錯 → 罕見字照舊標，多音字只要不是最常見的那個音，一律照清單的音指定
            x = ''.join(c + (f'[:{z}]' if z and (word_to_dataset_frequency[c] < 500 or (len(char2phn[c]) >= 2 and (z != char2phn[c][0] or c in always_augment_chars))) else '') for c, z in zip(nt, ph))
        elif ph: x = get_bopomofo_rare(nt, lambda _t: [ph])
        elif row.get('fed'): x = row['fed']   # 只標容易念錯的字（12/22：整句都標會在句尾多出聲音）
        else: x = get_bopomofo_rare(nt, conv); g2p_miss += 1
        st['text'] += time.time() - s; toks = []
        with torch.inference_mode():
            for seg in [p for p in re.split(r'(?<=[？！。.?!])\s*', x) if p]:
                tok, tl = fe._extract_text_token(seg); q = time.time(); L = a.llm
                toks.append(m.llm.inference(text=to(tok, L), text_len=to(tl, L), prompt_text=to(base['prompt_text'], L), prompt_text_len=to(base['prompt_text_len'], L),
                    prompt_speech_token=to(base['llm_prompt_speech_token'], L), prompt_speech_token_len=to(base['llm_prompt_speech_token_len'], L),
                    embedding=to(base['llm_embedding'], L), beam_size=1, sampling=25, max_token_text_ratio=30, min_token_text_ratio=3)); st['llm'] += time.time() - q
        pack.append((row.get('id') or f'{i:02d}', torch.concat(toks, dim=1), {'n': i, 'text': text, 'fed': x, 't_llm': round(st['llm'], 2)}))
        if len(pack) >= a.group or sum(t.size(1) for _, t, _ in pack) >= a.tokens: flush()
    flush()
    json.dump({'args': vars(a), 'load': round(load, 1), 'prompt': round(prompt, 1), 'items': items}, open(os.path.join(a.out, f'timing-{os.getpid()}.json'), 'w'), ensure_ascii=False, indent=1)
    n = len(items) or 1; print('SUM', n, '句 平均', round(sum(r['sec'] for r in items) / n, 2), '秒 最短', min([r['sec'] for r in items] or [0]), '最長', max([r['sec'] for r in items] or [0]), '沒用到清單注音', g2p_miss)
if __name__ == '__main__': main()
