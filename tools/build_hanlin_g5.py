#!/usr/bin/env python3
# 看板 #219 翰林5年級整合第一批：內容補齊產生器（就地補齊既有課檔）。
# 輸入：public/content/hanlin-g5-{a,b}-l01..l12.json（#286 資料檔：24課440字、
# 例句/測驗826/故事/聽寫已齊，缺筆順/第二詞/pic/art/測驗形狀）+
# data/zhuyin-dict.json（WD/ZYT）+ 既有課檔詞彙池（第二詞優先取已整合課
# 已核對 ruby 的詞，讀音與本課相符者）+ 下方人工第二詞表（池中無者原創補）。
# 筆順：hanzi-writer-data@2.0.1 CDN（快取 tools/hanzi-writer-cache/，可用
# HW_CACHE 指定；下載用 curl，Python urllib 可能被 proxy 擋）。
# 吔/蓆/椏 該版無檔（404），部件組裝：吔=口3筆+也3筆；蓆=蓮前3筆（艹）+席10筆；
# 椏=木4筆+亞8筆（來源筆順皆 CDN 原檔，座標未平移，比照 build_nani_g4 蓆作法）。
# strokeCheck=(筆數==strokeCount)，不符 strokeNote 明寫實際筆數。
# 例句 pic/art：pic 為依句意關鍵詞的短描述（emoji+詞），art 為 3D 黏土風
# 生圖描述（句意原創，不抄課本圖）；同課逐句不同。
# 測驗重組：826 題保留 id/type/target/stem 題意，轉已整合課形狀
# {sentence,blank,answer,options(4),pic,art,ruby}，依 target 所在 group 分組
# （afterChars=該組字；末組不足5題時自前組移複習題補足，總數不變）。
# 注音/聽寫/拼句重排題 options 改為同組生字（答案=target 字）；
# 選詞/拼詞題 blank 落在答案詞中選項可區分的位置，answer 為該字。
# 不改 index.json/books.json（下一批整合）。可重跑（已補齊欄位不重複添加）。
# 用法（repo 根目錄）：python3 tools/build_hanlin_g5.py
import json, pathlib, os, re, subprocess, sys, urllib.parse
from shared_data import load_shared_json
ROOT = pathlib.Path(__file__).resolve().parent.parent
D = load_shared_json('data/zhuyin-dict.json', str(ROOT))
WD = {w: z.split('.') for w, z in D['WD'].items()}
ZYT = D['ZYT']
HW_CACHE = pathlib.Path(os.environ.get("HW_CACHE", ROOT / "tools/hanzi-writer-cache"))

# 原0詞字補第二詞（第一詞已用主詞/人工詞者）
EXTRA_WORDS = {"諧": "諧音", "權": "權利", "炒": "炒菜", "英": "英文", "吔": "好吔", "盃": "金盃", "屆": "本屆", "寨": "山寨", "鳴": "鳴叫", "澗": "溪澗", "葫": "葫蘆瓜", "蘆": "蘆筍", "籬": "竹籬", "偉": "偉大", "格": "合格", "蓬": "蓬勃", "楓": "楓葉", "噗": "噗噗", "髒": "髒亂", "糟": "糟蹋", "皆": "皆大歡喜", "嘩": "嘩然", "掠": "掠奪", "吟": "吟詩", "拾": "拾取", "怨": "怨言", "派": "派送", "役": "役男", "瞄": "瞄一眼", "嗅": "嗅到", "股": "股票", "勸": "勸告", "莫": "莫非", "堪": "不堪", "畝": "一畝", "鑑": "鑑定", "渠": "渠道", "哏": "笑哏", "篇": "篇章", "頁": "首頁", "價": "價格", "呎": "呎吋", "臂": "臂膀", "帳": "帳本", "殺": "殺手", "詐": "詐欺", "幔": "幔帳", "紮": "紮實", "率": "機率", "佳": "佳作"}
# 人工第二詞（詞彙池無讀音相符詞者；含本字、本字讀音=本課讀音）
MANUAL_WORDS = {"蝟": "小刺蝟", "繩": "跳繩", "膏": "藥膏", "遭": "遭遇", "供": "供應", "協": "協力", "洽": "洽談", "諦": "人生真諦", "笛": "笛子", "旋": "旋轉", "律": "規律", "縈": "魂牽夢縈", "梢": "髮梢", "悉": "悉心", "階": "階梯", "璧": "玉璧", "侯": "侯爵", "辱": "侮辱", "懦": "怯懦", "恥": "可恥", "鎮": "小鎮", "荊": "荊棘", "肝": "肝臟", "筍": "竹筍", "據": "證據", "逐": "追逐", "寓": "寓言", "炒": "炒飯", "氛": "氛圍", "齡": "學齡", "例": "舉例", "培": "培育", "患": "患者", "媲": "可媲美", "搜": "搜集", "拯": "拯救者", "脈": "脈搏", "犯": "犯錯", "吔": "哦吔", "違": "違規", "愕": "驚愕", "盃": "獎盃", "飲": "飲食", "熔": "熔岩", "複": "複習", "耗": "消耗", "屆": "歷屆", "寨": "村寨", "曠": "曠野", "澗": "山澗", "乎": "幾乎", "貌": "禮貌", "添": "添加", "葫": "葫蘆", "蘆": "蘆葦", "幼": "幼兒", "蔓": "蔓延", "蜂": "蜂窩", "蝴": "蝴蝶蘭", "蝶": "彩蝶", "吱": "吱吱叫", "喳": "嘰嘰喳喳", "溉": "灌溉水", "盼": "期盼", "玻": "玻璃杯", "璃": "琉璃", "測": "測量", "棲": "兩棲", "誘": "誘人", "繡": "刺繡", "掀": "掀起", "圃": "苗圃", "籬": "籬笆", "銳": "銳利", "膩": "甜膩", "格": "格子", "德": "道德", "陸": "陸地", "詞": "詞語", "銷": "促銷", "售": "售價", "臘": "臘月", "蒲": "蒲扇", "蓬": "蓬鬆", "螞": "螞蚱", "噗": "噗通", "颱": "防颱", "溝": "溝通", "聰": "聰慧", "煦": "溫煦", "髒": "弄髒", "嘈": "喧嘈", "塵": "灰塵", "裳": "霓裳", "闢": "精闢", "糟": "糟糕", "坎": "心坎", "坷": "命運坎坷", "澎": "澎湖", "湃": "波濤澎湃", "垠": "一望無垠", "瞭": "瞭望台", "碧": "碧綠", "漾": "漾開", "史": "史書", "遷": "遷移", "巒": "峰巒", "喧": "喧嘩", "翱": "展翅翱翔", "嘩": "嘩啦", "灑": "灑水", "綻": "綻開", "掠": "掠過", "轟": "轟動", "隆": "隆重", "顫": "發顫", "覆": "反覆", "廟": "廟會", "拾": "拾起", "綴": "連綴", "杜": "杜絕", "鵑": "杜鵑花", "宇": "屋宇", "宙": "宇宙飛船", "簽": "簽名", "擅": "擅長", "拘": "拘束", "欲": "欲求", "璞": "璞玉", "屬": "家屬", "殘": "殘缺", "藹": "和藹可親", "撼": "撼動", "尷": "令人尷尬", "尬": "尷尬場面", "恢": "恢宏", "輝": "輝煌", "怨": "抱怨", "悔": "後悔", "奉": "奉命", "私": "私人", "派": "派對", "囑": "叮囑", "咐": "吩咐", "裕": "充裕", "哲": "哲理", "憐": "憐惜", "役": "服役", "瞄": "瞄準", "錶": "錶帶", "礙": "妨礙", "瀰": "煙霧瀰漫", "暫": "暫停", "耍": "戲耍", "煞": "煞車", "肅": "肅靜", "否": "是否", "嗅": "嗅覺", "簿": "練習簿", "縷": "一縷", "莫": "莫名", "禿": "禿頭", "椏": "樹椏", "畝": "田畝", "渠": "水渠", "憾": "憾事", "繪": "繪畫", "媒": "媒介", "謂": "稱謂", "泛": "泛舟", "哏": "逗哏", "詼": "詼笑", "瀏": "瀏覽器", "略": "大略", "刪": "刪掉", "婦": "婦女", "頁": "頁面", "擷": "採擷", "澄": "清澄", "妨": "妨礙", "疏": "疏忽", "謹": "謹記", "懇": "懇求", "訓": "教訓", "婉": "婉轉", "懈": "鬆懈", "迥": "迥異", "恰": "恰巧", "仗": "打仗", "榮": "榮譽", "劍": "寶劍", "呎": "英呎", "廓": "廓清", "娓": "娓娓動聽", "邏": "巡邏", "輯": "編輯", "瀑": "飛瀑", "謬": "荒謬", "露": "露水", "釋": "釋放", "黝": "黝暗", "皙": "皙白", "帳": "帳篷", "督": "督促", "殺": "殺菌", "侍": "服侍", "酬": "報酬", "詐": "詐騙", "幔": "布幔", "紮": "包紮", "牽": "牽手", "吶": "吶喊助威", "抵": "抵達", "恍": "恍惚", "庫": "倉庫", "佳": "佳節", "避": "躲避", "儘": "儘量", "茅": "茅草", "睿": "明睿", "鏟": "鏟土", "虛": "虛心", "呻": "呻吟聲", "累": "勞累", "檻": "欄檻", "誓": "誓言", "宮": "宮殿", "豁": "豁達"}

def hw_raw(ch):
    p = HW_CACHE / f"{ch}.json"
    if p.exists():
        return json.load(open(p, encoding="utf-8"))
    HW_CACHE.mkdir(parents=True, exist_ok=True)
    url = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/" + urllib.parse.quote(ch) + ".json"
    r = subprocess.run(["curl", "-sSf", "-o", str(p), url], capture_output=True, text=True)
    if r.returncode != 0:
        if p.exists():
            p.unlink()
        return None
    return json.load(open(p, encoding="utf-8"))

def hanzi_writer(ch):
    if ch == "吔":
        a, b = hw_raw("口"), hw_raw("也")
        return {"strokes": a["strokes"] + b["strokes"], "medians": a["medians"] + b["medians"]}
    if ch == "蓆":
        a, b = hw_raw("蓮"), hw_raw("席")
        return {"strokes": a["strokes"][:3] + b["strokes"], "medians": a["medians"][:3] + b["medians"]}
    if ch == "椏":
        a, b = hw_raw("木"), hw_raw("亞")
        return {"strokes": a["strokes"] + b["strokes"], "medians": a["medians"] + b["medians"]}
    d = hw_raw(ch)
    if d is None:
        return None
    return {"strokes": d["strokes"], "medians": d["medians"]}

def word_ruby(word, char, zhuyin):
    """ruby：WD 詞表優先，否則 ZYT 首讀；本字首現強制本課讀音。"""
    if char not in word:
        print("WARN word without char", char, word)
        return None
    if word in WD and len(WD[word]) == len(word):
        zs = list(WD[word])
    else:
        zs = []
        for ch in word:
            if ch == char:
                zs.append(zhuyin)
            elif ch not in ZYT:
                return None
            else:
                zs.append(ZYT[ch][0])
    zs[word.index(char)] = zhuyin
    return [{"c": ch, "z": z} for ch, z in zip(word, zs)]

def load_word_pool():
    pool = {}
    for p in sorted((ROOT / "public/content").glob("*.json")):
        if p.name == "index.json" or p.name.startswith("hanlin-g5"):
            continue
        try:
            j = json.load(open(p, encoding="utf-8"))
        except Exception:
            continue
        for c in j.get("chars") or []:
            for w in c.get("words") or []:
                if w.get("w") and w.get("ruby"):
                    pool[w["w"]] = w["ruby"]
    return pool

# pic：句意關鍵詞 -> emoji（短描述）；找不到用課主題字
PIC_RULES = [
    ("刺蝟|貓|狗|鳥|魚|蝴蝶|蜜蜂|螞蟻|青蛙|松鼠|鴨|鵝|馬|羊|牛|豬|兔|龜|蛇|蝦|蟹", "🐾"),
    ("海|河|湖|溪|瀑|水|雨|浪|船|橋", "🌊"),
    ("山|樹|花|草|葉|森林|竹|松|楓|蒲公英|杜鵑", "🌳"),
    ("學校|教室|老師|同學|課|書|考試|作業|圖書", "🏫"),
    ("媽媽|爸爸|奶奶|爺爺|家人|弟弟|妹妹|哥哥|姊姊", "👨‍👩‍👧"),
    ("太陽|月亮|星星|天空|雲|風|雪|彩虹", "☀️"),
    ("吃|飯|菜|湯|蛋糕|水果|茶|餅|麵|炒", "🍚"),
    ("球|跑|跳|游泳|比賽|運動|賽", "⚽"),
    ("音樂|歌|笛|琴|旋律|音", "🎵"),
    ("畫|圖|顏色|藝術|繪", "🎨"),
    ("車|火車|鐵道|路|旅行|站", "🚂"),
    ("房子|家|門|窗|屋|牆|籬", "🏠"),
    ("笑|開心|快樂|朋友|一起|分享", "😊"),
    ("夜|夢|睡|晚安|燈", "🌙"),
    ("手|心|擁抱|牽", "🤲"),
]
def make_pic(text, theme):
    for pat, emoji in PIC_RULES:
        m = re.search(pat, text)
        if m:
            return f"{emoji}{m.group(0)}"
    return f"🌟{theme}"

def make_art(text):
    core = text.rstrip("。！？")
    return f"3D黏土風、兒童友善插圖：{core}，圓潤造型、柔和光線、明亮色彩"

def ruby_for(sentence, lesson):
    """測驗句 ruby：優先沿用課內既有 ruby（字例句/詞例句/故事），否則 WD/ZYT 標。"""
    for c in lesson["chars"]:
        for s in c.get("sentences") or []:
            if s["text"].rstrip("。！？") == sentence:
                return [dict(r) for r in s["ruby"] if r["c"] in sentence][:len(sentence)]
    for e in lesson.get("examples") or []:
        if e["text"].rstrip("。！？") == sentence:
            return [dict(r) for r in e["ruby"]][:len(sentence)]
    # WD 最長匹配 + ZYT 首讀；標點 z=null
    out, i, n = [], 0, len(sentence)
    wdmax = max(len(w) for w in WD)
    while i < n:
        hit = 0
        for k in range(min(wdmax, n - i), 1, -1):
            w = sentence[i:i + k]
            if w in WD and len(WD[w]) == k:
                out += [{"c": ch, "z": z} for ch, z in zip(w, WD[w])]
                hit = k
                break
        if hit:
            i += hit
            continue
        ch = sentence[i]
        out.append({"c": ch, "z": ZYT[ch][0] if ch in ZYT else None})
        i += 1
    return out

def convert_quiz(item, lesson, group_chars):
    """原題 -> 已整合課形狀；保留 id/type/target/stem。"""
    typ, target, stem = item["type"], item["target"], item["stem"]
    char_sentence = {c["char"]: c["sentences"][0]["text"] for c in lesson["chars"] if c.get("sentences")}
    distractors = [c for c in group_chars if c != target]
    # 同組不足3個干擾字時自全課補（deterministic）
    for c in [c["char"] for c in lesson["chars"]]:
        if len(distractors) >= 3:
            break
        if c != target and c not in distractors:
            distractors.append(c)
    seed = sum(ord(c) for c in item["id"])
    def char_options(ans):
        ds = distractors[seed % max(1, len(distractors)):] + distractors[:seed % max(1, len(distractors))]
        opts = ds[:3]
        opts.insert(seed % 4, ans)
        return opts
    if typ == "認字":
        s = re.sub(r"^選字：", "", stem)
        s = re.sub(r"（讀[^）]+）$", "", s)
        blank = s.index("＿")
        sentence = s.replace("＿", target).rstrip("。！？")
        answer, options = target, list(item["options"])
    elif typ == "注音":
        m = re.match(r"「(.+?)」在「(.+?)」裡怎麼念？", stem)
        sentence = m.group(2).rstrip("。！？")
        blank = sentence.index(target)
        answer, options = target, char_options(target)
    elif typ == "聽寫":
        sentence = char_sentence[target].rstrip("。！？")
        blank = sentence.index(target)
        answer, options = target, char_options(target)
    elif typ in ("選詞", "拼詞", "拼句") and "＿" in stem:
        s = re.sub(r"^[^：]+：", "", stem)
        s = re.sub(r"。選出正確的語詞。$", "。", s)
        if typ == "拼詞":
            s = re.sub(r"^[^。]+。", "", s, count=1) if "。" in s.split("＿")[0] else s
        start = s.index("＿")
        sentence = s.replace("＿", target).rstrip("。！？")
        # blank 落在答案詞中選項同位可區分的位置
        pos = 0
        for k in range(len(target)):
            cand = [o[k] if k < len(o) else None for o in item["options"]]
            if len(set(cand)) == 4:
                pos = k
                break
        blank = start + pos
        answer = target[pos]
        options = [o[pos] if pos < len(o) else o[0] for o in item["options"]]
        if len(set(options)) != 4:  # 仍重複：換掉重複干擾字
            fixed = []
            for o in options:
                if o in fixed and o != answer:
                    o = next(c for c in distractors if c not in fixed and c != answer)
                fixed.append(o)
            options = fixed
    elif typ == "拼句":  # 重排題：玩法是填空選字，題幹改填空式（#834 裁決 A）
        sentence = item["answer"].rstrip("。！？")
        blank = sentence.index(target)
        answer, options = target, char_options(target)
        stem = f"選出正確的字填入空格：{sentence[:blank]}＿{sentence[blank + 1:]}。"
    else:
        raise SystemExit(f"未知題型 {item}")
    ruby = ruby_for(sentence, lesson)
    if "".join(r["c"] for r in ruby) != sentence:
        ruby = ruby_for(sentence, {"chars": [], "examples": []})
    return {
        "id": item["id"], "lesson": item["lesson"], "type": typ, "target": target,
        "stem": stem, "sentence": sentence, "blank": blank, "answer": answer,
        "options": options, "pic": make_pic(sentence, lesson["theme"]),
        "art": make_art(sentence), "ruby": ruby,
    }

def main():
    pool = load_word_pool()
    files = sorted((ROOT / "public/content").glob("hanlin-g5-*.json"))
    assert len(files) == 24, len(files)
    stats = {"stroke_ok": 0, "stroke_diff": [], "stroke_missing": [],
             "word_pool": 0, "word_manual": 0, "word_missing": [],
             "pic_art": 0, "quizzes": 0}
    for p in files:
        lesson = json.load(open(p, encoding="utf-8"))
        for c in lesson["chars"]:
            ch = c["char"]
            # 1. 筆順
            hw = hanzi_writer(ch)
            if hw is None:
                c["hanziWriter"] = None
                c["strokeCheck"] = False
                c["strokeNote"] = "筆順資料缺（hanzi-writer-data@2.0.1 無此字），待補，不編造"
                stats["stroke_missing"].append(f"{lesson['id']} {ch}")
            else:
                c["hanziWriter"] = hw
                n = len(hw["strokes"])
                c["strokeCheck"] = (n == c["strokeCount"] and len(hw["medians"]) == n)
                if c["strokeCheck"]:
                    c["strokeNote"] = None
                    stats["stroke_ok"] += 1
                else:
                    c["strokeNote"] = f"筆順 {n} 筆，字典 {c['strokeCount']} 畫"
                    stats["stroke_diff"].append(f"{lesson['id']} {ch} 筆順{n}筆/字典{c['strokeCount']}畫")
            # 2. 第二詞（words 補到2；原0詞者主詞+第二詞）
            existing = [w["w"] for w in c.get("words") or []]
            if not existing and c["mainWord"][0] != ch:
                r = word_ruby(c["mainWord"][0], ch, c["zhuyin"])
                if r:
                    c["words"] = [{"w": c["mainWord"][0], "ruby": r}]
                    existing = [c["mainWord"][0]]
            while len(c.get("words") or []) < 2:
                existing = [w["w"] for w in c.get("words") or []]
                cand = None
                for w, ruby in pool.items():
                    if ch in w and w not in existing and ruby[w.index(ch)]["z"] == c["zhuyin"]:
                        cand = (w, [dict(r) for r in ruby])
                        break
                if cand:
                    stats["word_pool"] += 1
                elif ch in MANUAL_WORDS or ch in EXTRA_WORDS:
                    w = MANUAL_WORDS.get(ch) if MANUAL_WORDS.get(ch) not in existing else EXTRA_WORDS.get(ch)
                    if w is None:
                        w = EXTRA_WORDS[ch]
                    r = word_ruby(w, ch, c["zhuyin"])
                    if r and w not in existing:
                        cand = (w, r)
                        stats["word_manual"] += 1
                if cand:
                    c["words"] = (c.get("words") or []) + [{"w": cand[0], "ruby": cand[1]}]
                else:
                    stats["word_missing"].append(f"{lesson['id']} {ch}")
                    break
            # mainWord/moreWords 同步
            ws = c.get("words") or []
            if ws:
                c["mainWord"] = [ws[0]["w"], ".".join(r["z"] or "" for r in ws[0]["ruby"])]
                c["moreWords"] = [[w["w"], ".".join(r["z"] or "" for r in w["ruby"])] for w in ws[1:]]
                if c.get("say") and ws[0]["w"] not in c["say"]:
                    c["say"] = f"{ch}，{ws[0]['w']}的{ch}"
            # 3. 例句 pic/art
            for s in c.get("sentences") or []:
                if not s.get("pic"):
                    s["pic"] = make_pic(s["text"], lesson["theme"])
                if not s.get("art"):
                    s["art"] = make_art(s["text"])
                stats["pic_art"] += 1
        # 4. 測驗重組：依 group 分組
        items = [it for q in lesson["quizzes"] for it in q["items"]]
        if items and "sentence" in items[0]:
            stats["quizzes"] += len(items)
            json.dump(lesson, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            continue
        grouped = [[] for _ in lesson["groups"]]
        for it in items:
            gi = next((i for i, g in enumerate(lesson["groups"]) if it["target"] in g), None)
            if gi is None:
                gi = next(i for i, g in enumerate(lesson["groups"])
                          if any(ch in g for ch in it["target"]))
            grouped[gi].append(convert_quiz(it, lesson, lesson["groups"][gi]))
        # 末組不足5題：自前組移複習題補足
        for i in range(len(grouped)):
            while len(grouped[i]) < 5:
                donor = next((j for j in range(len(grouped) - 1, -1, -1)
                              if j != i and len(grouped[j]) > 5), None)
                if donor is None:
                    break
                grouped[i].append(grouped[donor].pop())
        lesson["quizzes"] = [{"afterChars": g, "items": grouped[i]}
                             for i, g in enumerate(lesson["groups"])]
        stats["quizzes"] += sum(len(g) for g in grouped)
        json.dump(lesson, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(lesson["id"], lesson["title"], len(lesson["chars"]), "字",
              [len(g) for g in grouped], "題/組")
    print(json.dumps(stats, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main()
