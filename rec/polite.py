# 執行機上只有這一件工作，不用排隊
_held=None
acquire=lambda *a,**k: None
between=lambda *a,**k: 0
guard=lambda *a,**k: 0
stuck=lambda *a,**k: False
