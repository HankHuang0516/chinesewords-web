import json, os, time, subprocess
T = '/Volumes/ProjectsData/tts/'

def busy():
    try:
        d = json.load(open(T + 'say/yield.json'))
        return bool(d.get('manual') or d.get('hold') or d.get('sim'))
    except Exception:
        return True

def gen(lines, out, env):
    R = [json.loads(l) for l in open(lines)]
    t0 = time.time()
    bad = 0
    while True:
        m = [r for r in R if not os.path.exists(f"{out}/{r['id']}.wav")]
        if not m:
            return
        if time.time() - t0 > 21600 or bad >= 3:
            raise SystemExit(f'還有 {len(m)} 段沒錄到，停')
        if busy():
            time.sleep(20)
            continue
        f = lines + '.todo'
        open(f, 'w').write(''.join((json.dumps(r, ensure_ascii=False) + '\n' for r in m)))
        c = subprocess.run([T + 'venv-breezy/bin/python', '-W', 'ignore', T + 'say/fast/gen_lean.py', f, out, '--threads', '4'], env=env, stdout=open(lines + '.log', 'a'), stderr=subprocess.STDOUT).returncode
        if c and c != -15 and (not busy()):
            bad += 1
            time.sleep(30)
        elif c:
            time.sleep(20)
