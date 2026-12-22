#!/usr/bin/env python3
"""切格圖的邊緣白線：檢查與裁掉。需要 Pillow、numpy。

  python3 tools/art_edges.py public/art/word            檢查這些檔或資料夾，有白線就列出來、exit 1
  python3 tools/art_edges.py public/art/word --fix      裁掉白線（和帶到隔壁格的那一條），縮放回原尺寸再存回去

起因（2026-12-23）：一次生 5×5＝25 格的大圖，格線不是剛好等分，照長寬除以 5 切會切到隔線，
圖的邊緣留一條白線、有的還帶到上一格的一小條。那時站上 10,931 張有 1,131 張這樣，沒有人發現，因為檢查只看檔案在不在。
新圖請先跑這支再開 PR；總站解碼 .webp.b64 時也會檢查，不過就擋下。
白線＝靠邊 6% 以內、整條 92% 以上接近純白、寬度不超過 2.5%，而且線的內側不是白的（白底圖不算）。
"""
import base64, glob, io, json, os, sys
import numpy as np
from PIL import Image

WHITE, FULL, NEAR, WIDE = 236, .92, .06, .025
# 白線本來就是畫的一部分
ALLOW = {'nani-g2-a-l11/1urgrq1': '八格連環圖，白線是分格'}

def load(path):
    raw = open(path, 'rb').read()
    return Image.open(io.BytesIO(base64.b64decode(raw) if path.endswith('.b64') else raw))

def edges(im):
    """回傳 {邊: (線離邊幾行, 線寬)}；透明圖（圖示）不看。"""
    if 'A' in im.getbands():
        return {}
    a = np.asarray(im.convert('RGB')).min(axis=2).astype(int)
    out = {}
    for name, m in (('上', a), ('下', a[::-1]), ('左', a.T), ('右', a.T[::-1])):
        n, w = m.shape
        s = m[:, int(w * .08):int(w * .92)]
        full = (s >= WHITE).mean(axis=1) > FULL
        for q in range(max(4, int(n * NEAR))):
            if full[q]:
                e = q
                while e < n and full[e]:
                    e += 1
                if e - q <= max(3, n * WIDE) and s[min(e + 3, n - 1)].mean() < 232:
                    out[name] = (q, e - q)
                break
    return out

def trim(im):
    """裁到白線裡面，維持原比例，縮放回原尺寸。一次可能還剩一條（兩條線），最多做三次。"""
    im, size = im.convert('RGB'), im.size
    for _ in range(3):
        found = edges(im)
        if not found:
            break
        w, h = im.size
        cut = lambda k: sum(found[k]) + 2 if k in found else 0
        l, t, r, b = cut('左'), cut('上'), w - cut('右'), h - cut('下')
        if len(found) >= 3:                      # 四邊都有框的圖，圓角也會留白，多收一點
            d = round(min(w, h) * .018)
            l, t, r, b = l + d, t + d, r - d, b - d
        k = min((r - l) / size[0], (b - t) / size[1])
        cw, ch = round(size[0] * k), round(size[1] * k)
        # 沒有白線的那一邊當基準，少裁一點
        x = r - cw if '左' in found and '右' not in found else l if '右' in found and '左' not in found else l + (r - l - cw) // 2
        y = b - ch if '上' in found and '下' not in found else t if '下' in found and '上' not in found else t + (b - t - ch) // 2
        im = im.crop((x, y, x + cw, y + ch))
    return im.resize(size, Image.LANCZOS)

def save(im, path, limit):
    for q in range(90, 58, -4):
        buf = io.BytesIO()
        im.save(buf, 'WEBP', quality=q, method=6)
        if buf.tell() <= limit:
            break
    data = buf.getvalue()
    open(path, 'wb').write(base64.b64encode(data) if path.endswith('.b64') else data)
    return len(data)

def files(args):
    for a in args:
        if os.path.isdir(a):
            yield from sorted(f for e in ('*.webp', '*.webp.b64') for f in glob.glob(os.path.join(a, '**', e), recursive=True))
        else:
            yield a

def run(path, fix=False, limit=61440):
    if any(k in path for k in ALLOW):
        return path, {}
    im = load(path)
    found = edges(im)
    if found and fix:
        size = os.path.getsize(path) * (3 / 4 if path.endswith('.b64') else 1)
        save(trim(im), path, min(limit, max(size * 1.15, 24000)))
        found = edges(load(path))
    return path, found

def listed(path):
    """總站解碼時用：清單檔一行一個檔，全部檢查並裁掉，印一行 JSON；壞檔不擋，留給解碼那邊判斷。"""
    fixed, left, err = [], [], []
    for f in [x.strip() for x in open(path, encoding='utf-8') if x.strip()]:
        try:
            before = os.path.getsize(f), open(f, 'rb').read()
            _, found = run(f, True)
            if open(f, 'rb').read() != before[1]:
                fixed.append(f)
            if found:
                left.append(f)
        except Exception as e:                       # noqa: BLE001
            err.append(f'{f}: {e}')
    print(json.dumps({'fixed': len(fixed), 'left': left[:20], 'errors': len(err)}, ensure_ascii=False))

if __name__ == '__main__':
    if '--list' in sys.argv:
        listed(sys.argv[sys.argv.index('--list') + 1])
        sys.exit(0)
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        print(__doc__)
        sys.exit(2)
    n, bad = 0, []
    for f in files(args):
        n += 1
        _, found = run(f, '--fix' in sys.argv)
        if found:
            bad.append((f, found))
    for f, found in bad[:60]:
        print(f"  {f}：" + '、'.join(f'{k}緣第 {q} 行起、寬 {w}' for k, (q, w) in found.items()))
    print(f"{'FAIL' if bad else 'PASS'} 圖片邊緣白線：{n} 張，有白線 {len(bad)} 張")
    sys.exit(1 if bad else 0)
