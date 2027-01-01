"""看板 #1023：套用故事事實修復（data/expansion/board1023-story-fixes.json，
{lessonId: {pageIndex: newText}}）到 public/content/<id>.json 的 story 頁，
重算注音（同 board1001 annotate）、usedChars/usedWords、docs/art/manifest.json
故事圖 hash、docs/voice/allowed-fallback.json（新句待老師重錄，先走 fallback）。
來源檔（hanlin-g3-content / board1001 stories / nani-g3-content-src / nani-g6-content）
以舊句→新句字串替換同步。用法：python3 -I tools/board1023_apply_stories.py . && python3 tools/fix_ruby.py .
"""
import json, os, sys
from shared_data import load_shared_json, save_volume_patch
root = sys.argv[1] if len(sys.argv) > 1 else '.'
fixes = json.load(open(os.path.join(root, 'data/expansion/board1023-story-fixes.json'), encoding='utf-8'))
D = load_shared_json('data/zhuyin-dict.json', root)
WD = {w: z.split('.') for w, z in D['WD'].items()}
WDMAX = max(len(w) for w in WD); ZYT = D['ZYT']
CHAR_DEFAULT = {'著':'˙ㄓㄜ','給':'ㄍㄟˇ','嗎':'˙ㄇㄚ','啊':'˙ㄚ','呀':'˙ㄧㄚ','還':'ㄏㄞˊ','樂':'ㄌㄜˋ',
 '覺':'ㄐㄧㄠˋ','長':'ㄓㄤˇ','種':'ㄓㄨㄥˇ','得':'ㄉㄜˊ','為':'ㄨㄟˋ','空':'ㄎㄨㄥ','看':'ㄎㄢˋ','地':'ㄉㄧˋ',
 '的':'˙ㄉㄜ','了':'˙ㄌㄜ','麼':'˙ㄇㄜ','呢':'˙ㄋㄜ','什':'ㄕㄣˊ','沒':'ㄇㄟˊ','都':'ㄉㄡ','子':'ㄗˇ','頭':'ㄊㄡˊ','和':'ㄏㄜˊ','繇':'ㄧㄡˊ','螯':'ㄠˊ'}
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
        elif ch in CHAR_DEFAULT: out[i] = CHAR_DEFAULT[ch]
        elif ch in ZYT: out[i] = ZYT[ch][0]
        i += 1
    for k, ch in enumerate(text):
        if isHan(ch) and out[k] is None: raise SystemExit(f'沒有注音：{ch}（{where}：{text}）')
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(text)]
def art_hash(s):
    h = 0x811c9dc5
    for ch in s:
        h ^= ord(ch); h = (h * 0x01000193) & 0xffffffff
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'; out = ''
    while h:
        out = digits[h % 36] + out; h //= 36
    return out.rjust(7, '0')
def dump(path, obj, indent=1):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent); f.write('\n')

fallback_path = os.path.join(root, 'docs/voice/allowed-fallback.json')
fallback = json.load(open(fallback_path, encoding='utf-8'))
manifest_path = os.path.join(root, 'docs/art/manifest.json')
manifest = load_shared_json('docs/art/manifest.json', root)
source_files = ['data/expansion/hanlin-g3-content.json','data/expansion/board1001-hanlin-g3-stories.json',
 'data/expansion/nani-g3-content-src.json','data/expansion/nani-g6-content.json',
 'data/expansion/hanlin-g4-source.json','data/expansion/hanlin-g5-source.json','data/expansion/hanlin-g6-source.json',
 'data/expansion/nani-g5-source.json','data/expansion/nani-g3-source.json']
source_texts = {}
for sf in source_files:
    p = os.path.join(root, sf)
    if os.path.exists(p): source_texts[sf] = open(p, encoding='utf-8').read()
new_sentences, changed_pages = [], 0
for lid, pages in sorted(fixes.items()):
    lesson_path = os.path.join(root, f'public/content/{lid}.json')
    lesson = json.load(open(lesson_path, encoding='utf-8'))
    story = lesson['story']; old_pages = [p['text'] for p in story['pages']]
    pages_text = list(old_pages)
    for idx, new_text in pages.items():
        i = int(idx)
        if pages_text[i] != new_text:
            for sf in source_texts:
                if old_pages[i] in source_texts[sf]:
                    source_texts[sf] = source_texts[sf].replace(old_pages[i], new_text)
            pages_text[i] = new_text; changed_pages += 1; new_sentences.append(new_text)
    text = ''.join(pages_text)
    chars = [c['char'] for c in lesson['chars']]
    used_chars = [c for c in chars if c in text]
    missing = [c for c in chars if c not in text]
    # 死（nani-g3-a-l05）修前即未出現在故事，保留原狀不新增
    if missing and not (lid == 'nani-g3-a-l05' and missing == ['死']):
        raise SystemExit(f'{lid} 生字未全用：{missing}')
    used_words = [(w['w'] if isinstance(w,dict) else w) for w in lesson.get('words',[]) if (w['w'] if isinstance(w,dict) else w) in text]
    lesson_zhuyin = {c['char']: c['zhuyin'] for c in lesson['chars']}
    story['text'] = text; story['usedChars'] = used_chars; story['usedWords'] = used_words
    story['pages'] = [{'text': t, 'ruby': annotate(t, f'{lid} 故事', lesson_zhuyin)} for t in pages_text]
    dump(lesson_path, lesson)
    slots = [i for i, e in enumerate(manifest['entries']) if e.get('lesson') == lid and e.get('kind') == '故事圖']
    if slots:
        if len(slots) != len(pages_text):
            raise SystemExit(f'{lid} manifest 故事圖 {len(slots)} != 頁數 {len(pages_text)}')
        for slot, (i, t) in zip(slots, enumerate(pages_text)):
            art = f"故事《{story['title']}》第{i+1}頁：{t}"
            aid = f"{lid}/{art_hash(art)}"
            manifest['entries'][slot] = {'id': aid, 'path': f'public/art/{aid}.webp', 'kind': '故事圖',
                'lesson': lid, 'art': art, 'maxBytes': 122880, 'screens': ['故事書']}
for sf, txt in source_texts.items():
    p = os.path.join(root, sf)
    if open(p, encoding='utf-8').read() != txt:
        open(p, 'w', encoding='utf-8').write(txt); print('來源同步', sf)
manifest['total'] = len(manifest['entries'])
counts = {}
for e in manifest['entries']: counts[e['kind']] = counts.get(e['kind'], 0) + 1
manifest['counts'] = counts
save_volume_patch('docs/art/manifest.json', 'story-fixes', {'entries': [e for e in manifest['entries'] if e.get('lesson') in fixes and e.get('kind') == '故事圖']}, root)
added = [s for s in new_sentences if s not in fallback['texts']]
fallback['texts'] += added
dump(fallback_path, fallback, indent=2)
print(f'套用 {len(fixes)} 課、改 {changed_pages} 頁；allowed-fallback 新增 {len(added)}；manifest total {manifest["total"]}')
