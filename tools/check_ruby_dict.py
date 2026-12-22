#!/usr/bin/env python3
"""全站注音對字典：字典有的詞，課文裡每一次出現都要標字典的音。

  python3 tools/check_ruby_dict.py            檢查，有不同就列出來、exit 1
  python3 tools/check_ruby_dict.py --root D   檢查別的資料夾

起因（看板 #835）：#829 的判定表寫「要改」的 114 種裡，有 61 種、541 處沒有改到（彈琴 ㄉㄢˋ、長頸鹿 ㄓㄤˇ、
滑倒 ㄉㄠˋ、教室 ㄐㄧㄠ），fix_ruby.py --check 照樣 PASS：它只看自己那份詞表和文法規則。這支不看判定表、不看詞表，
直接拿成品跟 data/zhuyin-dict.json 比。
- 切詞用最長匹配，長詞優先；切錯（打了｜結、導遊｜說）就把整段加進字典，不要放行。
- data/ruby-dict-allow.json：字典以外也可以的讀音，每一條要寫理由。
"""
import collections, glob, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MAXW = 8

def load(root):
    d = json.load(open(os.path.join(root, 'data/zhuyin-dict.json'), encoding='utf-8'))
    words = dict(d['WD'])
    words.update(json.load(open(os.path.join(root, 'data/ruby-word-overrides.json'), encoding='utf-8')))
    allow = json.load(open(os.path.join(root, 'data/ruby-dict-allow.json'), encoding='utf-8'))['allow']
    out = {}
    for w, z in words.items():
        parts = z.split('.')
        if 2 <= len(w) <= MAXW and len(parts) == len(w):
            out[w] = [parts] + [a.split('.') for a in allow.get(w, {}).get('ok', [])]
    return out

def segment(text, words):
    n = len(text)
    best = [(0, 0)] + [(-1, 0)] * n
    for i in range(n):
        for k in range(1, min(MAXW, n - i) + 1):
            if k == 1 or text[i:i + k] in words:
                s = best[i][0] + (1 if k == 1 else k * k * 10)
                if s > best[i + k][0]:
                    best[i + k] = (s, i)
    out, end = [], n
    while end > 0:
        out.append((best[end][1], end))
        end = best[end][1]
    return out[::-1]

def ruby_rows(node):
    if isinstance(node, dict):
        for k, v in node.items():
            if k == 'ruby' and isinstance(v, list) and v and isinstance(v[0], dict):
                yield v
            else:
                yield from ruby_rows(v)
    elif isinstance(node, list):
        for v in node:
            yield from ruby_rows(v)

def check(root):
    words, bad, seen = load(root), [], 0
    for f in sorted(glob.glob(os.path.join(root, 'public/content/*.json'))):
        for row in ruby_rows(json.load(open(f, encoding='utf-8'))):
            text = ''.join(x['c'] for x in row)
            for a, b in segment(text, words):
                if b - a < 2:
                    continue
                seen += 1
                w = text[a:b]
                now = [x['z'] for x in row[a:b]]
                # 一、不 的變調寫法兩種都有（ㄧ／ㄧˊ／ㄧˋ、ㄅㄨˋ／ㄅㄨˊ），不比
                same = lambda want: all(c in '一不' or n == z for c, n, z in zip(w, now, want))
                if not any(same(want) for want in words[w]):
                    bad.append((os.path.basename(f), w, ' '.join(str(z) for z in now), ' '.join(words[w][0]), text[max(0, a - 6):b + 6].replace('\n', '')))
            for x in row:
                if '一' <= x['c'] <= '鿿' and not x.get('z'):
                    bad.append((os.path.basename(f), x['c'], '（沒有標）', '每個國字都要標音', text[:20]))
                if x.get('z') and '˙' in x['z'][1:]:
                    bad.append((os.path.basename(f), x['c'], x['z'], '輕聲符號要在最前面', text[:20]))
    return bad, seen

if __name__ == '__main__':
    root = sys.argv[sys.argv.index('--root') + 1] if '--root' in sys.argv else os.path.join(HERE, '..')
    bad, seen = check(root)
    if bad:
        print(f'FAIL 注音對字典：{len(bad)} 處不同')
        for (w, now, want), n in collections.Counter((b[1], b[2], b[3]) for b in bad).most_common(60):
            ex = next(b for b in bad if b[1:4] == (w, now, want))
            print(f'  {n} {w} 現在 {now}，字典 {want}｜{ex[0]} {ex[4]}')
        sys.exit(1)
    print(f'PASS 注音對字典：比了 {seen} 個詞，0 處不同')
