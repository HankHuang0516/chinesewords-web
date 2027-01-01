import sys, os, json, glob
T = '/Volumes/ProjectsData/tts'
sys.path[:0] = [T + '/shim', T + '/BreezyVoice', T + '/BreezyVoice/third_party/Matcha-TTS', T]
import speedrules as SP
target = SP.sentence

def main(jf, src, out):
    import torch, soundfile as sf, librosa, numpy as np
    from matcha.utils.audio import mel_spectrogram
    torch.set_num_threads(3)
    rows = [r for r in json.load(open(jf)) if not os.path.exists(f"{out}/{r['id']}.wav") and os.path.exists(f"{src}/{r['id']}.wav")]
    [SP.allowed(r['target']) for r in rows]
    if not rows:
        print('放慢 0')
        return
    os.chdir(T + '/BreezyVoice')
    from hyperpyyaml import load_hyperpyyaml
    d = os.path.dirname(glob.glob(T + '/hf-cache/**/cosyvoice.yaml', recursive=True)[0])
    h = load_hyperpyyaml(open(d + '/cosyvoice.yaml'), overrides={'llm': None, 'flow': None})['hift']
    h.load_state_dict(torch.load(d + '/hift.pt', map_location='cpu'))
    h.eval()
    if hasattr(h, 'remove_weight_norm'):
        try:
            h.remove_weight_norm()
        except Exception:
            pass
    os.makedirs(out, exist_ok=True)
    n = 0
    for r in rows:
        y, _ = librosa.load(f"{src}/{r['id']}.wav", sr=22050, mono=True)
        a, b = librosa.effects.trim(y, top_db=38, frame_length=1024, hop_length=128)[1]
        y = np.pad(y[max(0, a - int(0.06 * 22050)):min(len(y), b + int(0.05 * 22050))], int(0.05 * 22050))
        c = max(1, sum(('一' <= q <= '鿿' for q in r['text'])))
        iv = librosa.effects.split(y, top_db=40, frame_length=1024, hop_length=128)
        v = sum((q - p for p, q in iv)) / 22050
        k = min(1.0, max(SP.SLOWEST, v / (r['target'] * c)))
        if k < SP.SKIP:
            with torch.inference_mode():
                m = mel_spectrogram(torch.from_numpy(y).float().clamp(-1, 1)[None], n_fft=1024, num_mels=80, sampling_rate=22050, hop_size=256, win_size=1024, fmin=0, fmax=8000, center=False)
                m = torch.nn.functional.interpolate(m, size=int(m.shape[2] / k), mode='linear')
                y = h.inference(mel=m).cpu().numpy()[0]
        t = f"{out}/{r['id']}.tmp.wav"
        sf.write(t, y, 22050)
        os.replace(t, f"{out}/{r['id']}.wav")
        n += 1
    print('放慢', n)
if __name__ == '__main__':
    main(*sys.argv[1:4])
    sys.stdout.flush()
    os._exit(0)
