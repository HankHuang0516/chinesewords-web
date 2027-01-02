"""看板 #829：標音產生器修正（詞表覆寫＋語法規則）與擋下檢查。

根因：data/zhuyin-dict.json 詞表查不到時，產生器套單字第一個音／該課音，
音樂、睡覺、互相、長大、荷花等因此標錯；得/地/著/子/個等語法輕聲、
連詞「和」也沒有全站一致規則。

規則（教育部辭典）：
- 詞表覆寫 data/ruby-word-overrides.json（含荷花ㄏㄜˊ、薄荷ㄅㄛˋ˙ㄏㄜ；只放完整詞，
  從句子中間切出來的寫整段，如排成長龍／受到處罰／奪目的，見 docs/ruby/board829-regression.md）：
  最長詞優先，詞表有依據才標；覆寫同時寫回 zhuyin-dict.json 的 WD，
  各 build_*.py 產生器下次產生時直接用對的詞音，不再套第一個音。
- 語法輕聲（先查辭典：zhuyin-dict WD／覆寫表有蓋住這個字的詞就照辭典，
  如地球／睡著／祥和；沒有才用文法規則）：補語得˙ㄉㄜ、副詞地˙ㄉㄜ、助詞著˙ㄓㄜ、詞尾子˙ㄗ、
  量詞個˙ㄍㄜ（整個/各個/個人ㄍㄜˋ 例外，見覆寫表）。
- 「和」當「跟、與」用時全站一律ㄏㄢˋ（句首、引號旁也是；照老師錄音，總指揮 2027-01-01 定案，不分冊）；
  和平/溫和/和氣/和好/祥和/調和/和尚等詞ㄏㄜˊ，其他音（和麵、唱和、暖和、和牌）照《簡編本》。
- 康軒二上（kangxuan-g2-a-*，看板卡1546注音逐字核）照簡編本首列：家裡ㄌㄧˇ、謝謝ㄒㄧㄝˋㄒㄧㄝˋ、漂亮ㄌㄧㄤˋ、長鼻子ㄔㄤˊ、圍著˙ㄓㄜ、舞臺ㄨˇㄊㄞˊ。
- 疊字親屬稱謂等詞彙輕聲見覆寫表（媽媽/奶奶/爺爺…）。

用法：
  python3 tools/fix_ruby.py .           # 套用到 public/content 與 data/expansion 的 ruby
  python3 tools/fix_ruby.py . --check   # 只檢查：有舊錯標音就 exit 1（擋下檢查）
排句題（拼句 stem「把…排成正確的句子」）照詞切：以詞表最長匹配切分答案句，
切點落在詞中間即擋下（--check）／重切（套用時重寫 stem 與 options）。
"""
import json, os, re, sys, glob

root = sys.argv[1] if len(sys.argv) > 1 else '.'
CHECK = '--check' in sys.argv
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shared_data import load_shared_json, save_volume_patch
# 原檔覆寫全站適用；.d 每冊覆寫只套本冊課檔（看板卡 1571：各冊只寫自己檔，
# 如康軒三上肚子ㄉㄨˇ／落下ㄌㄠˋ 不得套到翰林等其他冊的ㄉㄨˋ／ㄌㄨㄛˋ）。
OV = json.load(open(os.path.join(root, 'data/ruby-word-overrides.json'), encoding='utf-8'))
OV_BY_VOLUME = {}
_ov_dir = os.path.join(root, 'data/ruby-word-overrides.d')
if os.path.isdir(_ov_dir):
    for _name in sorted(os.listdir(_ov_dir)):
        if _name.endswith('.json'):
            OV_BY_VOLUME[_name[:-5]] = json.load(open(os.path.join(_ov_dir, _name), encoding='utf-8'))
D = load_shared_json('data/zhuyin-dict.json', root)
WD = dict(D['WD']); WD.update(OV)
# 看板卡 1571：新冊詞在 data/zhuyin-dict.d/<冊>.json（如康軒三上「溼地」）。
# 只拿來當文法規則的辭典例外（dict_covers），不進全域切詞/覆寫，
# 免得新冊詞改掉別冊排句切法（容易/介紹曾讓兩處排句切斷詞誤報）。
EXTRA_WD = {}
for _p in sorted(glob.glob(os.path.join(root, 'data/zhuyin-dict.d/*.json'))):
    EXTRA_WD.update(json.load(open(_p, encoding='utf-8')).get('WD') or {})
# 排句切詞只用原檔詞表：.d 新冊詞進全域切詞會讓別冊排句誤報切斷詞（容易/介紹）。
WD_SEG = dict(json.load(open(os.path.join(root, 'data/zhuyin-dict.json'), encoding='utf-8'))['WD']); WD_SEG.update(OV)
MAXW = max([len(w) for w in WD] + [len(w) for ov in OV_BY_VOLUME.values() for w in ov])
# 簡編本（2026-12-23 起的標準）：有收的詞蓋住的字照詞，不套文法規則（瓜子 ㄗˇ 不是 ˙ㄗ）
CONCISED = set(json.load(open(os.path.join(root, 'data/ruby-concised.json'), encoding='utf-8'))['words'])
isHan = lambda c: '一' <= c <= '鿿'
# 語法規則例外（詞彙義，覆寫表優先於規則；這裡只擋單字規則誤傷）
DE_KEEP = set('意到獎知罪')          # 得意/得到/得獎/得知/得罪 的得ㄉㄜˊ
DI_NOUN = set('上下方圖址震區面毯瓜鐵形道主名獄盤勢質帶段基窖牢雷皮契勤攤痞磚標產處利步界貌層殼軸線坪')  # 地X 名詞
ZHE_KEEP = set('名作稱急火迷陸手重想落實意力墨書錄述譯者裝眼')  # 著名/著急/著陸…
ZI_KEEP = {'王子','仙子','蓮子','君子','孔子','孟子','老子','莊子','才子','天子','太子','赤子','女子','男子','母子','父子'}
GE_MEASURE_PREV = set('一二三四五六七八九十百千萬幾每這那哪兩半')
HE_WORD = {'和諧','和緩','溫和','柔和','和藹','和平','和氣','和好','和尚','和風','和暖','和煦','和睦','和解','和悅','和美','和順','和暢','和樂','和音','和弦','和聲','和鳴','和局','和棋','和衣','和盤','和衷','和顏','和事','和麵','和稀','和詩','和歌','和牌',
           '和談','和善','和協','和婉','言和','飽和','緩和','謙和','諧和','共和','隨和','融和','議和','零和','唱和','附和','攪和','攙和','暖和'}
# 兩個字會跟「颱風和」「父親和」「天氣和」撞在一起的，用整個詞認
HE_LONG = ('風和日麗','風和日暖','親和力','心平氣和','政通人和','地利人和','安和樂利','曲高和寡')

CONCISED_FIRST = {'家裡': 'ㄐㄧㄚ.ㄌㄧˇ', '謝謝': 'ㄒㄧㄝˋ.ㄒㄧㄝˋ', '漂亮': 'ㄆㄧㄠˋ.ㄌㄧㄤˋ',
                  '長鼻子': 'ㄔㄤˊ.ㄅㄧˊ.˙ㄗ', '圍著': 'ㄨㄟˊ.˙ㄓㄜ', '舞臺': 'ㄨˇ.ㄊㄞˊ'}
def fix_ruby(ruby, concised_first=False, volume_ov=None):
    """ruby: [{c,z}] -> (new_ruby, changes[(pos,char,old,new)])"""
    chars = [r['c'] for r in ruby]
    out = [r.get('z') for r in ruby]
    n = len(chars); covered = [False]*n; changes = []
    local_ov = {**(CONCISED_FIRST if concised_first else {}), **(volume_ov or {})}
    def setz(i, z):
        if out[i] != z and out[i] is not None:
            changes.append((i, chars[i], out[i], z)); out[i] = z
    # 1) 詞表覆寫（最長優先）
    i = 0
    while i < n:
        hit = 0
        for k in range(min(MAXW, n-i), 1, -1):
            w = ''.join(chars[i:i+k])
            if w == '個人' and i > 0 and chars[i-1] in GE_MEASURE_PREV:
                continue   # 一個｜人、每個｜人：不是「個人」這個詞；ㄍㄜˋ／˙ㄍㄜ 課文兩種都有，規則不改
            if w in local_ov or w in OV:
                for j, z in enumerate((local_ov.get(w) or OV[w]).split('.')):
                    setz(i+j, z); covered[i+j] = True
                hit = k; break
        i += hit if hit else 1
    # 2) 語法規則（未被詞表覆蓋處；辭典有蓋住這個字的詞就照辭典、不套文法）
    def dict_covers(i):
        for a in range(max(0, i - MAXW + 1), i + 1):
            for k in range(2, min(MAXW, n - a) + 1):
                if a + k > i and (''.join(chars[a:a+k]) in WD or ''.join(chars[a:a+k]) in EXTRA_WD or ''.join(chars[a:a+k]) in CONCISED):
                    return True
        return False
    def in_long(i):
        text = ''.join(chars)
        return any(text.startswith(w, i - w.index('和')) for w in HE_LONG if i >= w.index('和'))
    for i, ch in enumerate(chars):
        if covered[i] or out[i] is None or not isHan(ch):
            continue
        if ch in '地得著和子個待挑' and dict_covers(i):
            continue
        prev = chars[i-1] if i > 0 else ''
        nxt = chars[i+1] if i+1 < n else ''
        if ch == '得' and isHan(prev) and nxt not in DE_KEEP and prev not in '須非必':
            setz(i, '˙ㄉㄜ')
        elif ch == '地' and isHan(prev) and nxt not in DI_NOUN:
            setz(i, '˙ㄉㄜ')
        elif ch == '著' and isHan(prev) and nxt not in ZHE_KEEP and not (prev == '穿' and not isHan(nxt)):
            setz(i, '˙ㄓㄜ')
        elif ch == '子' and isHan(prev) and not isHan(nxt) and (prev+ch) not in ZI_KEEP:
            setz(i, '˙ㄗ')
        elif ch == '個' and prev in GE_MEASURE_PREV and nxt != '人':
            setz(i, '˙ㄍㄜ')
        elif ch == '和' and n > 1 and (ch+nxt) not in HE_WORD and (prev+ch) not in HE_WORD and not in_long(i):
            setz(i, 'ㄏㄢˋ')
        elif ch == '挑' and nxt in '了選鞋貨':
            setz(i, 'ㄊㄧㄠ')
        elif ch == '待' and nxt in '了在':
            setz(i, 'ㄉㄞ')
    return [{'c': chars[i], 'z': out[i]} for i in range(n)], changes

def segment(text):
    """照詞切：詞表最長匹配，標點黏在前一段。回傳切段 list。"""
    parts, i, buf = [], 0, ''
    han = [c for c in text]
    while i < len(han):
        if not isHan(han[i]):
            buf += han[i]; i += 1
            if buf.strip('，。！？、；：「」『』（）…—'):
                parts.append(buf); buf = ''
            continue
        hit = None
        for k in range(min(MAXW, len(han)-i), 1, -1):
            w = ''.join(han[i:i+k])
            if w in WD_SEG and all(isHan(c) for c in w):
                hit = w; break
        if hit:
            if buf: parts.append(buf); buf = ''
            parts.append(hit); i += len(hit)
        else:
            buf += han[i]; i += 1
            if len(buf) >= 2:
                parts.append(buf); buf = ''
    if buf: parts.append(buf)
    # 合併過短段（單字）到鄰段，維持 3 段左右
    while len(parts) > 3:
        j = min(range(len(parts)), key=lambda x: len(parts[x]))
        if j == 0: parts[1] = parts[0] + parts[1]; del parts[0]
        else: parts[j-1] += parts[j]; del parts[j]
    return parts

def cut_breaks_word(pieces, answer):
    """切點是否切斷詞表詞：任一切點落在一個詞表詞的內部即 True。"""
    bounds, pos = set(), 0
    for p in pieces[:-1]:
        pos += len(p); bounds.add(pos)
    i = 0
    while i < len(answer):
        hit = 0
        for k in range(min(MAXW, len(answer)-i), 1, -1):
            if answer[i:i+k] in WD_SEG:
                hit = k; break
        if hit:
            for b in bounds:
                if i < b < i+hit:
                    return True
            i += hit
        else:
            i += 1
    return False

STEM_RE = re.compile(r'^(.*(?:把「|排成正確的句子：))(.+?)((?:」排成正確的句子。?)|)$')
def fix_stem(obj):
    stem = obj.get('stem', '')
    m = STEM_RE.match(stem)
    if not m:
        return None
    pieces = m.group(2).split('／')
    answer = (obj.get('sentence') or obj.get('answer', '')).rstrip('。')
    if not answer or sorted(''.join(pieces)) != sorted(answer):
        answer = ''.join(pieces)
    if sorted(pieces) == sorted(segment(answer)):
        return None
    # 切段是打亂順序的：先依答案順序還原切點，切點沒落在詞內就不算切斷詞
    rest, bounds, pos = list(pieces), [], 0
    while rest and pos < len(answer):
        hit = next((p for p in rest if answer.startswith(p, pos)), None)
        if hit is None:
            break
        rest.remove(hit); pos += len(hit)
        if rest:
            bounds.append(pos)
    if not rest and pos == len(answer):
        i = 0
        while i < len(answer):
            hit = 0
            for k in range(min(MAXW, len(answer)-i), 1, -1):
                if answer[i:i+k] in WD_SEG:
                    hit = k; break
            if hit:
                if any(i < b < i+hit for b in bounds):
                    break
                i += hit
            else:
                i += 1
        else:
            return None
    # 切點以答案句為準：把 stem 切段依答案順序還原後檢查
    if not cut_breaks_word(pieces, answer) and ''.join(pieces) == answer:
        return None
    # 舊切法：答案被等分硬切時切點落在詞內 -> 照詞重切答案
    bounds, pos = [], 0
    for p in pieces[:-1]:
        pos += len(p); bounds.append(pos)
    # 用答案長度等分切點近似舊切點位置檢查切斷詞
    old_bounds = [round(len(answer) * (i+1) / len(pieces)) for i in range(len(pieces)-1)]
    def breaks(bs):
        i = 0
        while i < len(answer):
            hit = 0
            for k in range(min(MAXW, len(answer)-i), 1, -1):
                if answer[i:i+k] in WD_SEG:
                    hit = k; break
            if hit:
                if any(i < b < i+hit for b in bs):
                    return True
                i += hit
            else:
                i += 1
        return False
    new_pieces = segment(answer)
    if sorted(pieces) == sorted(new_pieces):
        return None
    if breaks([sum(len(x) for x in new_pieces[:i+1]) for i in range(len(new_pieces)-1)]):
        return ('UNFIXABLE', pieces, new_pieces)
    return (pieces, new_pieces)

CARD_READING = {'嗎': '˙ㄇㄚ', '給': 'ㄍㄟˇ', '著': '˙ㄓㄜ'}
UNFIT_WORDS = {'嗎啡', '再嫁', '捉拿', '可憐蟲', '吸菸', '菸蒂'}
problems, total_changes, files_changed = [], 0, 0
targets = sorted(glob.glob(os.path.join(root, 'public/content/*.json')) +
                 glob.glob(os.path.join(root, 'data/expansion/**/*.json'), recursive=True))
for path in targets:
    try:
        data = json.load(open(path, encoding='utf-8'))
    except Exception:
        continue
    changed = [0]
    def walk(o):
        if isinstance(o, dict):
            if isinstance(o.get('ruby'), list) and o['ruby'] and isinstance(o['ruby'][0], dict) and 'c' in o['ruby'][0]:
                _vol = next((v for v in OV_BY_VOLUME if os.path.basename(path).startswith(v + '-')), None)
                new, ch = fix_ruby(o['ruby'], os.path.basename(path).startswith('kangxuan-g2-a-'), OV_BY_VOLUME.get(_vol))
                if ch:
                    total = ''.join(r['c'] for r in o['ruby'])
                    for pos, c, old, newz in ch:
                        problems.append(f"{os.path.basename(path)} {total} {c} {old}->{newz}")
                    changed[0] += len(ch)
                    if not CHECK:
                        o['ruby'] = new
            # quiz-01：待了五分鐘的待讀ㄉㄞ，題幹同步改音
            if '選出讀ㄉㄞˋ的字' in str(o.get('stem', '')) and '待' in str(o.get('sentence', '')):
                problems.append(f"{os.path.basename(path)} quiz-01 題幹 ㄉㄞˋ->ㄉㄞ")
                changed[0] += 1
                if not CHECK:
                    o['stem'] = o['stem'].replace('選出讀ㄉㄞˋ的字', '選出讀ㄉㄞ的字')
            if isinstance(o.get('line'), str):
                for old, new in [('荷花開得好美。（荷ㄏㄜˋ）', '荷花開得好美。（荷ㄏㄜˊ）'),
                                 ('待了五分鐘。（待ㄉㄞˋ）', '待了五分鐘。（待ㄉㄞ）')]:
                    if old in o['line']:
                        problems.append(f"{os.path.basename(path)} 聽寫 {old}->{new}")
                        changed[0] += 1
                        if not CHECK:
                            o['line'] = o['line'].replace(old, new)
            # 「荷」定案（Mac/值班 2026-12-22）：翰林二下第2課整課荷花/荷葉，
            # 字卡主音ㄏㄜˊ、念的詞「荷，荷花的荷」、代表詞荷花/荷葉；薄荷ㄅㄛˋ˙ㄏㄜ不錄。
            if o.get('char') == '荷' and o.get('say') == '荷，薄荷的荷':
                problems.append(f"{os.path.basename(path)} 荷字卡 薄荷->荷花/荷葉 主音ㄏㄜˊ")
                changed[0] += 1
                if not CHECK:
                    o['zhuyin'] = 'ㄏㄜˊ'
                    o['mainWord'] = ['荷花', 'ㄏㄜˊ.ㄏㄨㄚ']
                    o['moreWords'] = [['荷葉', 'ㄏㄜˊ.ㄧㄝˋ']]
                    o['otherReadings'] = [['˙ㄏㄜ', ['薄荷']]]
                    o['words'] = [{'w': '荷花', 'ruby': [{'c': '荷', 'z': 'ㄏㄜˊ'}, {'c': '花', 'z': 'ㄏㄨㄚ'}]},
                                  {'w': '荷葉', 'ruby': [{'c': '荷', 'z': 'ㄏㄜˊ'}, {'c': '葉', 'z': 'ㄧㄝˋ'}]}]
                    o['say'] = '荷，荷花的荷'
            # 生字卡（12/24）：①總指揮 12/14 在 build_lessons.py 定的讀音（嗎˙ㄇㄚ、給ㄍㄟˇ、著˙ㄓㄜ）三個版本都要一樣，
            # 南一、翰林的產生器沒套到，卡上寫嗎ㄇㄚˇ、給ㄐㄧˇ、著ㄓㄨˋ，跟同一課的「好嗎、給我、看著」對不起來。
            # ②字庫帶進來、不適合小學生的詞（build_lessons.py CLEAR_WORDS 只清了康軒）不當代表詞，也不進搜尋。
            if o.get('char') in CARD_READING and isinstance(o.get('words'), list):
                want = CARD_READING[o['char']]
                used = {r['z'] for w in o['words'] for r in w['ruby'] if r['c'] == o['char']}
                if o.get('zhuyin') != want and used == {want}:
                    problems.append(f"{os.path.basename(path)} 生字卡 {o['char']} {o.get('zhuyin')}->{want}")
                    changed[0] += 1
                    if not CHECK:
                        o['zhuyin'] = want
                        o['otherReadings'] = [x for x in o.get('otherReadings') or [] if (x[0] if isinstance(x, list) else x) != want]
            if 'char' in o and isinstance(o.get('words'), list) and o['words']:
                bad = sorted({w for w in [(o.get('mainWord') or [None])[0], *[m[0] for m in o.get('moreWords') or []], *(o.get('textbookWords') or [])] if w in UNFIT_WORDS})
                if bad:
                    problems.append(f"{os.path.basename(path)} 生字卡 {o['char']} 不適合的詞 {'、'.join(bad)}")
                    changed[0] += 1
                    if not CHECK:
                        first = o['words'][0]
                        if (o.get('mainWord') or [None])[0] in UNFIT_WORDS:
                            o['mainWord'] = [first['w'], '.'.join(r['z'] or '' for r in first['ruby'])]
                        o['moreWords'] = [m for m in o.get('moreWords') or [] if m[0] not in UNFIT_WORDS]
                        kept = [w for w in o.get('textbookWords') or [] if w not in UNFIT_WORDS]
                        if o.get('textbookWords') and not kept:
                            kept = [first['w']]
                        o['textbookWords'] = kept
            # 整句選項排句：answer 必須是選項內的正解（亂序拼接不算）
            if (isinstance(o.get('options'), list) and isinstance(o.get('answer'), str)
                    and len(o['answer']) > 1 and o['answer'] not in o['options']
                    and any(len(str(x)) > 1 for x in o['options'])):
                m0 = STEM_RE.match(o.get('stem', ''))
                pcs = m0.group(2).split('／') if m0 else []
                dot = '。' if any(str(x).endswith('。') for x in o['options']) else ''
                correct = pcs[2] + pcs[0] + pcs[1] + dot if len(pcs) == 3 else None
                if correct in o['options']:
                    problems.append(f"{os.path.basename(path)} 排句 answer 不在選項 {o['answer']} -> {correct}")
                    changed[0] += 1
                    if not CHECK:
                        o['answer'] = correct
            stem_fix = fix_stem(o) if 'stem' in o else None
            if stem_fix:
                if stem_fix[0] == 'UNFIXABLE':
                    problems.append(f"{os.path.basename(path)} 排句切斷詞無法重切 {stem_fix[1]}")
                else:
                    pieces, new_pieces = stem_fix
                    problems.append(f"{os.path.basename(path)} 排句切斷詞 {'／'.join(pieces)} -> {'／'.join(new_pieces)}")
                    changed[0] += 1
                    if not CHECK:
                        m = STEM_RE.match(o['stem'])
                        scrambled = new_pieces[1:] + new_pieces[:1] if len(new_pieces) > 1 else new_pieces
                        o['stem'] = m.group(1) + '／'.join(scrambled) + m.group(3)
                        # 單字選項題型（如翰林五 quizzes：answer=target 字）只重切 stem，
                        # 不改 options/answer 格式；整句選項題型才同步 options 與正解。
                        if (isinstance(o.get('options'), list) and len(new_pieces) == 3
                                and any(len(str(x)) > 1 for x in o['options'])):
                            a = ''.join(new_pieces)
                            p = new_pieces
                            dot = '。' if any(str(x).endswith('。') for x in o['options']) else ''
                            o['options'] = [p[1] + p[2] + p[0] + dot, p[2] + p[0] + p[1] + dot,
                                            a + dot, p[1] + p[0] + p[2] + dot]
                            if 'answer' in o:
                                o['answer'] = a + dot
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(data)
    if changed[0]:
        total_changes += changed[0]; files_changed += 1
        if not CHECK:
            lines = open(path, encoding='utf-8').readlines()
            indent = len(lines[1]) - len(lines[1].lstrip()) if len(lines) > 1 else 1
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=indent or 1)
                f.write('\n')

# 生字卡逐張定稿（data/card-fixes.json）
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fix_cards
card_problems = fix_cards.run(root, CHECK)
problems += card_problems; files_changed += 0 if CHECK else len(card_problems)
# 生字頁的幾畫、筆順、另一個讀音（data/stroke-fixes.json、data/other-readings.json）
import fix_char_pages
page_problems = fix_char_pages.run(root, CHECK)
problems += page_problems; files_changed += 0 if CHECK else len(page_problems)

if CHECK:
    if problems:
        print(f'FAIL ruby/排句檢查：{len(problems)} 處舊錯（例：音樂ㄌㄜˋ、睡覺ㄐㄩㄝˊ、互相ㄒㄧㄤˋ、長大ㄔㄤˊ、荷花ㄏㄜˋ、得/地/著/子/個輕聲、和連詞、排句切斷詞）')
        for p in problems[:30]:
            print(' ', p)
        sys.exit(1)
    print('PASS ruby/排句檢查：0 處舊錯')
else:
    # 覆寫寫回詞表，產生器下次直接用對的詞音
    save_volume_patch('data/zhuyin-dict.json', 'ruby-overrides', {'WD': OV}, root)
    print(f'套用完成：{files_changed} 檔、{total_changes} 處修正；詞表覆寫 {len(OV)} 詞已寫 data/zhuyin-dict.d/ruby-overrides.json')
    for p in problems[:20]:
        print(' ', p)
