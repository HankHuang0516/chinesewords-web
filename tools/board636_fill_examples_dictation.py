"""看板 #636：補 14 冊語詞例句（examples）與聽寫（dictation），並補 844 條 dictation 空注音。

輸入：
  data/expansion/*-source.json          24 冊書寫字/語詞基準（7333 = 4419 + 2914）
  data/expansion/board636-word-sentences.json  14 冊語詞自寫例句（1486 筆）
  data/zhuyin-dict.json                 注音標注（WD 詞典 + ZYT 單字）
輸出：public/content/*.json（原地補欄位；重跑冪等，已補的課不重複加）

規則：
  - 語詞例句：examples[] {id, target, text, ruby}，text 必須含 target。
  - 聽寫：dictation[] {id, type, target, line, zhuyin}；書寫字 line 用該字既有
    sentences[0]，語詞 line 用新例句；zhuyin 全注音（空格分隔）。
  - 既有 dictation zhuyin 為空字串者（翰林 4/5/6 語詞條目 844 條）補全注音。
不抄課本：例句自寫，見 board636-word-sentences.json。
"""
import json
import os
from shared_data import load_shared_json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOKS_14 = ['hanlin-g1', 'hanlin-g2', 'nani-g1', 'nani-g2', 'nani-g3', 'nani-g4', 'nani-g6']
ALL_BOOKS = ['hanlin-g%d' % g for g in range(1, 7)] + ['nani-g%d' % g for g in range(1, 7)]

D = load_shared_json('data/zhuyin-dict.json', ROOT)
WD = {w: z.split('.') for w, z in D['WD'].items()}
WD.update({
    '朋友': ['ㄆㄥˊ', '˙ㄧㄡ'], '為什麼': ['ㄨㄟˋ', 'ㄕㄣˊ', '˙ㄇㄜ'], '什麼': ['ㄕㄣˊ', '˙ㄇㄜ'],
    '怎麼': ['ㄗㄣˇ', '˙ㄇㄜ'], '音樂': ['ㄧㄣ', 'ㄩㄝˋ'], '快樂': ['ㄎㄨㄞˋ', 'ㄌㄜˋ'],
    '漂亮': ['ㄆㄧㄠˋ', '˙ㄌㄧㄤ'], '睡覺': ['ㄕㄨㄟˋ', 'ㄐㄧㄠˋ'], '覺得': ['ㄐㄩㄝˊ', '˙ㄉㄜ'],
    '長大': ['ㄓㄤˇ', 'ㄉㄚˋ'], '種子': ['ㄓㄨㄥˇ', '˙ㄗ'], '分享': ['ㄈㄣ', 'ㄒㄧㄤˇ'],
    '天空': ['ㄊㄧㄢ', 'ㄎㄨㄥ'], '還是': ['ㄏㄞˊ', 'ㄕˋ'], '還有': ['ㄏㄞˊ', 'ㄧㄡˇ'],
    '一起': ['ㄧˋ', 'ㄑㄧˇ'], '加油': ['ㄐㄧㄚ', 'ㄧㄡˊ'], '向前': ['ㄒㄧㄤˋ', 'ㄑㄧㄢˊ'],
    '地上': ['ㄉㄧˋ', 'ㄕㄤˋ'], '太陽': ['ㄊㄞˋ', 'ㄧㄤˊ'], '顏色': ['ㄧㄢˊ', 'ㄙㄜˋ'],
    '彩虹': ['ㄘㄞˇ', 'ㄏㄨㄥˊ'], '媽媽': ['ㄇㄚ', '˙ㄇㄚ'], '爸爸': ['ㄅㄚˋ', '˙ㄅㄚ'],
    '奶奶': ['ㄋㄞˇ', '˙ㄋㄞ'], '謝謝': ['ㄒㄧㄝˋ', '˙ㄒㄧㄝ'], '知道': ['ㄓ', 'ㄉㄠˋ'],
    '喜歡': ['ㄒㄧˇ', 'ㄏㄨㄢ'], '沒有': ['ㄇㄟˊ', 'ㄧㄡˇ'], '這裡': ['ㄓㄜˋ', 'ㄌㄧˇ'],
    '我們': ['ㄨㄛˇ', '˙ㄇㄣ'], '你們': ['ㄋㄧˇ', '˙ㄇㄣ'], '他們': ['ㄊㄚ', '˙ㄇㄣ'],
    '她們': ['ㄊㄚ', '˙ㄇㄣ'], '自己': ['ㄗˋ', 'ㄐㄧˇ'], '東西': ['ㄉㄨㄥ', '˙ㄒㄧ'],
    '肚子': ['ㄉㄨˋ', '˙ㄗ'], '尾巴': ['ㄨㄟˇ', '˙ㄅㄚ'], '石頭': ['ㄕˊ', '˙ㄊㄡ'],
    '裡面': ['ㄌㄧˇ', 'ㄇㄧㄢˋ'], '外面': ['ㄨㄞˋ', 'ㄇㄧㄢˋ'], '上面': ['ㄕㄤˋ', 'ㄇㄧㄢˋ'],
    '下面': ['ㄒㄧㄚˋ', 'ㄇㄧㄢˋ'], '早上': ['ㄗㄠˇ', 'ㄕㄤˋ'], '晚上': ['ㄨㄢˇ', 'ㄕㄤˋ'],
    '學校': ['ㄒㄩㄝˊ', 'ㄒㄧㄠˋ'], '老師': ['ㄌㄠˇ', 'ㄕ'], '學生': ['ㄒㄩㄝˊ', 'ㄕㄥ'],
    '幸福': ['ㄒㄧㄥˋ', 'ㄈㄨˊ'], '蛋糕': ['ㄉㄢˋ', 'ㄍㄠ'], '青蛙': ['ㄑㄧㄥ', 'ㄨㄚ'],
    '松鼠': ['ㄙㄨㄥ', 'ㄕㄨˇ'], '鴨子': ['ㄧㄚ', '˙ㄗ'], '蜻蜓': ['ㄑㄧㄥ', 'ㄊㄧㄥˊ'],
    '恐龍': ['ㄎㄨㄥˇ', 'ㄌㄨㄥˊ'], '氣球': ['ㄑㄧˋ', 'ㄑㄧㄡˊ'], '星球': ['ㄒㄧㄥ', 'ㄑㄧㄡˊ'],
    '星星': ['ㄒㄧㄥ', '˙ㄒㄧㄥ'], '河流': ['ㄏㄜˊ', 'ㄌㄧㄡˊ'], '金魚': ['ㄐㄧㄣ', 'ㄩˊ'],
    '春天': ['ㄔㄨㄣ', 'ㄊㄧㄢ'], '秋天': ['ㄑㄧㄡ', 'ㄊㄧㄢ'], '房子': ['ㄈㄤˊ', '˙ㄗ'],
    '車子': ['ㄔㄜ', '˙ㄗ'], '寶貝': ['ㄅㄠˇ', 'ㄅㄟˋ'], '校園': ['ㄒㄧㄠˋ', 'ㄩㄢˊ'],
    '工作': ['ㄍㄨㄨㄥ', 'ㄗㄨㄛˋ'], '世界': ['ㄕˋ', 'ㄐㄧㄝˋ'], '池塘': ['ㄔˊ', 'ㄊㄤˊ'],
    '告訴': ['ㄍㄠˋ', 'ㄙㄨˋ'], '奇怪': ['ㄑㄧˊ', 'ㄍㄨㄞˋ'], '辛苦': ['ㄎㄨˇ', 'ㄎㄨˇ'],
    '一半': ['ㄧˊ', 'ㄅㄢˋ'], '可以': ['ㄎㄜˇ', 'ㄧˇ'], '可是': ['ㄎㄜˇ', 'ㄕˋ'],
    '只是': ['ㄓˇ', 'ㄕˋ'], '突然': ['ㄊㄨˊ', 'ㄖㄢˊ'], '開始': ['ㄎㄞ', 'ㄕˇ'],
    '輕輕': ['ㄑㄧㄥ', 'ㄑㄧㄥ'], '常常': ['ㄔㄤˊ', 'ㄔㄤˊ'], '發現': ['ㄈㄚ', 'ㄒㄧㄢˋ'],
    '但是': ['ㄉㄢˋ', 'ㄕˋ'], '鄰居': ['ㄌㄧㄣˊ', 'ㄐㄩ'], '小孩': ['ㄒㄧㄠˇ', 'ㄏㄞˊ'],
    '畫畫': ['ㄏㄨㄚˋ', 'ㄏㄨㄚˋ'], '感謝': ['ㄍㄢˇ', 'ㄒㄧㄝˋ'], '布置': ['ㄅㄨˋ', 'ㄓˋ'],
    '山坡': ['ㄕㄢ', 'ㄆㄠ'], '入口': ['ㄖㄨˋ', 'ㄎㄡˇ'], '冒險': ['ㄇㄠˋ', 'ㄒㄧㄢˇ'],
    '神奇': ['ㄕㄣˊ', 'ㄑㄧˊ'], '打開': ['ㄉㄚˇ', 'ㄎㄞ'], '下次': ['ㄒㄧㄚˋ', 'ㄘˋ'],
    '青草': ['ㄑㄧㄥ', 'ㄘㄠˇ'], '開心': ['ㄎㄞ', 'ㄒㄧㄣ'], '地方': ['ㄉㄧˋ', 'ㄈㄤ'],
    '一樣': ['ㄧˊ', 'ㄧㄤˋ'], '一邊': ['ㄧˋ', 'ㄅㄧㄢ'], '許多': ['ㄒㄩˇ', 'ㄉㄨㄛ'],
    '不見': ['ㄅㄨˊ', 'ㄐㄧㄢˋ'], '不能': ['ㄅㄨˋ', 'ㄋㄥˊ'], '好吃': ['ㄏㄠˇ', 'ㄔ'],
    '好玩': ['ㄏㄠˇ', 'ㄨㄢˊ'], '好多': ['ㄏㄠˇ', 'ㄉㄨㄛ'], '一下子': ['ㄧˊ', 'ㄒㄧㄚˋ', '˙ㄗ'],
    '外星人': ['ㄨㄞˋ', 'ㄒㄧㄥ', 'ㄖㄣˊ'], '哪個': ['ㄋㄚˇ', '˙ㄍㄜ'], '這個': ['ㄓㄜˋ', '˙ㄍㄜ'],
    '一個': ['ㄧˊ', '˙ㄍㄜ'], '兩個': ['ㄌㄧㄤˇ', '˙ㄍㄜ'], '第一': ['ㄉㄧˋ', 'ㄧ'],
    '招手': ['ㄓㄠ', 'ㄕㄡˇ'], '泡泡': ['ㄆㄠˋ', 'ㄆㄠˋ'],
})
# 修正上表筆誤（工作/辛苦/山坡）
WD['工作'] = ['ㄍㄨㄥ', 'ㄗㄨㄛˋ']
WD['辛苦'] = ['ㄒㄧㄣ', 'ㄎㄨˇ']
WD['山坡'] = ['ㄕㄢ', 'ㄆㄛ']
WD.update({'蘑菇': ['ㄇㄛˊ', 'ㄍㄨ'], '艾粄': ['ㄞˋ', 'ㄅㄢˇ'], '蹭著': ['ㄘㄥˋ', '˙ㄓㄜ'],
           '蜿蜒': ['ㄨㄢ', 'ㄧㄢˊ'], '忐忑': ['ㄊㄢˇ', 'ㄊㄜˋ']})
WDMAX = max(len(w) for w in WD)
ZYT = D['ZYT']
CHAR_DEFAULT = {'著': '˙ㄓㄜ', '給': 'ㄍㄟˇ', '嗎': '˙ㄇㄚ', '啊': '˙ㄚ', '呀': '˙ㄧㄚ',
                '漂': 'ㄆㄧㄠˋ', '還': 'ㄏㄞˊ', '樂': 'ㄌㄜˋ', '覺': 'ㄐㄧㄠˋ',
                '長': 'ㄓㄤˇ', '種': 'ㄓㄨㄥˇ', '得': 'ㄉㄜˊ', '為': 'ㄨㄟˋ', '空': 'ㄎㄨㄥ',
                '看': 'ㄎㄢˋ', '地': 'ㄉㄧˋ', '的': '˙ㄉㄜ', '了': '˙ㄌㄜ', '麼': '˙ㄇㄜ',
                '呢': '˙ㄋㄜ', '什': 'ㄕㄣˊ', '沒': 'ㄇㄟˊ', '都': 'ㄉㄡ', '吐': 'ㄊㄨˇ',
                '把': 'ㄅㄚˇ', '分': 'ㄈㄣ', '當': 'ㄉㄤ', '圈': 'ㄑㄩㄢ', '肚': 'ㄉㄨˋ',
                '子': 'ㄗˇ', '頭': 'ㄊㄡˊ', '和': 'ㄏㄜˊ', '行': 'ㄒㄧㄥˊ', '重': 'ㄓㄨㄥˋ',
                '教': 'ㄐㄧㄠˋ', '少': 'ㄕㄠˇ', '更': 'ㄍㄥˋ', '乾': 'ㄍㄢ', '數': 'ㄕㄨˇ',
                '量': 'ㄌㄧㄤˋ', '薄': 'ㄅㄛˊ', '應': 'ㄧㄥ', '背': 'ㄅㄟˋ', '便': 'ㄅㄧㄢˋ',
                '處': 'ㄔㄨˋ', '發': 'ㄈㄚ', '差': 'ㄔㄚ', '朝': 'ㄔㄠˊ', '彈': 'ㄊㄢˊ',
                '藏': 'ㄘㄤˊ', '調': 'ㄉㄧㄠˋ', '轉': 'ㄓㄨㄢˇ', '載': 'ㄗㄞˋ', '露': 'ㄌㄨˋ',
                '薄荷': None}
CHAR_DEFAULT.pop('薄荷')
SUFFIX_NO = set('君孔孟老莊男女電原分種瓜棋太王公天母父弟才赤夫')
is_han = lambda c: '一' <= c <= '鿿'


def annotate(text, where):
    chars = list(text)
    n, out = len(chars), [None] * len(chars)
    i = 0
    while i < n:
        hit = 0
        for k in range(min(WDMAX, n - i), 1, -1):
            w = ''.join(chars[i:i + k])
            if w in WD and len(WD[w]) == k:
                for j, z in enumerate(WD[w]):
                    out[i + j] = z
                hit = k
                break
        if hit:
            i += hit
            continue
        ch = chars[i]
        if ch in ZYT:
            z = CHAR_DEFAULT.get(ch, ZYT[ch][0])
            if ch == '子' and i > 0 and is_han(chars[i - 1]) and not (i + 1 < n and is_han(chars[i + 1])) and chars[i - 1] not in SUFFIX_NO:
                z = '˙ㄗ'
            out[i] = z
        i += 1
    for k, ch in enumerate(chars):
        if is_han(ch) and out[k] is None:
            raise SystemExit(f'沒有注音：{ch}（{where}：{text}）')
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(chars)]


def word_zhuyin(word, where):
    return ' '.join(r['z'] for r in annotate(word, where))


def load_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def save_json(path, data):
    # 保留原檔縮排（各冊產生器 indent 1 或 2 不一），避免整檔 diff
    indent = 2
    try:
        with open(path, encoding='utf-8') as f:
            lines = [next(f) for _ in range(2)]
        indent = len(lines[1]) - len(lines[1].lstrip(' '))
    except Exception:
        pass
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=indent)
        f.write('\n')


def main():
    sentences = load_json(os.path.join(ROOT, 'data/expansion/board636-word-sentences.json'))
    sent_map = {}
    for e in sentences:
        key = (e['lesson'], e['word'])
        if key in sent_map:
            raise SystemExit(f'例句重複：{key}')
        if e['word'] not in e['text']:
            raise SystemExit(f'例句未含語詞：{key} {e["text"]}')
        sent_map[key] = e['text']

    stats = {'examples_added': 0, 'dictation_added': 0, 'zhuyin_filled': 0, 'lessons_touched': 0}
    for book in ALL_BOOKS:
        source = load_json(os.path.join(ROOT, f'data/expansion/{book}-source.json'))
        for src in source['lessons']:
            lesson_id = src['id']
            path = os.path.join(ROOT, f'public/content/{lesson_id}.json')
            if not os.path.exists(path):
                continue
            lesson = load_json(path)
            changed = False
            if book in BOOKS_14:
                words = src.get('words') or []
                write = src.get('write') or []
                if not lesson.get('examples'):
                    examples = []
                    for w in words:
                        text = sent_map.get((lesson_id, w))
                        if text is None:
                            raise SystemExit(f'缺例句：{lesson_id} {w}')
                        examples.append({
                            'id': f'{lesson_id}:example-word:{w}',
                            'target': w,
                            'text': text,
                            'ruby': annotate(text, f'{lesson_id} 例句 {w}'),
                        })
                    lesson['examples'] = examples
                    stats['examples_added'] += len(examples)
                    changed = True
                if not lesson.get('dictation'):
                    char_map = {c['char']: c for c in lesson['chars']}
                    dictation = []
                    for ch in write:
                        c = char_map.get(ch)
                        if c is None or not c.get('sentences'):
                            raise SystemExit(f'書寫字缺字例句：{lesson_id} {ch}')
                        line = c['sentences'][0]['text']
                        if not line.endswith(('。', '？', '！')):
                            line += '。'
                        dictation.append({
                            'id': f'{lesson_id}:dictation-char:{ch}',
                            'type': 'dictation',
                            'target': ch,
                            'line': f'{line}（{ch}{c["zhuyin"]}）',
                            'zhuyin': c['zhuyin'],
                        })
                    for w in words:
                        text = sent_map[(lesson_id, w)]
                        dictation.append({
                            'id': f'{lesson_id}:dictation-word:{w}',
                            'type': 'dictation',
                            'target': w,
                            'line': f'{text}（語詞：{w}）',
                            'zhuyin': word_zhuyin(w, f'{lesson_id} 聽寫 {w}'),
                        })
                    lesson['dictation'] = dictation
                    stats['dictation_added'] += len(dictation)
                    changed = True
            for entry in lesson.get('dictation') or []:
                if not entry.get('zhuyin'):
                    entry['zhuyin'] = word_zhuyin(entry['target'], f'{lesson_id} 補注音 {entry["target"]}')
                    stats['zhuyin_filled'] += 1
                    changed = True
            if changed:
                save_json(path, lesson)
                stats['lessons_touched'] += 1
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == '__main__':
    main()
