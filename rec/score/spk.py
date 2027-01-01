import sys, os, glob
T = '/Volumes/ProjectsData/tts'
import numpy as np, librosa, onnxruntime, torch, torchaudio.compliance.kaldi as K
_o = onnxruntime.SessionOptions()
_o.intra_op_num_threads = 2
_p = glob.glob(T + '/hf-cache/**/campplus.onnx', recursive=True)[0]
_s = onnxruntime.InferenceSession(_p, sess_options=_o, providers=['CPUExecutionProvider'])

def emb(y):
    y = y[np.abs(y) > 0] if False else y
    n = int(1.5 * 16000)
    y = np.tile(y, int(np.ceil(n / max(1, len(y))))) if len(y) < n else y
    f = K.fbank(torch.from_numpy(y.astype('float32'))[None], num_mel_bins=80, dither=0, sample_frequency=16000)
    f = f - f.mean(0, keepdim=True)
    e = _s.run(None, {_s.get_inputs()[0].name: f[None].numpy()})[0].flatten()
    return e / np.linalg.norm(e)

def load16(p):
    y, _ = librosa.load(p, sr=16000, mono=True)
    return librosa.effects.trim(y, top_db=38)[0]

def f0(y):
    v = librosa.yin(y, fmin=90, fmax=450, sr=16000, frame_length=1024)
    r = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    m = min(len(v), len(r))
    q = v[:m][r[:m] > r.max() * 0.25]
    return float(np.median(q)) if len(q) else 0
