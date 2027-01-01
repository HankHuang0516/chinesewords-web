import sys
sys.path[:0] = ['/Volumes/ProjectsData/tts/b1060']
import numpy as np
from tone import tone
T1 = 4.8

def why(z, l, d=None, v=None, t1=T1, full=True):
    k = tone(z)
    if l is None:
        return ['量不到音高']
    r = np.asarray(l) - t1
    w = []
    lo = r.min()
    at = int(r.argmin())
    rise = r[at:].max() - lo
    fall = r[:4].max() - r[4:].min()
    if k == '1':
        if abs(np.median(r)) > 3.2:
            w.append(f'一聲高度不對 {np.median(r):+.1f}')
        if r[1:7].max() - r[1:7].min() > 3.5:
            w.append(f'一聲不平，差 {r[1:7].max() - r[1:7].min():.1f}')
    if k == '2':
        if rise < 4:
            w.append(f'二聲只升 {rise:.1f}')
        if r[-2:].max() < -5:
            w.append(f'二聲尾巴太低 {r[-2:].max():+.1f}')
        if lo < -13.5:
            w.append(f'二聲中間太低 {lo:+.1f}（像三聲）')
    if k == '4':
        if r[:4].max() < -2:
            w.append(f'四聲起音太低 {r[:4].max():+.1f}（像三聲）')
        if fall < 5:
            w.append(f'四聲只掉 {fall:.1f}')
        if r[4:].argmin() < 3 and r[-1] - r[4:].min() > 5:
            w.append('四聲尾巴往上')
    if k == '3':
        if r[:2].max() > 0:
            w.append(f'三聲起音太高 {r[:2].max():+.1f}（像四聲）')
        if lo > -10.3:
            w.append(f'三聲不夠低 {lo:+.1f}（像二聲）')
        if r[-1] > 1.5:
            w.append(f'三聲尾巴太高 {r[-1]:+.1f}（像二聲）')
        if full:
            if rise < 2:
                w.append(f'三聲尾巴沒升回來 {rise:.1f}（單獨聽像輕聲）')
            if v is not None and v < 0.3:
                w.append(f'三聲有聲只有 {v:.2f} 秒')
            if d is not None and d < 0.42:
                w.append(f'三聲只有 {d:.2f} 秒')
    if k == '0':
        if r[:2].mean() > 0:
            w.append(f'輕聲起音太高 {r[:2].mean():+.1f}')
        if d is not None and d > 0.5:
            w.append(f'輕聲拖到 {d:.2f} 秒')
        if rise > 3:
            w.append('輕聲尾巴往上')
    return w
