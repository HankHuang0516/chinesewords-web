"""語音 manifest 分片讀寫（#219）：docs/voice/manifest{,-2,-3,-4}.json 四片，
每片 {meta, entries}，完整 meta 只在第一片。缺片 raise，不靜默少讀。
寫回時 entries 均分四片、緊湊 JSON（每片 <2MB 供 GitHub connector push）。"""
import json, os

SHARDS = ['docs/voice/manifest.json', 'docs/voice/manifest-2.json', 'docs/voice/manifest-3.json', 'docs/voice/manifest-4.json']

def load(root):
    entries, meta = [], None
    for i, rel in enumerate(SHARDS):
        path = os.path.join(root, rel)
        if not os.path.exists(path):
            raise SystemExit(f'語音 manifest 缺分片：{rel}（共 {len(SHARDS)} 片，缺片不靜默）')
        shard = json.load(open(path, encoding='utf-8'))
        if not isinstance(shard.get('entries'), list):
            raise SystemExit(f'語音 manifest 分片格式錯誤（entries 不是陣列）：{rel}')
        if i == 0:
            meta = shard.get('meta')
        entries.extend(shard['entries'])
    return {'meta': meta, 'entries': entries}

def save(root, manifest):
    entries = manifest['entries']
    n = len(SHARDS)
    # 依序列化位元組均分（第一片含完整 meta，條目自動少分），每片 <2MB
    weights = [len(json.dumps(e, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) + 1
               for e in entries]
    meta_weight = len(json.dumps(manifest['meta'], ensure_ascii=False).encode('utf-8'))
    target = (sum(weights) + meta_weight) / n
    sizes, acc = [], meta_weight
    for i, w in enumerate(weights):
        if len(sizes) < n - 1 and acc + w > target and i > sum(sizes):
            sizes.append(i - sum(sizes))
            acc = 0
        acc += w
    sizes.append(len(entries) - sum(sizes))
    start = 0
    for i, rel in enumerate(SHARDS):
        chunk = entries[start:start + sizes[i]]
        start += sizes[i]
        if i == 0:
            meta = dict(manifest['meta'])
            meta['shards'] = SHARDS
            meta['shard_note'] = 'entries 分四片存放（manifest.json／manifest-2.json／manifest-3.json／manifest-4.json），讀取須合併四片，完整 meta 只在本片。'
        else:
            meta = {'shard': i + 1, 'shards': SHARDS,
                    'shard_note': '語音 manifest 分片，完整 meta 見 manifest.json，讀取須合併四片。'}
        with open(os.path.join(root, rel), 'w', encoding='utf-8') as f:
            json.dump({'meta': meta, 'entries': chunk}, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
