"""#809 續跑程式正反測試。跑的是正式的 rec.py main()／batch809.py main()，只把「生成聲音、聽寫、量音質」換成假的（不載入模型、不錄音）。資料放暫存夾，不碰正式狀態"""
import sys,os,json,types,shutil,tempfile,subprocess,hashlib,time,wave,re
HERE=os.path.dirname(os.path.abspath(__file__)); FX=HERE+'/../fixtures'
if 'TTS_DIR' not in os.environ:      # 可攜：用證據夾的程式和假資料組一個暫存環境，不需要 Mac 上的任何檔案。要 python3＋numpy＋git
    import gzip; T0=tempfile.mkdtemp(prefix='tts809-'); [os.makedirs(T0+q) for q in ('/batch809/manifest','/src-manifest','/say/story1202/g1','/say/fast','/say/k1029','/refs','/hf-cache/hub/models--MediaTek-Research--BreezyVoice/snapshots/x','/hf-cache/hub/models--MediaTek-Research--BreezyVoice-300M/snapshots/x')]
    for a,b in (('bind809.py','bind809.py'),('batch809.py','batch809.py'),('make.py','say/story1202/make.py'),('story-rec.py','say/story1202/g1/rec.py'),('../fixtures/stubs/voicelib.py','voicelib.py'),('../fixtures/stubs/slowrate.py','slowrate.py'),('../fixtures/frozen-ids.txt','batch809/frozen-ids.txt'),('../fixtures/frozen2-ids.txt','batch809/frozen2-ids.txt')): shutil.copy(f'{HERE}/{a}',f'{T0}/{b}')
    for a,b in (('old-manifest.jsonl.gz','batch809/manifest/manifest-01.jsonl'),('src-manifest.json.gz','src-manifest/manifest.json'),('final-z.json.gz','batch809/final-z.json'),('ruby-diff.json.gz','ruby-diff.json'),('state.jsonl.gz','batch809/state.jsonl')): open(f'{T0}/{b}','wb').write(gzip.open(f'{FX}/{a}').read())
    json.dump({'ZYT':{}},open(T0+'/zydict.json','w'))
    for q in ('say/fast/gen_auto.py','say/fast/gen_lean.py','say/k1029/gen_multi.py','gen_fast.py','refs/teacher.wav','hf-cache/hub/models--MediaTek-Research--BreezyVoice/snapshots/x/m','hf-cache/hub/models--MediaTek-Research--BreezyVoice-300M/snapshots/x/m'): open(f'{T0}/{q}','w').write('假的 '+q)
    top=subprocess.check_output(['git','-C',HERE,'rev-parse','--show-toplevel'],text=True).strip(); e={**os.environ,'TTS_DIR':T0,'BIND_REPO':os.environ.get('BIND_REPO',top),'BIND_REF':os.environ.get('BIND_REF','HEAD'),'BIND_NOFETCH':'1'}
    r=subprocess.run([sys.executable,'-B','-W','ignore',os.path.abspath(__file__),*sys.argv[1:]] if sys.argv[1:2]!=['dry'] else [sys.executable,'-B',T0+'/say/story1202/make.py','dry',*sys.argv[2:]],env=e).returncode; shutil.rmtree(T0); sys.exit(r)
T=os.environ['TTS_DIR']; TMP=tempfile.mkdtemp(prefix='bind809-',dir=os.environ.get('TMPDIR')); os.environ['BIND_NOFETCH']='1'; sys.path[:0]=[T]; import numpy as np
if len(sys.argv)<2:      # 主程式：每個情況開一支新程式（跟真的續跑一樣）
    import bind809 as BD; n=BD.Now(); same=[]; new=[]
    for p in n.pages:
        for i in n.byt.get(p['text'],()):
            if '-story-' in i and n.files[i] not in n.teacher and n.allow(i,p['text'],p['z'])[0]: (new if n.cls[i]=='改文' else same).append({'id':i,'text':p['text'],'z':p['z'],'lesson':p['lesson'],'file':n.files[i]})
    R=same[:4]+new[:1]; bad=next({'id':i,'text':t,'z':list(z),'lesson':i.rsplit('-',2)[0],'file':n.files[i]} for i,c in n.cls.items() if c=='新增' and '-story-' in i for t in n.texts[i] for z in n.zof(i))
    gone=next(i for i,c in n.cls.items() if c=='刪除' and '-story-' in i); D=TMP+'/g1/'; [os.makedirs(D+q) for q in ('wav','log','mp3','slow','out')]; shutil.copy(T+'/say/story1202/g1/rec.py',D); W=lambda r: json.dump(r,open(D+'rows.json','w'),ensure_ascii=False); go=TMP+'/GO'; res=[]
    def run(**e):
        r=subprocess.run([sys.executable,'-W','ignore',__file__,'rec',D],env={**os.environ,'GO_T':go,**e},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True); c=os.path.exists(D+'calls') and open(D+'calls').read().split('\n')[:-1] or []; os.path.exists(D+'calls') and os.remove(D+'calls'); return r.returncode,r.stdout,c
    PG=lambda: json.load(open(D+'pages.json'))
    def ck(name,ok,note=''): res.append(ok); print('過' if ok else '沒過',name,note,flush=True)
    W(R); c,o,g=run(); ck('反 沒有放行檔不錄',c==4 and not g,f'結束碼 {c}、生成 {len(g)}')
    open(go,'w').close(); W(R+[bad,{**bad,'id':gone}])
    c,o,g=run(KILL='3'); a=len(g); ck('正 錄到一半被停（第 3 段後硬停）',c==137 and a==3,f'結束碼 {c}、生成 {a}')
    c,o,g2=run(); P=PG(); ck('正 中斷後續跑：錄過的段不重錄、全部做完',c==0 and len(P)==5 and not set(g)&set(g2) and not any(x['why'] for x in P.values()),f'結束碼 {c}、再生成 {len(g2)}、做好 {len(P)}'); ck('反 新增、刪除不錄',not any(bad['id'] in q or gone in q for q in g+g2) and '排除：新增' in o and '排除：刪除' in o)
    B=P[R[0]['id']]['bind']; ck('正 每頁都有完整綁定',all(len(x['bind']['commit'])==40 and x['bind']['out']==hashlib.sha256(open(f"{D}out/{i}.mp3",'rb').read()).hexdigest() and all(x['bind'][k] for k in ('frozen','list','text','z','model','ref','params','key')) for i,x in P.items())); ck('正 改文照現版的字錄',P[R[4]['id']]['bind']['text']==R[4]['text'] and n.old[R[4]['id']]['text']!=R[4]['text'],R[4]['id'])
    c,o,g=run(); ck('正 沒變就一支都不重錄',c==0 and not g,f'生成 {len(g)}')
    f=f"{D}out/{R[1]['id']}.mp3"; open(f,'ab').write(b'x'); c,o,g=run(); ck('反 成品被改過：退回、用原來的段重接',not g and '成品雜湊不符' in o and PG()[R[1]['id']]['bind']['out']==hashlib.sha256(open(f,'rb').read()).hexdigest(),f'生成 {len(g)}')
    os.remove(f); c,o,g=run(); ck('反 成品不見：重接',not g and os.path.exists(f))
    c,o,g=run(ENGX='1'); ck('反 錄法（模型／參數）換過：不沿用任何舊聲音，五頁全重錄',len({q.split('__')[0] for q in g})==5 and o.count('參數換過')==5,f'生成 {len(g)}')
    X=PG(); X[R[3]['id']].pop('bind'); json.dump(X,open(D+'pages.json','w')); c,o,g=run(ENGX='1'); ck('反 沒有綁來源的舊成品不沿用','沒有綁來源' in o and len(PG())==5)
    X=PG(); X[R[0]['id']]['bind']['commit']='1'*40; json.dump(X,open(D+'pages.json','w')); c,o,g=run(ENGX='1'); ck('正 主線往前走、內容沒變：換蓋新 commit、不重錄',not g and PG()[R[0]['id']]['bind']['commit']==n.commit)
    W([{**r,'text':r['text']+'啊。'} if r is R[0] else r for r in R]); c,o,g=run(); ck('反 清單的字和現版不同：不錄',not g and '念的不是這一句' in o and R[0]['id'] not in PG())
    W([{**r,'z':['ㄚ']+r['z'][1:]} if r is R[1] else r for r in R]); c,o,g=run(); ck('反 標音和現版不同：不錄',not any(q.startswith(R[1]['id']) for q in g) and '標音和現版不同' in o)
    r=subprocess.run([sys.executable,'-c',f"import sys; sys.path.insert(0,'{T}'); import bind809 as b, glob; p='{TMP}/x.txt'; open(p,'w').write('a'); o=open\nimport builtins\nbuiltins.open=lambda f,*a,**k: o(p,*a,**k) if str(f).endswith('frozen-ids.txt') else o(f,*a,**k)\nb.Now()"],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True); ck('反 凍結清單被改過：直接停',r.returncode!=0 and '凍結清單被改過' in r.stdout,f'結束碼 {r.returncode}')
    sys.path.insert(0,T+'/say/story1202'); import make as MK; a,b=[{'id':'x','lesson':l,'page':1,'text':'春天來了。','z':['ㄔ'],'file':'f'} for l in ('甲','乙')]; u=MK.uniq([a,b]); ck('正 兩頁共用同一個 id：清單只剩一筆、兩頁都記著',len(u)==1 and u[0]['pages']==['甲:1','乙:1'])
    try: MK.uniq([a,{**b,'text':'別的'}]); ok=False
    except AssertionError: ok=True
    ck('反 同一個 id 不同字：停',ok)
    N1=BD.Now(); L=[r for x in MK.BK for r in MK.build(x,N1,BD.engine('t'),MK.state809()) if r['decision'] in MK.REC]; U=MK.uniq(L); ck('正 正式清單 958 頁＝955 檔，每個 id 只有一筆',(len(L),len(U),len({r['id'] for r in U}))==(958,955,955),f'{len(L)} 頁、{len(U)} 檔')
    shutil.rmtree(D+'wav'); os.makedirs(D+'wav'); [os.path.exists(D+q) and os.remove(D+q) for q in ('pages.json','segs.json')]; d=MK.uniq([{**r,'page':1} for r in (R[0],R[0],R[1])]); W(d); c,o,g=run(); ck('正 重複的 id 只生成一次',c==0 and len(PG())==2 and len(g)==len(set(g)) and len({q.split('__')[0] for q in g})==2,f'生成 {len(g)} 段、{len(PG())} 檔')
    W([R[0],R[0]]); c,o,g=run(); ck('反 沒去重的清單直接拿來錄：停',c not in (0,None) and not g and '重複的 id' in o,f'結束碼 {c}')
    r=subprocess.run([sys.executable,'-W','ignore',__file__,'b809',TMP+'/b809'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True); print(r.stdout.rstrip()); res.append(r.returncode==0)
    shutil.rmtree(TMP); print(f'{sum(res)}/{len(res)} 過'); sys.exit(0 if all(res) else 1)
M=lambda n,**k: sys.modules.__setitem__(n,types.SimpleNamespace(**k)); one=np.sin(np.arange(24000)/9).astype('float32')*.1; D=sys.argv[2]
def fake(path): open(path,'wb').write(b'wav')
if sys.argv[1]=='rec':
    same=lambda q:{os.path.basename(p):'聽' for p in q}; M('dbl',listen=same); M('hear',readings=lambda:{},listen=same); M('spk',emb=lambda x:0,load16=lambda p:0); M('odd',times=lambda q:{os.path.basename(p):[] for p in q}); M('clean',clean=lambda y:(y,0,0)); M('tailgate',check=lambda *a:[]); M('hegate',check=lambda *a:[]); M('heardfix'); M('librosa'); M('soundfile',write=lambda p,*a:fake(p))
    sys.path.insert(0,D); import rec; os.environ.get('ENGX') and setattr(rec,'SEEDS',rec.SEEDS+[999]); rec.GO=os.environ['GO_T']; rec.cap=lambda y:y; rec.score=lambda *a:(0,[]); rec.gate=lambda *a:[]; rec.undup=lambda h,t:h; rec.measure=lambda *a:{'sim':.8,'dur':2,'per':.3,'lead':0,'gap':0,'long':(0,'')}; rec.load=lambda p:one; enc=lambda y,o:(open(o,'wb').write(y.tobytes()),-17)[1]; rec.enc=rec.enc48=enc; n=[0]; kill=int(os.environ.get('KILL',0))
    def sub(cmd,**k):
        if 'slowrate' in cmd[1]: [fake(f"{cmd[4]}/{j['id']}.wav") for j in json.load(open(cmd[2])) if os.path.exists(f"{cmd[3]}/{j['id']}.wav")]; return
        for l in open(cmd[2]):
            i=json.loads(l)['id']; fake(f"{cmd[3]}/{i}.wav"); open(D+'calls','a').write(i+'\n'); n[0]+=1
            if n[0]==kill: os._exit(137)
    rec.subprocess=types.SimpleNamespace(run=sub,STDOUT=-2,DEVNULL=-3); c=rec.main() or 0; sys.stdout.flush(); os._exit(c)
if sys.argv[1]=='b809':
    import batch809 as B9, bind809 as BD, io, contextlib; S=T+'/batch809'; [os.makedirs(D+q) for q in ('','/out','/wav','/tmp','/tmps','/log','/slow')]; [os.symlink(f'{S}/{q}',f'{D}/{q}') for q in ('manifest','frozen-ids.txt','frozen2-ids.txt','final-z.json','cleared-829.json') if os.path.exists(f'{S}/{q}')]; B9.B=D; B9.STATE=D+'/state.jsonl'; B9.GO=D+'/GO'; calls=[]; stop=[0]
    save=lambda w,x:fake(w); M('splice_zy',load=lambda p:one,trim=None,save=save); M('librosa'); M('soundfile'); M('hear',check=lambda q,*a:[{'id':x['id'],'err':0,'heard':x['text'],'bad':[]} for x in q]); M('assemble_tools',finish=lambda seq,out,w:(open(out,'wb').write(out.encode()),{'sec':2.0,'voiced':99.0})[1],problems=lambda m,n:[])
    def gen(cmd,**k):
        for l in open(cmd[5]):
            i=json.loads(l)['id']; calls.append(i); fake(f'{cmd[6]}/{i}.wav')
            if stop[0] and len(calls)==stop[0]: raise KeyboardInterrupt
    def sub(cmd,**k): cmd=cmd+['']*5 if len(cmd)<5 else cmd; [fake(f"{cmd[7]}/{j['id']}.wav") for j in json.load(open(cmd[5]))] if 'slowrate' in str(cmd[4]) else fake(cmd[-1])
    B9.run_yield=gen; B9.subprocess=types.SimpleNamespace(run=sub,STDOUT=-2); R=[]
    def go(*a):
        calls.clear(); sys.argv=['batch809.py','run','--lessons','1','--batches','1',*a]; o=io.StringIO()
        try:
            with contextlib.redirect_stdout(o): c=B9.main()
        except KeyboardInterrupt: c='中斷'
        return c,o.getvalue()
    def ck(n,ok,note=''): R.append(ok); print('過' if ok else '沒過','batch809',n,note)
    c,o=go(); ck('反 沒有放行檔不錄',c==4 and not calls,f'結束碼 {c}'); open(B9.GO,'w').close(); now=BD.Now(); import collections; L=next(l for l,k in collections.Counter(B9.lesson(r['id']) for r in B9.current(B9.frozen(B9.rows()),now)[0]).items() if k>=6); stop[0]=2; c,o=go('--only',L); ck('正 錄到一半中斷',c=='中斷' and len(calls)==2 and not B9.state()); stop[0]=0
    c,o=go('--only',L); s=B9.state(); n=len(calls); ck('正 續跑做完、每筆有綁定',c==0 and s and all(r['status']=='ok' and len(r['bind']['commit'])==40 and r['bind']['out']==r['sha256'] for r in s.values()),f'{len(s)} 筆'); ck('反 只錄一致／改文的例句，沒有故事、沒有已上線老師',all('-sent-' in i and now.cls[i] in BD.RUN and now.files[i] not in now.teacher for i in s))
    c,o=go('--only',L); ck('正 沒變就不重錄',not calls and '沒有要做的' in o); i=sorted(s)[0]; f=f"{D}/out/{s[i]['file']}"; open(f,'ab').write(b'x'); c,o=go('--only',L); ck('反 成品雜湊不符：只重錄那一筆',calls and {q.split('__')[0] for q in calls}=={i})
    x=dict(B9.state()[i]); x.pop('bind'); B9.put(x); c,o=go('--only',L); ck('反 沒有綁來源的舊紀錄：重錄',{q.split('__')[0] for q in calls}=={i}); x=json.loads(json.dumps(B9.state()[i])); x['bind']['key']='0'*64; B9.put(x); c,o=go('--only',L); ck('反 標音或錄法換過：重錄',{q.split('__')[0] for q in calls}=={i}); sys.exit(0 if all(R) else 1)
