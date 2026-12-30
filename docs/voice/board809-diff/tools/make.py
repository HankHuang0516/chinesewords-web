"""舊合成女聲的故事頁：開錄前照現版（art/b-impl 最新）算清單，逐頁綁來源（#809，bind809.py）。
  make.py g1|g2|g3|g4|g5h|g5n|g6     寫 <批>/rows.json（要有放行檔 say/GO-STORY，沒有就結束碼 4）
  make.py dry [輸出夾]                七批乾跑：每一頁列 保留／待錄／失敗重試／改文重錄／排除＋理由＋來源，不寫 rows.json、不錄"""
import json,re,sys,os,collections; T=os.environ.get('TTS_DIR','/Volumes/ProjectsData/tts'); D=T+'/say/story1202/'; sys.path.insert(0,T); import bind809 as BD
BK={'g1':r'\w+-g1','g2':r'\w+-g2','g3':r'\w+-g3','g4':r'\w+-g4','g5h':'hanlin-g5','g5n':'nani-g5','g6':r'\w+-g6'}; J=lambda p,d: json.load(open(p)) if os.path.exists(p) else d; GO=T+'/say/GO-STORY'
SEEDS=[41,7,19,131,271,433,601,877]; assert f'SEEDS={SEEDS}'.replace(' ','') in open(D+'g1/rec.py').read().replace(' ','')
def state809():
    s={}
    if not os.path.exists(T+'/batch809/state.jsonl'): return s
    for l in open(T+'/batch809/state.jsonl',encoding='utf-8'):
        try: r=json.loads(l); s[r['id']]=r
        except ValueError: pass
    return s
def build(b,now,eng,old):
    X=J(D+b+'/pages.json',{}); S=J(D+b+'/segs.json',{}); R=[]
    for p in now.pages:
        if not re.match(BK[b]+'-',p['lesson']): continue
        t=p['text']; t=t if t in now.byt else t.strip(); ids=now.byt.get(t,set()); own=sorted((i for i in ids if '-story-' in i),key=lambda i:(not i.startswith(p['lesson']),i)); i=own[0] if own else None; c=now.cls.get(i,'不在清單'); f=now.files.get(i); r={'batch':b,'id':i,'lesson':p['lesson'],'page':p['page'],'text':t,'z':p['z'],'class':c if i else None,'file':f,'source':{'commit':now.commit,'content':f"public/content/{p['lesson']}.json",'voice':f and 'public/voice/'+f},'key':BD.key(t,p['z'],eng)}
        ok,why=now.allow(i,t,p['z']) if i else (False,''); o=old.get(i,{}); x=X.get(i)
        if not ids: d,w='排除','現版索引沒有這一頁的錄音檔（不在交集；由 story242c 那批處理）'
        elif any(now.files.get(j) in now.teacher for j in ids): d,w='保留','線上已是老師錄音'
        elif not i: d,w='排除','和例句共用同一個檔，由例句那邊負責'
        elif not ok: d,w='排除',why[3:]
        elif x and not x['why'] and not BD.check(now,i,x.get('bind'),eng,f'{D}{b}/out/{i}.mp3') and x['bind']['key']==r['key']: d,w='保留','本批已錄好，來源和雜湊相符'
        elif c=='改文': d,w='改文重錄','舊清單的字已改，照現版的字和標音錄'
        elif x and x['why']: d,w='失敗重試','本批錄過沒過：'+'；'.join(x['why'])[:80]
        elif o.get('status')=='manual': d,w='失敗重試','舊批錄過沒過：'+o['why'][:80]
        elif o.get('status')=='ok': d,w='待錄','舊批錄過但沒放慢（舊規格），標音規格不符，不沿用'
        else: d,w='待錄','還沒錄過'
        R.append({**r,'decision':d,'reason':w})
    return R
REC=('待錄','失敗重試','改文重錄')
def uniq(R):
    """同一句出現在兩頁時共用同一個檔（id 相同）→ 只錄一次。口徑：頁數＝故事頁，檔數＝不同的 id。同一個 id 卻不同字或不同標音就停"""
    o={}
    for r in R:
        q=o.setdefault(r['id'],{**r,'pages':[]}); assert (q['text'],q['z'],q['file'])==(r['text'],r['z'],r['file']),('同一個 id 內容不同',r['id']); q['pages'].append(f"{r['lesson']}:{r['page']}")
    return list(o.values())
def main(a):
    if a!='dry' and not os.path.exists(GO): print('故事先不錄：等 #809 差異表核對完（沒有 say/GO-STORY）'); return 4
    now=BD.Now(fetch=not os.environ.get('BIND_NOFETCH')); eng=BD.engine('story1202|'+str(SEEDS)); old=state809(); print('來源',now.commit,'當版清單',now.list_sha,'凍結',now.frozen[:9],'模型',eng['model'][:9],'參考音',eng['ref'][:9],'參數',eng['params'][:9])
    if a=='dry':
        o=sys.argv[2] if len(sys.argv)>2 else D+'dry'; os.makedirs(o,exist_ok=True); A=collections.Counter()
        for b in BK:
            R=build(b,now,eng,old); c=collections.Counter(r['decision'] for r in R); A+=c; Q=[r for r in R if r['decision'] in REC]; U=uniq(Q); A['檔']+=len(U); n=sum(len(r['z']) for r in U); open(f'{o}/story-dryrun-{b}.jsonl','w',encoding='utf-8').write(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in R)); print(b,len(R),'頁',dict(c),'要錄',len(Q),'頁＝',len(U),'檔',n,'字',BD.filesha(f'{o}/story-dryrun-{b}.jsonl')[:9])
        f=A.pop('檔'); print('合計',sum(A.values()),dict(A),'要錄',sum(A[k] for k in REC),'頁＝',f,'檔'); return 0
    R=[r for r in build(a,now,eng,old) if r['decision'] in REC]; n=len(R); R=uniq(R)
    json.dump([{'id':r['id'],'say':r['text'],'text':r['text'],'z':r['z'],'kind':'sent','lesson':r['lesson'],'file':r['file'],'new':False,'n':1,'g':int(r['lesson'].split('-g')[1][0]),'source':r['source'],'key':r['key'],'pages':r['pages']} for r in R],open(D+a+'/rows.json','w'),ensure_ascii=False,indent=0); print(a,n,'頁＝',len(R),'檔'); return 0
if __name__=='__main__': sys.exit(main(sys.argv[1]))
