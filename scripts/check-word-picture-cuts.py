#!/usr/bin/env python3
"""看板 #848 切格白線檢查：四邊往內 12% 有整條幾乎純白線即 FAIL (exit=1)。
用法: python3 scripts/check-word-picture-cuts.py <圖檔...>（.webp 或 .webp.b64）
切格規範見 docs/art/board848-source.md：找白隔線實際位置、每邊內收 1.5-2%。"""
import base64, io, os, sys
from PIL import Image
import numpy as np

def white_lines(im):
    a = np.asarray(im.convert('RGB')).astype(int)
    white = a.min(axis=2) > 242
    h, w = white.shape
    band = int(min(h, w) * 0.12)
    rows, cols = white.mean(axis=1), white.mean(axis=0)
    bad = [f'row{i}' for i in list(range(band)) + list(range(h - band, h)) if rows[i] > 0.98]
    bad += [f'col{i}' for i in list(range(band)) + list(range(w - band, w)) if cols[i] > 0.98]
    return bad

def main(files):
    bad = 0
    for f in files:
        im = Image.open(io.BytesIO(base64.b64decode(open(f).read()))) if f.endswith('.b64') else Image.open(f)
        b = white_lines(im)
        if b:
            bad += 1
            print('FAIL', os.path.basename(f), b[:4])
    print(f'white-line check: {len(files) - bad} PASS / {bad} FAIL')
    return 1 if bad else 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
