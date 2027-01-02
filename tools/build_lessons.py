"""把 data/k1-lessons.json（字庫）＋ tools/content_src.py（我們寫的教材）合成每課的 JSON 和計畫書。
用法（在 repo 根目錄）：python3 -I tools/build_lessons.py .
輸出：public/content/k1-0N.json、docs/lessons/k1-0N.md、docs/review-zhuyin.md；檢查不過就 exit 1。
改教材只改 tools/content_src.py，再跑這支；不要手改 public/content 的 JSON。"""
import json, re, sys, os, importlib.util
from shared_data import load_shared_json, update_content_index_volume
root = sys.argv[1]
spec = importlib.util.spec_from_file_location('content_src', os.path.join(root, 'tools/content_src.py'))
C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
base = json.load(open(os.path.join(root, 'data/k1-lessons.json'), encoding='utf-8'))
sys.path.insert(0, os.path.join(root, 'tools')); import stroke_source
STROKES = stroke_source.load(root)   # 筆順在課檔裡，重跑時照原樣帶著走
D = load_shared_json('data/zhuyin-dict.json', root)
WD = {w: z.split('.') for w, z in D['WD'].items()}
# 我們自己補的詞（教育部國語辭典讀法），跟網站字典衝突時以這裡為準
WD.update({'朋友': ['ㄆㄥˊ', '˙ㄧㄡ'], '小個子': ['ㄒㄧㄠˇ', 'ㄍㄜˋ', '˙ㄗ'], '這個': ['ㄓㄜˋ', '˙ㄍㄜ'],
           # 一下常用詞（教育部《國語辭典簡編本》讀法）：查不到詞典會退回單字第一讀音，樂/著等會標錯
           '看著': ['ㄎㄢˋ', '˙ㄓㄜ'], '唱著': ['ㄔㄤˋ', '˙ㄓㄜ'], '靠著': ['ㄎㄠˋ', '˙ㄓㄜ'],
           '跟著': ['ㄍㄣ', '˙ㄓㄜ'], '變得': ['ㄅㄧㄢˋ', '˙ㄉㄜ'], '跳得': ['ㄊㄧㄠˋ', '˙ㄉㄜ'],
           '長出': ['ㄓㄤˇ', 'ㄔㄨ'], '快樂': ['ㄎㄨㄞˋ', 'ㄌㄜˋ'], '風箏': ['ㄈㄥ', 'ㄓㄥ'],
           '時候': ['ㄕˊ', 'ㄏㄡˋ'], '知道': ['ㄓ', 'ㄉㄠˋ'], '怎麼': ['ㄗㄣˇ', '˙ㄇㄜ'],
           '乾淨': ['ㄍㄢ', 'ㄐㄧㄥˋ'], '清楚': ['ㄑㄧㄥ', 'ㄔㄨˇ'], '休息': ['ㄒㄧㄡ', 'ㄒㄧˊ'],
           '漂亮': ['ㄆㄧㄠˋ', 'ㄌㄧㄤˋ'], '好玩': ['ㄏㄠˇ', 'ㄨㄢˊ'], '上面': ['ㄕㄤˋ', 'ㄇㄧㄢˋ'],
           '後面': ['ㄏㄡˋ', 'ㄇㄧㄢˋ'], '外面': ['ㄨㄞˋ', 'ㄇㄧㄢˋ'], '出來': ['ㄔㄨ', 'ㄌㄞˊ'],
           '喜歡': ['ㄒㄧˇ', 'ㄏㄨㄢ'], '事情': ['ㄕˋ', 'ㄑㄧㄥˊ'], '有趣': ['ㄧㄡˇ', 'ㄑㄩˋ'],
           '好聽': ['ㄏㄠˇ', 'ㄊㄧㄥ'], '太陽': ['ㄊㄞˋ', 'ㄧㄤˊ'], '音樂會': ['ㄧㄣ', 'ㄩㄝˋ', 'ㄏㄨㄟˋ'],
           '回家': ['ㄏㄨㄟˊ', 'ㄐㄧㄚ'], '溫暖': ['ㄨㄣ', 'ㄋㄨㄢˇ'], '享受': ['ㄒㄧㄤˇ', 'ㄕㄡˋ'],
           '港口': ['ㄍㄤˇ', 'ㄎㄡˇ'], '門口': ['ㄇㄣˊ', 'ㄎㄡˇ'], '好像': ['ㄏㄠˇ', 'ㄒㄧㄤˋ'],
           '開始': ['ㄎㄞ', 'ㄕˇ'], '花園': ['ㄏㄨㄚ', 'ㄩㄢˊ'], '輕快': ['ㄑㄧㄥ', 'ㄎㄨㄞˋ'],
           '沒有': ['ㄇㄟˊ', 'ㄧㄡˇ'], '正在': ['ㄓㄥˋ', 'ㄗㄞˋ'], '安靜': ['ㄢ', 'ㄐㄧㄥˋ'], '重重': ['ㄓㄨㄥˋ', '˙ㄓㄨㄥ'],
           # 一下第二批 k1b-05～08 常用詞（教育部《國語辭典簡編本》讀法）
           '種子': ['ㄓㄨㄥˇ', '˙ㄗ'], '需要': ['ㄒㄩ', 'ㄧㄠˋ'], '於是': ['ㄩˊ', 'ㄕˋ'], '澆水': ['ㄐㄧㄠ', 'ㄕㄨㄟˇ'],
           '澆花': ['ㄐㄧㄠ', 'ㄏㄨㄚ'], '陽光': ['ㄧㄤˊ', 'ㄍㄨㄤ'], '放下': ['ㄈㄤˋ', 'ㄒㄧㄚˋ'], '放在': ['ㄈㄤˋ', 'ㄗㄞˋ'],
           '公園': ['ㄍㄨㄥ', 'ㄩㄢˊ'], '外公': ['ㄨㄞˋ', 'ㄍㄨㄥ'], '說話': ['ㄕㄨㄛ', 'ㄏㄨㄚˋ'], '陪伴': ['ㄆㄟˊ', 'ㄅㄢˋ'],
           '同伴': ['ㄊㄨㄥˊ', 'ㄅㄢˋ'], '跟班': ['ㄍㄣ', 'ㄅㄢ'], '班上': ['ㄅㄢ', 'ㄕㄤˋ'], '床上': ['ㄔㄨㄤˊ', 'ㄕㄤˋ'],
           '起床': ['ㄑㄧˇ', 'ㄔㄨㄤˊ'], '她們': ['ㄊㄚ', '˙ㄇㄣ'], '家家酒': ['ㄐㄧㄚ', 'ㄐㄧㄚ', 'ㄐㄧㄡˇ'],
           '卡片': ['ㄎㄚˇ', 'ㄆㄧㄢˋ'], '給你': ['ㄍㄟˇ', 'ㄋㄧˇ'], '給我': ['ㄍㄟˇ', 'ㄨㄛˇ'], '給您': ['ㄍㄟˇ', 'ㄋㄧㄣˊ'],
           '寫卡片': ['ㄒㄧㄝˇ', 'ㄎㄚˇ', 'ㄆㄧㄢˋ'], '歡喜': ['ㄏㄨㄢ', 'ㄒㄧˇ'], '您好': ['ㄋㄧㄣˊ', 'ㄏㄠˇ'],
           '牛奶': ['ㄋㄧㄡˊ', 'ㄋㄞˇ'], '作夢': ['ㄗㄨㄛˋ', 'ㄇㄥˋ'], '好夢': ['ㄏㄠˇ', 'ㄇㄥˋ'], '夢裡': ['ㄇㄥˋ', 'ㄌㄧˇ'],
           '躺下': ['ㄊㄤˇ', 'ㄒㄧㄚˋ'], '躺著': ['ㄊㄤˇ', '˙ㄓㄜ'], '自己': ['ㄗˋ', 'ㄐㄧˇ'], '變成': ['ㄅㄧㄢˋ', 'ㄔㄥˊ'],
           '變大': ['ㄅㄧㄢˋ', 'ㄉㄚˋ'], '完成': ['ㄨㄢˊ', 'ㄔㄥˊ'], '棉花糖': ['ㄇㄧㄢˊ', 'ㄏㄨㄚ', 'ㄊㄤˊ'],
           '黑白': ['ㄏㄟ', 'ㄅㄞˊ'], '天鵝': ['ㄊㄧㄢ', 'ㄜˊ'], '白鵝': ['ㄅㄞˊ', 'ㄜˊ'], '得到': ['ㄉㄜˊ', 'ㄉㄠˋ'],
           '更加': ['ㄍㄥˋ', 'ㄐㄧㄚ'], '更大': ['ㄍㄥˋ', 'ㄉㄚˋ'], '天亮': ['ㄊㄧㄢ', 'ㄌㄧㄤˋ'],
           '雨鞋': ['ㄩˇ', 'ㄒㄧㄝˊ'], '下雨': ['ㄒㄧㄚˋ', 'ㄩˇ'], '一雙': ['ㄧ', 'ㄕㄨㄤ'], '雙手': ['ㄕㄨㄤ', 'ㄕㄡˇ'],
           '穿鞋': ['ㄔㄨㄢ', 'ㄒㄧㄝˊ'], '穿上': ['ㄔㄨㄢ', 'ㄕㄤˋ'], '水滴': ['ㄕㄨㄟˇ', 'ㄉㄧ'], '雨滴': ['ㄩˇ', 'ㄉㄧ'],
           '遊戲': ['ㄧㄡˊ', 'ㄒㄧˋ'], '遊玩': ['ㄧㄡˊ', 'ㄨㄢˊ'], '一顆': ['ㄧ', 'ㄎㄜ'], '兩顆': ['ㄌㄧㄤˇ', 'ㄎㄜ'],
           '珍珠': ['ㄓㄣ', 'ㄓㄨ'], '落下': ['ㄌㄨㄛˋ', 'ㄒㄧㄚˋ'], '落在': ['ㄌㄨㄛˋ', 'ㄗㄞˋ'], '水面': ['ㄕㄨㄟˇ', 'ㄇㄧㄢˋ'],
           '裡面': ['ㄌㄧˇ', 'ㄇㄧㄢˋ'], '金魚': ['ㄐㄧㄣ', 'ㄩˊ'], '魚缸': ['ㄩˊ', 'ㄍㄤ'], '水缸': ['ㄕㄨㄟˇ', 'ㄍㄤ'],
           '金光': ['ㄐㄧㄣ', 'ㄍㄨㄤ'], '游水': ['ㄧㄡˊ', 'ㄕㄨㄟˇ'],
           # 一下第三批 k1b-09～12 常用詞（教育部《國語辭典簡編本》讀法）
           '彩虹': ['ㄘㄞˇ', 'ㄏㄨㄥˊ'], '國王': ['ㄍㄨㄛˊ', 'ㄨㄤˊ'], '國小': ['ㄍㄨㄛˊ', 'ㄒㄧㄠˇ'],
           '掃地': ['ㄙㄠˇ', 'ㄉㄧˋ'], '掃除': ['ㄙㄠˇ', 'ㄔㄨˊ'], '除夕': ['ㄔㄨˊ', 'ㄒㄧˋ'],
           '洗手': ['ㄒㄧˇ', 'ㄕㄡˇ'], '洗澡': ['ㄒㄧˇ', 'ㄗㄠˇ'], '小馬': ['ㄒㄧㄠˇ', 'ㄇㄚˇ'],
           '馬車': ['ㄇㄚˇ', 'ㄔㄜ'], '低頭': ['ㄉㄧ', 'ㄊㄡˊ'], '刷牙': ['ㄕㄨㄚ', 'ㄧㄚˊ'],
           '大樹': ['ㄉㄚˋ', 'ㄕㄨˋ'], '樹葉': ['ㄕㄨˋ', 'ㄧㄝˋ'], '葉子': ['ㄧㄝˋ', '˙ㄗ'],
           '認識': ['ㄖㄣˋ', 'ㄕˋ'], '認真': ['ㄖㄣˋ', 'ㄓㄣ'], '送給': ['ㄙㄨㄥˋ', 'ㄍㄟˇ'],
           '草地': ['ㄘㄠˇ', 'ㄉㄧˋ'], '地上': ['ㄉㄧˋ', 'ㄕㄤˋ'], '變化': ['ㄅㄧㄢˋ', 'ㄏㄨㄚˋ'],
           '化妝': ['ㄏㄨㄚˋ', 'ㄓㄨㄤ'], '長線': ['ㄔㄤˊ', 'ㄒㄧㄢˋ'], '升起': ['ㄕㄥ', 'ㄑㄧˇ'],
           '神奇': ['ㄕㄣˊ', 'ㄑㄧˊ'], '神仙': ['ㄕㄣˊ', 'ㄒㄧㄢ'], '好奇': ['ㄏㄠˋ', 'ㄑㄧˊ'],
           '跑步': ['ㄆㄠˇ', 'ㄅㄨˋ'], '跳高': ['ㄊㄧㄠˋ', 'ㄍㄠ'], '每天': ['ㄇㄟˇ', 'ㄊㄧㄢ'],
           '每個人': ['ㄇㄟˇ', '˙ㄍㄜ', 'ㄖㄣˊ'], '一件': ['ㄧ', 'ㄐㄧㄢˋ'], '故事': ['ㄍㄨˋ', 'ㄕˋ'],
           '心情': ['ㄒㄧㄣ', 'ㄑㄧㄥˊ'], '生日': ['ㄕㄥ', 'ㄖˋ'], '日子': ['ㄖˋ', '˙ㄗ'],
           '今天': ['ㄐㄧㄣ', 'ㄊㄧㄢ'], '今年': ['ㄐㄧㄣ', 'ㄋㄧㄢˊ'], '記得': ['ㄐㄧˋ', '˙ㄉㄜ'],
           '記住': ['ㄐㄧˋ', 'ㄓㄨˋ'], '時間': ['ㄕˊ', 'ㄐㄧㄢ'], '道路': ['ㄉㄠˋ', 'ㄌㄨˋ'],
           '好嗎': ['ㄏㄠˇ', '˙ㄇㄚ'], '是嗎': ['ㄕˋ', '˙ㄇㄚ'], '學生': ['ㄒㄩㄝˊ', 'ㄕㄥ'],
           '上學': ['ㄕㄤˋ', 'ㄒㄩㄝˊ'], '收到': ['ㄕㄡ', 'ㄉㄠˋ'], '收好': ['ㄕㄡ', 'ㄏㄠˇ'],
           '一張': ['ㄧ', 'ㄓㄤ'], '張開': ['ㄓㄤ', 'ㄎㄞ'], '祝福': ['ㄓㄨˋ', 'ㄈㄨˊ'],
           '幸福': ['ㄒㄧㄥˋ', 'ㄈㄨˊ'], '第一': ['ㄉㄧˋ', 'ㄧ'], '一次': ['ㄧ', 'ㄘˋ'],
           '這次': ['ㄓㄜˋ', 'ㄘˋ'], '謝謝': ['ㄒㄧㄝˋ', '˙ㄒㄧㄝ'], '多謝': ['ㄉㄨㄛ', 'ㄒㄧㄝˋ'],
           '電燈': ['ㄉㄧㄢˋ', 'ㄉㄥ'], '燈光': ['ㄉㄥ', 'ㄍㄨㄤ'], '前面': ['ㄑㄧㄢˊ', 'ㄇㄧㄢˋ'],
           '向前': ['ㄒㄧㄤˋ', 'ㄑㄧㄢˊ'], '一點': ['ㄧ', 'ㄉㄧㄢˇ'], '點頭': ['ㄉㄧㄢˇ', 'ㄊㄡˊ'],
           '一半': ['ㄧ', 'ㄅㄢˋ'], '半天': ['ㄅㄢˋ', 'ㄊㄧㄢ'], '清水': ['ㄑㄧㄥ', 'ㄕㄨㄟˇ'],
           '停下': ['ㄊㄧㄥˊ', 'ㄒㄧㄚˋ'], '不停': ['ㄅㄨˋ', 'ㄊㄧㄥˊ'], '消息': ['ㄒㄧㄠ', 'ㄒㄧˊ'],
           '兒子': ['ㄦˊ', '˙ㄗ'], '魚兒': ['ㄩˊ', 'ㄦˊ'], '好吧': ['ㄏㄠˇ', '˙ㄅㄚ'],
           '走吧': ['ㄗㄡˇ', '˙ㄅㄚ'], '幫忙': ['ㄅㄤ', 'ㄇㄤˊ'], '幫你': ['ㄅㄤ', 'ㄋㄧˇ'],
           '加油': ['ㄐㄧㄚ', 'ㄧㄡˊ'], '加上': ['ㄐㄧㄚ', 'ㄕㄤˋ'], '慢慢': ['ㄇㄢˋ', '˙ㄇㄢ'],
           '慢走': ['ㄇㄢˋ', 'ㄗㄡˇ']})

# 生字讀音覆寫：資料裡的讀音不適合一年級（總指揮 12/14 查核），生字頁/注音以這裡為準
CHAR_ZHUYIN_OVERRIDE = {'著': '˙ㄓㄜ', '給': 'ㄍㄟˇ', '嗎': '˙ㄇㄚ', '更': 'ㄍㄥˋ'}
# 這些字的資料詞語不適合小朋友（嗎啡、再嫁、捉拿、可憐蟲等），mainWord/textbookWords 清掉
CLEAR_WORDS = set(CHAR_ZHUYIN_OVERRIDE) | {'再', '蟲', '拿'}
WDMAX = max(len(w) for w in WD)
ZYT = D['ZYT']
COURSE = {'和': 'ㄏㄢˋ'}
SAFE = set('一不了的上好大看啊裡分說那從下空兒地聽沒正身呢媽會過重風雨吃家把爸暖種於放奶弟都作得更漂亮妹戲落給太掃洗葉化奇跑日謝息吧嗎')  # 第三批：太/掃/洗/葉/化/奇/跑/日/謝/息/吧 在本批句子預設讀音都對  # 一下新增：這些字在本批句子裡預設讀音都對   # 這些字的預設讀音在本課程的句子裡都對，不列入核對   # 本課程裡「和」都是連接詞，台灣課本念ㄏㄢˋ
SUFFIX_NO = set('君孔孟老莊男女電原分種瓜棋太王公天母父弟才赤夫')
isHan = lambda c: '一' <= c <= '鿿'
REVIEW = []

def annotate(text, where):
    """回傳 [(字, 注音或None)]；文字裡的 字{注音} 是手動覆寫。"""
    chars, forced = [], {}
    i = 0
    while i < len(text):
        ch = text[i]
        if i + 1 < len(text) and text[i+1] == '{':
            j = text.index('}', i); forced[len(chars)] = text[i+2:j]; chars.append(ch); i = j + 1
        else:
            chars.append(ch); i += 1
    n, out, how = len(chars), [None]*len(chars), ['']*len(chars)
    i = 0
    while i < n:
        hit = 0
        for k in range(min(WDMAX, n-i), 1, -1):
            w = ''.join(chars[i:i+k])
            if w in WD and len(WD[w]) == k:
                for j, z in enumerate(WD[w]): out[i+j], how[i+j] = z, 'word'
                hit = k; break
        if hit: i += hit; continue
        ch = chars[i]
        if ch in ZYT:
            z = ZYT[ch][0]
            if ch == '子' and i > 0 and isHan(chars[i-1]) and not (i+1 < n and isHan(chars[i+1])) and chars[i-1] not in SUFFIX_NO:
                z = '˙ㄗ'
            if ch in COURSE: z = COURSE[ch]
            out[i], how[i] = z, 'default'
        i += 1
    for k, z in forced.items(): out[k], how[k] = z, 'manual'
    plain = ''.join(chars)
    for k, ch in enumerate(chars):
        if isHan(ch) and out[k] is None:
            raise SystemExit(f'沒有注音：{ch}（{where}：{plain}）')
        if isHan(ch) and how[k] == 'default' and len(ZYT.get(ch, [])) > 1 and ch not in SAFE:
            REVIEW.append((where, plain, ch, out[k], '破音字，依預設讀音'))
    for m in re.finditer(r'(\w)\1', plain):
        if isHan(m.group(1)): REVIEW.append((where, plain, m.group(0), '／'.join(out[m.start():m.end()]), '疊字，要不要輕聲'))
    for m in re.finditer(r'(\w)一\1', plain):
        REVIEW.append((where, plain, m.group(0), '／'.join(out[m.start():m.end()]), 'V一V，「一」要不要輕聲'))
    for m in re.finditer(r'(\w)不\1', plain):
        REVIEW.append((where, plain, m.group(0), '／'.join(out[m.start():m.end()]), 'A不A，「不」要不要輕聲'))
    return [{'c': ch, 'z': out[k]} for k, ch in enumerate(chars)]

plain = lambda s: re.sub(r'\{[^}]*\}', '', s)
errors = []
os.makedirs(os.path.join(root, 'public/content'), exist_ok=True)
os.makedirs(os.path.join(root, 'docs/lessons'), exist_ok=True)
learned = set()
INDEX = []
for L in base['lessons']:
    entry = {'id': L['id'], 'term': L['term'], 'lesson': L['lesson'], 'title': L['title'],
             'chars': ''.join(c['char'] for c in L['chars']), 'ready': L['id'] in C.LESSONS}
    INDEX.append(entry)
    if L['id'] not in C.LESSONS:
        learned |= set(entry['chars']); continue
    src = C.LESSONS[L['id']]
    entry['theme'] = src['theme']; entry['icon'] = src.get('icon', '🌱'); entry['file'] = f"content/{L['id']}.json"
    lesson_chars = [c['char'] for c in L['chars']]
    if ''.join(src['groups']) != ''.join(lesson_chars):
        errors.append(f"{L['id']} 分組 {src['groups']} 跟生字順序 {''.join(lesson_chars)} 不同")
    by = {c['char']: c for c in L['chars']}
    chars_out, md = [], []
    for c in lesson_chars:
        words, sents = src['chars'][c]
        for w in words:
            if c not in w: errors.append(f'{c} 的詞語「{w}」沒有這個字')
        so = []
        for s in sents:
            text, pic, art = s.split('|')
            if c not in plain(text): errors.append(f'{c} 的例句「{text}」沒有這個字')
            tiles = [ch for ch in plain(text) if isHan(ch)]
            if len(tiles) > 7: errors.append(f'{c} 的例句「{text}」超過 7 個字卡')
            so.append({'text': plain(text), 'ruby': annotate(text, f'{L["id"]} {c} 例句'), 'pic': pic, 'art': art,
                       'unlearned': sorted(set(ch for ch in tiles if ch not in learned and ch not in lesson_chars))})
        e = dict(by[c]); hw = STROKES.get(c)
        if not hw: raise SystemExit(f'筆順資料缺字：{c}（{L["id"]}）')
        e['hanziWriter'] = hw; e['strokeCheck'] = len(hw['strokes']) == e['strokeCount']
        if c in CHAR_ZHUYIN_OVERRIDE:
            e['zhuyin'] = CHAR_ZHUYIN_OVERRIDE[c]
            REVIEW.append((f'{L["id"]} 生字', c, c, e['zhuyin'], '生字讀音覆寫（資料讀音不適合一年級）'))
        if c in CLEAR_WORDS:
            e['mainWord'] = None; e['textbookWords'] = []
        if c == '得':
            REVIEW.append((f'{L["id"]} 生字', c, c, e['zhuyin'], '生字讀音保留ㄉㄜˊ，請核對'))
        e['words'] = [{'w': w, 'ruby': annotate(w, f'{L["id"]} {c} 詞語')} for w in words]
        e['sentences'] = so
        e['say'] = f"{c}，{plain(words[0])}的{c}"
        chars_out.append(e)
    quizzes = []
    for gi, (g, qs) in enumerate(zip(src['groups'], src['quizzes'])):
        learned |= set(g)
        if len(qs) != 5: errors.append(f"{L['id']} 第 {gi+1} 次測驗不是 5 題")
        items = []
        for q, ans, opts, pic, art in qs:
            if q.count('＿') != 1: errors.append(f'題目要剛好一個空格：{q}')
            if len(opts) != 4 or len(set(opts)) != 4 or ans not in opts: errors.append(f'選項要 4 個不同字且含答案：{q} {opts}')
            bad = [o for o in opts if o not in learned]
            if bad: errors.append(f'{q} 的選項用到還沒學的字：{bad}')
            full = q.replace('＿', ans)
            items.append({'sentence': full, 'blank': q.index('＿'), 'answer': ans, 'options': list(opts), 'pic': pic, 'art': art,
                          'ruby': annotate(full, f'{L["id"]} 測驗')})
        quizzes.append({'afterChars': list(g), 'items': items})
    story = {'title': src['story']['title'], 'pages': [{'text': p, 'ruby': annotate(p, f'{L["id"]} 故事書')} for p in src['story']['pages']]}
    out = {'id': L['id'], 'version': '康軒', 'grade': 1, 'term': L['term'], 'lesson': L['lesson'], 'title': L['title'],
           'theme': src['theme'], 'groups': [list(g) for g in src['groups']], 'chars': chars_out, 'quizzes': quizzes, 'story': story}
    json.dump(out, open(os.path.join(root, f"public/content/{L['id']}.json"), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # 計畫書
    zy = lambda r: ' '.join(x['z'] or x['c'] for x in r)
    md.append(f"# 康軒一{L['term']} " + (f"第{L['lesson']}課" if L['lesson'] else '首課') + f"〈{out['title']}〉課程計畫\n")
    md.append(f"- 情境：{src['theme']}")
    md.append(f"- 生字 {len(lesson_chars)} 個，分 {len(src['groups'])} 段：" + '｜'.join(src['groups']) + '；每段學完一次小測驗（5 題），全部學完做故事書。')
    md.append(f"- 資料檔：`public/content/{L['id']}.json`（字庫、筆順、詞語、例句、測驗、故事書都在裡面）\n")
    md.append('## 生字\n')
    md.append('| 字 | 注音 | 部首 | 筆畫 | 詞語 | 例句（拼字卡） | 破音字 |')
    md.append('|---|---|---|---|---|---|---|')
    for e in chars_out:
        poly = '；'.join(o[0] + '：' + '、'.join(o[1]) for o in e['otherReadings']) or ''
        sc = str(e['strokeCount']) + ('（%s）' % e['strokeNote'] if e.get('strokeNote') else '')
        md.append(f"| {e['char']} | {e['zhuyin']} | {e['radical']} | {sc} | " + '、'.join(w['w'] for w in e['words']) +
                  ' | ' + '<br>'.join(f"{s['text']} {s['pic']}" for s in e['sentences']) + f' | {poly} |')
    md.append('\n例句注音：\n')
    for e in chars_out:
        for s in e['sentences']:
            extra = f"（還沒學的字：{''.join(s['unlearned'])}）" if s['unlearned'] else ''
            md.append(f"- {s['text']}　{zy(s['ruby'])}　插畫：{s['art']}{extra}")
    for qi, q in enumerate(quizzes):
        md.append(f"\n## 小測驗 {qi+1}（學完「{''.join(q['afterChars'])}」）\n")
        md.append('| # | 題目 | 答案 | 選項 | 圖 |')
        md.append('|---|---|---|---|---|')
        for k, it in enumerate(q['items']):
            t = it['sentence'][:it['blank']] + '＿' + it['sentence'][it['blank']+1:]
            md.append(f"| {k+1} | {t} | {it['answer']} | {' '.join(it['options'])} | {it['pic']} {it['art']} |")
    md.append(f"\n## 故事書〈{story['title']}〉\n")
    for k, p in enumerate(story['pages']):
        md.append(f"{k+1}. {p['text']}　{zy(p['ruby'])}")
    open(os.path.join(root, f"docs/lessons/{L['id']}.md"), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    learned |= set(lesson_chars)
# 課程清單：版本 → 年級 → 學期 → 課；只有一年級開放，其他鎖住（Hank 12/14：「先一年級做完整可上線版 其他年級先鎖住」）
for e in INDEX:
    e['publisher'] = 'kangxuan'
# 看板 #210：南一課由 tools/build_nani_g1.py 產生，重跑本檔不得覆寫掉南一 index 條目
_prev_index_path = os.path.join(root, 'public/content/index.json')
_prev = json.load(open(_prev_index_path, encoding='utf-8')) if os.path.exists(_prev_index_path) else {'grades': []}
_nani = {'上': [], '下': []}
for _g in _prev['grades']:
    if _g['grade'] == 1:
        for _t in _g.get('terms', []):
            _nani[_t['term']] = [e for e in _t['lessons'] if e.get('publisher') == 'nani']
_terms = [{'term': t, 'lessons': [e for e in INDEX if e['term'] == t] + _nani[t]} for t in ('上', '下')]
index = {
    'versions': [{'id': 'k', 'name': '康軒版', 'open': True},
                 {'id': 'n', 'name': '南一版', 'open': bool(_nani['上'] or _nani['下'])},
                 {'id': 'h', 'name': '翰林版', 'open': False}],
    'grades': [{'grade': g['grade'], 'open': g['grade'] == 1,
                'lessonCount': sum(len(t['lessons']) for t in _terms) if g['grade'] == 1 else g['lessons'],
                'charCount': sum(len(e['chars']) for t in _terms for e in t['lessons']) if g['grade'] == 1 else g['chars'],
                'terms': _terms if g['grade'] == 1 else []}
               for g in base['grades']],
}
for _t,_s in (('上','a'),('下','b')): update_content_index_volume('kangxuan-g1-'+_s, [e for e in INDEX if e['term']==_t], root)
print('課程清單：一年級', len(INDEX), '課，已有教材', sum(e['ready'] for e in INDEX), '課')
# 注音核對清單（去重）
groups = {}
for where, sent, ch, z, why in REVIEW:
    g = groups.setdefault((ch, z, why), [])
    if sent not in g: g.append(sent)
rows = []
merged = {}
for (ch, z, why), v in groups.items():
    if why.startswith(('疊字', 'V一V', 'A不A')):   # 同類輕聲問題合併成一項，精簡清單
        m = merged.setdefault(why, ([], [])); m[0].append(f'{ch}（{z}）'); m[1].extend(x for x in v if x not in m[1])
    else:
        rows.append((why, ch, z, '、'.join(v)))
rows += [(why, '、'.join(c), '見左', '、'.join(v)) for why, (c, v) in merged.items()]
with open(os.path.join(root, 'docs/review-zhuyin.md'), 'w', encoding='utf-8') as f:
    f.write('# 注音要人工核對的地方\n\n自動標注（kids-chinese 的詞典＋教育部常用讀音）沒把握的字。請老師或家長看一遍，有錯就在 tools/content_src.py 用 字{注音} 改。\n\n| 原因 | 字 | 目前標 | 出現的句子 |\n|---|---|---|---|\n')
    for r in rows: f.write('| ' + ' | '.join(r) + ' |\n')
print('核對清單', len(rows), '項')
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過')
