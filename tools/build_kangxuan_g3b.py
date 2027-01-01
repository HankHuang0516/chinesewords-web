"""看板 #1549：康軒三年級下學期課檔產生器（圖文先行，逐課補齊）。
用法（repo 根目錄）：python3 -I tools/build_hanlin_g3.py <kids-chinese clone 路徑>
輸入：data/expansion/kangxuan-g3b-source.json（教育百科114學年度逐課查證）、
data/expansion/kangxuan-g3b-content.json（原創例句／測驗／故事聽寫，逐課補齊）、
data/zhuyin-dict.json、kids-chinese（字形事實：部首/筆畫，見 NOTICE.md）。
筆順只用本專案課檔已有的（tools/stroke_source.py，來源與授權見 NOTICE.md）；
沒有的字先到 hanzi-writer-data 找，再照 docs/expansion/SOURCE-POLICY.md 補進 data/stroke-fixes.json。
輸出：public/content/kangxuan-g3-b-*.json（只產 content 已備課次）。不改共用索引/catalog/UI（母卡整合時再接）。
"""
import json, re, sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stroke_source
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kc = sys.argv[1]
source = json.load(open(os.path.join(root, 'data/expansion/kangxuan-g3b-source.json'), encoding='utf-8'))
content = json.load(open(os.path.join(root, 'data/expansion/kangxuan-g3b-content.json'), encoding='utf-8'))
D = json.load(open(os.path.join(root, 'data/zhuyin-dict.json'), encoding='utf-8'))
WD = {w: z.split('.') for w, z in D['WD'].items()}
WD.setdefault('長度', ['ㄔㄤˊ', 'ㄉㄨˋ'])  # 字典未收此詞，長讀ㄔㄤˊ（check_ruby_dict）
WD['星星'] = ['ㄒㄧㄥ', 'ㄒㄧㄥ']  # 簡編本首列（看板卡1549 muse-14 逐字核）
WD['東西'] = ['ㄉㄨㄥ', 'ㄒㄧ']  # 簡編本首列（看板卡1549 muse-14 逐字核）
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

t = open(os.path.join(kc, 'index.html'), encoding='utf-8').read()
dec = json.JSONDecoder()
def const(name):
    i = t.index('const ' + name + '=') + len('const ' + name + '=')
    return dec.raw_decode(t, i)[0]
LV = const('LV'); XL2 = const('XL2')
glyph = {}
for lessons in list(LV.values()) + list(XL2.values()):
    for L in lessons:
        for c in L['c']: glyph.setdefault(c['c'], c)
# 既有課檔的部首/筆畫/代表詞優先（同字全站一致），kids-chinese 只補事實欄位
existing = {}
for p in sorted(glob.glob(os.path.join(root, 'public/content/*.json'))):
    if 'kangxuan-g3-b-' in p: continue
    try: lesson = json.load(open(p, encoding='utf-8'))
    except Exception: continue
    for c in lesson.get('chars') or []:
        existing.setdefault(c['char'], c)
STROKES = stroke_source.load(root)
def char_base(lid, ch, zhuyin):
    g = glyph.get(ch); ex = existing.get(ch)
    if ex:
        base = {'zhuyin': zhuyin, 'radical': ex.get('radical'), 'strokeCount': ex.get('strokeCount'),
                'mainWord': ex.get('mainWord'), 'moreWords': ex.get('moreWords') or [],
                'textbookWords': ex.get('textbookWords') or [],
                'otherReadings': [o for o in (ex.get('otherReadings') or []) if (o[0] if isinstance(o, list) else o) != zhuyin],
                'gloss': ex.get('gloss') or []}
    elif g:
        base = {'zhuyin': zhuyin, 'radical': g['b'], 'strokeCount': g['n'],
                'mainWord': g.get('p'), 'moreWords': g.get('a') or [], 'textbookWords': g.get('w') or [],
                'otherReadings': [o for o in (g.get('o') or []) if (o[0] if isinstance(o, list) else o) != zhuyin], 'gloss': []}
    else: raise SystemExit(f'字形資料缺字：{ch}（{lid}），停下回報，不要編筆順')
    hw = STROKES.get(ch)
    if not hw:
        base['hanziWriter'] = None; base['strokeCheck'] = False
        base['strokeNote'] = '筆順資料缺（既有課檔無此字，待 hanzi-writer-data 補進 stroke-fixes）'
        return base
    base['hanziWriter'] = hw
    base['strokeCheck'] = len(hw['strokes']) == len(hw['medians']) == base['strokeCount']
    base['strokeNote'] = None if base['strokeCheck'] else f"筆順 {len(hw['strokes'])} 筆，字典 {base['strokeCount']} 畫"
    return base

def convert_quiz(q, chars_out, sents, title, lesson_zhuyin):
    """content 原題 -> 課檔測驗形狀 {sentence, blank, answer, options, pic, art, ruby}。"""
    typ, target, stem = q['type'], q['target'], q['stem']
    char_sent = {c['char']: c['sentences'][0]['text'] for c in chars_out if c['sentences']}
    all_chars = [c['char'] for c in chars_out]
    seed = sum(ord(c) for c in q['id'])
    def char_options(ans):
        ds = [c for c in all_chars if c != ans]
        ds = ds[seed % len(ds):] + ds[:seed % len(ds)]
        opts = ds[:3]; opts.insert(seed % 4, ans); return opts
    if typ in ('認字選擇', '注音選擇'):
        s = stem.split('：', 1)[1]
        blank = s.index('□'); sentence = s.replace('□', target)
        answer, options = target, (list(q['options']) if typ == '認字選擇' else char_options(target))
    elif typ == '聽寫':
        sentence = char_sent[target]; blank = sentence.index(target)
        answer, options = target, char_options(target)
    elif typ == '選詞填空':
        s = stem.split('：', 1)[1]
        start = s.index('□'); sentence = s.replace('□', target)
        pos = next((k for k in range(len(target))
                    if len({o[k] if k < len(o) else None for o in q['options']}) == len(q['options'])), 0)
        blank, answer = start + pos, target[pos]
        options = [o[pos] if pos < len(o) else o[0] for o in q['options']]
        if len(set(options)) != len(options): options = char_options(answer)
    elif typ == '拼詞':
        sentence = sents.get('words', {}).get(target) or char_sent.get(target[0], target + '。')
        blank = sentence.index(target[0]); answer, options = target[0], char_options(target[0])
    elif typ == '拼句':
        sentence = q['answer']; blank = sentence.index(target[0])
        answer, options = target[0], char_options(target[0])
    else: raise SystemExit(f"未知題型 {typ}：{q['id']}")
    return {**q, 'sentence': sentence, 'blank': blank, 'answer': answer, 'options': options,
            'pic': f'🌟{title}', 'art': '生活情境：' + sentence.rstrip('。！？'),
            'ruby': annotate(sentence, f"測驗 {q['id']}", lesson_zhuyin)}

errors = []
quiz_by = {}; story_by = {}; dict_by = {}
for q in content['quiz']: quiz_by.setdefault(q['lesson'], []).append(q)
for x in content['storyDictation']:
    (story_by if 'text' in x else dict_by).setdefault(x['lesson'], []).append(x)
for L in source['lessons']:
    if ('B'+str(L['lessonNo'])) not in content['sentences']: continue
    lid = L['id']; sem = L['semester']; term = '上' if sem == 'a' else '下'
    title = re.sub(r'^第.+?課：', '', L['lesson'])
    code = ('A' if sem == 'a' else 'B') + str(L['lessonNo'])
    key = f"三{term}第{L['lessonNo']}課"
    chars_order = [(c, 'write') for c in L['write']] + [(c, 'recognize') for c in L['recognize']]
    sents = content['sentences'].get(code, {})
    chars_out = []
    for ch, kind in chars_order:
        e = {'char': ch, 'kind': kind, **char_base(lid, ch, L['zhuyin'][ch])}
        tw = [w for w in L['words'] if ch in w]
        e['textbookWords'] = list(dict.fromkeys(tw + (e.get('textbookWords') or [])))
        # 拼詞至少兩個字：課本語詞優先，其次既有代表詞/課本詞表裡含本字的詞
        cand = tw + [w for w in (e.get('textbookWords') or []) if ch in w and len(w) >= 2]
        if e['mainWord'] and len(e['mainWord'][0]) >= 2 and ch in e['mainWord'][0]:
            cand.append(e['mainWord'][0])
        cand += [w[0] for w in (e.get('moreWords') or []) if isinstance(w, list) and len(w[0]) >= 2 and ch in w[0]]
        words = list(dict.fromkeys(cand))[:2] or [ch]
        e['words'] = [{'w': w, 'ruby': annotate(w, f'{lid} {ch} 詞語', L['zhuyin'])} for w in words]
        e['mainWord'] = [words[0], '.'.join(r['z'] or '' for r in e['words'][0]['ruby'])]
        e['moreWords'] = [[w['w'], '.'.join(r['z'] or '' for r in w['ruby'])] for w in e['words'][1:]]
        sent = sents.get('chars', {}).get(ch)
        e['sentences'] = [{'text': sent, 'ruby': annotate(sent, f'{lid} {ch} 例句', L['zhuyin']),
                           'pic': f'🌟{title}', 'art': '生活情境：' + sent.rstrip('。')}] if sent else []
        e['say'] = f"{ch}，{words[0]}的{ch}"
        chars_out.append(e)
    raw_quizzes = quiz_by.get(key, [])
    groups = [[c for c, _ in chars_order[i:i+5]] for i in range(0, len(chars_order), 5)]
    grouped = [[] for _ in groups]
    for q in raw_quizzes:
        gi = next((i for i, g in enumerate(groups) if q['target'] in g), None)
        if gi is None:
            gi = next(i for i, g in enumerate(groups) if any(ch in g for ch in q['target']))
        grouped[gi].append(convert_quiz(q, chars_out, sents, title, L['zhuyin']))
    # 每組至少 5 題（check-content 標桿）：不足自題數最多組移複習題補足
    for i in range(len(grouped)):
        while len(grouped[i]) < 5:
            donor = max((j for j in range(len(grouped)) if j != i), key=lambda j: len(grouped[j]))
            if len(grouped[donor]) <= 5: break
            grouped[i].append(grouped[donor].pop())
    quizzes = [{'afterChars': g, 'items': grouped[i]} for i, g in enumerate(groups)]
    stories = story_by.get(key, []); dictation = dict_by.get(key, [])
    if not quizzes: errors.append(f'{lid} 測驗缺課')
    if len(stories) != 1: errors.append(f'{lid} 故事 {len(stories)} 篇')
    expect_dict = len(L['write']) + len(L['words'])
    if len(dictation) != expect_dict: errors.append(f'{lid} 聽寫 {len(dictation)} != {expect_dict}')
    story = stories[0] if stories else {'title': title, 'text': ''}
    pages = [p for p in re.split(r'(?<=。)', story['text']) if p]
    out = {'id': lid, 'version': '康軒', 'grade': 3, 'term': term, 'lesson': L['lessonNo'],
           'title': title, 'theme': title,
           'groups': groups,
           'chars': chars_out,
           'words': [{'w': w, 'sentence': sents.get('words', {}).get(w, ''),
                      'ruby': annotate(w, f'{lid} 語詞', L['zhuyin'])} for w in L['words']],
           'quizzes': quizzes,
           'story': {'title': story.get('title', title), 'text': story['text'],
                     'usedChars': story.get('usedChars', []), 'usedWords': story.get('usedWords', []),
                     'pages': [{'text': p, 'ruby': annotate(p, f'{lid} 故事', L['zhuyin'])} for p in pages]},
           'dictation': dictation}
    json.dump(out, open(os.path.join(root, f'public/content/{lid}.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print(lid, title, len(chars_order), '字', len(raw_quizzes), '題', len(dictation), '聽寫')
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過：', len(content['sentences']), '課')
