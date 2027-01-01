"""看板 #1001：把 data/expansion/board1001-hanlin-g3-stories.json 的 24 課新故事
套用到 data/expansion/hanlin-g3-content.json（來源）、public/content/hanlin-g3-*.json、
docs/voice/allowed-fallback.json（新句待 Mac 老師錄音，先走 fallback）、
docs/art/manifest.json（故事圖條目換新 hash，圖檔由 .b64 解碼）。
注音：照 tools/build_hanlin_g3.py 的 annotate（zhuyin-dict 詞表最長匹配＋
該課生字音＋CHAR_DEFAULT），再由 tools/fix_ruby.py 套詞表覆寫/語法輕聲。
用法（repo 根目錄）：python3 -I tools/board1001_apply_stories.py . && python3 tools/fix_ruby.py .
"""
import json, os, sys
from shared_data import load_shared_json, save_volume_patch

root = sys.argv[1] if len(sys.argv) > 1 else '.'
stories = json.load(open(os.path.join(root, 'data/expansion/board1001-hanlin-g3-stories.json'), encoding='utf-8'))['lessons']
D = load_shared_json('data/zhuyin-dict.json', root)
WD = {w: z.split('.') for w, z in D['WD'].items()}
WDMAX = max(len(w) for w in WD); ZYT = D['ZYT']
CHAR_DEFAULT = {'著':'˙ㄓㄜ','給':'ㄍㄟˇ','嗎':'˙ㄇㄚ','啊':'˙ㄚ','呀':'˙ㄧㄚ','還':'ㄏㄞˊ','樂':'ㄌㄜˋ',
 '覺':'ㄐㄧㄠˋ','長':'ㄓㄤˇ','種':'ㄓㄨㄥˇ','得':'ㄉㄜˊ','為':'ㄨㄟˋ','空':'ㄎㄨㄥ','看':'ㄎㄢˋ','地':'ㄉㄧˋ',
 '的':'˙ㄉㄜ','了':'˙ㄌㄜ','麼':'˙ㄇㄜ','呢':'˙ㄋㄜ','什':'ㄕㄣˊ','沒':'ㄇㄟˊ','都':'ㄉㄡ','子':'ㄗˇ','頭':'ㄊㄡˊ','和':'ㄏㄜˊ'}
isHan = lambda c: '一' <= c <= '鿿'

def annotate(text, where, lesson_zhuyin=None):
    n, out = len(text), [None]*len(text); i = 0
    while i < n:
        hit = 0
        for k in range(min(WDMAX, n-i), 1, -1):
            w = text[i:i+k]
            if w in WD and len(WD[w]) == k:
                for j, z in enumerate(WD[w]): out[i+j] = z
                hit = k; break
        if hit: i += hit; continue
        ch = text[i]
        if lesson_zhuyin and ch in lesson_zhuyin: out[i] = lesson_zhuyin[ch]
        elif ch in ZYT: out[i] = CHAR_DEFAULT.get(ch, ZYT[ch][0])
        i += 1
    for k, ch in enumerate(text):
        if isHan(ch) and out[k] is None: raise SystemExit(f'沒有注音：{ch}（{where}：{text}）')
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(text)]

def art_hash(s):
    h = 0x811c9dc5
    for ch in s:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xffffffff
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    out = ''
    while h:
        out = digits[h % 36] + out; h //= 36
    return out.rjust(7, '0')

def dump(path, obj, indent=1):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent)
        f.write('\n')

content_path = os.path.join(root, 'data/expansion/hanlin-g3-content.json')
content = json.load(open(content_path, encoding='utf-8'))
fallback_path = os.path.join(root, 'docs/voice/allowed-fallback.json')
fallback = json.load(open(fallback_path, encoding='utf-8'))
manifest_path = os.path.join(root, 'docs/art/manifest.json')
manifest = load_shared_json('docs/art/manifest.json', root)

new_sentences = []
for lid, story in sorted(stories.items()):
    lesson_path = os.path.join(root, f'public/content/{lid}.json')
    lesson = json.load(open(lesson_path, encoding='utf-8'))
    title_core = lesson['title'][:-1] if lesson['title'].endswith('用') else lesson['title']
    story_title = f'{title_core}的字卡故事'
    pages_text = [p['text'] for p in story['pages']]
    text = ''.join(pages_text)
    chars = [c['char'] for c in lesson['chars']]
    used_chars = [c for c in chars if c in text]
    if len(used_chars) != len(chars):
        raise SystemExit(f"{lid} 生字未全用：{set(chars)-set(used_chars)}")
    used_words = [w['w'] for w in lesson['words'] if w['w'] in text]
    lesson_zhuyin = {c['char']: c['zhuyin'] for c in lesson['chars']}
    lesson['story'] = {
        'title': story_title, 'text': text,
        'usedChars': used_chars, 'usedWords': used_words,
        'pages': [{'text': t, 'ruby': annotate(t, f'{lid} 故事', lesson_zhuyin)} for t in pages_text],
    }
    dump(lesson_path, lesson)
    # 來源檔 storyDictation 對應條目（lesson 為「三上第N課」）
    term = '三上' if '-a-' in lid else '三下'
    no = int(lid[-2:])
    for entry in content['storyDictation']:
        if entry.get('lesson') == f'{term}第{no}課' and 'text' in entry:
            entry.update(title=story_title, text=text, usedChars=used_chars, usedWords=used_words)
    new_sentences += pages_text
    # manifest 故事圖條目原地換新（保留位置，diff 最小）
    slots = [i for i, e in enumerate(manifest['entries'])
             if e.get('lesson') == lid and e.get('kind') == '故事圖']
    if len(slots) != len(pages_text):
        raise SystemExit(f'{lid} manifest 故事圖 {len(slots)} != 頁數 {len(pages_text)}')
    for slot, (i, t) in zip(slots, enumerate(pages_text)):
        art = f'故事《{story_title}》第{i+1}頁：{t}'
        aid = f"{lid}/{art_hash(art)}"
        manifest['entries'][slot] = {
            'id': aid, 'path': f'public/art/{aid}.webp', 'kind': '故事圖',
            'lesson': lid, 'art': art, 'maxBytes': 122880, 'screens': ['故事書']}

manifest['total'] = len(manifest['entries'])
counts = {}
for e in manifest['entries']:
    counts[e['kind']] = counts.get(e['kind'], 0) + 1
manifest['counts'] = counts
dump(content_path, content)
save_volume_patch('docs/art/manifest.json', 'hanlin-g3', {'entries': [e for e in manifest['entries'] if str(e.get('lesson') or '').startswith('hanlin-g3-') and e.get('kind') == '故事圖']}, root)
added = [s for s in new_sentences if s not in fallback['texts']]
fallback['texts'] += added
dump(fallback_path, fallback, indent=2)
print(f'套用 24 課故事、{len(new_sentences)} 句；allowed-fallback 新增 {len(added)}；manifest total {manifest["total"]}')
