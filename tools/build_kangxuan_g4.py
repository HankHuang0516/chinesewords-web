#!/usr/bin/env python3
# 看板卡1551：康軒四年級下內容產生器（合併式更新，不洗其他出版社條目）。
# 輸入 data/expansion/kangxuan-g4-content-src.json；產出課 JSON、
# index 四年級下 kangxuan 條目（ready:false，語音未齊不開放）、
# books kangxuan-g4-b in-progress、docs/art/manifest.json 本課條目。
# ruby/筆順複用 build_nani_g4 的 annotate/hanzi_writer；REVIEW 非空即失敗。
# 重產後必須跑 python3 tools/fix_ruby.py .（套 ruby 語法輕聲＋筆順定稿），再跑 --check 與 check_ruby_dict。
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_nani_g4 as base
from shared_data import load_shared_json, save_volume_patch, update_content_index_volume
base.WD.update({
 '調和':['ㄊㄧㄠˊ','ㄏㄜˊ'],'格格不入':['ㄍㄜˊ','ㄍㄜˊ','ㄅㄨˋ','ㄖㄨˋ'],
 '自言自語':['ㄗˋ','ㄧㄢˊ','ㄗˋ','ㄩˇ'],'雜草叢生':['ㄗㄚˊ','ㄘㄠˇ','ㄘㄨㄥˊ','ㄕㄥ'],
 '舒暢':['ㄕㄨ','ㄔㄤˋ'],'懶散':['ㄌㄢˇ','ㄙㄢˇ'],'髒亂':['ㄗㄤ','ㄌㄨㄢˋ'],
 '朋友':['ㄆㄥˊ','ㄧㄡˇ'],'答應':['ㄉㄚ','ㄧㄥˋ'],
 '臭味':['ㄔㄡˋ','ㄨㄟˋ'],'發臭':['ㄈㄚ','ㄔㄡˋ'],'梳頭':['ㄕㄨ','ㄊㄡˊ'],'潔白':['ㄐㄧㄝˊ','ㄅㄞˊ'],
})
base.WD.update({
 # 第2-4課新字/詞（簡編本本課讀音，看板卡1551）
 '粿':['ㄍㄨㄛˇ'],'草仔粿':['ㄘㄠˇ','ㄗˇ','ㄍㄨㄛˇ'],'米粿':['ㄇㄧˇ','ㄍㄨㄛˇ'],'碗粿':['ㄨㄢˇ','ㄍㄨㄛˇ'],
 '蝸牛':['ㄍㄨㄚ','ㄋㄧㄡˊ'],'蝸':['ㄍㄨㄚ'],'艘':['ㄙㄠ'],'駱駝':['ㄌㄨㄛˋ','ㄊㄨㄛˊ'],'駱':['ㄌㄨㄛˋ'],'駝':['ㄊㄨㄛˊ'],
 '缽':['ㄅㄛ'],'飯缽':['ㄈㄢˋ','ㄅㄛ'],'研缽':['ㄧㄢˊ','ㄅㄛ'],'絆':['ㄅㄢˋ'],'絆倒':['ㄅㄢˋ','ㄉㄠˇ'],'絆腳石':['ㄅㄢˋ','ㄐㄧㄠˇ','ㄕˊ'],
 '三餐不繼':['ㄙㄢ','ㄘㄢ','ㄅㄨˋ','ㄐㄧˋ'],'化緣':['ㄏㄨㄚˋ','ㄩㄢˊ'],'拭目以待':['ㄕˋ','ㄇㄨˋ','ㄧˇ','ㄉㄞˋ'],
 '蘿蔔糕':['ㄌㄨㄛˊ','ㄅㄛˊ','ㄍㄠ'],'蘿蔔':['ㄌㄨㄛˊ','ㄅㄛˊ'],'米漿':['ㄇㄧˇ','ㄐㄧㄤ'],'推陳出新':['ㄊㄨㄟ','ㄔㄣˊ','ㄔㄨ','ㄒㄧㄣ'],
 '粽子':['ㄗㄨㄥˋ','˙ㄗ'],'肉粽':['ㄖㄡˋ','ㄗㄨㄥˋ'],'艾草':['ㄞˋ','ㄘㄠˇ'],'鹹蛋':['ㄒㄧㄢˊ','ㄉㄢˋ'],'昆蟲':['ㄎㄨㄣ','ㄔㄨㄥˊ'],'香噴噴':['ㄒㄧㄤ','ㄆㄣ','ㄆㄣ'],'豆漿':['ㄉㄡˋ','ㄐㄧㄤ'],'奶奶':['ㄋㄞˇ','˙ㄋㄞ'],'磨米漿':['ㄇㄛˊ','ㄇㄧˇ','ㄐㄧㄤ'],'稱讚':['ㄔㄥ','ㄗㄢˋ'],'彎彎曲曲':['ㄨㄢ','ㄨㄢ','ㄑㄩ','ㄑㄩ'],'家喻戶曉':['ㄐㄧㄚ','ㄩˋ','ㄏㄨˋ','ㄒㄧㄠˇ'],'葫蘆':['ㄏㄨˊ','ㄌㄨˊ'],'狹窄':['ㄒㄧㄚˊ','ㄓㄞˇ'],'芬芳':['ㄈㄣ','ㄈㄤ'],'讚嘆':['ㄗㄢˋ','ㄊㄢˋ'],'麥芽糖':['ㄇㄞˋ','ㄧㄚˊ','ㄊㄤˊ'],'發酵':['ㄈㄚ','ㄒㄧㄠˋ'],'過敏':['ㄍㄨㄛˋ','ㄇㄧㄣˇ'],'饑荒':['ㄐㄧ','ㄏㄨㄤ'],'饑餓':['ㄐㄧ','ㄜˋ'],'荒地':['ㄏㄨㄤ','ㄉㄧˋ'],'變遷':['ㄅㄧㄢˋ','ㄑㄧㄢ'],'攜手':['ㄒㄧ','ㄕㄡˇ'],'攜帶':['ㄒㄧ','ㄉㄞˋ'],'眨眼':['ㄓㄚˇ','ㄧㄢˇ'],'傳輸':['ㄔㄨㄢˊ','ㄕㄨ'],'鍵盤':['ㄐㄧㄢˋ','ㄆㄢˊ'],'惡化':['ㄜˋ','ㄏㄨㄚˋ'],'足跡':['ㄗㄨˊ','ㄐㄧ'],'痕跡':['ㄏㄣˊ','ㄐㄧ'],'惡夢':['ㄜˋ','ㄇㄥˋ'],
 '與眾不同':['ㄩˇ','ㄓㄨㄥˋ','ㄅㄨˋ','ㄊㄨㄥˊ'],'看家本領':['ㄎㄢ','ㄐㄧㄚ','ㄅㄣˇ','ㄌㄧㄥˇ'],'得天獨厚':['ㄉㄜˊ','ㄊㄧㄢ','ㄉㄨˊ','ㄏㄡˋ'],'鴨蹼':['ㄧㄚ','ㄆㄨˊ'],'蹼足':['ㄆㄨˊ','ㄗㄨˊ'],'腳趾':['ㄐㄧㄠˇ','ㄓˇ'],'趾間':['ㄓˇ','ㄐㄧㄢ'],'薄膜':['ㄅㄛˊ','ㄇㄛˊ'],'耳膜':['ㄦˇ','ㄇㄛˊ'],'構造':['ㄍㄡˋ','ㄗㄠˋ'],'潛入':['ㄑㄧㄢˊ','ㄖㄨˋ'],'輕易':['ㄑㄧㄥ','ㄧˋ'],'壁虎':['ㄅㄧˋ','ㄏㄨˇ'],'牆壁':['ㄑㄧㄤˊ','ㄅㄧˋ'],'輕而易舉':['ㄑㄧㄥ','ㄦˊ','ㄧˋ','ㄐㄩˇ'],'研究':['ㄧㄢˊ','ㄐㄧㄡˋ'],'肢體':['ㄓ','ㄊㄧˇ'],'身懷絕技':['ㄕㄣ','ㄏㄨㄞˊ','ㄐㄩㄝˊ','ㄐㄧˋ'],'厚實':['ㄏㄡˋ','ㄕˊ'],'靈活':['ㄌㄧㄥˊ','ㄏㄨㄛˊ'],
})
base.WD.update({
 '不僅':['ㄅㄨˋ','ㄐㄧㄣˇ'],'僅僅':['ㄐㄧㄣˇ','ㄐㄧㄣˇ'],'號碼':['ㄏㄠˋ','ㄇㄚˇ'],'口號':['ㄎㄡˇ','ㄏㄠˋ'],
 '阿姆斯壯':['ㄚ','ㄇㄨˇ','ㄙ','ㄓㄨㄤˋ'],'保姆':['ㄅㄠˇ','ㄇㄨˇ'],'斯文':['ㄙ','ㄨㄣˊ'],
 '仍然':['ㄖㄥˊ','ㄖㄢˊ'],'仍舊':['ㄖㄥˊ','ㄐㄧㄡˋ'],'津津樂道':['ㄐㄧㄣ','ㄐㄧㄣ','ㄌㄜˋ','ㄉㄠˋ'],'津津有味':['ㄐㄧㄣ','ㄐㄧㄣ','ㄧㄡˇ','ㄨㄟˋ'],
 '嘗試':['ㄔㄤˊ','ㄕˋ'],'品嘗':['ㄆㄧㄣˇ','ㄔㄤˊ'],'試驗':['ㄕˋ','ㄧㄢˋ'],'探測':['ㄊㄢˋ','ㄘㄜˋ'],'測量':['ㄘㄜˋ','ㄌㄧㄤˊ'],
 '太空總署':['ㄊㄞˋ','ㄎㄨㄥ','ㄗㄨㄥˇ','ㄕㄨˇ'],'署長':['ㄕㄨˇ','ㄓㄤˇ'],'億萬':['ㄧˋ','ㄨㄢˋ'],'一億':['ㄧ','ㄧˋ'],
 '大富翁':['ㄉㄚˋ','ㄈㄨˋ','ㄨㄥ'],'老翁':['ㄌㄠˇ','ㄨㄥ'],'嚮往':['ㄒㄧㄤˋ','ㄨㄤˇ'],'嚮導':['ㄒㄧㄤˋ','ㄉㄠˇ'],
 '吸引':['ㄒㄧ','ㄧㄣˇ'],'引力':['ㄧㄣˇ','ㄌㄧˋ'],'催生':['ㄘㄨㄟ','ㄕㄥ'],'催促':['ㄘㄨㄟ','ㄘㄨˋ'],
 '發射':['ㄈㄚ','ㄕㄜˋ'],'太空':['ㄊㄞˋ','ㄎㄨㄥ'],'月球':['ㄩㄝˋ','ㄑㄧㄡˊ'],'火箭':['ㄏㄨㄛˇ','ㄐㄧㄢˋ'],'星星':['ㄒㄧㄥ','ㄒㄧㄥ'],
})
base.WD.update({
 '自豪':['ㄗˋ','ㄏㄠˊ'],'豪華':['ㄏㄠˊ','ㄏㄨㄚˊ'],'忽然':['ㄏㄨ','ㄖㄢˊ'],'忽略':['ㄏㄨ','ㄌㄩㄝˋ'],
 '瞧見':['ㄑㄧㄠˊ','ㄐㄧㄢˋ'],'瞧瞧':['ㄑㄧㄠˊ','ㄑㄧㄠˊ'],'沙灘':['ㄕㄚ','ㄊㄢ'],'海灘':['ㄏㄞˇ','ㄊㄢ'],
 '青苔':['ㄑㄧㄥ','ㄊㄞˊ'],'苔蘚':['ㄊㄞˊ','ㄒㄧㄢˇ'],'打滾':['ㄉㄚˇ','ㄍㄨㄣˇ'],'滾動':['ㄍㄨㄣˇ','ㄉㄨㄥˋ'],
 '禁不住':['ㄐㄧㄣ','ㄅㄨˋ','ㄓㄨˋ'],'情不自禁':['ㄑㄧㄥˊ','ㄅㄨˋ','ㄗˋ','ㄐㄧㄣ'],
 '一望無際':['ㄧ','ㄨㄤˋ','ㄨˊ','ㄐㄧˋ'],'國際':['ㄍㄨㄛˊ','ㄐㄧˋ'],'寬廣':['ㄎㄨㄢ','ㄍㄨㄤˇ'],'廣大':['ㄍㄨㄤˇ','ㄉㄚˋ'],
 '萬丈':['ㄨㄢˋ','ㄓㄤˋ'],'一丈':['ㄧ','ㄓㄤˋ'],'水災':['ㄕㄨㄟˇ','ㄗㄞ'],'旱災':['ㄏㄢˋ','ㄗㄞ'],'乾旱':['ㄍㄢ','ㄏㄢˋ'],
 '耗盡':['ㄏㄠˋ','ㄐㄧㄣˋ'],'消耗':['ㄒㄧㄠ','ㄏㄠˋ'],'遺憾':['ㄧˊ','ㄏㄢˋ'],'遺失':['ㄧˊ','ㄕ'],'缺憾':['ㄑㄩㄝ','ㄏㄢˋ'],
 '貝殼':['ㄅㄟˋ','ㄎㄜˊ'],'池塘':['ㄔˊ','ㄊㄤˊ'],'草地':['ㄘㄠˇ','ㄉㄧˋ'],'石頭':['ㄕˊ','ㄊㄡˊ'],'海浪':['ㄏㄞˇ','ㄌㄤˋ'],
})
base.WD.update({
 '皎潔':['ㄐㄧㄠˇ','ㄐㄧㄝˊ'],'皎月':['ㄐㄧㄠˇ','ㄩㄝˋ'],'瘦小':['ㄕㄡˋ','ㄒㄧㄠˇ'],'消瘦':['ㄒㄧㄠ','ㄕㄡˋ'],
 '嫦娥':['ㄔㄤˊ','ㄜˊ'],'嫦娥奔月':['ㄔㄤˊ','ㄜˊ','ㄅㄣ','ㄩㄝˋ'],'娥眉':['ㄜˊ','ㄇㄟˊ'],
 '搗藥':['ㄉㄠˇ','ㄧㄠˋ'],'搗碎':['ㄉㄠˇ','ㄙㄨㄟˋ'],'吳剛':['ㄨˊ','ㄍㄤ'],'吳家':['ㄨˊ','ㄐㄧㄚ'],
 '冰霜':['ㄅㄧㄥ','ㄕㄨㄤ'],'霜雪':['ㄕㄨㄤ','ㄒㄩㄝˇ'],'映照':['ㄧㄥˋ','ㄓㄠˋ'],'倒映':['ㄉㄠˋ','ㄧㄥˋ'],
 '勾勒':['ㄍㄡ','ㄌㄜˋ'],'勾住':['ㄍㄡ','ㄓㄨˋ'],'浮現':['ㄈㄨˊ','ㄒㄧㄢˋ'],'漂浮':['ㄆㄧㄠ','ㄈㄨˊ'],
 '一盞':['ㄧ','ㄓㄢˇ'],'燈盞':['ㄉㄥ','ㄓㄢˇ'],'是否':['ㄕˋ','ㄈㄡˇ'],'否則':['ㄈㄡˇ','ㄗㄜˊ'],
 '依舊':['ㄧ','ㄐㄧㄡˋ'],'舊書':['ㄐㄧㄡˋ','ㄕㄨ'],'淚水':['ㄌㄟˋ','ㄕㄨㄟˇ'],'眼淚':['ㄧㄢˇ','ㄌㄟˋ'],
 '孤單':['ㄍㄨ','ㄉㄢ'],'孤獨':['ㄍㄨ','ㄉㄨˊ'],'月光':['ㄩㄝˋ','ㄍㄨㄤ'],'玉兔':['ㄩˋ','ㄊㄨˋ'],
 '樹梢':['ㄕㄨˋ','ㄕㄠ'],'影子':['ㄧㄥˇ','˙ㄗ'],'窗前':['ㄔㄨㄤ','ㄑㄧㄢˊ'],'明亮':['ㄇㄧㄥˊ','ㄌㄧㄤˋ'],
})
base.WD.update({
 '乖乖':['ㄍㄨㄞ','ㄍㄨㄞ'],'乖巧':['ㄍㄨㄞ','ㄑㄧㄠˇ'],'筋斗雲':['ㄐㄧㄣ','ㄉㄡˇ','ㄩㄣˊ'],'筋骨':['ㄐㄧㄣ','ㄍㄨˇ'],
 '斗篷':['ㄉㄡˇ','ㄆㄥˊ'],'金箍棒':['ㄐㄧㄣ','ㄍㄨ','ㄅㄤˋ'],'箍住':['ㄍㄨ','ㄓㄨˋ'],
 '呼喚':['ㄏㄨ','ㄏㄨㄢˋ'],'喚醒':['ㄏㄨㄢˋ','ㄒㄧㄥˇ'],'呼風喚雨':['ㄏㄨ','ㄈㄥ','ㄏㄨㄢˋ','ㄩˇ'],
 '掀翻':['ㄒㄧㄢ','ㄈㄢ'],'掀開':['ㄒㄧㄢ','ㄎㄞ'],'修行':['ㄒㄧㄡ','ㄒㄧㄥˊ'],'修理':['ㄒㄧㄡ','ㄌㄧˇ'],
 '咒語':['ㄓㄡˋ','ㄩˇ'],'念咒':['ㄋㄧㄢˋ','ㄓㄡˋ'],'橘子':['ㄐㄩˊ','˙ㄗ'],'橘色':['ㄐㄩˊ','ㄙㄜˋ'],
 '擋住':['ㄉㄤˇ','ㄓㄨˋ'],'阻擋':['ㄗㄨˇ','ㄉㄤˇ'],'掏出':['ㄊㄠ','ㄔㄨ'],'掏桃子':['ㄊㄠ','ㄊㄠˊ','˙ㄗ'],
 '齊天大聖':['ㄑㄧˊ','ㄊㄧㄢ','ㄉㄚˋ','ㄕㄥˋ'],'整齊':['ㄓㄥˇ','ㄑㄧˊ'],'大聖':['ㄉㄚˋ','ㄕㄥˋ'],'聖人':['ㄕㄥˋ','ㄖㄣˊ'],
 '砰然':['ㄆㄥ','ㄖㄢˊ'],'砰地':['ㄆㄥ','˙ㄉㄜ'],'壓住':['ㄧㄚ','ㄓㄨˋ'],'壓力':['ㄧㄚ','ㄌㄧˋ'],
 '小猴':['ㄒㄧㄠˇ','ㄏㄡˊ'],'手掌':['ㄕㄡˇ','ㄓㄤˇ'],'桃子':['ㄊㄠˊ','˙ㄗ'],'強壯':['ㄑㄧㄤˊ','ㄓㄨㄤˋ'],
})
isHan = base.isHan
def annotate(text, where, force=None):
    # 一、不全站標本調（check_ruby_dict 標準），不標變調
    rows = base.annotate(text, where, force=force)
    for r in rows:
        if r['c'] == '一': r['z'] = 'ㄧ'
        elif r['c'] == '不': r['z'] = 'ㄅㄨˋ'
    return rows
_hw=base.hanzi_writer
def hanzi_writer(ch):
    # 粿/粽 hanzi-writer-data@2.0.1 無檔，部件組裝（米取糧左部、果取棵右部、宗取棕右部）
    if ch=="粿":
        a,b=base.hw_raw("糧"),base.hw_raw("棵")
        return {"strokes":a["strokes"][:6]+b["strokes"][4:],"medians":a["medians"][:6]+b["medians"][4:]}
    if ch=="粽":
        a,b=base.hw_raw("糧"),base.hw_raw("棕")
        return {"strokes":a["strokes"][:6]+b["strokes"][4:],"medians":a["medians"][:6]+b["medians"][4:]}
    return _hw(ch)


def art_hash(s):
    h = 0x811c9dc5
    for ch in s:
        h ^= ord(ch); h = (h * 0x01000193) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"; out = ""
    while h: out = digits[h % 36] + out; h //= 36
    return out.rjust(7, "0")

def main():
    src = json.load(open(ROOT/"data/expansion/kangxuan-g4-content-src.json", encoding="utf-8"))
    index = json.load(open(ROOT/"public/content/index.json", encoding="utf-8"))
    books = load_shared_json("data/expansion/books.json", str(ROOT))
    manifest = load_shared_json("docs/art/manifest.json", str(ROOT))
    errors = []
    learned = set()
    for g in index["grades"]:
        if g["grade"] == 4: continue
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
                words.append({"w": w, "ruby": annotate(w, f"{lid} {ch} 詞語", force={w.index(ch): c["zhuyin"]})})
            text = c["sentence"].rstrip("。！？")
            sent = {"text": text, "ruby": annotate(text, f"{lid} {ch} 例句"), "pic": c["pic"], "art": c["art"],
                    "unlearned": sorted({x for x in text if isHan(x) and x not in learned and x not in order})}
            hw = hanzi_writer(ch)
            check = len(hw["strokes"]) == len(hw["medians"]) == c["strokeCount"]
            chars_out.append({"char": ch, "kind": "write", "zhuyin": c["zhuyin"], "radical": c["radical"],
                "strokeCount": c["strokeCount"],
                "mainWord": [words[0]["w"], ".".join(r["z"] or "" for r in words[0]["ruby"])],
                "moreWords": [[words[1]["w"], ".".join(r["z"] or "" for r in words[1]["ruby"])]],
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
            hit = L.get("exampleSentences", {}).get(w) or next((s if s.endswith(("。", "！", "？")) else s+"。" for s in pool if w in s), None)
            if not hit: errors.append(f"{lid} 官方語詞無例句 {w}"); continue
            examples.append({"id": f"{lid}:example-word:{w}", "target": w, "text": hit,
                             "ruby": annotate(hit, f"{lid} 語詞例句")})
            dictation.append({"id": f"{lid}:dictation-word:{w}", "type": "dictation", "target": w,
                              "line": hit, "zhuyin": ".".join(r["z"] or "" for r in annotate(w, f"{lid} 語詞"))})
        for c in L["chars"]:
            dictation.append({"id": f"{lid}:dictation-char:{c['char']}", "type": "dictation", "target": c["char"],
                "line": f"{c['sentence']}（{c['char']}{c['zhuyin']}）", "zhuyin": c["zhuyin"]})
        out = {"id": lid, "version": "康軒", "grade": 4, "term": term, "lesson": L["lessonNo"],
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
    # index 合併：四年級下移除舊 kangxuan 條目後尾端加新條目，重算兩數
    for g in index["grades"]:
        if g["grade"] != 4: continue
        for t in g["terms"]:
            if t["term"] == "下":
                t["lessons"] = [e for e in t["lessons"] if e.get("publisher") != "kangxuan"] + new_entries
        g["lessonCount"] = sum(len(t["lessons"]) for t in g["terms"])
        g["charCount"] = sum(len(e.get("chars") or "") for t in g["terms"] for e in t["lessons"])
    update_content_index_volume("kangxuan-g4-b", new_entries, str(ROOT))
    for b in books["books"]:
        if b["bookId"] == "kangxuan-g4-b":
            b.update({"status": "in-progress", "lessonCount": 12, "charCount": 180,
                "expectedLessonIds": [f"kangxuan-g4-b-l{i:02d}" for i in range(1, 13)],
                "source": {"status": "verified", "schoolYear": "114",
                    "edition": "教育部審定本（康軒國小國語四年級下學期）；刷次未查",
                    "url": "https://pedia.cloud.edu.tw/Bookmark/TCollection?TextNameId=0103041140201",
                    "bibliography": "教育部教育百科「生字詞彙表」逐課清單（見 data/expansion/kangxuan-g4-source.json）；第1-12課明細已查證",
                    "capturedAt": "2027-01-01", "gaps": ["刷次未查證"]}})
    save_volume_patch("data/expansion/books.json", "kangxuan-g4-b", {"books": [b for b in books["books"] if b["bookId"]=="kangxuan-g4-b"]}, str(ROOT))
    counts = {}
    for e in manifest["entries"]: counts[e["kind"]] = counts.get(e["kind"], 0) + 1
    manifest["total"] = len(manifest["entries"]); manifest["counts"] = counts
    save_volume_patch("docs/art/manifest.json", "kangxuan-g4-b", {"entries": [e for e in manifest["entries"] if str(e.get("lesson") or "").startswith("kangxuan-g4-b-") or str(e.get("id") or "").startswith("bg/map-kangxuan-g4-b-")]}, str(ROOT))
    print(f"REVIEW {len(base.REVIEW)}")
    for r in base.REVIEW[:50]: print("REVIEW", r)
    if base.REVIEW: errors.append(f"REVIEW 未核對 {len(base.REVIEW)}")
    if errors:
        for e in errors: print("錯誤", e, file=sys.stderr)
        sys.exit(1)
    print("build_kangxuan_g4 完成")
if __name__ == "__main__":
    main()
