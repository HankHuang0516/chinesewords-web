#!/usr/bin/env python3
"""照逐筆清單改注音，清單以外一個字都不動（看板 #829）。

  python3 tools/apply_ruby_list.py docs/ruby/board829-regression.csv           套用
  python3 tools/apply_ruby_list.py docs/ruby/board829-regression.csv --check   只檢查清單每一筆是不是已經是「應該是」

每一筆都要「檔案、位置、整句、那個字」全部對得上才改；現在的音不是清單寫的「現在」也不是「應該是」就停，整批不寫入。
"""
import csv, json, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
STYLES = ({'indent': 1}, {'indent': 2}, {'separators': (',', ':')}, {})

def node(o, path):
    for k in path.split('.') if path else []:
        o = o[int(k)] if isinstance(o, list) else o[k]
    return o['ruby']

def run(csv_path, check=False, root=ROOT):
    docs, errs, todo = {}, [], 0
    for r in csv.DictReader(open(csv_path, encoding='utf-8')):
        f, i = os.path.join(root, 'public/content', r['檔案'] + '.json'), int(r['第幾個字(0起)'])
        if f not in docs:
            raw = open(f, encoding='utf-8').read()
            docs[f] = [raw, json.loads(raw), False]
        try:
            ruby = node(docs[f][1], r['位置'])
        except (KeyError, IndexError, TypeError):
            ruby = None
        where = f"{r['檔案']} {r['位置']} 第{i}字「{r['字']}」"
        if ruby is None or ''.join(x['c'] for x in ruby) != r['整句'] or ruby[i]['c'] != r['字']:
            errs.append(where + ' 句子對不上')
            continue
        z = ruby[i]['z']
        if z == r['應該是']:
            continue
        if check:
            errs.append(f"{where} 現在 {z}，應該是 {r['應該是']}")
        elif (z or '') != r['現在正式站']:
            errs.append(f"{where} 現在是 {z}，清單寫 {r['現在正式站']}")
        else:
            ruby[i]['z'] = r['應該是']
            docs[f][2] = True
            todo += 1
    out = []
    for f, (raw, d, changed) in docs.items():
        if not changed:
            continue
        # 照原檔的排版寫回，差異只會有改到的音
        style = next((s for s in STYLES if json.dumps(json.loads(raw), ensure_ascii=False, **s) == raw.rstrip('\n')), None)
        if style is None:
            errs.append(f'{f} 的排版認不出來')
        else:
            out.append((f, json.dumps(d, ensure_ascii=False, **style) + raw[len(raw.rstrip('\n')):]))
    if errs:
        print('\n'.join(errs[:20]))
        print(f'不對的 {len(errs)} 筆' + ('' if check else '，整批沒有寫入'))
        return 1
    for f, text in out:
        with open(f, 'w', encoding='utf-8') as fo:
            fo.write(text)
    print('清單全部是對的' if check else f'改了 {todo} 筆')
    return 0

if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    if not args:
        print(__doc__)
        sys.exit(2)
    sys.exit(run(args[0], '--check' in sys.argv))
