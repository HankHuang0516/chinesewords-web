"""量響度（只算有聲部分）：整支、叮的前後段、句子前後半、相鄰語句。loud.py <清單> <根> <份> <共> <輸出>。不改檔"""
import sys,json,subprocess,numpy as np; from scipy.signal import lfilter,fftconvolve; from multiprocessing import Pool
SR=48000; root=sys.argv[2]; TPL=np.load('tool/loud/ding.npy')
def K(y):
    y=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,0.73248077421585],y); return lfilter([1,-2,1],[1,-1.99004745483398,0.99007225036621],y)
H=480; W=2400
def fr(k): c=np.concatenate([[0],np.cumsum(k*k)]); i=np.arange(0,max(1,len(k)-W),H); return (c[np.minimum(i+W,len(k))]-c[i])/W
db=lambda x:-.691+10*np.log10(max(x,1e-12))
def lev(m,top): v=m[(m>top*10**-2.5)&(m>1e-6)]; return (round(db(v.mean()),2),round(len(v)*.01,2)) if len(v) else (None,0)
def integ(k):
    n=int(.4*SR); 
    if len(k)<n: return None
    b=np.array([np.mean(k[i:i+n]**2) for i in range(0,len(k)-n+1,n//4)]); b=b[b>10**((-70+.691)/10)]
    if not len(b): return None
    b=b[b>b.mean()/10]; return round(db(b.mean()),2)
def one(f):
    try:
        y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{root}/{f}','-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float); k=K(y); m=fr(k); o={'f':f,'sec':round(len(y)/SR,2),'peak':round(20*np.log10(np.abs(y).max()+1e-9),1),'I':integ(k)}
        t=TPL; n=len(t); at=None
        if len(y)>n:
            c=fftconvolve(y,t[::-1],mode='valid'); e=np.sqrt(np.maximum(fftconvolve(y*y,np.ones(n),mode='valid'),1e-9)); q=c/(e*np.sqrt((t*t).sum())); i=int(np.argmax(q)); o['ding']=round(float(q[i]),2); at=i if q[i]>.6 else None
        if at is not None:
            a,b=max(0,(at-W)//H),min(len(m),(at+n)//H+1); mm=np.r_[m[:a],m[b:]]; top=mm.max(); o['L'],o['v']=lev(mm,top); o['pre'],o['prev']=lev(m[:a],top) if a>0 else (None,0); o['post'],o['postv']=lev(m[b:],top) if b<len(m) else (None,0); o['dingL']=lev(m[a:b],m[a:b].max())[0]
        else:
            top=m.max(); o['L'],o['v']=lev(m,top); on=m>top*10**-2.5; ix=np.where(on)[0]; s,e_=ix[0],ix[-1]+1; G=[]; g=None
            for i in range(s,e_):
                if not on[i] and g is None: g=i
                if on[i] and g is not None: i-g>=8 and G.append((g,i)); g=None
            if (e_-s)*.01>=1.5:
                M=[(b-a,a,b) for a,b in G if .25<((a+b)/2-s)/(e_-s)<.75]; c=(lambda q:(q[1]+q[2])//2)(max(M)) if M else (s+e_)//2; o['h1']=lev(m[s:c],top)[0]; o['h2']=lev(m[c:e_],top)[0]
                B=[s]+[(a+b)//2 for a,b in G if b-a>=15]+[e_]; P=[lev(m[a:b],top) for a,b in zip(B,B[1:])]; P=[p[0] for p in P if p[1]>=.35]; o['jump']=round(max([abs(a-b) for a,b in zip(P,P[1:])] or [0]),2); o['np']=len(P)
        return o
    except Exception as e: return {'f':f,'err':repr(e)[:150]}
if __name__=='__main__':
    L=json.load(open(sys.argv[1])); L=[f for i,f in enumerate(L) if i%int(sys.argv[4])==int(sys.argv[3])]
    with Pool(4) as p: R=p.map(one,L,chunksize=20)
    json.dump(R,open(sys.argv[5],'w')); print('SUM',len(R),'失敗',sum('err' in r for r in R),[r for r in R if 'err' in r][:3])
