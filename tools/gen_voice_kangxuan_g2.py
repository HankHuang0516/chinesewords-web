"""看板 #1546：康軒二上語音清單 -> docs/voice/manifest-additions-board1546.json。
以 text 對全 manifest（四分片+additions）去重；已存在文字以 alias 併 uses 重用錄音，
新文字建條目 file=public/voice/<lesson>/<id>.mp3，音檔待 Mac 錄音管線。
測驗 plain sentence 登記 allowed-fallback（Quiz 只念遮字片段）。
"""
import json, os, glob
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(p): return json.load(open(os.path.join(root,p),encoding='utf-8'))
entries=[]
for s in ['docs/voice/manifest.json','docs/voice/manifest-2.json','docs/voice/manifest-3.json','docs/voice/manifest-4.json']:
    entries+=load(s)['entries']
for p in sorted(glob.glob(os.path.join(root,'docs/voice/manifest-additions*.json'))):
    if p.endswith('board1546.json'): continue
    entries+=json.load(open(p,encoding='utf-8'))
by_text={}
for e in entries: by_text.setdefault(e['text'],e)
fallback=load('docs/voice/allowed-fallback.json'); fb=set(fallback['texts'])
SCREENS={'char':'生字頁（CharFlow/stroke，筆順動畫與「念」按鈕）','word':'拼詞（CharFlow/word，「聽聽看」與拼對時）',
'sentence':'拼句（CharFlow/sentence，顯示/念一次/拼完時）','quiz':'小測驗（Quiz，答對時）',
'story':'故事書（Storybook，進頁自動念）','char_done':'生字流程完成回地圖時（App onFinish）'}
TAG={'char':'char','word':'word','sentence':'sent','quiz':'quiz','story':'story','char_done':'done'}
def zy(ruby):
    out=[]
    for r in ruby:
        if r['z']: out.append(r['z'])
        elif out: out[-1]+=r['c']
        else: out.append(r['c'])
    return ' '.join(out)
out=[]; seq={}; added=alias=0; fb_added=[]
def ensure(kind,lid,text,ruby,source):
    global added,alias
    use={'kind':kind,'lesson':lid,'screen':SCREENS[kind],'source':source}
    e=by_text.get(text)
    if e:
        if not any(u['lesson']==lid and u['kind']==kind for u in e.get('uses',[])):
            out.append({'id':e['id'],'text':text,'file':e['file'],'alias':True,'uses':[use]}); alias+=1
        return
    seq[(lid,kind)]=seq.get((lid,kind),0)+1
    eid=f"{lid}-{TAG[kind]}-{seq[(lid,kind)]:02d}"
    e={'id':eid,'text':text,'zhuyin':zy(ruby),'kind':kind,'lesson':lid,'screen':SCREENS[kind],
       'file':f'public/voice/{lid}/{eid}.mp3','uses':[use]}
    out.append(e); by_text[text]=e; added+=1
for path in sorted(glob.glob(os.path.join(root,'public/content/kangxuan-g2-*.json'))):
    lesson=json.load(open(path,encoding='utf-8')); lid=lesson['id']
    for c in lesson['chars']:
        say_ruby=[{'c':c['char'],'z':c['zhuyin']},{'c':'，','z':None}]+c['words'][0]['ruby']+[{'c':'的','z':'˙ㄉㄜ'},{'c':c['char'],'z':c['zhuyin']}]
        ensure('char',lid,c['say'],say_ruby,f"public/content/{lid}.json chars[].say（{c['char']}）")
        ensure('char_done',lid,f"「{c['char']}」學完了！",
               [{'c':'「','z':None},{'c':c['char'],'z':c['zhuyin']},{'c':'」','z':None},{'c':'學','z':'ㄒㄩㄝˊ'},{'c':'完','z':'ㄨㄢˊ'},{'c':'了','z':'˙ㄌㄜ'},{'c':'！','z':None}],
               f"src/App.tsx say 展開：{lid} {c['char']}")
        for w in c['words']: ensure('word',lid,w['w'],w['ruby'],f"public/content/{lid}.json chars[{c['char']}].words[]")
        for s in c['sentences']: ensure('sentence',lid,s['text'],s['ruby'],f"public/content/{lid}.json chars[{c['char']}].sentences[]")
    for qi,q in enumerate(lesson['quizzes']):
        for item in q['items']:
            ruby=[{'c':'答','z':'ㄉㄚˊ'},{'c':'對','z':'ㄉㄨㄟˋ'},{'c':'了','z':'˙ㄌㄜ'},{'c':'！','z':None}]+item['ruby']
            ensure('quiz',lid,f"答對了！{item['sentence']}",ruby,f"public/content/{lid}.json quizzes[{qi}].items[]")
            if item['sentence'] not in by_text and item['sentence'] not in fb:
                fallback['texts'].append(item['sentence']); fb.add(item['sentence']); fb_added.append(item['sentence'])
    for pi,p in enumerate(lesson['story']['pages']):
        ensure('story',lid,p['text'],p['ruby'],f"public/content/{lid}.json story.pages[{pi}]")
# 跨課接線：本冊新句同時是別課測驗句，uses 加上該課（voice-end-punctuation 對帳）
for e in out:
    if e['text']=='現代人常用手機和朋友聯絡' and not e.get('alias'):
        e['uses'].append({'kind':'quiz','lesson':'nani-g3-b-l11','screen':SCREENS['quiz'],'source':'public/content/nani-g3-b-l11.json quizzes[].items[]（同句測驗）'})
json.dump(out,open(os.path.join(root,'docs/voice/manifest-additions-board1546.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
json.dump(fallback,open(os.path.join(root,'docs/voice/allowed-fallback.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(f'voice additions：新條目 {added}、alias {alias}、allowed-fallback 新增 {len(fb_added)}')
