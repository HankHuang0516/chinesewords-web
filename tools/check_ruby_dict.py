#!/usr/bin/env python3
"""全站注音對字典：字典有的詞，課文裡每一次出現都要標字典的音。

  python3 tools/check_ruby_dict.py            檢查，有不同就列出來、exit 1
  python3 tools/check_ruby_dict.py --root D   檢查別的資料夾

起因（看板 #835）：#829 的判定表寫「要改」的 114 種裡，有 61 種、541 處沒有改到（彈琴 ㄉㄢˋ、長頸鹿 ㄓㄤˇ、
滑倒 ㄉㄠˋ、教室 ㄐㄧㄠ），fix_ruby.py --check 照樣 PASS：它只看自己那份詞表和文法規則。這支不看判定表、不看詞表，
直接拿成品跟 data/zhuyin-dict.json 比。
- 切詞用最長匹配，長詞優先；切錯（打了｜結、導遊｜說）就把整段加進字典，不要放行。
- data/ruby-dict-allow.json：字典以外也可以的讀音，每一條要寫理由。

2026-12-23 起以教育部《國語辭典簡編本》為準（Hank：「可以 改簡邊才是對的」；國教院說中小學教學查簡編本）：
- data/ruby-concised.json 列課文用到、簡編本有收的詞，讀音照首列；跟舊字典不同時以它為準。
- 一、不照首列標本調（一起 ㄧ ㄑㄧˇ、不是 ㄅㄨˋ ㄕˋ），全站同一種寫法。
- 沒有比到的詞會印出數量，不能把「沒有比」說成「沒有錯」；--uncovered 列出來。
"""
import collections, glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shared_data import load_shared_json

HERE = os.path.dirname(os.path.abspath(__file__))
MAXW = 8
BASE_TONE = {'一': 'ㄧ', '不': 'ㄅㄨˋ'}

def load(root):
    d = load_shared_json('data/zhuyin-dict.json', root)
    words = dict(d['WD'])
    words.update(load_shared_json('data/ruby-word-overrides.json', root))
    allow = load_shared_json('data/ruby-dict-allow.json', root)['allow']
    out = {}
    for w, z in words.items():
        parts = z.split('.')
        if 2 <= len(w) <= MAXW and len(parts) == len(w):
            out[w] = [parts] + [a.split('.') for a in allow.get(w, {}).get('ok', [])]
    concised = json.load(open(os.path.join(root, 'data/ruby-concised.json'), encoding='utf-8'))
    for w, z in list(concised['words'].items()) + list(concised['切詞用'].items()):
        readings = [x.split('.') for x in (z if isinstance(z, list) else [z])]
        if 2 <= len(w) <= MAXW and all(len(r) == len(w) for r in readings):
            out[w] = readings + [a.split('.') for a in allow.get(w, {}).get('ok', [])]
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
    uncovered = collections.Counter()
    for f in sorted(glob.glob(os.path.join(root, 'public/content/*.json'))):
        lesson = json.load(open(f, encoding='utf-8'))
        for c in (lesson.get('chars') or []) if isinstance(lesson, dict) else []:
            for w in c.get('words') or []:
                if len(w['w']) > 1 and w['w'] not in words:
                    uncovered[w['w']] += 1
        for row in ruby_rows(lesson):
            text = ''.join(x['c'] for x in row)
            for a, b in segment(text, words):
                if b - a < 2:
                    continue
                seen += 1
                w = text[a:b]
                now = [x['z'] for x in row[a:b]]
                # 一、不在下面逐字比（一律本調），這裡不重複列
                same = lambda want: all(c in '一不' or n == z for c, n, z in zip(w, now, want))
                if not any(same(want) for want in words[w]):
                    bad.append((os.path.basename(f), w, ' '.join(str(z) for z in now), ' '.join(words[w][0]), text[max(0, a - 6):b + 6].replace('\n', '')))
            for x in row:
                if '一' <= x['c'] <= '鿿' and not x.get('z'):
                    bad.append((os.path.basename(f), x['c'], '（沒有標）', '每個國字都要標音', text[:20]))
                if x['c'] in BASE_TONE and x.get('z') and x['z'] != BASE_TONE[x['c']]:
                    bad.append((os.path.basename(f), x['c'], x['z'], f"{BASE_TONE[x['c']]}（標本調）", text[:20]))
                if x.get('z') and '˙' in x['z'][1:]:
                    bad.append((os.path.basename(f), x['c'], x['z'], '輕聲符號要在最前面', text[:20]))
    return bad, seen, uncovered

if __name__ == '__main__':
    root = sys.argv[sys.argv.index('--root') + 1] if '--root' in sys.argv else os.path.join(HERE, '..')
    bad, seen, uncovered = check(root)
    if '--uncovered' in sys.argv:
        print('\n'.join(f'{n} {w}' for w, n in uncovered.most_common()))
    if bad:
        print(f'FAIL 注音對字典：{len(bad)} 處不同')
        for (w, now, want), n in collections.Counter((b[1], b[2], b[3]) for b in bad).most_common(60):
            ex = next(b for b in bad if b[1:4] == (w, now, want))
            print(f'  {n} {w} 現在 {now}，字典 {want}｜{ex[0]} {ex[4]}')
        sys.exit(1)
    print(f'PASS 注音對字典：比了 {seen} 個詞，0 處不同；拼詞有 {len(uncovered)} 個詞字典沒有收、沒有比到（--uncovered 列出）')
