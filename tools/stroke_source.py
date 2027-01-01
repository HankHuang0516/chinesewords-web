"""產生課檔時的筆順：只用本專案課檔裡已經有的（來源與授權見 NOTICE.md），不從別的地方帶進來。

用法：STROKES = stroke_source.load(根目錄)；STROKES.get(字) 是 {'strokes', 'medians'}，沒有就是 None。
沒有的字先到 hanzi-writer-data 找，再照 docs/expansion/SOURCE-POLICY.md 補進 data/stroke-fixes.json。
"""
import glob, json, os
from shared_data import load_shared_json

def load(root):
    out = {}
    for path in sorted(glob.glob(os.path.join(root, 'public/content/*.json'))):
        lesson = json.load(open(path, encoding='utf-8'))
        if not isinstance(lesson, dict) or not isinstance(lesson.get('chars'), list): continue
        for c in lesson['chars']:
            hw = c.get('hanziWriter')
            if hw: out.setdefault(c['char'], {'strokes': hw['strokes'], 'medians': hw['medians']})
    try:
        fixes = load_shared_json('data/stroke-fixes.json', root)
        for ch, hw in (fixes.get('patched') or {}).items():
            out.setdefault(ch, {'strokes': hw['strokes'], 'medians': hw['medians']})
    except FileNotFoundError:
        pass
    return out
