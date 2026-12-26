"""補筆順（87 字）和改字形（18 字）的做法：把 hanzi-writer-data 的筆畫照教育部標準字體切開、搬動、重排。

輸入是修改前課檔裡的 hanzi-writer-data 筆順（git a3b9959，Make Me a Hanzi／Arphic Public License），
輸出寫回 data/stroke-fixes.json 的 patched；套到課檔是 tools/fix_char_pages.py 的事。
  python3 tools/build_stroke_fixes.py [根目錄] [--check]     # --check：重算一次，跟現有的 patched 一樣才過

只有補字時才需要跑（要有 git 歷史）。改完一定要把每一筆畫出來看：順序、起筆方向、形狀。
"""
import json, math, re, subprocess, sys

BASE = 'a3b9959'
ROOT = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
SPEC = ROOT + '/data/stroke-fixes.json'

# ---- 輪廓切割 ----
def parse(d):
    t=re.findall(r'[MLQCZ]|-?\d+(?:\.\d+)?',d); i=0; cur=None; subs=[]; segs=None
    while i<len(t):
        c=t[i]; i+=1
        if c=='Z': 
            if segs and segs[-1][-1]!=segs[0][0]: segs.append([segs[-1][-1],segs[0][0]])
            continue
        k={'M':1,'L':1,'Q':2,'C':3}[c]; pts=[(float(t[i+2*j]),float(t[i+2*j+1])) for j in range(k)]; i+=2*k
        if c=='M': segs=[]; subs.append(segs); cur=pts[0]
        else:
            if pts[-1]!=cur or k>1: segs.append([cur]+pts)
            cur=pts[-1]
    return subs
def fmt(segs):
    f=lambda p:f'{round(p[0])} {round(p[1])}'
    return 'M '+f(segs[0][0])+' '+' '.join('LQC'[len(s)-2]+' '+' '.join(f(p) for p in s[1:]) for s in segs)+' Z'
def at(s,t):
    p=list(s)
    while len(p)>1: p=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for a,b in zip(p,p[1:])]
    return p[0]
def split(s,t):
    L=[];R=[];p=list(s)
    while p:
        L.append(p[0]);R.append(p[-1]); p=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for a,b in zip(p,p[1:])]
    return L,R[::-1]
def cut(d,P,Q,bulge=5):
    """cut outline with chord between outline points nearest P and Q. returns two paths: (from P to Q), (from Q to P) along outline"""
    segs=parse(d)[0]
    def near(P):
        return min((math.dist(at(s,k/40),P),i,k/40) for i,s in enumerate(segs) for k in range(41))[1:]
    a,b=sorted([near(P),near(Q)])
    def arc(a,b):  # from a to b going forward
        (i,t),(j,u)=a,b; out=[]
        if i==j and t<=u:
            r=split(segs[i],t)[1]; out=[split(r,(u-t)/(1-t) if t<1 else 0)[0]]
        else:
            out=[split(segs[i],t)[1]]; k=(i+1)%len(segs)
            while k!=j: out.append(segs[k]); k=(k+1)%len(segs)
            out.append(split(segs[j],u)[0])
        out=[s for s in out if math.dist(s[0],s[-1])>1.2 or len(s)>2]
        return out
    def close(o):
        s,e=o[0][0],o[-1][-1]; m=((s[0]+e[0])/2,(s[1]+e[1])/2); dx,dy=s[0]-e[0],s[1]-e[1]; L=math.hypot(dx,dy) or 1
        # bulge outward = away from the piece's centroid
        P=[p for g in o for p in g]; c=(sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P)); nx,ny=-dy/L,dx/L
        if (m[0]+nx-c[0])*nx+(m[1]+ny-c[1])*ny<0: nx,ny=-nx,-ny
        # sign by local side: point just inside
        return o+[[e,(m[0]+nx*bulge*2,m[1]+ny*bulge*2),s]]
    return fmt(close(arc(a,b))),fmt(close(arc(b,a)))
def chord(d,P,ang=None,span=130):
    """shortest chord through P (or chord at angle ang degrees)"""
    poly=[at(s,k/12) for s in parse(d)[0] for k in range(12)]
    def hit(P,v):
        best=None
        for a,b in zip(poly,poly[1:]+poly[:1]):
            ex,ey=b[0]-a[0],b[1]-a[1]; den=v[0]*ey-v[1]*ex
            if abs(den)<1e-9: continue
            wx,wy=a[0]-P[0],a[1]-P[1]; t=(wx*ey-wy*ex)/den; u=(wx*v[1]-wy*v[0])/den
            if t>0 and 0<=u<=1 and (best is None or t<best): best=t
        return best
    res=[]
    for k in ([ang] if ang is not None else range(0,180,3)):
        v=(math.cos(math.radians(k)),math.sin(math.radians(k))); a=hit(P,v); b=hit(P,(-v[0],-v[1]))
        if a and b: res.append((a+b,(P[0]+v[0]*a,P[1]+v[1]*a),(P[0]-v[0]*b,P[1]-v[1]*b)))
    return [r[1:] for r in sorted(res)]
def mlen(m): return sum(math.dist(a,b) for a,b in zip(m,m[1:]))
def mat(m,f):  # point at fraction, index
    T=mlen(m)*f; s=0
    for i,(a,b) in enumerate(zip(m,m[1:])):
        d=math.dist(a,b)
        if s+d>=T: u=(T-s)/(d or 1); return (a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u),i
        s+=d
    return tuple(m[-1]),len(m)-2
def inside(d,p):
    poly=[at(s,k/12) for s in parse(d)[0] for k in range(12)]; r=False
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: r=not r
    return r
def split_stroke(st,m,f,ang=None):
    P,i=mat(m,f); r=[round(P[0]),round(P[1])]
    m1=m[:i+1]+[r]; m2=[r]+m[i+1:]
    m1=[q for k,q in enumerate(m1) if k==0 or math.dist(q,m1[k-1])>3]; m2=[q for k,q in enumerate(m2) if k==0 or math.dist(q,m2[k-1])>3]
    # 由短到長試切線，兩截都包得住自己的中線才算切對
    for a,b in chord(st,P,ang):
        p1,p2=cut(st,a,b)
        for x,y in ((p1,p2),(p2,p1)):
            if all(inside(x,mat(m1,t)[0]) for t in (.2,.5,.8)) and all(inside(y,mat(m2,t)[0]) for t in (.2,.5,.8)): return (x,m1),(y,m2)
    raise ValueError('no valid cut')
def xf(st,m,fn):
    return ' '.join(fmt([[fn(p) for p in s] for s in sub]) for sub in parse(st)), [[round(v) for v in fn(p)] for p in m]

# ---- 修改前的 hanzi-writer-data 筆順 ----
def g0v(h):   # kids-chinese（g0v）的中線座標都落在 4 的倍數格上，那一份不拿來切
    return all(p[0] % 4 == 0 and (900 - p[1]) % 4 == 0 for m in h['medians'] for p in m)
SRC = {}
_git = lambda *a: subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True, check=True).stdout
for name in _git('ls-tree', '--name-only', BASE, 'public/content/').split():
    d = json.loads(_git('show', f'{BASE}:{name}'))
    if not isinstance(d, dict) or not isinstance(d.get('chars'), list): continue
    for c in d['chars']:
        if not g0v(c['hanziWriter']): SRC.setdefault(c['char'], (d['id'], c['hanziWriter']))

# ---- 切筆、補筆 ----
def sk(ch,k): h=SRC[ch][1]; return h['strokes'][k-1],h['medians'][k-1]
def cross(m,j):   # fraction along m where it meets polyline j
    T=mlen(m); s=0
    for a,b in zip(m,m[1:]):
        d=math.dist(a,b)
        for c,e in zip(j,j[1:]):
            r=(b[0]-a[0],b[1]-a[1]); q=(e[0]-c[0],e[1]-c[1]); den=r[0]*q[1]-r[1]*q[0]
            if abs(den)<1e-9: continue
            t=((c[0]-a[0])*q[1]-(c[1]-a[1])*q[0])/den; u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den
            if 0<=t<=1 and 0<=u<=1: return (s+d*t)/T
        s+=d
    raise ValueError('no cross')
def frac(m,i): return mlen(m[:i+1])/mlen(m)
def notch(s):
    st,m=s; xs=[p[0] for p in m]; i=1
    while not(xs[i]>xs[0]+40 and xs[i+1]<xs[i]): i+=1
    while xs[i+1]<xs[i]: i+=1
    return split_stroke(st,m,frac(m,i))
def corner(s):
    st,m=s; i=min(range(len(m)),key=lambda k:m[k][1]+m[k][0]*.3)
    a,b=split_stroke(st,m,frac(m,i)+16/mlen(m)); return a,b
def cutx(s,x,ang=90):
    st,m=s
    j=[(x,-300),(x,1300)]; return split_stroke(st,m,cross(m,j),ang)
def cao(ch,k):   # 艹：Arphic 一丨丨 → 丨一（中間留空）一丨
    hz,l,r=sk(ch,k),sk(ch,k+1),sk(ch,k+2)
    xl=mat(l[1],cross(l[1],hz[1]))[0][0]; xr=mat(r[1],cross(r[1],hz[1]))[0][0]; c=(xl+xr)/2; g=min(22,(xr-xl)*.13)
    a=cutx(hz,c-g)[0]; b=cutx(hz,c+g)[1]
    return [l,a,b,r]
def place(d,P,Q,w=1):
    st,m=d; s,e=m[0],m[-1]; L=math.dist(s,e); u=((e[0]-s[0])/L,(e[1]-s[1])/L); K=math.dist(P,Q)/L; U=((Q[0]-P[0])/math.dist(P,Q),(Q[1]-P[1])/math.dist(P,Q))
    def fn(p):
        a=(p[0]-s[0])*u[0]+(p[1]-s[1])*u[1]; b=-(p[0]-s[0])*u[1]+(p[1]-s[1])*u[0]
        a*=K; b*=w; return (P[0]+a*U[0]-b*U[1],P[1]+a*U[1]+b*U[0])
    return xf(st,m,fn)
def join(*ss): return ' '.join(s for s,_ in ss),[p for k,(_,m) in enumerate(ss) for p in (m if k==0 else m[1:])]
def stretch(s,dx,dy):
    st,m=s; y0=min(p[1] for p in m); y1=max(p[1] for p in m)
    fn=lambda p:(p[0]+dx*max(0,(p[1]-y0)/(y1-y0)),p[1]+dy*max(0,(p[1]-y0)/(y1-y0)))
    return xf(st,m,fn)
HENG=sk('階',3); SHU=sk('繡',13); SHUL=sk('隆',10); DOT=sk('芳',4); TI=sk('逃',3); PIE=sk('懂',7); PIEC=sk('英',7); PIES=sk('梳',9)
heng=lambda P,Q,w=1:place(HENG,P,Q,w)
def shu(P,Q,w=1):  # P、Q 是直畫中線；donor 起筆頓點偏左，補回去才不會歪
    D=SHUL if math.dist(P,Q)>150 else SHU; o=(D[1][-1][0]-D[1][0][0])/math.dist(D[1][0],D[1][-1])*min(math.dist(P,Q),80)
    return place(D,(P[0]-o*.6,P[1]),(Q[0]+o*.1,Q[1]),w)
shuzhe=lambda P,C,Q,w=1:join(shu(P,(C[0],C[1]-8),w),heng((C[0]-8,C[1]),Q,w))
# 規格：數字＝原筆畫；('c',k)＝艹從第 k 筆起三筆；('n',k)＝辶阝廴及 在凹點切兩筆；('l',k)＝在轉角切兩筆
def build(ch,spec):
    out=[]
    for x in spec:
        if isinstance(x,int): out.append(sk(ch,x))
        elif isinstance(x,range): out+=[sk(ch,k) for k in x]
        elif x[0]=='c': out+=cao(ch,x[1])
        elif x[0]=='n': out+=list(notch(sk(ch,x[1])))
        elif x[0]=='l': out+=list(corner(sk(ch,x[1])))
        elif x[0]=='s': out+=x[1]
    return {'strokes':[s for s,_ in out],'medians':[[[round(a) for a in p] for p in m] for _,m in out]}
R=lambda a,b:range(a,b+1)
one=lambda s:('s',[s])
def gui(ch,k,j,last):  # 鬼：貫穿的長撇在田的底線切開
    st,m=sk(ch,k); a,b=split_stroke(st,m,cross(m,sk(ch,j)[1])); return [one(a),j,one(b)]
def upper(ch,k,j): st,m=sk(ch,k); return split_stroke(st,m,cross(m,sk(ch,j)[1]))
SP={}
for ch,k in {'退':8,'通':9,'遇':11,'迎':6,'遭':13,'逃':8,'遷':13,'遺':14,'迥':7,'遛':12,'造':9,'週':10,'遞':12,'逆':8,'遲':14,'邋':17,'遢':12}.items():
    SP[ch]=[R(1,k-1),('n',k),k+1]
for ch in '陸限陵障降隆阻陰陶陡階隱': SP[ch]=[('n',1),R(2,len(SRC[ch][1]['strokes']))]
for ch,k in {'郊':7,'嘟':12,'廊':10,'廓':12}.items(): SP[ch]=[R(1,k-1),('n',k),k+1]
for ch in '蒸苔荷英葫若芳蕾蒜墓慕擎葬茅': SP[ch]=[('c',1),R(4,len(SRC[ch][1]['strokes']))]
for ch,k in {'蟆':7,'漠':4,'描':4,'灌':4,'瞄':6,'搭':4,'膜':5}.items(): SP[ch]=[R(1,k-1),('c',k),R(k+3,len(SRC[ch][1]['strokes']))]
q=sk
SP['隧']=[('n',1),R(2,12),('n',13),14]
SP['違']=[2,1,R(3,10),('n',11),12]
r=q('返',1)[1]; SP['返']=[one(heng((r[-1][0]-60,r[-1][1]+45),(r[0][0]+20,r[0][1]+5),1.3)),R(2,5),('n',6),7]
r=q('逞',4)[1]; SP['逞']=[R(1,3),one(place(PIE,(r[-1][0]-15,r[-1][1]+12),(r[0][0]-5,r[0][1]-22),.8)),R(5,8),('n',9),10]
SP['階']=[('n',1),R(2,4),one(heng((672,646),(835,684))),R(6,11)]
SP['陰']=[('n',1),R(2,4),one(heng((528,595),(672,622),.95)),R(6,10)]
SP['陸']=[('n',1),R(2,6),one(shuzhe((680,448),(684,372),(868,386))),R(8,10)]
SP['陵']=[('n',1),R(2,6),one(shuzhe((664,478),(672,378),(862,392))),R(8,10)]
SP['魔']=[R(1,6),one(shuzhe((474,592),(480,508),(556,516),.72)),R(8,10),one(shuzhe((688,622),(694,508),(810,520),.8)),R(12,15)]+gui('魔',17,16,0)+[R(18,20)]
SP['蕾']=[('c',1),R(4,8),one(place(TI,(322,296),(420,342),.65)),one(place(PIE,(662,456),(572,404),.6)),R(11,16)]
SP['蒜']=[('c',1),4,5,one(shu((322,338),(326,24))),R(7,10),one(shu((654,372),(658,10))),12,13]
SP['羞']=[R(1,4),one(shu((516,664),(516,410),.95)),5,one(upper('羞',6,5)[1]),R(7,10)]
SP['搓']=[R(1,7),one(shu((640,602),(640,366),.95)),8,one(upper('搓',9,8)[1]),R(10,12)]
SP['傲']=[1,2,3,one(upper('傲',5,4)[0]),4,one(place(DOT,(436,494),(492,432),.75)),R(6,12)]
SP['瞰']=[R(1,5),one(heng((372,692),(566,734),.9)),one(shu((462,716),(462,592),.85)),R(7,16)]
SP['營']=[R(1,13),one(place(PIES,(478,262),(424,128),.65)),R(14,16)]
SP['毒']=[R(1,6),one(place(PIES,(520,438),(396,14),.8)),8]
SP['梳']=[R(1,4),6,one(stretch(q('梳',7),45,215)),R(8,11)]
SP['澈']=[R(1,3),5,one(stretch(q('澈',6),50,170)),R(7,15)]
SP['育']=[2,one(stretch(q('育',3),62,165)),R(4,8)]
SP['繡']=[R(1,11),one(join(q('繡',13),q('繡',14))),15,12,R(16,19)]
# 椏的原資料是整個「木」跟整個「亞」疊在一起：木字旁用「桂」的，亞縮到右邊
SP['椏']=[('s',[q('桂',k) for k in range(1,5)]),('s',[xf(*q('椏',k),lambda p:(p[0]*.62+372,p[1]*.94+40)) for k in range(5,13)])]
a,b=cutx(q('搜',9),634); SP['搜']=[R(1,6),one(a),7,8,one(b),R(10,12)]
s=q('嶼',9); a,b=split_stroke(*s,frac(s[1],3)); b=(b[0]+' '+place(PIE,(706,300),(640,338),.7)[0],b[1]+[[650,332]])
SP['嶼']=[R(1,3),8,one(a),one(b),10,R(4,7),R(11,16)]
SP['離']=[R(1,8),('l',9),R(10,18)]; SP['璃']=[R(1,12),('l',13),14]
SP['瓦']=[1,('s',list(split_stroke(*q('瓦',2),.62,0))),3,4]; a,b=corner(q('渠',7)); SP['渠']=[R(1,4),one(a),5,6,one(b),R(8,11)]
SP['延']=[R(1,3),('l',4),('n',5),6]; SP['蜒']=[R(1,9),('l',10),('n',11),12]
SP['級']=[R(1,7),('n',8),9]; SP['鍵']=[R(1,14),('n',15),16]
SP['鬼']=[R(1,4)]+gui('鬼',6,5,0)+[R(7,9)]
SP['愧']=[1,3,2,R(4,7)]+gui('愧',9,8,0)+[R(10,12)]
SP['魂']=[R(1,8)]+gui('魂',10,9,0)+[R(11,13)]
SP['魁']=[R(1,4)]+gui('魁',6,5,0)+[R(7,13)]
SP['懂']=[1,3,2,('c',4),R(7,12),14,13,15]
R0=lambda k:one(low(k))
a,b=cutx(q('嘩',9),590)[0],cutx(q('嘩',9),640)[1]
SP['嘩']=[R(1,5),7,6,8,10,one(a),one(b),11,one(place(q('嘩',13),(354,262),(907,294))),one(place(q('嘩',12),(433,152),(835,178))),14]
r=q('葬',8)[1]; SP['葬']=[('c',1),R(4,7),one(heng((598,508),(742,556),1)),R(9,12)]
low=lambda k:(lambda st,m:xf(st,m,lambda p:(p[0],-45+(p[1]+45)*.8)))(*q('蓆',k))
SP['蓆']=[('s',cao('慕',1)),one(low(4)),one(place(low(5),(262,556),(790,596))),R0(6),R0(7),R0(8),R0(9),R0(10),R0(11),R0(12),R0(13)]

# ---- 筆數一樣、字形要照標準（12/26）：戶第一筆是撇、兌上半是八、內裡面是入、雨的左下和右上兩點往外撇 ----
def reshape(ch,new,order=()):   # order：原資料先後跟教育部不同的那一段，照教育部排
    seq=list(range(1,len(SRC[ch][1]['strokes'])+1))
    if order: i=min(order)-1; seq[i:i+len(order)]=order
    SP[ch]=[one(new[k]) if k in new else k for k in seq]
def hu(ch,k):   # k 是戶的那一點；撇從點的右端高處，寫到長撇的起筆上面
    dot,top,left=sk(ch,k)[1],sk(ch,k+1)[1],sk(ch,k+3)[1]; W=max(p[0] for p in top)-left[0][0]
    y=left[0][1]+W*.13; reshape(ch,{k:place(q('所',1),(left[0][0]+W*.76,max(dot[0][1],y+W*.36)),(left[0][0]+W*.2,y),.85)},[k,k+3,k+1,k+2])
def ru(P,Q):   # 入的長捺：起筆有小彎、收筆平。先把「貧」的捺轉 15 度，再照起訖點縮放
    c,s=math.cos(math.radians(-15)),math.sin(math.radians(-15)); st,m=xf(*q('貧',2),lambda p:(p[0]*c-p[1]*s,p[0]*s+p[1]*c)); a,b=m[0],m[-1]
    return xf(st,m,lambda p:tuple(P[i]+(p[i]-a[i])*(Q[i]-P[i])/(b[i]-a[i]) for i in (0,1)))
def yu(ch,k):   # k 是雨的左下那一點，k+1 是右上
    a,b=sk(ch,k)[1],sk(ch,k+1)[1]
    reshape(ch,{k:place(TI,(a[0][0]-6,a[-1][1]-4),(a[-1][0]+16,a[0][1]+6),.65),k+1:place(PIE,(b[-1][0]+2,b[0][1]+12),(b[0][0]-6,b[-1][1]-10),.6)},[1,3,2] if ch=='懦' else ())
for ch,k in {'戶':1,'妒':4,'扇':1,'搧':4,'翩':1,'顧':1,'偏':3,'編':7}.items(): hu(ch,k)
for ch,k in {'雪':6,'露':6,'懦':9,'震':6,'霄':6,'霜':6}.items(): yu(ch,k)
reshape('銳',{9:place(q('谷',1),(585,800),(458,632),.9),10:place(q('谷',2),(664,812),(800,664),.95)})
reshape('蛻',{7:place(q('谷',1),(580,796),(450,632),.9),8:place(q('谷',2),(664,808),(806,656),.95)})
reshape('內',{3:place(q('滿',13),(494,535),(306,258)),4:ru((424,800),(728,270))})
reshape('納',{9:place(q('滿',13),(650,520),(532,288),.9),10:ru((594,768),(826,296))})

if __name__ == '__main__':
    spec = json.load(open(SPEC, encoding='utf-8')); count = {ch: int(k) for k, v in spec['counts'].items() for ch in v}
    bad = [ch for ch in SP if len(build(ch, SP[ch])['strokes']) != count[ch]]
    made = {ch: json.loads(json.dumps(build(ch, SP[ch]))) for ch in sorted(SP)}
    if '--check' in sys.argv: bad += [ch for ch in made if made[ch] != spec['patched'].get(ch)] + [ch for ch in spec['patched'] if ch not in made]
    elif not bad:
        fixes = '[\n' + ',\n'.join('  ' + json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in spec['median_fixes']) + '\n ]'
        head = json.dumps({**{k: v for k, v in spec.items() if k != 'patched'}, 'median_fixes': '@@'}, ensure_ascii=False, indent=1)[:-2].replace('"@@"', fixes)
        rows = [f'  "{ch}": ' + json.dumps(h, ensure_ascii=False, separators=(',', ':')) for ch, h in made.items()]
        open(SPEC, 'w', encoding='utf-8').write(head + ',\n "patched": {\n' + ',\n'.join(rows) + '\n }\n}\n')
    print('FAIL ' + ''.join(bad) if bad else f'PASS 補筆順 {len(made)} 字')
    sys.exit(1 if bad else 0)
