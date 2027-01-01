import os, subprocess, tempfile, shutil, opencc, hear
CC = opencc.OpenCC('s2t')

def listen(paths):
    if not paths:
        return {}
    d = tempfile.mkdtemp(prefix='dbl-', dir='/Volumes/ProjectsData/tts/say/reuse809/second')
    out = []
    try:
        for n, p in enumerate(paths):
            o = f'{d}/{n}.wav'
            subprocess.run(['/opt/homebrew/bin/ffmpeg', '-v', 'error', '-y', '-i', p, '-af', 'atempo=0.85', '-ar', '24000', '-ac', '1', o], check=True)
            out.append(o)
        H = hear.listen(out, 'zh-CN')
        return {os.path.basename(p): CC.convert(H.get(f'{n}.wav', '')) for n, p in enumerate(paths)}
    finally:
        shutil.rmtree(d)
