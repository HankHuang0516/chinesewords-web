# macOS 裝不了 WeTextProcessing（pynini 要 OpenFst）。只做直通：國小／ㄅㄆㄇ的句子先在生成前把數字寫成國字。
class Normalizer:
    def __init__(self, *a, **k): pass
    def normalize(self, text): return text
