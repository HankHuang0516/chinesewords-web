"""看板 #1554：康軒六上課檔產生器（第1-4課先行，ready=false，10冊齊才開放）。
用法：python3 -I tools/build_kangxuan_g6.py
輸入：data/expansion/kangxuan-g6-source.json（教育百科115_1重抓）、
kangxuan-g6-content.json（原創詞語/例句/測驗/故事）、kangxuan-g6-stroke-fallback.json
（hanzi-writer-data；礪由石+厲部件組合）、data/zhuyin-dict.json。
輸出：public/content/kangxuan-g6-a-l*.json，index併入ready=false（不提前開放總複習/首頁）。
"""
import json, os, sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(root,'tools')); import stroke_source
STROKES=stroke_source.load(root)
source=json.load(open(os.path.join(root,'data/expansion/kangxuan-g6-source.json'),encoding='utf-8'))
content=json.load(open(os.path.join(root,'data/expansion/kangxuan-g6-content.json'),encoding='utf-8'))['lessons']
fallback=json.load(open(os.path.join(root,'data/expansion/kangxuan-g6-stroke-fallback.json'),encoding='utf-8'))
D=json.load(open(os.path.join(root,'data/zhuyin-dict.json'),encoding='utf-8'))
WD={w:z.split('.') for w,z in D['WD'].items()}
try:
    rc=json.load(open(os.path.join(root,'data/ruby-concised.json'),encoding='utf-8'))
    for w,z in rc.get('words',{}).items(): WD.setdefault(w,z.split('.'))
except Exception: pass
WD.update({'壓軸': ['ㄧㄚ', 'ㄓㄡˊ'], '偏心': ['ㄆㄧㄢ', 'ㄒㄧㄣ'], '芥蒂': ['ㄐㄧㄝˋ', 'ㄉㄧˋ'], '壓抑': ['ㄧㄚ', 'ㄧˋ'], '拱手讓人': ['ㄍㄨㄥˇ', 'ㄕㄡˇ', 'ㄖㄤˋ', 'ㄖㄣˊ'], '扭曲': ['ㄋㄧㄡˇ', 'ㄑㄩ'], '綢繆': ['ㄔㄡˊ', 'ㄇㄡˊ'], '掘井': ['ㄐㄩㄝˊ', 'ㄐㄧㄥˇ'], '束縛': ['ㄕㄨˋ', 'ㄈㄨˊ'], '瓦缶': ['ㄨㄚˇ', 'ㄈㄡˇ'], '珍饈': ['ㄓㄣ', 'ㄒㄧㄡ'], '預留': ['ㄩˋ', 'ㄌㄧㄡˊ'], '樂極生悲': ['ㄌㄜˋ', 'ㄐㄧˊ', 'ㄕㄥ', 'ㄅㄟ'], '卓越': ['ㄓㄨㄛˊ', 'ㄩㄝˋ'], '總裁': ['ㄗㄨㄥˇ', 'ㄘㄞˊ'], '瑣事': ['ㄙㄨㄛˇ', 'ㄕˋ'], '無異': ['ㄨˊ', 'ㄧˋ'], '惋惜': ['ㄨㄢˋ', 'ㄒㄧˊ'], '砥礪': ['ㄉㄧˇ', 'ㄌㄧˋ'], '鼎邊趖': ['ㄉㄧㄥˇ', 'ㄅㄧㄢ', 'ㄙㄨㄛ'], '油炸': ['ㄧㄡˊ', 'ㄓㄚˊ'], '饗宴': ['ㄒㄧㄤˇ', 'ㄧㄢˋ'], '粉身碎骨': ['ㄈㄣˇ', 'ㄕㄣ', 'ㄙㄨㄟˋ', 'ㄍㄨˇ'], '退避三舍': ['ㄊㄨㄟˋ', 'ㄅㄧˋ', 'ㄙㄢ', 'ㄕㄜˋ'], '熬煮': ['ㄠˊ', 'ㄓㄨˇ'], '砂糖': ['ㄕㄚ', 'ㄊㄤˊ'], '焦糖': ['ㄐㄧㄠ', 'ㄊㄤˊ'], '流淌': ['ㄌㄧㄡˊ', 'ㄊㄤˇ'], '豐沛': ['ㄈㄥ', 'ㄆㄟˋ'], '風靡': ['ㄈㄥ', 'ㄇㄧˇ'], '烹茶': ['ㄆㄥ', 'ㄔㄚˊ'], '樹薯': ['ㄕㄨˋ', 'ㄕㄨˇ'], '擴展': ['ㄎㄨㄛˋ', 'ㄓㄢˇ'], '聯袂': ['ㄌㄧㄢˊ', 'ㄇㄟˋ'], '黏稠': ['ㄋㄧㄢˊ', 'ㄔㄡˊ'], '徜徉': ['ㄔㄤˊ', 'ㄧㄤˊ'], '煉乳': ['ㄌㄧㄢˋ', 'ㄖㄨˇ'], '仰光': ['ㄧㄤˇ', 'ㄍㄨㄤ'], '緬甸': ['ㄇㄧㄢˇ', 'ㄉㄧㄢˋ'], '恣意': ['ㄗˋ', 'ㄧˋ'], '行徑': ['ㄒㄧㄥˊ', 'ㄐㄧㄥˋ'], '恰恰': ['ㄑㄧㄚˋ', 'ㄑㄧㄚˋ'], '乏人問津': ['ㄈㄚˊ', 'ㄖㄣˊ', 'ㄨㄣˋ', 'ㄐㄧㄣ'], '放之四海而皆準': ['ㄈㄤˋ', 'ㄓ', 'ㄙˋ', 'ㄏㄞˇ', 'ㄦˊ', 'ㄐㄧㄝ', 'ㄓㄨㄣˇ'], '戰國策': ['ㄓㄢˋ', 'ㄍㄨㄛˊ', 'ㄘㄜˋ'], '劉向': ['ㄌㄧㄡˊ', 'ㄒㄧㄤˋ'], '編纂': ['ㄅㄧㄢ', 'ㄗㄨㄢˇ'], '鷸蚌相爭': ['ㄩˋ', 'ㄅㄤˋ', 'ㄒㄧㄤ', 'ㄓㄥ'], '記述': ['ㄐㄧˋ', 'ㄕㄨˋ'], '顯赫': ['ㄒㄧㄢˇ', 'ㄏㄜˋ'], '蒙蔽': ['ㄇㄥˊ', 'ㄅㄧˋ'], '虛張聲勢': ['ㄒㄩ', 'ㄓㄤ', 'ㄕㄥ', 'ㄕˋ'], '誘導': ['ㄧㄡˋ', 'ㄉㄠˇ'], '司馬懿': ['ㄙ', 'ㄇㄚˇ', 'ㄧˋ'], '書僮': ['ㄕㄨ', 'ㄊㄨㄥˊ'], '諸葛亮': ['ㄓㄨ', 'ㄍㄜˊ', 'ㄌㄧㄤˋ'], '漁翁得利': ['ㄩˊ', 'ㄨㄥ', 'ㄉㄜˊ', 'ㄌㄧˋ'], '劈啪': ['ㄆㄧ', 'ㄆㄚ'], '辯護': ['ㄅㄧㄢˋ', 'ㄏㄨˋ'], '自私自利': ['ㄗˋ', 'ㄙ', 'ㄗˋ', 'ㄌㄧˋ'], '稍微': ['ㄕㄠ', 'ㄨㄟˊ'], '罕見': ['ㄏㄢˇ', 'ㄐㄧㄢˋ'], '暖烘烘': ['ㄋㄨㄢˇ', 'ㄏㄨㄥ', 'ㄏㄨㄥ'], '前額': ['ㄑㄧㄢˊ', 'ㄜˊ'], '灌醉': ['ㄍㄨㄢˋ', 'ㄗㄨㄟˋ'], '神采煥發': ['ㄕㄣˊ', 'ㄘㄞˇ', 'ㄏㄨㄢˋ', 'ㄈㄚ'], '包袱': ['ㄅㄠ', 'ㄈㄨˊ'], '凍瘡': ['ㄉㄨㄥˋ', 'ㄔㄨㄤ'], '狼狽': ['ㄌㄤˊ', 'ㄅㄟˋ'], '淒厲': ['ㄑㄧ', 'ㄌㄧˋ'], '卯足全力': ['ㄇㄠˇ', 'ㄗㄨˊ', 'ㄑㄩㄢˊ', 'ㄌㄧˋ'], '全神貫注': ['ㄑㄩㄢˊ', 'ㄕㄣˊ', 'ㄍㄨㄢˋ', 'ㄓㄨˋ'], '陰暗': ['ㄧㄣ', 'ㄢˋ'], '蒼茫': ['ㄘㄤ', 'ㄇㄤˊ'], '鬱悶': ['ㄩˋ', 'ㄇㄣˋ'], '悶熱': ['ㄇㄣ', 'ㄖㄜˋ'], '炸開': ['ㄓㄚˋ', 'ㄎㄞ']})
WD.update({'一視同仁':['ㄧ','ㄕˋ','ㄊㄨㄥˊ','ㄖㄣˊ'],'處理':['ㄔㄨˇ','ㄌㄧˇ'],'嗅覺':['ㄒㄧㄡˋ','ㄐㄩㄝˊ'],'覺':['ㄐㄩㄝˊ']})
WDMAX=max(len(w) for w in WD); ZYT=D['ZYT']
CHAR_DEFAULT={'著':'˙ㄓㄜ','給':'ㄍㄟˇ','嗎':'˙ㄇㄚ','啊':'˙ㄚ','還':'ㄏㄞˊ','和':'ㄏㄢˋ','樂':'ㄌㄜˋ','覺':'ㄐㄧㄠˋ','長':'ㄔㄤˊ','種':'ㄓㄨㄥˇ','得':'˙ㄉㄜ','為':'ㄨㄟˋ','空':'ㄎㄨㄥ','看':'ㄎㄢˋ','地':'˙ㄉㄜ','的':'˙ㄉㄜ','了':'˙ㄌㄜ','麼':'˙ㄇㄜ','呢':'˙ㄋㄜ','什':'ㄕㄣˊ','沒':'ㄇㄟˊ','都':'ㄉㄡ','把':'ㄅㄚˇ','分':'ㄈㄣ','當':'ㄉㄤ','子':'ㄗˇ','頭':'ㄊㄡˊ','行':'ㄒㄧㄥˊ','重':'ㄓㄨㄥˋ','饈':'ㄒㄧㄡ','繆':'ㄇㄡˊ','炸':'ㄓㄚˋ','丁':'ㄉㄧㄥ','乾':'ㄍㄢ','鷸':'ㄩˋ','嗯':'˙ㄣ','曰':'ㄩㄝ','吾':'ㄨˊ','遂':'ㄙㄨㄟˋ','纂':'ㄗㄨㄢˇ','蚌':'ㄅㄤˋ','赫':'ㄏㄜˋ','畏':'ㄨㄟˋ','恣':'ㄗˋ','乏':'ㄈㄚˊ','緬':'ㄇㄧㄢˇ','甸':'ㄉㄧㄢˋ','襬':'ㄅㄞˇ','濺':'ㄐㄧㄢˋ','弄':'ㄋㄨㄥˋ','徜':'ㄔㄤˊ','徉':'ㄧㄤˊ','袂':'ㄇㄟˋ','薯':'ㄕㄨˇ','烹':'ㄆㄥ','贊':'ㄗㄢˋ','舔':'ㄊㄧㄢˇ','沛':'ㄆㄟˋ','淌':'ㄊㄤˇ','削':'ㄒㄧㄠ','靡':'ㄇㄧˇ','干':'ㄍㄢ','舍':'ㄕㄜˋ','啜':'ㄔㄨㄛˋ','騰':'ㄊㄥˊ','舀':'ㄧㄠˇ','勺':'ㄕㄠˊ','嗅':'ㄒㄧㄡˋ','熬':'ㄠˊ','稠':'ㄔㄡˊ','衡':'ㄏㄥˊ','撫':'ㄈㄨˇ','薩':'ㄙㄚˋ','踝':'ㄏㄨㄞˊ','絨':'ㄖㄨㄥˊ','徑':'ㄐㄧㄥˋ','謹':'ㄐㄧㄣˇ','恰':'ㄑㄧㄚˋ','皆':'ㄐㄧㄝ','嗤':'ㄔ','策':'ㄘㄜˋ','劉':'ㄌㄧㄡˊ','寓':'ㄩˋ','述':'ㄕㄨˋ','詢':'ㄒㄩㄣˊ','諷':'ㄈㄥˋ','蔽':'ㄅㄧˋ','妨':'ㄈㄤˊ','虛':'ㄒㄩ','誘':'ㄧㄡˋ','更':'ㄍㄥˋ','嗒':'ㄉㄚ','懿':'ㄧˋ','魏':'ㄨㄟˋ','幟':'ㄓˋ','薰':'ㄒㄩㄣ','啪':'ㄆㄚ','趁':'ㄔㄣˋ','稍':'ㄕㄠ','罕':'ㄏㄢˇ','釀':'ㄋㄧㄤˋ','袱':'ㄈㄨˊ','瘡':'ㄔㄨㄤ','狽':'ㄅㄟˋ','淒':'ㄑㄧ','卯':'ㄇㄠˇ','貫':'ㄍㄨㄢˋ','扔':'ㄖㄥ','縣':'ㄒㄧㄢˋ','僮':'ㄊㄨㄥˊ','葛':'ㄍㄜˊ','莓':'ㄇㄟˊ','悶':'ㄇㄣˋ','著':'˙ㄓㄜ'}
isHan=lambda c:'一'<=c<='鿿'
REVIEW=[]; errors=[]
def annotate(text,where):
    chars=list(text); n=len(chars); out=[None]*n; how=['']*n; i=0
    while i<n:
        hit=0
        for k in range(min(WDMAX,n-i),1,-1):
            w=''.join(chars[i:i+k])
            if w in WD and len(WD[w])==k:
                for j,z in enumerate(WD[w]): out[i+j],how[i+j]=z,'word'
                hit=k; break
        if hit: i+=hit; continue
        ch=chars[i]
        if ch in CHAR_DEFAULT: out[i],how[i]=CHAR_DEFAULT[ch],'default'
        elif ch in ZYT: out[i],how[i]=ZYT[ch][0],'default'
        i+=1
    for k,ch in enumerate(chars):
        if isHan(ch) and out[k] is None: raise SystemExit(f'沒有注音：{ch}（{where}：{text}）')
        if isHan(ch) and how[k]=='default' and len(ZYT.get(ch,[]))>1 and ch not in CHAR_DEFAULT:
            REVIEW.append((where,text,ch,out[k]))
    return [{'c':ch,'z':out[k]} for k,ch in enumerate(chars)]

index_entries=[]
for L in source['lessons']:
    lid=L['id']; title=L['lesson'].split('：',1)[1]; src=content[lid]
    if ''.join(src['groups'])!=''.join(L['write']): errors.append(f"{lid} 分組與生字順序不同")
    chars_out=[]; learned=set()
    for ch in L['write']:
        cs=src['chars'][ch]; official=L['glyphOfficial'][ch]; zhuyin=L['zhuyin'][ch]
        hw=STROKES.get(ch) or fallback.get(ch)
        if not hw: raise SystemExit(f'筆順資料缺字：{ch}（{lid}）')
        words=cs['words']
        e={'char':ch,'kind':'write','zhuyin':zhuyin,'radical':official['radical'],
           'strokeCount':official['strokeCount'],
           'mainWord':[words[0],'.'.join(r['z'] or '' for r in annotate(words[0],lid))],
           'moreWords':[[words[1],'.'.join(r['z'] or '' for r in annotate(words[1],lid))]],
           'textbookWords':[w for w in L['words'] if ch in w],
           'otherReadings':[],'gloss':[],'hanziWriter':hw,
           'strokeCheck':len(hw['strokes'])==len(hw['medians'])==official['strokeCount'],
           'strokeNote':('hanzi-writer-data 無此字，筆順由部件 glyph 組合（石+厲，Make Me a Hanzi/Arphic PL），筆畫數與字典一致' if ch=='礪' else None)}
        if not e['strokeCheck'] and not e['strokeNote']:
            e['strokeNote']=f"筆順 {len(hw['strokes'])} 筆，字典 {official['strokeCount']} 畫"
        e['words']=[{'w':w,'ruby':annotate(w,f'{lid} {ch} 詞語')} for w in words]
        others={}
        for w in e['words']:
            for r in w['ruby']:
                if r['c']==ch and r['z'] and r['z']!=zhuyin and '˙' not in r['z']:
                    others.setdefault(r['z'],[]).append(w['w'])
        e['otherReadings']=[[z,ws] for z,ws in others.items()]
        for w in e['words']:
            for r in w['ruby']:
                base=lambda z:z.replace('˙','').rstrip('ˊˇˋ')
                if r['c']==ch and r['z']!=zhuyin and base(r['z'])!=base(zhuyin):
                    errors.append(f"{lid} {ch} 詞語「{w['w']}」本字注音 {r['z']} != 本課 {zhuyin}")
        sent=cs['sentence']; tiles=[c for c in sent if isHan(c)]
        e['sentences']=[{'text':sent,'ruby':annotate(sent,f'{lid} {ch} 例句'),'pic':cs['pic'],'art':cs['art'],
                         'unlearned':sorted(set(c for c in tiles if c not in learned and c not in L['write']))}]
        e['say']=cs.get('say') or f"{ch}，{words[0]}的{ch}"
        chars_out.append(e)
    quizzes=[]
    for grp,qs in zip(src['groups'],src['quizzes']):
        learned|=set(grp); items=[]
        for q in qs:
            items.append({'sentence':q['sentence'],'blank':q['blank'],'answer':q['answer'],'options':q['options'],
                          'pic':q['pic'],'art':q['art'],'ruby':annotate(q['sentence'],f'{lid} 測驗')})
        quizzes.append({'afterChars':list(grp),'items':items})
    story={'title':src['story']['title'],'pages':[{'text':p,'ruby':annotate(p,f'{lid} 故事書')} for p in src['story']['pages']]}
    examples=[]; dictation=[]
    for ch in L['write']:
        cs=src['chars'][ch]
        examples.append({'id':f"{lid}:example-word:{cs['words'][0]}",'target':cs['words'][0],'text':cs['sentence'],
                         'ruby':annotate(cs['sentence'],f'{lid} {ch} 詞例句')})
        dictation.append({'id':f"{lid}:dictation-char:{ch}",'type':'dictation','target':ch,
                          'line':f"{cs['sentence']}（{ch}{L['zhuyin'][ch]}）",'zhuyin':L['zhuyin'][ch]})
    out={'id':lid,'version':'康軒','grade':6,'term':'上','lesson':L['lessonNo'],'title':title,'theme':src['theme'],
         'groups':[list(g) for g in src['groups']],'chars':chars_out,'quizzes':quizzes,'story':story,
         'examples':examples,'dictation':dictation}
    json.dump(out,open(os.path.join(root,f'public/content/{lid}.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
    index_entries.append({'id':lid,'term':'上','lesson':L['lessonNo'],'title':title,'chars':''.join(L['write']),
                          'ready':False,'theme':src['theme'],'icon':src['icon'],'file':f'content/{lid}.json','publisher':'kangxuan'})
    print(lid,title,len(L['write']),'字',len(src['groups']),'組')

index_path=os.path.join(root,'public/content/index.json')
index=json.load(open(index_path,encoding='utf-8'))
for grade in index['grades']:
    if grade['grade']!=6: continue
    terms={t['term']:t for t in grade['terms']}
    t=terms['上']
    kept=[e for e in t['lessons'] if not (e.get('publisher')=='kangxuan' and e['id'].startswith('kangxuan-g6-'))]
    t['lessons']=kept+index_entries
    grade['lessonCount']=sum(len(x['lessons']) for x in grade['terms'])
    grade['charCount']=sum(len(e['chars']) for x in grade['terms'] for e in x['lessons'])
    print('index 六年級合計',grade['lessonCount'],'課',grade['charCount'],'字（康軒六上 ready=false）')
json.dump(index,open(index_path,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
if REVIEW:
    print('注音預設讀音待人工核對',len(REVIEW),'項（前80）：')
    for r in REVIEW[:80]: print(' ',r)
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('檢查通過')
