# 故事頁整批補錄（可中斷續跑；要停建 STOP）：照句號拆段 → 一次一個種子 → 放慢 → 剪頭尾爆音 → mp3 再過三關 → 全段過了才接成一頁。沒過的段才加種子、第三輪起在逗號拆短
#   排隊照 polite 的規則（跟教學影片旁白同一排，一段約 10 分鐘就放開）
import sys,os,json,time,subprocess,collections,re,hashlib; T=os.environ.get('TTS_DIR','/Volumes/ProjectsData/tts'); D=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path[:0]=[T+'/say/k1029',T]; os.environ['HF_HOME']=T+'/hf-cache'
import bind809 as BD; GO=T+'/say/GO-STORY'
import dbl, tailgate, numpy as np, librosa, hear, spk; from odd import times; from clean import clean; from voicelib import load,fade,SR,rms,active; from slowrate import target; import batch809 as B9
src=open(T+'/voicelib.py',encoding='utf-8').read().replace('-16 - lufs','-17 - lufs'); ns={}; exec(src,ns); enc=ns['enc']; ns2={}; exec(src.replace("'64k'","'48k'"),ns2); enc48=ns2['enc']
GEN=lambda: T+'/say/fast/gen_auto.py'; PY=T+'/venv-breezy/bin/python'; ENV={**os.environ,'HF_HOME':T+'/hf-cache','PYTHONUTF8':'1','HF_HUB_OFFLINE':'1'}; ENV.pop('HEAVY_LOW',None); log=lambda m: print(time.strftime('%m/%d %H:%M:%S'),m,flush=True); Z=lambda s: np.zeros(int(s*SR)); ZH=re.compile(r'[\u4e00-\u9fff]'); SEEDS=[41,7,19,131,271,433,601,877]; CH=60
REF=spk.emb(spk.load16(T+'/refs/teacher.wav')); C=hear.readings(); CN='零一二三四五六七八九'
sys.path.insert(0,T+'/say/he1226'); import heardfix,hegate
fix=lambda s: heardfix.texts(s)[0]
def he(c,hz):      # 「和」念 ㄏㄢˋ 時聽寫常寫成漢、汗、喊：同一個位置算對（母音另外由 hegate 量）
    for t in list(c):
        k=ZH.findall(t)
        if '和' in hz and len(k)==len(hz): c.append(''.join('和' if x=='和' and q in '漢汗喊旱翰憾焊' else q for x,q in zip(hz,k)))
    for t in list(c):      # 12/26：辨識把簡體轉繁體時寫錯字（只→隻、斗→鬥），念的音一樣：同一個位置算對
        k=ZH.findall(t)
        if len(k)==len(hz): c.append(''.join(x if (x,q) in {('只','隻'),('斗','鬥'),('舍','捨'),('髒','臟'),('髮','發'),('乾','幹'),('杆','桿')} else q for x,q in zip(hz,k)))
    return c
def score(t,z,h):
    h=h.replace('哦','喔') if '喔' in t else h; h=re.sub(r'2(?=[^\d]|$)','兩',h) if '兩' in t and '二' not in t else h      # 聽寫的寫法不同，不是念錯
    hz=ZH.findall(t); sy=[hear.norm(q) for q in z]; h,_=heardfix.ya(h,hz,sy); return min((hear.align(list(zip(hz,sy)),ZH.findall(v),C) for v in he(heardfix.texts(h),hz)),key=lambda e: e[0])
def cap(y,lim=.65,to=.5):
    iv=librosa.effects.split(y,top_db=40,frame_length=1024,hop_length=128); cut=[]
    for a,b in zip(iv,iv[1:]):
        g=(b[0]-a[1])/SR
        if g>lim: m=(a[1]+b[0])//2; d=int((g-to)*SR/2); cut.append((m-d,m+d))
    for p,q in reversed(cut): r=np.linspace(1,0,240); h,t=y[:p].copy(),y[q:].copy(); h[-240:]*=r; t[:240]*=r[::-1]; y=np.concatenate([h,t])
    return y
def measure(p,w,n):   # 聲紋、秒數、每字、前面多冒音、最長停頓、哪個字拖太久（中間多冒音）
    y,sr=librosa.load(p,sr=16000); iv=librosa.effects.split(y,top_db=38,frame_length=1024,hop_length=128); s,e=iv[0][0]/sr,iv[-1][1]/sr; on=lambda a,b: sum(max(0,min(b,q/sr)-max(a,p/sr)) for p,q in iv)
    long=max([(round(on(a,b),2),c) for c,a,b in w if len(c)==1] or [(0,'')]); return {'sim':round(float(spk.emb(spk.load16(p))@REF),3),'dur':round(e-s,2),'per':round(sum(q-a for a,q in iv)/sr/n,3),'lead':round(w[0][1]-s,2) if w else 9,'gap':round(max([(q[0]-a[1])/sr for a,q in zip(iv,iv[1:])] or [0]),2),'long':long}
def gate(err,m,h):
    need=.4 if m['dur']<1 else .5 if m['dur']<=2 else .6; w=[]
    if err>=.3: w.append('字音 '+h)
    if m['sim']<need: w.append(f"聲紋 {m['sim']}<{need}")
    if m['lead']>.3: w.append(f"前面多冒音 {m['lead']}")
    if m['gap']>.85: w.append(f"停太久 {m['gap']}")
    if m['long'][0]>.85: w.append(f"「{m['long'][1]}」拖 {m['long'][0]} 秒")
    if not .24<=m['per']<=.5: w.append(f"每字 {m['per']}")
    return w
def _same2(x,t):      # 12/27：原句有疊字、聽寫寫成同音字（怦怦→砰砰、清清→輕輕）也算原句有疊字，不可以收成一個
    b=lambda c: {q[:-1] for q in C.get(c) or []}; return any(c==x or b(c)&b(x) for c in re.findall(r'([\u4e00-\u9fff])\1',re.sub('[^\u4e00-\u9fff]','',t)))
def undup(h,t):      # 辨識分段處會把同一個字寫兩次（「反應。應快」「從容不。不迫」）；每段單獨聽都沒有多字，原句也沒有疊字才收掉
    return re.sub(r'([\u4e00-\u9fff])([。，\s]*)\1',lambda m: m[0] if _same2(m[1],t) else m[1]+m[2],h)
def rebind(R):
    """12/30 #809：續跑前逐筆對來源。清單過期的那幾筆不錄；做好的頁對不上（原文、標音、模型、參數、成品雜湊）就退回；commit 往前走而內容沒變的換蓋新 commit"""
    now=BD.Now(fetch=not os.environ.get('BIND_NOFETCH')); eng=BD.engine('story1202|'+str(SEEDS)); f=D+'pages.json'; X=json.load(open(f)) if os.path.exists(f) else {}; F=D+'segs.json'; P=json.load(open(F)) if os.path.exists(F) else {}; keep=[]
    for r in R:
        ok,why=now.allow(r['id'],r['text'],r['z'])
        if ok: keep.append(r)
        else: log(f"  不錄 {r['id']}：{why}")
    assert len({r['id'] for r in keep})==len(keep),'清單有重複的 id，先去重再錄'
    ids={r['id']:r for r in keep}
    for i in list(X):
        r=ids.get(i)
        if not r: X.pop(i); P.get('_order',{}).pop(i,None); continue
        b=X[i].get('bind'); o=f'{D}out/{i}.mp3'; w=BD.check(now,i,b,eng,o) or ('' if b['key']==BD.key(r['text'],r['z'],eng) else '原文或標音換過')
        if w:
            X.pop(i); log(f"  退回 {i}：{w}")
            if not w.startswith('成品'):      # 只是成品壞掉或不見：每段的錄音還在，重接就好；其他原因整頁重錄
                for k in P.get('_order',{}).pop(i,[]): P.pop(k,None)
        elif b['commit']!=now.commit: b.update(commit=now.commit,list=now.list_sha)
    for i in list(P.get('_order',{})):      # 還沒接成頁的半成品：標音或錄法換過就不沿用
        r=ids.get(i)
        if not r or P.get('_key',{}).get(i)!=BD.key(r['text'],r['z'],eng):
            for k in P['_order'].pop(i): P.pop(k,None)
    P['_key']={i:BD.key(r['text'],r['z'],eng) for i,r in ids.items()}
    for g,v in ((f,X),(F,P)): json.dump(v,open(g+'.tmp','w'),ensure_ascii=False); os.replace(g+'.tmp',g)
    log(f"來源 {now.commit} 清單 {now.list_sha[:9]}：可錄 {len(keep)}、排除 {len(R)-len(keep)}、已完成 {len(X)}"); return keep,now,eng
def main():
    if not os.path.exists(GO): log('沒有放行檔，不錄'); return 4
    R,now,eng=rebind(json.load(open(D+'rows.json'))); H=B9.homophones(); F=D+'segs.json'; P=json.load(open(F)) if os.path.exists(F) else {}; order={}
    T0=P.get('_text',{})
    for r in R:
        i=r['id']
        if i in P.get('_order',{}) and T0.get(i,r['text'])==r['text']: order[i]=P['_order'][i]; continue
        old={(P[k]['t'],' '.join(P[k]['z'])):P[k] for k in P.get('_order',{}).get(i,[]) if P[k].get('ok')}
        for k in P.get('_order',{}).get(i,[]): P.pop(k,None)
        order[i]=[]; v=hashlib.sha1(r['text'].encode()).hexdigest()[:4]
        for n,p in enumerate(B9.split(r['text'],r['z'])): k=f'{i}__{v}{n}'; order[i].append(k); q=old.get((p['t'],' '.join(p['z']))); P[k]={**p,'ok':q['ok'] if q else None,'bad':[],'tries':0,'rd':0,**({'last':q['last']} if q else {})}
        if old: log(f"  {i} 課文改了，重做（沿用 {sum(bool(P[k]['ok']) for k in order[i])}/{len(order[i])} 段）")
    P['_text']={r['id']:r['text'] for r in R}
    P['_order']=order; les={r['id']:r['lesson'] for r in R}; save=lambda: (json.dump(P,open(F+'.tmp','w'),ensure_ascii=False),os.replace(F+'.tmp',F)); n0=0
    segs=lambda: [k for i in order for k in order[i]]
    def finish(i):   # 一頁的每段都過 → 接起來
        r=next(x for x in R if x['id']==i); ks=order[i]
        if not all(P[k]['ok'] for k in ks): return
        q=[]
        for n,k in enumerate(ks):
            y=load(f"{D}mp3/{P[k]['ok']}.wav"); y=y/rms(active(y))*.08; q+=([Z(max(.12,P[ks[n-1]]['gap']-.12))] if n else [])+[y]
        y=np.concatenate([Z(.06)]+q+[Z(.08)]); o=f"{D}out/{i}.mp3"; l=(enc48 if len(y)/SR>22 else enc)(y,o); h=hear.listen([o]).get(i+'.mp3',''); w=times([o]).get(i+'.mp3') or []; h=undup(h,r['text']); e,bad=score(r['text'],r['z'],h); m=measure(o,w,len(r['z'])); hb=undup(dbl.listen([o]).get(i+'.mp3',''),r['text']); eb,bb=score(r['text'],r['z'],hb); bad=list(bad)+(list(bb) if eb>=.3 else []); r2={'id':i,'text':r['text'],'heard':h,'err':round(e,2),'bad':bad,**m,'lufs':l,'kb':round(os.path.getsize(o)/1000),'heard2':hb,'why':gate(e,m,h)+([f'字音 第二組：{hb}'] if eb>=.3 else []),'bind':BD.bind(now,i,r['text'],r['z'],eng,o)}
        if r2['why'] and all(q.startswith('字音') for q in r2['why']):      # 每段單獨聽都對、接成一頁有字聽錯：那個字所在的段換下一個種子（最多 3 次），還是不行留給人看
            cs={x[0] for x in bad if x[0]}; ck=[k for k in ks if cs&set(P[k]['t'])] if len(ks)>1 or cs else []
            for k in ck:
                if P[k].get('pg',0)<3 and P[k]['rd']<len(SEEDS): P[k]['pg']=P[k].get('pg',0)+1; P[k]['prev']=P[k]['ok']; P[k]['ok']=None
        X=json.load(open(D+'pages.json')) if os.path.exists(D+'pages.json') else {}; X[i]=r2; (json.dump(X,open(D+'pages.json.tmp','w'),ensure_ascii=False,indent=0),os.replace(D+'pages.json.tmp',D+'pages.json')); log(f"  頁 {i} {'過' if not r2['why'] else '要看：'+'；'.join(r2['why'])} {m['dur']} 秒 每字 {m['per']} 聲紋 {m['sim']} {r2['kb']}KB")
    for i in order:
        X=json.load(open(D+'pages.json')) if os.path.exists(D+'pages.json') else {}
        if all(P[k]['ok'] for k in order[i]) and X.get(i,{}).get('text')!=P['_text'][i]: finish(i)
    save()
    for rd,sd in enumerate(SEEDS):
        if rd==2:       # 兩輪都念不準：在逗號拆短，只重做拆開的
            for i,ks in order.items():
                for k in list(ks):
                    sub=B9.split(P[k]['t'],P[k]['z'],1) if not P[k]['ok'] and P[k]['rd']==2 and not P[k].get('pg') else []
                    if len(sub)<2: continue
                    new=[]
                    for m,q in enumerate(sub): nk=f'{k}.{m}'; new.append(nk); P[nk]={**q,'gap':P[k]['gap'] if m==len(sub)-1 else .30,'ok':None,'bad':P[k]['bad'],'tries':P[k]['tries'],'rd':2}
                    ks[ks.index(k):ks.index(k)+1]=new; del P[k]
            save()
        todo=[k for k in segs() if not P[k]['ok'] and P[k]['rd']==rd]
        if not todo: continue
        log(f"第 {rd+1} 輪（種子 {sd}）{len(todo)} 段，已過 {sum(bool(P[k]['ok']) for k in segs())}/{len(segs())}")
        for c in range(0,len(todo),CH):
            if os.path.exists(D+'STOP'): log('看到 STOP，停'); save(); return
            J=[]
            for k in todo[c:c+CH]:
                p=P[k]; fd=B9.feed(p,set(p['bad']),H,rd); J.append({'id':f"{k}@{sd}-{hashlib.sha1((fd+' '.join(p['z'])+BD.H(eng)).encode()).hexdigest()[:6]}",'text':fd,'zhuyin':' '.join(p['z']),'seed':sd,'annot':'poly','k':k})
            n0+=1; g=[j for j in J if not os.path.exists(f"{D}wav/{j['id']}.wav")]; nm=f"{time.strftime('%d%H%M')}-{n0}"
            if g and rd!=1 and len(todo)<=20:      # 剩沒幾段：後兩輪的種子先一起錄好，省得每輪重新載入模型
                for r2 in range(rd+1,min(rd+3,len(SEEDS)) if rd>=2 else rd+2):
                    for j in list(g):
                        if 'k' not in j or j.get('pre'): continue
                        p=P[j['k']]; fd=B9.feed(p,set(p['bad']),H,r2); q=f"{j['k']}@{SEEDS[r2]}-{hashlib.sha1((fd+' '.join(p['z'])+BD.H(eng)).encode()).hexdigest()[:6]}"
                        if not os.path.exists(f'{D}wav/{q}.wav'): g.append({'id':q,'text':fd,'zhuyin':' '.join(p['z']),'seed':SEEDS[r2],'annot':'poly','pre':1})
            if g: f=f'{D}log/{nm}.jsonl'; open(f,'w',encoding='utf-8').write(''.join(json.dumps(j,ensure_ascii=False)+'\n' for j in g)); subprocess.run([PY,GEN(),f,D+'wav','--threads','4'],stdout=open(f'{D}log/{nm}.log','w'),stderr=subprocess.STDOUT,env=ENV)
            sj=f'{D}log/{nm}-slow.json'; json.dump([{'id':j['id'],'text':P[j['k']]['t'],'target':target(les[j['k'].split('__')[0]])} for j in J],open(sj,'w'),ensure_ascii=False); subprocess.run([PY,T+'/slowrate.py',sj,D+'wav',D+'slow'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env=ENV)
            J=[j for j in J if os.path.exists(f"{D}slow/{j['id']}.wav")]
            import soundfile as sf
            for j in J: y,cut,_=clean(load(f"{D}slow/{j['id']}.wav")); y=cap(y); j['cut']=cut; sf.write(f"{D}mp3/{j['id']}.wav",y,SR); enc(np.concatenate([Z(.05),y,Z(.05)]),f"{D}mp3/{j['id']}.mp3")
            Q=[f"{D}mp3/{j['id']}.mp3" for j in J]; HH=hear.listen(Q); HB=dbl.listen(Q); W=times(Q); ok=0; pages=set()
            for j,q in zip(J,Q):
                p=P[j['k']]; b=os.path.basename(q); h=HH.get(b,''); e,bad=score(p['t'],p['z'],h); m=measure(q,W.get(b) or [],len(p['z'])); why=gate(e,m,h); hb=undup(HB.get(b,''),p['t']); eb,bb=score(p['t'],p['z'],hb); why=why or ([f'字音 第二組：{hb}'] if eb>=.3 else []); bad=list(bad)+(list(bb) if eb>=.3 else []); e=max(e,eb); why=why or hegate.check(q,p['t'],p['z'],W.get(b)) or tailgate.check(q,p['t']); p['tries']+=1; p['rd']=rd+1; p['last']={'heard':h,'err':round(e,2),**m,'why':why,'cut':j['cut']}
                if not why: p['ok']=j['id']; ok+=1; pages.add(j['k'].split('__')[0])
                else: p['bad']=sorted(set(p['bad'])|{x[0] for x in bad if x[0]}) if e>=.3 else sorted(set(p['bad'])|({'和'} if any('和沒念成' in q for q in why) else set()))
            for j in todo[c:c+CH]:
                if P[j]['rd']==rd: P[j]['rd']=rd+1
            save(); log(f"  這段 {len(J)} 段過 {ok}；共過 {sum(bool(P[k]['ok']) for k in segs())}/{len(segs())}")
            for i in sorted(pages): finish(i)
    for k in segs():
        if not P[k]['ok'] and P[k].get('prev'): P[k]['ok']=P[k]['prev']
    save()
    X=json.load(open(D+'pages.json')) if os.path.exists(D+'pages.json') else {}; log(f"完成：{len(X)}/{len(R)} 頁做好，三關全過 {sum(not x['why'] for x in X.values())}；沒過的段 {[(k,P[k]['t'][:20],P[k]['last']['why']) for k in segs() if not P[k]['ok']][:12]}")
if __name__=='__main__': c=main() or 0; sys.stdout.flush(); os._exit(c)
