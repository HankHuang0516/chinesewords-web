"""第二輪：小網路（只看字附近的聲音）＋tone-me，分開和合起來都算。門檻只用「調」那份課定；final 才算「驗」，只算一次"""
import sys,json,glob,hashlib,random,collections,numpy as np,torch,time; sys.path.insert(0,'tone'); from cls2 import *
torch.manual_seed(1); L=json.load(open('tone/list2.json')); Z=[np.load(f) for f in sorted(glob.glob('feat/**/*.npz',recursive=True))]; F=np.concatenate([z['F'] for z in Z]); T=np.concatenate([z['T'] for z in Z]); E=np.concatenate([z['E'] for z in Z]); S=collections.defaultdict(dict)
for r,(n,i) in enumerate(np.concatenate([z['I'] for z in Z])): S[int(n)][int(i)]=r
half=lambda l: int(hashlib.sha256(('tone0101'+l).encode()).hexdigest(),16)%5; part=lambda n: ('庫','庫','庫','調','驗')[half(L[n]['l'])]
def tab(p,extra):
    r_=[];C=[];y=[];M=[]
    for n in S:
        if part(n)!=p or (L[n].get('x') and not extra): continue
        h,t0=L[n]['h'],L[n]['t']; t=real(h,t0); k=skip(h,t0)
        for i in range(len(t)):
            if not k[i]: r=S[n][i]; r_.append(r); C.append(ctx(t,i,E[r,0])); y.append(t[i]-1); M.append((t[i-1] if i else 0,t[i],t[i+1] if i+1<len(t) else 0))
    return np.array(r_),np.array(C),np.array(y),M
r,C,y,K=tab('庫',True); cnt=collections.Counter(K); print('字數 庫',len(y)); few={k:v for k,v in cnt.items() if v<30}; print('樣本不到 30 的聲調組合（前,本字,後）',len(few),'／',len(cnt),sorted(few.items(),key=lambda q:q[1]))
X=torch.tensor(F[r].astype(np.float32)); Ct=torch.tensor(C); yt=torch.tensor(y); r2,C2,y2,_=tab('調',False); nets=[]; w=torch.tensor(len(y)/4/np.bincount(y),dtype=torch.float32)**.5
for q in range(3):
    torch.manual_seed(q); m=Net(); o=torch.optim.AdamW(m.parameters(),1e-3,weight_decay=2e-2); EP=14; sch=torch.optim.lr_scheduler.OneCycleLR(o,3e-3,total_steps=EP*(len(y)//256+1)); t0=time.time()
    for ep in range(EP):
        m.train(); p=torch.randperm(len(y))
        for k in range(0,len(y),256):
            j=p[k:k+256]; x=X[j].clone(); sh=int(torch.randint(-3,4,(1,))); x=torch.roll(x,sh,2); x[:,0]+=torch.randn(len(j),1)*.08*x[:,1]; x[:,3:35]+=torch.randn(len(j),32,1)*.15; loss=nn.functional.cross_entropy(m(x,Ct[j]),yt[j],weight=w,label_smoothing=.03); o.zero_grad(); loss.backward(); o.step(); sch.step()
    m.eval(); nets.append(m); print('調門檻 網',q,'單字認對',round(float((logp([m],F[r2],C2).argmax(1)==y2).mean()),4),'秒',round(time.time()-t0),flush=True)
def clips(p,seed):
    R=random.Random(seed); G=[];B=[]
    for n in sorted(S):
        if part(n)!=p or L[n].get('x'): continue
        h,t0=L[n]['h'],L[n]['t']; m=len(t0); w=min(m,R.randint(4,10)); a=R.randint(0,m-w); u=range(a,a+w); k=skip(h,t0); G.append((n,t0,u,None)); c=[i for i in u if not k[i]]; R.shuffle(c)
        for i in c[:1]:
            o=[v for v in (1,2,3,4) if v!=t0[i] and not (v==3 and i+1<m and t0[i+1]==3) and not (i and v==3 and t0[i-1]==3)]; v=R.choice(o); t=list(t0); t[i]=v; B.append((n,t,u,(i,t0[i],v)))
    return G,B
tm=lambda r: (lambda q: q-np.log(np.exp(q).sum(1,keepdims=True)))(T[r][:,1:5])
W={'網':lambda r,C:logp(nets,F[r],C),'tone-me':lambda r,C:tm(r)}; [W.__setitem__(f'網＋tone-me×{a}',lambda r,C,a=a:logp(nets,F[r],C)+a*tm(r)) for a in (.15,.3,.6)]
def score(fn,Q):
    r=[];C=[];y=[];q_=[]
    for q,(n,t0,u,_) in enumerate(Q):
        h=L[n]['h']; t=real(h,t0); k=skip(h,t0)
        for i in u:
            if not k[i]: r.append(S[n][i]); C.append(ctx(t,i,E[S[n][i],0])); y.append(t[i]-1); q_.append(q)
    P=fn(np.array(r),np.array(C)); s=np.full(len(Q),9.)
    for a in range(len(r)): s[q_[a]]=min(s[q_[a]],P[a,y[a]]-max(P[a,v] for v in range(4) if v!=y[a]))
    return s
G,B=clips('調',1); best=None
for k,fn in W.items():
    g,b=score(fn,G),score(fn,B); th=np.quantile(g,.08); c=np.mean(b<th); acc=np.mean(fn(r2,C2).argmax(1)==y2); print(f'調門檻 {k}：單字聲調認對 {acc:.1%}；誤退 8% 抓到 {c:.1%}；誤退 10% 抓到 {np.mean(b<np.quantile(g,.1)):.1%}；誤退 25% 抓到 {np.mean(b<np.quantile(g,.25)):.1%}（{len(g)}＋{len(b)}）'); best=max(best or (0,),(c,k,float(th)))
def pair(fn,B,th):
    b=score(fn,B); C=collections.defaultdict(list); [C[f'{c[3][1]}→{c[3][2]}'].append(q<th) for q,c in zip(b,B)]; return {k:f'{np.mean(v):.0%}（{len(v)}）' for k,v in sorted(C.items())}
print('挑中',best); print('各聲調 調（實際→應有）',pair(W[best[1]],B,best[2])); 
r5=[S[n][i] for n in S if part(n)=='調' and not L[n].get('x') for i in range(len(L[n]['t'])) if L[n]['t'][i]==5]; print('各聲調 tone-me 輕聲字判成 1-5 的比例',np.bincount(T[r5].argmax(1),minlength=6).tolist())
n0=T[r2][:,1:5].argmax(1); print('各聲調 tone-me 認對',{v+1:f'{np.mean(n0[y2==v]==v):.0%}' for v in range(4)})
def rows(fn,Q):      # 每段最可疑的字和分數，給試聽頁挑句用
    out=[]
    for n,t0,u,c in Q:
        h=L[n]['h']; t=real(h,t0); k=skip(h,t0); j=[i for i in u if not k[i]]
        if not j: continue
        P=fn(np.array([S[n][i] for i in j]),np.array([ctx(t,i,E[S[n][i],0]) for i in j])); d=[float(P[a,t[i]-1]-max(P[a,v] for v in range(4) if v!=t[i]-1)) for a,i in enumerate(j)]; a=int(np.argmin(d)); out.append({'n':n,'u':[u[0],u[-1]],'c':c,'i':j[a],'hear':int(P[a].argmax())+1,'s':round(d[a],3)})
    return out
json.dump({k:{'th':float(np.quantile(score(W[k],G),.1)),'ok':rows(W[k],G),'bad':rows(W[k],B)} for k in dict.fromkeys(['tone-me','網',best[1]])},open('model.json','w'))
torch.save({'nets':[m.state_dict() for m in nets],'name':best[1],'th':best[2]},'model.pkl')
if len(sys.argv)>1 and sys.argv[1]=='final':
    G,B=clips('驗',2); g,b=score(W[best[1]],G),score(W[best[1]],B); a,c=np.mean(b<best[2]),np.mean(g<best[2]); print(f'RESULT 驗證（只算一次）抓到 {np.sum(b<best[2])}/{len(b)}＝{a:.1%} 誤退 {np.sum(g<best[2])}/{len(g)}＝{c:.1%} →','過' if a>=.9 and c<=.1 else '沒過'); print('各聲調 驗',pair(W[best[1]],B,best[2]))
