"""把翰林課檔需要的語音文字併入 docs/voice/manifest.json（#211 翰林1、#219 翰林5）。
用法（repo 根目錄）：python3 -I tools/gen_voice_hanlin.py [課檔pattern，預設 hanlin-g1-*]
規則同既有 manifest：以 text 去重；已存在的文字只補 uses，不重複建條目；
新條目 file=public/voice/<lessonId>/<id>.mp3，scope=lessonId。
測驗句（plain sentence）若無語音條目覆蓋，依既有 allowed-fallback 機制登記
（Quiz 只念遮字片段，不念完整答案句），並印出新增數。
音檔二進位不在本卡產生（管線見 docs/voice/PLAN.md），缺口由 check_voice --allow-missing 報告。
"""
import json, os, glob, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(root, 'tools'))
from voice_manifest import load as load_voice_manifest, save as save_voice_manifest
manifest = load_voice_manifest(root)
entries = manifest['entries']
by_text = {e['text']: e for e in entries}
fallback_path = os.path.join(root, 'docs/voice/allowed-fallback.json')
fallback = json.load(open(fallback_path, encoding='utf-8'))
fallback_texts = set(fallback['texts'])

SCREENS = {
    'char': '生字頁（CharFlow/stroke，筆順動畫與「念」按鈕）',
    'word': '拼詞（CharFlow/word，「聽聽看」與拼對時）',
    'sentence': '拼句（CharFlow/sentence，顯示/念一次/拼完時）',
    'quiz': '小測驗（Quiz，答對時）',
    'story': '故事書（Storybook，進頁自動念）',
    'char_done': '生字流程完成回地圖時（App onFinish）',
}
KIND_TAG = {'char': 'char', 'word': 'word', 'sentence': 'sent', 'quiz': 'quiz', 'story': 'story', 'char_done': 'done'}

def zhuyin_str(ruby):
    tokens = []
    for r in ruby:
        if r['z']:
            tokens.append(r['z'])
        elif tokens:
            tokens[-1] += r['c']
        else:
            tokens.append(r['c'])
    return ' '.join(tokens)

seq = {}
added = 0
uses_added = 0
fallback_added = []

def ensure(kind, lesson_id, text, ruby, source):
    global added, uses_added
    use = {'kind': kind, 'lesson': lesson_id, 'screen': SCREENS[kind], 'source': source}
    e = by_text.get(text)
    if e:
        if not any(u['lesson'] == lesson_id and u['kind'] == kind and u['source'] == source for u in e['uses']):
            e['uses'].append(use); uses_added += 1
        return e
    key = (lesson_id, kind)
    seq[key] = seq.get(key, 0) + 1
    eid = f"{lesson_id}-{KIND_TAG[kind]}-{seq[key]:02d}"
    e = {'id': eid, 'text': text, 'zhuyin': zhuyin_str(ruby), 'kind': kind, 'lesson': lesson_id,
         'screen': SCREENS[kind], 'file': f'public/voice/{lesson_id}/{eid}.mp3', 'uses': [use]}
    entries.append(e); by_text[text] = e; added += 1
    return e

pattern = sys.argv[1] if len(sys.argv) > 1 else 'hanlin-g1-*'
lesson_files = sorted(glob.glob(os.path.join(root, f'public/content/{pattern}.json')))
for path in lesson_files:
    lesson = json.load(open(path, encoding='utf-8'))
    lid = lesson['id']
    for c in lesson['chars']:
        # say 的 ruby：字，詞的第一字…的X —— 用詞語 ruby 組
        say_ruby = [{'c': c['char'], 'z': c['zhuyin']}, {'c': '，', 'z': None}] + \
                   c['words'][0]['ruby'] + [{'c': '的', 'z': '˙ㄉㄜ'}, {'c': c['char'], 'z': c['zhuyin']}]
        ensure('char', lid, c['say'], say_ruby, f"public/content/{lid}.json chars[].say（{c['char']}）")
        ensure('char_done', lid, f"「{c['char']}」學完了！",
               [{'c': '「', 'z': None}, {'c': c['char'], 'z': c['zhuyin']}, {'c': '」', 'z': None},
                {'c': '學', 'z': 'ㄒㄩㄝˊ'}, {'c': '完', 'z': 'ㄨㄢˊ'}, {'c': '了', 'z': '˙ㄌㄜ'}, {'c': '！', 'z': None}],
               f"src/App.tsx say(`「${{data.char}}」學完了！`) 展開：{lid} {c['char']}")
        for w in c['words']:
            ensure('word', lid, w['w'], w['ruby'], f"public/content/{lid}.json chars[{c['char']}].words[]")
        for s in c['sentences']:
            ensure('sentence', lid, s['text'], s['ruby'], f"public/content/{lid}.json chars[{c['char']}].sentences[]")
    for qi, q in enumerate(lesson['quizzes']):
        for item in q['items']:
            ruby = [{'c': '答', 'z': 'ㄉㄚˊ'}, {'c': '對', 'z': 'ㄉㄨㄟˋ'}, {'c': '了', 'z': '˙ㄌㄜ'},
                    {'c': '！', 'z': None}] + item['ruby']
            ensure('quiz', lid, f"答對了！{item['sentence']}", ruby,
                   f"public/content/{lid}.json quizzes[{qi}].items[]（src 前綴「答對了！」+sentence）")
            if item['sentence'] not in by_text and item['sentence'] not in fallback_texts:
                fallback['texts'].append(item['sentence'])
                fallback_texts.add(item['sentence'])
                fallback_added.append(item['sentence'])
    for pi, p in enumerate(lesson['story']['pages']):
        ensure('story', lid, p['text'], p['ruby'], f"public/content/{lid}.json story.pages[{pi}]")

manifest['meta']['total_entries'] = len(entries)
manifest['meta']['total_chars'] = sum(len(e['text']) for e in entries)
src_meta = manifest['meta'].setdefault('source', {})
lessons_meta = src_meta.setdefault('lessons', [])
for path in lesson_files:
    lid = os.path.basename(path)[:-5]
    if lid not in lessons_meta:
        lessons_meta.append(lid)
src_meta[f'hanlin_note_{pattern}'] = f'翰林課檔 {pattern}（{len(lesson_files)} 課）條目由 tools/gen_voice_hanlin.py 併入（text 去重、uses 補齊）；音檔待語音管線產生，見 docs/voice/PLAN.md。'
save_voice_manifest(root, manifest)
json.dump(fallback, open(fallback_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'voice manifest：新增條目 {added}、補 uses {uses_added}、allowed-fallback 新增 {len(fallback_added)}、總條目 {len(entries)}')
