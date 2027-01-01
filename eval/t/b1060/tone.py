def tone(z):
    return '0' if z[0] == '˙' else {'ˊ': '2', 'ˇ': '3', 'ˋ': '4'}.get(z[-1], '1')

def bad(z, t):
    if not t:
        return '太短量不到音高'
    h, m, e = t
    k = tone(z)
    a = (h + m + e) / 3
    ok = {'1': abs(e - h) <= 3.2 and a >= 0, '2': e - min(h, m) >= 1.5, '3': min(m, e) <= -2.5 and h <= 3, '4': h - e >= 2.5 and h >= 0, '0': a <= 3.5 and e <= 3}[k]
    return '' if ok else f"聲調不像{ {'0': '輕', '1': '一', '2': '二', '3': '三', '4': '四'}[k]}聲 {t}"
