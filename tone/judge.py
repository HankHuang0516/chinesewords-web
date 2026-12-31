"""盲測判定：只看「原本該念的」和聲音，不知道哪段念錯。判完印 PICK（退掉的段）"""
import sys,json,pickle,collections,glob,hashlib,numpy as np; sys.path.insert(0,'tone'); from cls import *
L=json.load(open('blind/expect.json')); F=[np.load(f) for f in sorted(glob.glob('bf/*.npz'))]; X=np.concatenate([f['X'] for f in F]); S=collections.defaultdict(dict)
for r,(n,i) in enumerate(np.concatenate([f['I'] for f in F])): S[int(n)][int(i)]=r
b=open(glob.glob('model/**/model.pkl',recursive=True)[0],'rb').read(); m=pickle.loads(b); C=[(n,x['t'],range(len(x['t'])),None) for n,x in enumerate(L) if n in S]; s=score(m['m'],C,X,S,L)
print('盲測判定 模型',hashlib.sha256(b).hexdigest()[:12],m['name'],'段',len(C),'量不到',[x['f'] for n,x in enumerate(L) if n not in S]); print('PICK',json.dumps({L[c[0]]['f'][:4]:round(float(v),2) for c,v in zip(C,s)}),'TH',m['th'])
