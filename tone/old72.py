"""舊的 72 段故意念錯：網和 tone-me 各判一次（只給試聽頁用，不調標準）"""
import sys,json,numpy as np,torch; sys.path.insert(0,'tone'); from cls2 import *; from collections import defaultdict
L=json.load(open('tone/list3.json')); z=np.load('b.npz'); F,T,E,I=z['F'],z['T'],z['E'],z['I']; m=torch.load('model/model.pkl'); J=json.load(open('model/model.json')); nets=[]
for w in m['nets']: n=Net(); n.load_state_dict(w); n.eval(); nets.append(n)
S=defaultdict(dict); [S[int(n)].__setitem__(int(i),r) for r,(n,i) in enumerate(I)]; tm=lambda r:(lambda q: q-np.log(np.exp(q).sum(1,keepdims=True)))(T[r][:,1:5]); O=[]
for n in sorted(S):
    x=L[n]; t=real(x['h'],x['t']); k=skip(x['h'],x['t']); j=[i for i in range(len(t)) if not k[i]]; o={'n':n,'i':x['i'],'judged':x['i'] in j}
    if j:
        r=np.array([S[n][i] for i in j]); C=np.array([ctx(t,i,E[S[n][i],0]) for i in j])
        for nm,P in(('網',logp(nets,F[r],C)),('tone-me',tm(r))): d=[float(P[a,t[i]-1]-max(P[a,v] for v in range(4) if v!=t[i]-1)) for a,i in enumerate(j)]; a=int(np.argmin(d)); o[nm]={'bad':d[a]<J[nm]['th'],'i':j[a],'hear':int(P[a].argmax())+1,'s':round(d[a],2)}
    O.append(o)
print('盲 舊念錯 72 段：',{nm:f"抓到 {sum(o.get(nm,{}).get('bad',False) for o in O)}，指對字 {sum(o.get(nm,{}).get('bad',False) and o[nm]['i']==o['i'] for o in O)}" for nm in('網','tone-me')},'可判',sum(o['judged'] for o in O)); json.dump(O,open('old72.json','w'))
