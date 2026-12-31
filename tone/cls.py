import numpy as np
def skip(h,t):      # 不判的字
    k=[t[i]==5 or h[i] in '一不' for i in range(len(t))]
    for i in range(len(t)-1):
        if t[i]==3 and t[i+1]==3: k[i]=True
    return k
real=lambda h,t: [2 if t[i]==3 and i+1<len(t) and t[i+1]==3 else t[i] for i in range(len(t))]
Zr=np.zeros(41,np.float32)
def vec(X,s,i,t):      # 自己、前後字的曲線，加前後字應有的聲調
    m=len(t); g=lambda j: X[s[j]] if 0<=j<m else Zr; c=np.zeros(14,np.float32); c[t[i-1] if i else 0]=1; c[7+(t[i+1] if i+1<m else 0)]=1; return np.r_[g(i),g(i-1)[:28],g(i+1)[:28],c]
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
def score(m,C,X,S,L):
    A=[];W=[];y=[]
    for q,(n,t0,u,_) in enumerate(C):
        t=real(L[n]['h'],t0); k=skip(L[n]['h'],t0)
        for i in u:
            if not k[i]: A.append(vec(X,S[n],i,t)); W.append(q); y.append(t[i])
    P=m.lp(np.array(A,np.float32)); s=np.full(len(C),9.)
    for r in range(len(W)): s[W[r]]=min(s[W[r]],P[r,y[r]-1]-max(P[r,v] for v in range(4) if v!=y[r]-1))
    return s
