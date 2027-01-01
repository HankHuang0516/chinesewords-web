"""看板卡 1571：共用定稿資料「原檔＋每冊一檔」讀時合併（Python 版，規則同 scripts/shared-data.mjs）。

新冊資料放 <原檔名去 .json>.d/<冊名>.json；原檔保留舊內容、以後不再加東西。
同一個字/詞在兩檔寫不同的值就報錯，列出是哪兩檔。
"""
import json
import os

SHARED_DATA_FILES = [
    'data/stroke-fixes.json', 'data/stroke-order.json', 'data/word-known.json',
    'data/zhuyin-dict.json', 'data/ruby-word-overrides.json', 'data/ruby-dict-allow.json',
    'data/expansion/books.json', 'docs/source-registry.json', 'docs/art/manifest.json',
]
_CHAR_SET_KEYS = {'checked', 'copy_same_count', 'written_one_less'}


def _key_of(item):
    if not isinstance(item, dict):
        return None
    if 'id' in item:
        return f"id:{item['id']}"
    if 'bookId' in item:
        return f"bookId:{item['bookId']}"
    if 'kind' in item and 'book' in item:
        return f"kind+book:{item['kind']}/{item['book']}"
    if 'ref' in item:
        return f"ref:{item['ref']}"
    return None


def _merge(a, b, path, file_a, file_b):
    if a == b:
        return a
    key = path.rsplit('.', 1)[-1]
    if isinstance(a, str) and isinstance(b, str) and key in _CHAR_SET_KEYS:
        return ''.join(dict.fromkeys(a + b))
    if path == 'counts' and isinstance(a, dict) and isinstance(b, dict) and all(isinstance(v, str) for v in list(a.values()) + list(b.values())):
        seen = {}
        for file, counts in ((file_a, a), (file_b, b)):
            for n, chars in counts.items():
                for ch in chars:
                    if ch in seen and seen[ch][0] != n:
                        raise ValueError(
                            f"共用資料衝突：字「{ch}」筆畫數 {seen[ch][0]}（{seen[ch][1]}）vs {n}（{file}）")
                    seen[ch] = (n, file)
        ordered = dict(a)
        for n, chars in b.items():
            ordered[n] = ordered.get(n, '') + ''.join(ch for ch in chars if ch not in ordered.get(n, ''))
        return ordered
    if isinstance(a, dict) and isinstance(b, dict):
        out = dict(a)
        for k, v in b.items():
            out[k] = _merge(out[k], v, f"{path}.{k}" if path else k, file_a, file_b) if k in out else v
        return out
    if isinstance(a, list) and isinstance(b, list):
        out = list(a)
        index = {_key_of(item): i for i, item in enumerate(out) if _key_of(item)}
        for item in b:
            k = _key_of(item)
            if k and k in index:
                out[index[k]] = _merge(out[index[k]], item, path, file_a, file_b)
            elif item not in out:
                out.append(item)
        return out
    raise ValueError(
        f"共用資料衝突：{path or '(root)'} 在 {file_a} 與 {file_b} 寫了不同的值（{a!r} vs {b!r}）")


def merge_shared_data(base, extra, file_a, file_b):
    merged = _merge(base, extra, '', file_a, file_b)
    if isinstance(merged, dict) and isinstance(merged.get('entries'), list) and 'total' in merged:
        merged['total'] = len(merged['entries'])
        if isinstance(merged.get('counts'), dict):
            counts = {}
            for e in merged['entries']:
                if e.get('kind'):
                    counts[e['kind']] = counts.get(e['kind'], 0) + 1
            merged['counts'] = counts
    return merged


def _check_conflicts(files):
    seen = {}

    def walk(value, path, file):
        key = path.rsplit('.', 1)[-1]
        if path == 'counts' and isinstance(value, dict) and all(isinstance(v, str) for v in value.values()):
            for n, chars in value.items():
                for ch in chars:
                    at = f'counts.{ch}'
                    if at in seen and seen[at][0] != n:
                        raise ValueError(
                            f"共用資料衝突：字「{ch}」筆畫數 {seen[at][0]}（{seen[at][1]}）vs {n}（{file}）")
                    seen[at] = (n, file)
            return
        if isinstance(value, dict):
            for k, v in value.items():
                walk(v, f'{path}.{k}' if path else k, file)
            return
        if isinstance(value, list):
            for item in value:
                k = _key_of(item)
                if k:
                    walk(item, f'{path}[{k}]', file)
            return
        if isinstance(value, str) and key in _CHAR_SET_KEYS:
            return
        if path == 'total' or path.startswith('counts.'):
            return
        if path in seen and seen[path][0] != value:
            raise ValueError(
                f"共用資料衝突：{path} 在 {seen[path][1]} 與 {file} 寫了不同的值（{seen[path][0]!r} vs {value!r}）")
        seen[path] = (value, file)

    for file, data in files:
        walk(data, '', file)


def load_shared_json(rel, root='.'):
    with open(os.path.join(root, rel), encoding='utf-8') as f:
        files = [(rel, json.load(f))]
    stem = os.path.basename(rel)[:-len('.json')]
    dir_path = os.path.join(root, os.path.dirname(rel), stem + '.d')
    if os.path.isdir(dir_path):
        for name in sorted(os.listdir(dir_path)):
            if not name.endswith('.json'):
                continue
            with open(os.path.join(dir_path, name), encoding='utf-8') as f:
                files.append((f"{os.path.dirname(rel)}/{stem}.d/{name}", json.load(f)))
    _check_conflicts(files)
    merged = files[0][1]
    for file, extra in files[1:]:
        merged = merge_shared_data(merged, extra, rel, file)
    return merged


def load_json_shared(rel, root='.'):
    """共用檔走合併讀取，其餘照舊（給既有 load(rel) 幫手用）。"""
    if rel in SHARED_DATA_FILES:
        return load_shared_json(rel, root)
    with open(os.path.join(root, rel), encoding='utf-8') as f:
        return json.load(f)
