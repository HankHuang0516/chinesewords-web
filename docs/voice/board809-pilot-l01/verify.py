"""看板 #809：重算 83 支的 sha256、秒數、LUFS、真峰，跟 pilot.csv 比。--selftest：故意改壞一支要 FAIL，還原要 PASS。"""
import csv, hashlib, json, os, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))

def measure(p):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(s[s.rindex('{'):s.rindex('}') + 1])
    d = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout
    return float(d), float(j['input_i']), float(j['input_tp'])

def check(root):
    rows = list(csv.DictReader(open(os.path.join(root, 'pilot.csv'), encoding='utf-8-sig'))); bad = []
    if len(rows) != 83 or len({r['句號'] for r in rows}) != 83: bad.append(f'筆數 {len(rows)}，應為 83 且不重複')
    files = {f for f in os.listdir(os.path.join(root, 'mp3')) if f.endswith('.mp3')}
    if files != {os.path.basename(r['檔名']) for r in rows}: bad.append('mp3 資料夾跟表對不上')
    for r in rows:
        p = os.path.join(root, r['檔名'])
        if not os.path.exists(p): bad.append(f"{r['句號']} 缺檔"); continue
        if hashlib.sha256(open(p, 'rb').read()).hexdigest() != r['sha256']: bad.append(f"{r['句號']} sha256 不符"); continue
        d, i, tp = measure(p)
        if abs(d - float(r['秒數'])) > .05: bad.append(f"{r['句號']} 秒數 {d} 表 {r['秒數']}")
        if abs(i - float(r['LUFS'])) > .3 or not -19 <= i <= -16: bad.append(f"{r['句號']} LUFS {i} 表 {r['LUFS']}")
        if tp > -0.1: bad.append(f"{r['句號']} 真峰 {tp}")
        if r['判定'] != '相同' and not r['說明']: bad.append(f"{r['句號']} 沒有說明")
    return rows, bad

def main():
    root = HERE
    if '--selftest' in sys.argv:
        with tempfile.TemporaryDirectory() as t:
            root = os.path.join(t, 'x'); shutil.copytree(HERE, root); p = os.path.join(root, 'mp3', 'hanlin-g3-a-l01-sent-01.mp3'); b = open(p, 'rb').read()
            open(p, 'wb').write(b[:-200]); _, bad = check(root); print('改壞一支：', 'FAIL ' + bad[0] if bad else '沒抓到')
            open(p, 'wb').write(b); _, back = check(root); print('還原：', 'PASS' if not back else 'FAIL ' + back[0]); return 0 if bad and not back else 1
    rows, bad = check(root); print(f"{len(rows)} 筆，相同 {sum(r['判定'] == '相同' for r in rows)}，已解釋 {sum(r['判定'] != '相同' for r in rows)}，總長 {sum(float(r['秒數']) for r in rows):.1f} 秒")
    print('PASS 未解釋 0' if not bad else 'FAIL\n' + '\n'.join(bad)); return 0 if not bad else 1
if __name__ == '__main__': sys.exit(main())
