# 假的聲音工具（只給測試用）
# -16 - lufs '64k'
SR=24000
def load(p): return None
def fade(y,n=0): return y
def rms(y): return 1.0
def active(y): return y
def enc(y,o): return -17
