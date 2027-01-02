# BreezyVoice 語音代碼的加速版（12/25 看板 #1029）：官方寫法每念一個音（一秒 50 個）都把「距離 0～一千多」的位置編碼整套重乘一次、每層的暫存也整份重抄。
#   這裡先把位置編碼乘好存起來、暫存用固定位置，抽樣順序跟官方一模一樣 → 同一個種子念出來的代碼應該逐個相同（test_fastllm.py 會比）
import math, torch, torch.nn.functional as F
class Fast:
    def __init__(s, m, L=2600):
        s.m = m; s.e = m.llm; s.L = L; a0 = s.e.encoders[0].self_attn; s.h, s.d = a0.h, a0.d_k; dm = s.h * s.d; s.xs = s.e.embed.pos_enc.xscale; s.pre = s.e.normalize_before
        r = torch.arange(L - 1, -1, -1, dtype=torch.float32).unsqueeze(1); w = torch.exp(torch.arange(0, dm, 2, dtype=torch.float32) * -(math.log(10000.0) / dm)); pe = torch.zeros(L, dm); pe[:, 0::2] = torch.sin(r * w); pe[:, 1::2] = torch.cos(r * w)
        with torch.inference_mode(): s.P = [l.self_attn.linear_pos(pe).view(L, s.h, s.d).permute(1, 2, 0).contiguous() for l in s.e.encoders]   # (頭, 維, 距離 L-1..0)
        n = len(s.e.encoders); s.K = torch.zeros(n, s.h, s.d, L); s.V = torch.zeros(n, s.h, L, s.d)
    def step(s, x, T):   # x：一個代碼的向量 (1, 維)；T：含這個在內共有幾個
        e = s.e; x = e.embed.out(x) * s.xs
        for i, l in enumerate(e.encoders):
            a = l.self_attn; y = l.norm1(x) if s.pre else x
            q = a.linear_q(y).view(s.h, 1, s.d); s.K[i, :, :, T - 1] = a.linear_k(y).view(s.h, s.d); s.V[i, :, T - 1] = a.linear_v(y).view(s.h, s.d)
            sc = (torch.bmm(q + a.pos_bias_u.unsqueeze(1), s.K[i, :, :, :T]) + torch.bmm(q + a.pos_bias_v.unsqueeze(1), s.P[i][:, :, s.L - T:])) / math.sqrt(s.d)
            y = x + a.linear_out(torch.bmm(sc.softmax(-1), s.V[i, :, :T]).reshape(1, -1))
            if not s.pre: y = l.norm1(y)
            x = y + l.feed_forward(l.norm2(y) if s.pre else y)
            if not s.pre: x = l.norm2(x)
        return e.after_norm(x) if s.pre else x
    @torch.inference_mode()
    def inference(s, text, text_len, prompt_text, prompt_text_len, prompt_speech_token, prompt_speech_token_len, embedding, beam_size=1, sampling=25, max_token_text_ratio=20, min_token_text_ratio=2):
        m = s.m; n = int(text_len); text = m.text_embedding(torch.concat([prompt_text, text], dim=1)); text, tl = m.encode(text, text_len + prompt_text_len)
        emb = m.spk_embed_affine_layer(F.normalize(embedding, dim=1)).unsqueeze(1); w = m.llm_embedding.weight; x = torch.concat([w[m.sos_eos].reshape(1, 1, -1), emb, text, w[m.task_id].reshape(1, 1, -1), m.speech_embedding(prompt_speech_token)], dim=1)
        T = x.shape[1]; lo, hi = int(n * min_token_text_ratio), int(n * max_token_text_ratio)
        if T + 400 >= s.L: raise ValueError(f'太長：{T} 超過 {s.L}')
        hi = min(hi, s.L - T - 1)   # 2027/1/2：33 個字的例句，預留的上限剛好超過就整批停；實際一句用不到 400 個代碼，改成把上限收到放得下
        y, c, _ = s.e.forward_chunk(x, offset=0, required_cache_size=-1, att_mask=torch.tril(torch.ones((1, T, T))).to(torch.bool)); k, v = c.split(s.d, -1); s.K[:, :, :, :T] = k.transpose(-1, -2); s.V[:, :, :T] = v; del c, k, v; y = y[:, -1]; out = []
        for i in range(hi):
            t = m.sampling_ids(m.llm_decoder(y).log_softmax(dim=-1).squeeze(0), sampling, beam_size, ignore_eos=i < lo).item()
            if t == m.speech_token_size: break
            out.append(t); T += 1; y = s.step(m.speech_embedding.weight[t].reshape(1, -1), T)
        return torch.tensor([out], dtype=torch.int64)
