"""裝置內建楷體沒有的字，做成只含那幾個字的小字型（public/fonts/kai-patch.woff）。
外框由課檔現有的楷書筆順資料拼成，不用另外下載字型。要補新字：在 GLYPHS 加一行再重跑。
用法：python3 tools/build_kai_patch.py（需要 fontTools；字型已進版控，平常不用重跑）
"""
import json
import os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 字：[(課檔, 取哪個字, 筆畫起, 筆畫迄)]
GLYPHS = {
    '𪹚': [('nani-g4-b-l01', '爆', 0, 4), ('hanlin-g2-b-l03', '膀', 4, 14)],  # 火＋旁
}


def strokes(lesson, char, start, end):
    with open(os.path.join(ROOT, 'public/content', f'{lesson}.json'), encoding='utf8') as f:
        item = next(c for c in json.load(f)['chars'] if c['char'] == char)
    return item['hanziWriter']['strokes'][start:end]


def glyph(parts):
    pen = TTGlyphPen(None)
    for part in parts:
        for d in strokes(*part):
            rec = RecordingPen()
            parse_path(d, rec)
            area = AreaPen()
            rec.replay(area)
            out = Cu2QuPen(pen, 0.6)
            rec.replay(ReverseContourPen(out) if area.value > 0 else out)  # 每一筆方向一致，重疊處才不會變空心
    return pen.glyph()


names = {c: 'u%X' % ord(c) for c in GLYPHS}
fb = FontBuilder(1024, isTTF=True)
fb.setupGlyphOrder(['.notdef', *names.values()])
fb.setupCharacterMap({ord(c): n for c, n in names.items()})
fb.setupGlyf({'.notdef': TTGlyphPen(None).glyph(), **{names[c]: glyph(p) for c, p in GLYPHS.items()}})
fb.setupHorizontalMetrics({n: (1024, 0) for n in ['.notdef', *names.values()]})
fb.setupHorizontalHeader(ascent=900, descent=-124)
fb.setupNameTable({
    'familyName': 'CW Kai Patch', 'styleName': 'Regular',
    'copyright': 'Outlines derived from Make Me a Hanzi (AR PL KaitiM, Arphic Technology)',
    'licenseDescription': 'Arphic Public License',
})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-124, usWinAscent=900, usWinDescent=124)
fb.setupPost()
fb.font['head'].created = fb.font['head'].modified = 3849000000  # 固定時間，重跑結果一樣
fb.font.recalcTimestamp = False
fb.font.flavor = 'woff'
out = os.path.join(ROOT, 'public/fonts/kai-patch.woff')
fb.save(out)
print(out, os.path.getsize(out), 'bytes')
