#!/usr/bin/env python3
"""切格圖的邊緣白線：檢查與裁掉。需要 Pillow、numpy。

  python3 tools/art_edges.py public/art/word            檢查這些檔或資料夾，有白線就列出來、exit 1
  python3 tools/art_edges.py public/art/word --frames   找自帶白框的圖（切格後剩半圈），3 張以上 exit 1，要重畫
  python3 tools/art_edges.py public/art/word --fix      裁掉白線（和帶到隔壁格的那一條），縮放回原尺寸再存回去
  python3 tools/art_edges.py public/art --strips        找邊緣帶到「一條別張圖」的（沒有白線的那種），有就 exit 1
  python3 tools/art_edges.py <檔…> --strips --fix       裁掉那一條；只給已經看過、確定是殘邊的檔，一邊超過 4% 的不裁、列出來
  python3 tools/art_edges.py --selftest                 用樣本確認：白線檢查抓不到的殘邊，--strips 抓得到

起因（2026-12-23）：一次生 5×5＝25 格的大圖，格線不是剛好等分，照長寬除以 5 切會切到隔線，
圖的邊緣留一條白線、有的還帶到上一格的一小條。那時站上 10,931 張有 1,131 張這樣，沒有人發現，因為檢查只看檔案在不在。
新圖請先跑這支再開 PR；總站解碼 .webp.b64 時也會檢查，不過就擋下。
白線＝靠邊 6% 以內、整條 92% 以上接近純白、寬度不超過 5%，而且線的內側不是白的（白底圖不算）。
  （12/23 下午：原本只認 2.5% 以內，#878 和翰林五下第 5 課共 11 張的白條寬 13～14 行，沒抓到；放寬後 14,948 張只多抓到這些，沒有誤抓）
白框＝圖自己畫了一圈白色外框，切格後剩半圈、歪一邊（看板 #856 一冊 87 張有 40 張左右這樣，結案了才發現）。
  直線檢查抓不到圓角和偏移；裁掉會傷到主體，要請寫的人重畫「滿版、不要外框」。雪景、白桌面偶爾會被誤認，所以只列兩邊以上的，給人看。
一條別張圖＝切格切歪、格子之間又沒有白線，邊緣是隔壁那張圖的一條（12/26：南一三年級 1,450 張有 1,265 張，白線檢查一張都沒抓到）。
  認法：靠邊 4.5% 以內有一條橫貫整邊、又直又利的接縫。門框、櫃子、黑板邊、連環圖分格也長這樣，程式分不出來，
  所以 --strips 只列出來給人看、不會自己裁（--list、--fix 也不裁）。看過是畫面內容的，把「檔名: sha1 前 12 碼」加進
  tools/art-strips-seen.json（--strips --seen 會印出要加的內容）；圖一換，那一筆就失效，要重看。
"""
import base64, glob, hashlib, io, json, os, sys
import numpy as np
from PIL import Image

WHITE, FULL, NEAR, WIDE = 236, .92, .06, .05
# 白線本來就是畫的一部分
ALLOW = {'nani-g2-a-l11/0y03i94': '八格連環圖，白線是分格'}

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

def _band(a, n):
    """靠上邊 22% 以內，有沒有一條淺色、內側馬上變成別的顏色的帶子，沿著那一邊走一半以上。"""
    lo, hi = a.min(axis=2), a.max(axis=2)
    pale = (lo > 214) & (hi - lo < 34)
    at = np.full(n, -1)
    for x in range(n):
        ys = np.flatnonzero(pale[:int(n * .22), x])
        if len(ys):
            y = e = ys[0]
            while e < n and pale[e, x]:
                e += 1
            if 3 <= e - y <= int(n * .15):
                at[x] = y
    p = at[at >= 0]
    return len(p) >= n * .5 and (np.abs(p - np.median(p)) <= 6).sum() >= n * .5

def _seams(m, near=.045):
    """靠上邊的接縫：[(第幾行, 橫貫比例, 銳利比例, 裁到第幾行)]，由外到內。
    橫貫＝那一行上下顏色跳動的比例；銳利＝沿著邊走，跳得最大的位置剛好都在這一行的比例（草地、樹葉到處都在跳，不會剛好對齊）。"""
    n = m.shape[0]
    lim = max(6, int(n * near))
    s = m[:lim + 40].astype(np.int16)
    g = np.abs(s[2:] - s[:-2]).max(axis=2)
    f = (g > 14).mean(axis=1)
    base, out = float(np.median(f[:lim + 12])), []
    white = (s.min(axis=2) >= 225).mean(axis=1)
    for i in range(lim):
        if f[i] < .5 or f[i] < f[max(0, i - 3):i + 4].max() or (out and i - out[-1][0] < 4):
            continue
        a = max(0, i - 7)
        sharp = float(((np.abs(g[a:i + 8].argmax(axis=0) + a - i) <= 1) & (g[i] > 14)).mean())
        e = i + 1
        while e < i + 6 and f[e] > max(.35, base + .15):
            e += 1
        e += 1
        while e < lim + 30 and white[e] > .5:            # 殘邊和圖中間還夾一條白的，一起裁
            e += 1
        out.append((i, float(f[i]), sharp, e + 1))
    return out

def strips(im, loose=False):
    """邊緣帶到別張圖的一條：{邊: 要裁幾行}。loose 只給已經確定有殘邊的圖用。"""
    if 'A' in im.getbands() or min(im.size) < 128:
        return {}
    a = np.asarray(im.convert('RGB'))
    t, out = a.transpose(1, 0, 2), {}
    for name, m in (('上', a), ('下', a[::-1]), ('左', t), ('右', t[::-1])):
        for q, full, sharp, cut in _seams(m):
            if (full >= .5 and sharp >= .5) if loose else (q >= 2 and full >= .65 and sharp >= .7):
                out[name] = cut
                break
    return out

def cut_strips(im, found):
    """裁掉殘邊，維持原比例（沒有殘邊的那幾邊平均分擔），縮放回原尺寸。"""
    im, (W, H) = im.convert('RGB'), im.size
    l, t = found.get('左', 0), found.get('上', 0)
    r, b = W - found.get('右', 0), H - found.get('下', 0)
    k = min((r - l) / W, (b - t) / H)
    cw, ch = round(W * k), round(H * k)
    x = r - cw if '左' in found and '右' not in found else l if '右' in found and '左' not in found else l + (r - l - cw) // 2
    y = b - ch if '上' in found and '下' not in found else t if '下' in found and '上' not in found else t + (b - t - ch) // 2
    return im.crop((x, y, x + cw, y + ch)).resize((W, H), Image.LANCZOS)

SEEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'art-strips-seen.json')

def sha(path):
    raw = open(path, 'rb').read()                    # .b64 用解開後的內容算，解碼成圖檔後那一筆才還有效
    return hashlib.sha1(base64.b64decode(raw) if path.endswith('.b64') else raw).hexdigest()[:12]

def key(path):
    p = path.replace(os.sep, '/')
    return (p.split('public/art/', 1)[1] if 'public/art/' in p else p).replace('.webp.b64', '').replace('.webp', '')

def strip_check(paths, fix=False):
    """回傳 (看了幾張, 還有殘邊的 [(檔, {邊: 行})], 超過 4% 沒裁的)。看過的（檔名＋內容都一樣）不列。"""
    seen = json.load(open(SEEN, encoding='utf-8')) if os.path.exists(SEEN) else {}
    n, bad, big = 0, [], []
    for f in paths:
        n += 1
        im = load(f)
        found = strips(im, loose=fix)
        if not found or (not fix and seen.get(key(f)) == sha(f)):
            continue
        if fix:
            W, H = im.size
            if any(c > (H if k in '上下' else W) * .04 for k, c in found.items()):
                big.append((f, found))
                continue
            save(cut_strips(im, found), f, os.path.getsize(f) * (3 / 4 if f.endswith('.b64') else 1) * 1.05)
            found = strips(load(f))
        if found:
            bad.append((f, found))
    return n, bad, big

def selftest():
    """樣本在 tests/fixtures/art-strips/：strip-* 有殘邊、clean-* 是同一張裁好的。"""
    d = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tests', 'fixtures', 'art-strips')
    fs, wrong = sorted(glob.glob(os.path.join(d, '*.webp'))), []
    for f in fs:
        im, want = load(f), os.path.basename(f).startswith('strip-')
        if edges(im):
            wrong.append(f'{os.path.basename(f)}：白線檢查就抓到了，不能當樣本')
        if bool(strips(im)) != want:
            wrong.append(f"{os.path.basename(f)}：應該{'抓到' if want else '沒事'}，結果相反")
        if want and strips(cut_strips(im, strips(im, loose=True))):
            wrong.append(f'{os.path.basename(f)}：裁完還有殘邊')
    print('\n'.join('  ' + w for w in wrong) + ('\n' if wrong else '') + f"{'FAIL' if wrong or len(fs) < 4 else 'PASS'} 殘邊檢查自測：{len(fs)} 個樣本")
    return 1 if wrong or len(fs) < 4 else 0

def framed(im, n=128):
    """自帶白框的邊（上下左右）；兩邊以上才算數，一邊多半是雪地、白桌面。"""
    if 'A' in im.getbands():
        return []
    a = np.asarray(im.convert('RGB').resize((n, n), Image.LANCZOS)).astype(int)
    t = a.transpose(1, 0, 2)
    return [k for k, m in (('上', a), ('下', a[::-1]), ('左', t), ('右', t[::-1])) if _band(m, n)]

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
    fixed, left, err, frames = [], [], [], []
    for f in [x.strip() for x in open(path, encoding='utf-8') if x.strip()]:
        try:
            before = os.path.getsize(f), open(f, 'rb').read()
            _, found = run(f, True)
            if open(f, 'rb').read() != before[1]:
                fixed.append(f)
            if found:
                left.append(f)
            if len(framed(load(f))) >= 2:
                frames.append(f)
        except Exception as e:                       # noqa: BLE001
            err.append(f'{f}: {e}')
    print(json.dumps({'fixed': len(fixed), 'left': left[:20], 'errors': len(err), 'frames': len(frames), 'frameList': frames[:20]}, ensure_ascii=False))

if __name__ == '__main__':
    if '--list' in sys.argv:
        listed(sys.argv[sys.argv.index('--list') + 1])
        sys.exit(0)
    if '--selftest' in sys.argv:
        sys.exit(selftest())
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        print(__doc__)
        sys.exit(2)
    if '--frames' in sys.argv:
        hit = [(f, s) for f in files(args) for s in [framed(load(f))] if len(s) >= 2]
        for f, s in hit[:60]:
            print(f"  {f}：{'、'.join(s)}")
        print(f"{'FAIL' if len(hit) >= 3 else 'PASS'} 自帶白框：{len(hit)} 張（兩邊以上；3 張以上才算 FAIL，雪景、白桌面偶爾會誤認，請看圖）")
        sys.exit(1 if len(hit) >= 3 else 0)
    if '--strips' in sys.argv:
        n, hit, big = strip_check(files(args), '--fix' in sys.argv)
        if '--seen' in sys.argv:
            print(json.dumps({key(f): sha(f) for f, _ in hit}, ensure_ascii=False, indent=0))
            sys.exit(0)
        for tag, group in (('', hit), ('超過 4%，沒有裁，', big)):
            for f, found in group[:60]:
                print(f"  {f}：{tag}" + '、'.join(f'{k}緣 {c} 行' for k, c in found.items()))
        print(f"{'FAIL' if hit or big else 'PASS'} 邊緣帶到一條別張圖：{n} 張，要看的 {len(hit) + len(big)} 張"
              + ('（打開看：是殘邊就加 --fix 裁掉；是門框、櫃子這種畫面內容，用 --seen 記進 tools/art-strips-seen.json）' if hit else ''))
        sys.exit(1 if hit or big else 0)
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
