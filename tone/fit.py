"""比對庫＋驗證。課號分三份：60% 進庫、20% 調門檻、20% 驗證（標準定好後只算一次）。
judge：每個字「照應有聲調」和「照別的聲調」哪個比較像；一段裡最不像的字低於門檻＝退。
輕聲、連續三聲的前面幾個、「一、不」只拿來當前後文，不判。"""
import sys,json,glob,hashlib,random,collections,pickle,numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier as HG
from sklearn.neural_network import MLPClassifier; from sklearn.preprocessing import StandardScaler; from sklearn.pipeline import make_pipeline
L=json.load(open('tone/list.json')); F=[np.load(f) for f in sorted(glob.glob('feat/**/*.npz',recursive=True))]; X=np.concatenate([f['X'] for f in F]); I=np.concatenate([f['I'] for f in F]); S=collections.defaultdict(dict)
for r,(n,i) in enumerate(I): S[int(n)][int(i)]=r
half=lambda l: int(hashlib.sha256(('tone0101'+l).encode()).hexdigest(),16)%5; part=lambda n: ('庫','庫','庫','調','驗')[half(L[n]['l'])]
def skip(h,t):      # 不判的字
    k=[t[i]==5 or h[i] in '一不' for i in range(len(t))]
    for i in range(len(t)-1):
        if t[i]==3 and t[i+1]==3: k[i]=True
    return k
real=lambda h,t: [2 if t[i]==3 and i+1<len(t) and t[i+1]==3 else t[i] for i in range(len(t))]
D0=X.shape[1]; Zr=np.zeros(D0,np.float32)
def vec(n,i,t):      # 自己、前後字的曲線，加前後字應有的聲調
    s=S[n]; m=len(t); g=lambda j: X[s[j]] if 0<=j<m else Zr; c=np.zeros(14,np.float32); c[t[i-1] if i else 0]=1; c[7+(t[i+1] if i+1<m else 0)]=1; return np.r_[g(i),g(i-1)[:28],g(i+1)[:28],c]
def rows(p):
    A=[];y=[];K=[]
    for n in S:
        if part(n)!=p: continue
        h,t=L[n]['h'],real(L[n]['h'],L[n]['t']); k=skip(h,L[n]['t'])
        for i in range(len(t)):
            if not k[i]: A.append(vec(n,i,t)); y.append(t[i]); K.append((t[i-1] if i else 0,t[i],t[i+1] if i+1<len(t) else 0))
    return np.array(A,np.float32),np.array(y),K
A,y,K=rows('庫'); cnt=collections.Counter(K); print('字數 庫',len(y),'各聲調',dict(collections.Counter(y.tolist())))
few={k:v for k,v in cnt.items() if v<30}; print('樣本不到 30 的聲調組合（前,本字,後；0＝句首句尾，5＝輕聲）',len(few),'／',len(cnt),sorted(few.items(),key=lambda q:q[1]))
class Lib:      # 同聲調、前後聲調相同的字：平均曲線（樣本少就往同聲調靠），共用離散程度
    def fit(s,A,y,K):
        s.c=np.r_[0:14,35,36,37]; Q=A[:,s.c]; s.g={v:Q[y==v].mean(0) for v in range(1,5)}; s.m={}
        for k in set(K): q=Q[[i for i,a in enumerate(K) if a==k]]; s.m[k]=(q.sum(0)+15*s.g[k[1]])/(len(q)+15)
        R=Q-np.array([s.m[k] for k in K]); C=np.cov(R.T); s.P=np.linalg.inv(C+np.eye(len(C))*np.trace(C)/len(C)*.03); return s
    def lp(s,A):
        o=np.zeros((len(A),4)); Q=A[:,s.c]
        for r in range(len(A)):
            a=int(A[r,-14:-7].argmax()); b=int(A[r,-7:].argmax())
            for v in range(1,5): d=Q[r]-s.m.get((a,v,b),s.g[v]); o[r,v-1]=-.5*d@s.P@d
        o-=o.max(1,keepdims=True); return o-np.log(np.exp(o).sum(1,keepdims=True))
class Sk:
    def __init__(s,m): s.M=m
    def fit(s,A,y,K): s.M.fit(np.nan_to_num(A),y); return s
    def lp(s,A): return np.log(np.clip(s.M.predict_proba(np.nan_to_num(A)),1e-6,1))
class Mix:
    def __init__(s,m): s.m=m
    def lp(s,A): return np.mean([q.lp(A) for q in s.m],0)
M={'比對庫':Lib().fit(A,y,K),'樹':Sk(HG(max_iter=400,learning_rate=.06,l2_regularization=1.)).fit(A,y,K)}
M['網']=Mix([Sk(make_pipeline(StandardScaler(),MLPClassifier((256,128),alpha=1e-2,early_stopping=True,max_iter=200,random_state=q))).fit(A,y,K) for q in range(5)]); M['樹＋網']=Mix([M['樹'],M['網']]); M['三個合']=Mix([M['樹'],M['網'],M['比對庫']])
def clips(p,seed):      # 像盲測那樣的 4～10 字短段；念錯＝把一個字應有的聲調換成別的（聲音沒變）
    R=random.Random(seed); G=[];B=[]
    for n in sorted(S):
        if part(n)!=p: continue
        h,t0=L[n]['h'],L[n]['t']; m=len(t0); w=min(m,R.randint(4,10)); a=R.randint(0,m-w); u=range(a,a+w); k=skip(h,t0); G.append((n,t0,u,None)); c=[i for i in u if not k[i]]; R.shuffle(c)
        for i in c:
            o=[v for v in (1,2,3,4) if v!=t0[i] and not (v==3 and i+1<m and t0[i+1]==3) and not (i and v==3 and t0[i-1]==3)]; v=R.choice(o); t=list(t0); t[i]=v; B.append((n,t,u,(i,t0[i],v))); break
    return G,B
def score(m,C):
    A=[];W=[];y=[]
    for q,(n,t0,u,_) in enumerate(C):
        t=real(L[n]['h'],t0); k=skip(L[n]['h'],t0)
        for i in u:
            if not k[i]: A.append(vec(n,i,t)); W.append(q); y.append(t[i])
    P=m.lp(np.array(A,np.float32)); s=np.full(len(C),9.)
    for r in range(len(W)): s[W[r]]=min(s[W[r]],P[r,y[r]-1]-max(P[r,v] for v in range(4) if v!=y[r]-1))
    return s
G,B=clips('調',1); best=None
for k,m in M.items():
    g,b=score(m,G),score(m,B); th=np.quantile(g,.08); c=np.mean(b<th); A2,y2,_=rows('調'); acc=np.mean(m.lp(A2).argmax(1)+1==y2); print(f'調門檻 {k}：單字聲調認對 {acc:.1%}；誤退 {np.mean(g<th):.1%} 時抓到 {c:.1%}（段數 {len(g)}＋{len(b)}）；誤退 25% 時 {np.mean(b<np.quantile(g,.25)):.1%}'); best=max(best or (0,),(c,k,float(th)))
print('挑中',best); pickle.dump({'m':M[best[1]],'th':best[2],'name':best[1]},open('model.pkl','wb'))
if len(sys.argv)>1 and sys.argv[1]=='final':
    G,B=clips('驗',2); m=M[best[1]]; g,b=score(m,G),score(m,B); print(f'RESULT 驗證（只算一次）抓到 {np.sum(b<best[2])}/{len(b)}＝{np.mean(b<best[2]):.1%} 誤退 {np.sum(g<best[2])}/{len(g)}＝{np.mean(g<best[2]):.1%} →','過' if np.mean(b<best[2])>=.9 and np.mean(g<best[2])<=.1 else '沒過')
    C=collections.defaultdict(list); [C[f'{c[3][1]}→{c[3][2]}'].append(q<best[2]) for q,c in zip(b,B)]; print('各聲調（實際→應有）抓到率',{k:f'{np.mean(v):.0%}（{len(v)}）' for k,v in sorted(C.items())})
