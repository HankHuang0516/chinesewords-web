"""看板卡 1547：把康軒二下（kangxuan-g2-b-l01..l12）課檔需要的語音文字
併入語音 manifest，產 docs/voice/manifest-additions-kangxuan-g2-b.json。
用法（repo 根目錄）：python3 -I tools/gen_voice_kangxuan_g2.py

規則比照既有冊整合（tools/gen_voice_nani_g2.py 的文字盤點＋
manifest-additions-board398.json 的增補格式）：
- 以 text 去重：已有錄音條目的文字只補 uses（alias 條目指向既有音檔），
  不重複建條目、不複製音檔。
- 尚無錄音的文字建新條目，file=public/voice/<lessonId>/<id>.mp3，
  音檔待 Mac 統一錄製（缺句每晚看板卡 1544 貼出）；條目存在但 mp3
  不存在就是待錄清單，check_voice 會以「缺檔」計數。
- 測驗整句（plain sentence）不建錄音條目：Quiz 只念遮字片段，
  無語音條目覆蓋者登記 allowed-fallback（同 gen_voice_nani_g2.py）。
- 「答對了！…」不建條目（現在的程式不播，翰林三／南一五整合亦未建）；
  char_done「「X」學完了！」照既有整合保留。
- say 注音首尾用例詞 ruby 裡該字的讀音（朝，朝陽的朝 讀ㄓㄠ，
  不是主讀音ㄔㄠˊ），錄音照 manifest 注音念，讀音對帳才成立。
重跑安全：合併基準排除本工具自己的 additions 檔，產出可重現。
產完再跑 node tools/check_voice.mjs --write-indexes 產 12 課 voice index，
與 node scripts/board1060-say-readings.mjs --write 重產例外表。
"""
import json, os, glob

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = 'docs/voice/manifest-additions-kangxuan-g2-b.json'
SHARDS = ['docs/voice/manifest.json', 'docs/voice/manifest-2.json',
          'docs/voice/manifest-3.json', 'docs/voice/manifest-4.json']
KIND_TAG = {'char': 'char', 'word': 'word', 'sentence': 'sent',
            'story': 'story', 'char_done': 'done'}


def load_manifest():
    """合併四分片＋增補（排除自己的產出），同 scripts/voice-manifest.mjs。"""
    entries = []
    for rel in SHARDS:
        entries += json.load(open(os.path.join(root, rel), encoding='utf-8'))['entries']
    by_id = {e['id']: e for e in entries}
    additions = []
    for path in sorted(glob.glob(os.path.join(root, 'docs/voice/manifest-additions*.json'))):
        if os.path.relpath(path, root) == OUT:
            continue
        additions += json.load(open(path, encoding='utf-8'))
    for e in sorted(additions, key=lambda e: 1 if e.get('alias') else 0):
        prev = by_id.get(e['id'])
        if prev and prev['text'] == e['text'] and prev['file'] == e['file']:
            uses = prev.setdefault('uses', [])
            for u in e.get('uses', []):
                if not any(x['lesson'] == u['lesson'] and x['kind'] == u['kind'] for x in uses):
                    uses.append(u)
        elif prev:
            raise SystemExit(f"語音 manifest 增補條目 ID 衝突：{e['id']}")
        else:
            entry = {k: v for k, v in e.items() if k != 'alias'}
            by_id[entry['id']] = entry
            entries.append(entry)
    return entries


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


entries = load_manifest()
by_text = {}
for e in entries:  # 同 text 重複條目取第一筆（既有 5 筆重複不在本卡處理）
    by_text.setdefault(e['text'], e)
fallback_path = os.path.join(root, 'docs/voice/allowed-fallback.json')
fallback = json.load(open(fallback_path, encoding='utf-8'))
fallback_texts = set(fallback['texts'])

out = []          # 本次 additions：新條目＋alias，照盤點順序
alias_by_id = {}
seq = {}
added = 0
alias_uses = 0
fallback_added = []


def ensure(kind, lesson_id, text, ruby):
    global added, alias_uses
    use = {'kind': kind, 'lesson': lesson_id}
    e = by_text.get(text)
    if e is not None:
        if any(u['lesson'] == lesson_id and u['kind'] == kind for u in e.get('uses', [])):
            return e
        e.setdefault('uses', []).append(use)
        if e in out:  # 本次新建條目：uses 直接補在條目上，不另開 alias
            return e
        alias = alias_by_id.get(e['id'])
        if alias is None:
            alias = {'id': e['id'], 'text': e['text'], 'zhuyin': e['zhuyin'],
                     'kind': e['kind'], 'lesson': e['lesson'], 'file': e['file'],
                     'uses': [], 'alias': True}
            alias_by_id[e['id']] = alias
            out.append(alias)
        alias['uses'].append(use)
        alias_uses += 1
        return e
    key = (lesson_id, kind)
    seq[key] = seq.get(key, 0) + 1
    eid = f"{lesson_id}-{KIND_TAG[kind]}-{seq[key]:02d}"
    e = {'id': eid, 'text': text, 'zhuyin': zhuyin_str(ruby), 'kind': kind,
         'lesson': lesson_id, 'file': f'public/voice/{lesson_id}/{eid}.mp3',
         'uses': [use]}
    out.append(e)
    by_text[text] = e
    added += 1
    return e


lesson_files = sorted(glob.glob(os.path.join(root, 'public/content/kangxuan-g2-b-l*.json')))
assert len(lesson_files) == 12, lesson_files
for path in lesson_files:
    lesson = json.load(open(path, encoding='utf-8'))
    lid = lesson['id']
    for c in lesson['chars']:
        # say 的 ruby：字，詞…的X；首尾讀音用例詞 ruby 裡該字的讀音
        word = c['words'][0]
        reading = next((r['z'] for r in word['ruby'] if r['c'] == c['char'] and r['z']),
                       c['zhuyin'])
        say_ruby = [{'c': c['char'], 'z': reading}, {'c': '，', 'z': None}] + \
                   word['ruby'] + [{'c': '的', 'z': '˙ㄉㄜ'}, {'c': c['char'], 'z': reading}]
        if c['say'] == word['w'] + '的' + c['char']:  # card-fixes 定稿格式（裳：衣裳的裳）
            say_ruby = word['ruby'] + [{'c': '的', 'z': '˙ㄉㄜ'}, {'c': c['char'], 'z': reading}]
        assert ''.join(r['c'] for r in say_ruby) == c['say'], (lid, c['say'])
        ensure('char', lid, c['say'], say_ruby)
        ensure('char_done', lid, f"「{c['char']}」學完了！",
               [{'c': '「', 'z': None}, {'c': c['char'], 'z': c['zhuyin']},
                {'c': '」', 'z': None}, {'c': '學', 'z': 'ㄒㄩㄝˊ'},
                {'c': '完', 'z': 'ㄨㄢˊ'}, {'c': '了', 'z': '˙ㄌㄜ'},
                {'c': '！', 'z': None}])
        for w in c['words']:
            ensure('word', lid, w['w'], w['ruby'])
        for s in c['sentences']:
            ensure('sentence', lid, s['text'], s['ruby'])
    for q in lesson['quizzes']:
        for item in q['items']:
            if item['sentence'] not in by_text and item['sentence'] not in fallback_texts:
                fallback['texts'].append(item['sentence'])
                fallback_texts.add(item['sentence'])
                fallback_added.append(item['sentence'])
    for p in lesson['story']['pages']:
        ensure('story', lid, p['text'], p['ruby'])

with open(os.path.join(root, OUT), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    f.write('\n')
with open(fallback_path, 'w', encoding='utf-8') as f:
    json.dump(fallback, f, ensure_ascii=False, indent=2)
    f.write('\n')
print(f'voice additions：新條目（待錄）{added}、alias 補 uses {alias_uses}、'
      f'allowed-fallback 新增 {len(fallback_added)}、additions 總筆 {len(out)}')
