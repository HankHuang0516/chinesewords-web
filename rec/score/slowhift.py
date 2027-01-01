import sys, os, json
T = '/Volumes/ProjectsData/tts'
sys.path[:0] = [T + '/shim', T + '/BreezyVoice', T + '/BreezyVoice/third_party/Matcha-TTS', T]
import speedrules as SP
PER = SP.SHORT

def main(src, out, rows):
    lo = SP.SHORT_SLOWEST
    import torch, soundfile as sf, librosa, numpy as np
    from matcha.utils.audio import mel_spectrogram
    torch.set_num_threads(3)
    os.chdir(T + '/BreezyVoice')
    from hyperpyyaml import load_hyperpyyaml
    import glob
    d = os.path.dirname(glob.glob(T + '/hf-cache/**/cosyvoice.yaml', recursive=True)[0])
    cfg = load_hyperpyyaml(open(d + '/cosyvoice.yaml'), overrides={'llm': None, 'flow': None})
    h = cfg['hift']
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
        y, _ = librosa.load(f"{src}/{r['take']}.wav", sr=22050, mono=True)
        y, _ = librosa.effects.trim(y, top_db=38)
        y = np.pad(y, int(0.05 * 22050))
        c = sum(('一' <= q <= '鿿' for q in r['text']))
        t = PER.get(c)
        k = min(1.0, max(lo, (len(y) / 22050 - 0.1) / (t * c))) if t and c <= 4 else 1.0
        if k >= SP.SKIP:
            sf.write(f"{out}/{r['id']}.wav", y, 22050)
            n += 1
            continue
        with torch.inference_mode():
            m = mel_spectrogram(torch.from_numpy(y).float().clamp(-1, 1)[None], n_fft=1024, num_mels=80, sampling_rate=22050, hop_size=256, win_size=1024, fmin=0, fmax=8000, center=False)
            m = torch.nn.functional.interpolate(m, size=int(m.shape[2] / k), mode='linear')
            w = h.inference(mel=m).cpu().numpy()[0]
        sf.write(f"{out}/{r['id']}.wav", w, 22050)
        n += 1
    print('放慢', n)
if __name__ == '__main__':
    rows = json.load(open(sys.argv[1]))
    main(sys.argv[2], sys.argv[3], [r for r in rows if not os.path.exists(f"{sys.argv[3]}/{r['id']}.wav")])
