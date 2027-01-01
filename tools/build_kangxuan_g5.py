#!/usr/bin/env python3
# 看板卡1552：康軒五年級上內容產生器（合併式更新，不洗其他出版社條目）。
# 輸入 data/expansion/kangxuan-g5-content-src.json；產出課 JSON、
# index 五年級上 kangxuan 條目（ready:false，語音未齊不開放）、
# books kangxuan-g5-a in-progress、docs/art/manifest.json 本課條目。
# ruby/筆順複用 build_nani_g4 的 annotate/hanzi_writer；REVIEW 非空即失敗。
# 重產後必須跑 python3 tools/fix_ruby.py .（套 ruby 語法輕聲＋筆順定稿），再跑 --check 與 check_ruby_dict。
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_nani_g4 as base
isHan = base.isHan
# REVIEW 176項逐脈絡核對（2027-01-02）：下列多音字在本冊所有脈絡皆取預設讀音
# （噴嚏ㄆㄣ照ask定法、香噴噴/噴水ㄆㄣ合簡編本子集首列），其餘見 build log。
base.SAFE.update(set('佛共占噴囪奄射屬待拜拾擋攝昆暈暴朝殺渾澄相石累罷脈般蔓藉質追降霸飲'))
base.WD.update({  # 簡編本首列（ruby-concised 子集）：血液ㄒㄧㄝˇ、縱谷ㄗㄨㄥ、強勁ㄐㄧㄥˋ
 '血液':['ㄒㄧㄝˇ','ㄧㄝˋ'],'縱谷':['ㄗㄨㄥ','ㄍㄨˇ'],'強勁':['ㄑㄧㄤˊ','ㄐㄧㄥˋ']})
def annotate(text, where, force=None):
    # 一、不全站標本調（check_ruby_dict 標準），不標變調
    rows = base.annotate(text, where, force=force)
    for r in rows:
        if r['c'] == '一': r['z'] = 'ㄧ'
        elif r['c'] == '不': r['z'] = 'ㄅㄨˋ'
    return rows
_hw=base.hanzi_writer
def hanzi_writer(ch):
    # 汙/虯/痠 hanzi-writer-data@2.0.1 無檔，部件組裝（來源筆順皆 CDN 原檔）
    if ch=="汙":  # 氵(汗前3)+于(吁後3)
        a,b=base.hw_raw("汗"),base.hw_raw("吁")
        return {"strokes":a["strokes"][:3]+b["strokes"][3:],"medians":a["medians"][:3]+b["medians"][3:]}
    if ch=="虯":  # 虫(蛇前6)+丩(糾後2)
        a,b=base.hw_raw("蛇"),base.hw_raw("糾")
        return {"strokes":a["strokes"][:6]+b["strokes"][6:],"medians":a["medians"][:6]+b["medians"][6:]}
    if ch=="痠":  # 疒(病前5)+夋(酸後7)
        a,b=base.hw_raw("病"),base.hw_raw("酸")
        return {"strokes":a["strokes"][:5]+b["strokes"][7:],"medians":a["medians"][:5]+b["medians"][7:]}
    return _hw(ch)

def art_hash(s):
    h = 0x811c9dc5
    for ch in s:
        h ^= ord(ch); h = (h * 0x01000193) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"; out = ""
    while h: out = digits[h % 36] + out; h //= 36
    return out.rjust(7, "0")

def main():
    src = json.load(open(ROOT/"data/expansion/kangxuan-g5-content-src.json", encoding="utf-8"))
    index = json.load(open(ROOT/"public/content/index.json", encoding="utf-8"))
    books = json.load(open(ROOT/"data/expansion/books.json", encoding="utf-8"))
    manifest = json.load(open(ROOT/"docs/art/manifest.json", encoding="utf-8"))
    errors = []
    learned = set()
    for g in index["grades"]:
        if g["grade"] == 5: continue
        for t in g.get("terms") or []:
            for e in t.get("lessons") or []:
                if e.get("ready"): learned |= set(e.get("chars") or "")
    new_entries = []
    for L in src["lessons"]:
        lid, term = L["id"], ("上" if L["semester"]=="a" else "下")
        order = [c["char"] for c in L["chars"]]
        if [c for g in L["groups"] for c in g] != order: errors.append(f"{lid} groups 順序不符")
        reading = {c["char"]: c["zhuyin"] for c in L["chars"]}
        chars_out = []
        for c in L["chars"]:
            ch = c["char"]; words = []
            for w in c["words"]:
                if ch not in w: errors.append(f"{lid} {ch} 詞語缺本字 {w}")
                words.append({"w": w, "ruby": annotate(w, f"{lid} {ch} 詞語", force=None if w in ("血液","縱谷","強勁") else {w.index(ch): c["zhuyin"]})})  # 詞首列與生字音不同，照簡編本詞首列
            text = c["sentence"].rstrip("。！？")
            sent = {"text": text, "ruby": annotate(text, f"{lid} {ch} 例句"), "pic": c["pic"], "art": c["art"],
                    "unlearned": sorted({x for x in text if isHan(x) and x not in learned and x not in order})}
            hw = hanzi_writer(ch)
            check = len(hw["strokes"]) == len(hw["medians"]) == c["strokeCount"]
            chars_out.append({"char": ch, "kind": "write", "zhuyin": c["zhuyin"], "radical": c["radical"],
                "strokeCount": c["strokeCount"],
                "mainWord": [words[0]["w"], ".".join(r["z"] or "" for r in words[0]["ruby"])],
                "moreWords": [[w["w"], ".".join(r["z"] or "" for r in w["ruby"])] for w in words[1:]],
                "textbookWords": c["textbookWords"], "otherReadings": c["otherReadings"], "gloss": [],
                "hanziWriter": hw, "strokeCheck": check,
                "strokeNote": None if check else f"筆順 {len(hw['strokes'])} 筆，字典 {c['strokeCount']} 畫",
                "words": words, "sentences": [sent], "say": f"{ch}，{words[0]['w']}的{ch}"})
        quizzes, cum = [], []
        for q in L["quizzes"]:
            cum += q["afterChars"]; items = []
            for it in q["items"]:
                if it["sentence"][it["blank"]] != it["answer"]: errors.append(f"{lid} blank 不符 {it['sentence']}")
                if [o for o in it["options"] if o not in cum]: errors.append(f"{lid} 選項未學 {it['sentence']}")
                items.append({"sentence": it["sentence"], "blank": it["blank"], "answer": it["answer"],
                    "options": it["options"], "pic": it["pic"], "art": it["art"],
                    "ruby": annotate(it["sentence"], f"{lid} 測驗")})
            quizzes.append({"afterChars": q["afterChars"], "items": items})
        story = {"title": L["story"]["title"],
                 "pages": [{"text": p, "ruby": annotate(p, f"{lid} 故事")} for p in L["story"]["pages"]]}
        # examples/dictation：官方語詞例句取自本課自產句（生字例句或故事句）
        pool = [c["sentence"] for c in L["chars"]] + [s for p in L["story"]["pages"] for s in p.split("。") if s]
        examples, dictation = [], []
        for w in L["words"]:
            hit = L.get("exampleSentences", {}).get(w) or next((s if s.endswith("。") else s+"。" for s in pool if w in s), None)
            if not hit: errors.append(f"{lid} 官方語詞無例句 {w}"); continue
            examples.append({"id": f"{lid}:example-word:{w}", "target": w, "text": hit,
                             "ruby": annotate(hit, f"{lid} 語詞例句")})
            dictation.append({"id": f"{lid}:dictation-word:{w}", "type": "dictation", "target": w,
                              "line": hit, "zhuyin": ".".join(r["z"] or "" for r in annotate(w, f"{lid} 語詞"))})
        for c in L["chars"]:
            dictation.append({"id": f"{lid}:dictation-char:{c['char']}", "type": "dictation", "target": c["char"],
                "line": f"{c['sentence']}（{c['char']}{c['zhuyin']}）", "zhuyin": c["zhuyin"]})
        out = {"id": lid, "version": "康軒", "grade": 5, "term": term, "lesson": L["lessonNo"],
               "title": L["title"], "theme": L["theme"], "groups": L["groups"], "chars": chars_out,
               "quizzes": quizzes, "story": story, "examples": examples, "dictation": dictation}
        json.dump(out, open(ROOT/f"public/content/{lid}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        new_entries.append({"id": lid, "term": term, "lesson": L["lessonNo"], "title": L["title"],
            "chars": "".join(order), "ready": False, "theme": L["theme"], "icon": L["icon"],
            "file": f"content/{lid}.json", "publisher": "kangxuan"})
        # art manifest 本課條目（先移除舊的同課條目再加，合併式）
        manifest["entries"] = [e for e in manifest["entries"] if e.get("lesson") != lid]
        def add(eid, kind, art, maxb, screens):
            manifest["entries"].append({"id": eid, "path": f"public/art/{eid}.webp", "kind": kind,
                "lesson": lid, "art": art, "maxBytes": maxb, "screens": screens})
        add(f"{lid}/cover", "課卡圖示", f"《{L['title']}》課卡圖：{L['theme']}", 81920, ["首頁課卡"])
        seen = {}
        for c in L["chars"]:
            seen.setdefault(c["art"], ["生字頁拼句"])
        for q in L["quizzes"]:
            for it in q["items"]:
                if it["art"] in seen and "小測驗" not in seen[it["art"]]: seen[it["art"]].append("小測驗")
        for art, screens in seen.items():
            add(f"{lid}/{art_hash(art)}", "生字句子圖", art, 61440, screens)
        for i, p in enumerate(L["story"]["pages"]):
            art = f"故事《{L['story']['title']}》第{i+1}頁：{p}"
            add(f"{lid}/{art_hash(art)}", "故事圖", art, 122880, ["故事書"])
        for variant, size, maxb in [("tablet","iPad 橫向 4:3",256000),("phone","手機直向 9:19.5",184320)]:
            add(f"bg/map-{lid}-{variant}", "背景圖",
                f"《{L['title']}》課程地圖全螢幕背景（{size}）：{L['theme']}主題的黏土場景，中央留空讓程式畫路線與站點",
                maxb, ["課程地圖"])
        learned |= set(order)
        print(lid, L["title"], len(order), "字", sum(len(q["items"]) for q in quizzes), "題 ready:false")
    # index 合併：五年級上移除舊 kangxuan 條目後尾端加新條目，重算兩數
    for g in index["grades"]:
        if g["grade"] != 5: continue
        for t in g["terms"]:
            if t["term"] == "上":
                t["lessons"] = [e for e in t["lessons"] if e.get("publisher") != "kangxuan"] + new_entries
        g["lessonCount"] = sum(len(t["lessons"]) for t in g["terms"])
        g["charCount"] = sum(len(e.get("chars") or "") for t in g["terms"] for e in t["lessons"])
    json.dump(index, open(ROOT/"public/content/index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for b in books["books"]:
        if b["bookId"] == "kangxuan-g5-a":
            b.update({"status": "in-progress", "lessonCount": 12, "charCount": 224,
                "expectedLessonIds": [f"kangxuan-g5-a-l{i:02d}" for i in range(1, 13)]})
    json.dump(books, open(ROOT/"data/expansion/books.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    counts = {}
    for e in manifest["entries"]: counts[e["kind"]] = counts.get(e["kind"], 0) + 1
    manifest["total"] = len(manifest["entries"]); manifest["counts"] = counts
    json.dump(manifest, open(ROOT/"docs/art/manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"REVIEW {len(base.REVIEW)}")
    for r in base.REVIEW: print("REVIEW", r)
    if base.REVIEW: errors.append(f"REVIEW 未核對 {len(base.REVIEW)}")
    if errors:
        for e in errors: print("錯誤", e, file=sys.stderr)
        sys.exit(1)
    print("build_kangxuan_g5 完成")
if __name__ == "__main__":
    main()
