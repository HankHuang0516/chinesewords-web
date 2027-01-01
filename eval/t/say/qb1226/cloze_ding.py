import re
src = open('/Volumes/ProjectsData/tts/say/cloze1029/cloze.py', encoding='utf-8').read()
import numpy as np
from voicelib import fade, SR
exec(src[src.index('def ding('):src.index('def cloze(')])
