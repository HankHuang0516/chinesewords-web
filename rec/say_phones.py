# 從 gen_multi.py 和 single_inference.py 拿需要的部分（逐字讀音、文字正規化），不載入注音模型
import re, ast, os; T = '/Volumes/ProjectsData/tts'
_t = ast.parse(open(T + '/say/k1029/gen_multi.py', encoding='utf-8').read()); _n = {'re': re, '_re': re}
for q in _t.body:
    if (isinstance(q, ast.Assign) and any(ast.unparse(x) in ('_SYL', '_TONE') for x in q.targets)) or (isinstance(q, ast.FunctionDef) and q.name == 'phones'): exec(compile(ast.Module([q], []), 'gen_multi', 'exec'), _n)
phones = _n['phones']
from cosyvoice.cli.frontend import CosyVoiceFrontEnd, ZhNormalizer
from cosyvoice.utils.frontend_utils import contains_chinese, replace_blank, replace_corner_mark, remove_bracket, spell_out_number
_s = ast.parse(open(T + '/BreezyVoice/single_inference.py', encoding='utf-8').read()); _m = dict(globals())
for q in _s.body:
    if isinstance(q, ast.ClassDef) and q.name == 'CustomCosyVoiceFrontEnd': q.body = [f for f in q.body if getattr(f, 'name', '') == 'text_normalize_new']; exec(compile(ast.Module([q], []), 'single_inference', 'exec'), _m)
CustomCosyVoiceFrontEnd = _m['CustomCosyVoiceFrontEnd']
