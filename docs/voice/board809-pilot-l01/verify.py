"""看板 #809：重算每支的 sha256、解碼、秒數、LUFS、真峰、停頓，跟 pilot.csv 比，並檢查辨識結果都有交代。
--selftest：在暫存複本各改壞一處，每一種都要 FAIL，還原要 PASS。需要 ffmpeg；秒數用解碼後的樣本數，不用容器時長。"""
import array, csv, hashlib, json, os, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
PAUSE_MAX = {'題目': 0.95, '其他': 0.85}      # 句子中間最長停頓（低於峰值 40 dB）；組裝上限是題目 0.8、其他 0.7 秒，多 0.15 秒是字頭字尾的弱音
PEAK_MAX, LUFS = -1.0, (-19.0, -16.0)

def decode(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
    if r.returncode or r.stderr: return None
    a = array.array('h'); a.frombytes(r.stdout[:len(r.stdout) // 2 * 2]); return a

def longest_pause(a, hop=240):
    peak = max(1, max(max(a), -min(a))); th = peak * 0.01
    loud = [max(max(a[i:i + hop]), -min(a[i:i + hop])) > th for i in range(0, len(a) - hop, hop)]
    if True not in loud: return 99.0
    s, e = loud.index(True), len(loud) - loud[::-1].index(True); best = run = 0
    for x in loud[s:e]:
        run = 0 if x else run + 1; best = max(best, run)
    return best * hop / SR

def loudness(p):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(s[s.rindex('{'):s.rindex('}') + 1]); return float(j['input_i']), float(j['input_tp'])

def check(root):
    rows = list(csv.DictReader(open(os.path.join(root, 'pilot.csv'), encoding='utf-8-sig'))); bad = []
    if len(rows) != 83 or len({r['句號'] for r in rows}) != 83: bad.append(f'COUNT 筆數 {len(rows)}，應為 83 且不重複')
    files = {f for f in os.listdir(os.path.join(root, 'mp3')) if f.endswith('.mp3')}
    if files != {os.path.basename(r['檔名']) for r in rows}: bad.append('FILES mp3 資料夾跟表對不上')
    for r in rows:
        k, p = r['句號'], os.path.join(root, r['檔名'])
        if r['判定'] not in ('相同', '已解釋') or (r['判定'] == '已解釋' and not r['說明'].strip()) or (r['判定'] == '相同' and r['讀音不同處'].strip()): bad.append(f'ASR {k} 辨識不同沒有交代')
        if not os.path.exists(p): bad.append(f'MISSING {k}'); continue
        a = decode(p)
        if not a: bad.append(f'DECODE {k} 解碼失敗'); continue
        if hashlib.sha256(open(p, 'rb').read()).hexdigest() != r['sha256']: bad.append(f'SHA {k} 不符')
        d = len(a) / SR
        if abs(d - float(r['秒數'])) > .05: bad.append(f"SECONDS {k} {d:.3f} 表 {r['秒數']}")
        g, lim = longest_pause(a), PAUSE_MAX['題目' if '-quiz-' in k else '其他']
        if g > lim: bad.append(f'PAUSE {k} 停頓 {g:.2f} 秒，上限 {lim}')
        i, tp = loudness(p)
        if abs(i - float(r['LUFS'])) > .3 or not LUFS[0] <= i <= LUFS[1]: bad.append(f"LUFS {k} {i} 表 {r['LUFS']}")
        if tp > PEAK_MAX: bad.append(f'PEAK {k} {tp} dBTP，上限 {PEAK_MAX}')
    return rows, bad

def selftest():
    name = 'hanlin-g3-a-l01-sent-01'; ok = True
    with tempfile.TemporaryDirectory() as t:
        root = os.path.join(t, 'x'); shutil.copytree(HERE, root); p = os.path.join(root, 'mp3', name + '.mp3'); c = os.path.join(root, 'pilot.csv')
        b, s = open(p, 'rb').read(), open(c, encoding='utf-8-sig').read()
        def silence():     # 句子中間塞 1.5 秒靜音
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(HERE, 'mp3', name + '.mp3'), '-filter_complex',
                '[0]asplit[x][y];[x]atrim=0:1[a];[y]atrim=1,asetpts=PTS-STARTPTS[b];anullsrc=r=24000:cl=mono,atrim=0:1.5[s];[a][s][b]concat=n=3:v=0:a=1', '-ar', '24000', '-ac', '1', '-b:a', '40k', p], check=True)
        cases = [('SHA', lambda: open(p, 'wb').write(b[:-200])), ('DECODE', lambda: open(p, 'wb').write(b'not an mp3' * 50)), ('MISSING', lambda: os.remove(p)), ('PAUSE', silence),
                 ('ASR', lambda: open(c, 'w', encoding='utf-8-sig').write(s.replace(',相同,', ',待確認,', 1)))]
        for want, breakit in cases:
            breakit(); _, bad = check(root); hit = [x for x in bad if x.startswith(want)]; print(f'故意弄壞 {want}：', 'FAIL ' + hit[0] if hit else '沒抓到'); ok &= bool(hit)
            open(p, 'wb').write(b); open(c, 'w', encoding='utf-8-sig').write(s)
        _, back = check(root); print('還原：', 'PASS' if not back else 'FAIL ' + '；'.join(back[:3])); return 0 if ok and not back else 1

def main():
    if '--selftest' in sys.argv: return selftest()
    rows, bad = check(HERE)
    print(f"{len(rows)} 筆，相同 {sum(r['判定'] == '相同' for r in rows)}，已解釋 {sum(r['判定'] == '已解釋' for r in rows)}，總長 {sum(float(r['秒數']) for r in rows):.1f} 秒")
    print('PASS 未解釋 0' if not bad else 'FAIL\n' + '\n'.join(bad)); return 0 if not bad else 1
if __name__ == '__main__': sys.exit(main())
