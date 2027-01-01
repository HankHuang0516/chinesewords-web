import re, sys, os
sys.path.insert(0, '/Volumes/ProjectsData/tts')
H = re.compile('[一-鿿]')

def why(text, raw, heard):
    import librosa, speedrules as SP
    n = len(H.findall(text))
    if n > 4:
        return ''
    if any((len(H.findall(h)) != n for h in heard)):
        return '聽到的字比詞多'
    if os.path.exists(raw):
        y, _ = librosa.load(raw, sr=22050, mono=True)
        y, _ = librosa.effects.trim(y, top_db=38)
        if len(y) / 22050 < SP.SHORT[n] * n * SP.SHORT_SLOWEST:
            return '原始念太快，放慢到上限還不夠'
    return ''
