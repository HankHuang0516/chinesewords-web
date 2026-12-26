"""筆順的先後和方向：照教育部標準（只由 tools/fix_char_pages.py 呼叫）。

課檔裡的筆順有兩種來源。g0v 的中線座標都是 4 的倍數，順序跟教育部一樣；hanzi-writer-data 是另一套寫法，
部分部件先後不同（忄 的豎和右點、艹 的第 3、4 筆、馬的第一筆、戈的點和撇、戶的撇……）。
這裡只把 hanzi-writer-data 那一份的筆畫「換位置、必要時反過來寫」，字形不變，也不多抄別的資料。

data/stroke-order.json：
- like：部件跟哪個字的第幾筆到第幾筆一樣寫（ref 那個字自己要在 checked 裡），chars 裡每個字從第 at 筆開始。
- left_to_right／right_to_left：這一筆由左寫到右（匕、反的第一筆）／由右寫到左。數字是排好之後的第幾筆。
- checked：核對過先後的字（怎麼核對的，寫在 stroke-order.json）；沒核對過的新字會被擋下來。
同一個字別課有 g0v 那一份時，直接照那一份的先後，不用列。
"""
import math

def from_g0v(medians):
    # 看比例：有幾個字之前調過一兩筆，不能要求每一點都落在格子上（別的來源最多兩成）
    p = [q for m in medians for q in m]
    return sum(x % 4 == 0 and (900 - y) % 4 == 0 for x, y in p) * 2 > len(p)

def _resample(m, k=8):
    run = [0]
    for a, b in zip(m, m[1:]): run.append(run[-1] + math.dist(a, b))
    out = []; j = 0
    for i in range(k):
        t = run[-1] * i / (k - 1)
        while j < len(m) - 2 and run[j + 1] < t: j += 1
        f = (t - run[j]) / ((run[j + 1] - run[j]) or 1)
        out.append((m[j][0] + (m[j + 1][0] - m[j][0]) * f, m[j][1] + (m[j + 1][1] - m[j][1]) * f))
    return out

def _unit(medians):
    xs = [p[0] for m in medians for p in m]; ys = [p[1] for m in medians for p in m]
    w = (max(xs) - min(xs)) or 1; h = (max(ys) - min(ys)) or 1
    return [_resample([((x - min(xs)) / w, (y - min(ys)) / h) for x, y in m]) for m in medians]

def _assign(cost):
    """每一筆配一筆，總距離最小（匈牙利法）。"""
    n = len(cost); u = [0] * (n + 1); v = [0] * (n + 1); p = [0] * (n + 1); way = [0] * (n + 1)
    for i in range(1, n + 1):
        p[0] = i; j0 = 0; low = [math.inf] * (n + 1); used = [False] * (n + 1)
        while p[j0]:
            used[j0] = True; best = math.inf; j1 = 0
            for j in range(1, n + 1):
                if used[j]: continue
                c = cost[p[j0] - 1][j - 1] - u[p[j0]] - v[j]
                if c < low[j]: low[j] = c; way[j] = j0
                if low[j] < best: best = low[j]; j1 = j
            for j in range(n + 1):
                if used[j]: u[p[j]] += best; v[j] -= best
                else: low[j] -= best
            j0 = j1
        while j0: p[j0] = p[way[j0]]; j0 = way[j0]
    return [p[j] - 1 for j in range(1, n + 1)]   # 標準的第 j 筆＝這份的第幾筆

def match(medians, ref):
    """回傳 (照標準先後排的筆號, 方向相反的筆號, 最差的一筆差多少)。"""
    a, b = _unit(medians), _unit(ref)
    gap = lambda s, t: sum(math.dist(p, q) for p, q in zip(s, t)) / len(s)
    order = _assign([[min(gap(s, t), gap(s, t[::-1]) + .05) for t in b] for s in a])
    def opposite(s, t):   # 方向真的相反才算；雨的點是「形狀不一樣」（往右下／往左下），倒過來寫也不對
        (x, y), (u, v) = [(m[-1][0] - m[0][0], m[-1][1] - m[0][1]) for m in (s, t)]
        tilted = min(abs(y) - .2 * abs(x), abs(v) - .2 * abs(u)) > 0
        return gap(s, t) > gap(s, t[::-1]) + .02 and x * u + y * v < 0 and not (tilted and y * v > 0)
    back = [i for i, t in zip(order, b) if opposite(a[i], t)]
    return order, back, max(min(gap(a[i], t), gap(a[i], t[::-1])) for i, t in zip(order, b))

def standard(ch, hw, spec, g0v, refs):
    """回傳照標準排好的 (strokes, medians)，或一句說明哪裡不行。"""
    medians = hw['medians']; n = len(medians); order = list(range(n)); back = set()
    if from_g0v(medians): return hw['strokes'], medians
    if ch in g0v:
        if len(g0v[ch]) != n: return f'{ch} 兩份筆順筆數不同'
        order, back, far = match(medians, g0v[ch])
        if far > .4: return f'{ch} 兩份筆順差太多，配不起來'
    elif ch not in spec['checked']: return f'{ch} 的筆順還沒對過教育部的先後，對完加進 data/stroke-order.json 的 checked'
    for rule in spec['like']:
        at = rule['chars'].get(ch)
        if not at: continue
        a, b = rule['strokes']; size = b - a + 1; ref = refs.get(rule['ref'])
        if not ref: return f"{rule['ref']} 沒有可以當標準的筆順"
        part, _, far = match(medians[at - 1:at - 1 + size], ref[a - 1:b])
        if far > .4: return f"{ch} 第 {at} 筆起不像「{rule['ref']}」的第 {a}～{b} 筆"
        order[at - 1:at - 1 + size] = [at - 1 + i for i in part]
    if sorted(order) != list(range(n)): return f'{ch} 的筆順排法不完整'
    out = [medians[i][::-1] if i in back else medians[i] for i in order]
    for name, sign in (('left_to_right', 1), ('right_to_left', -1)):
        for k in spec[name].get(ch, []):
            if (out[k - 1][-1][0] - out[k - 1][0][0]) * sign < 0: out[k - 1] = out[k - 1][::-1]
    return [hw['strokes'][i] for i in order], out
