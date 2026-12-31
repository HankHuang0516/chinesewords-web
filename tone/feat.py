"""切音高曲線：每句對齊到字（開源中文 CTC 模型），量音高、音量。feat.py <清單> <音檔根> <第幾份> <共幾份> <輸出 npz>"""
import sys,json,os,numpy as np,librosa,torch,torchaudio,opencc,time,warnings; warnings.filterwarnings('ignore')
from transformers import Wav2Vec2ForCTC,Wav2Vec2Processor
L=json.load(open(sys.argv[1])); root=sys.argv[2]; a,b=int(sys.argv[3]),int(sys.argv[4]); N='jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn'; P=Wav2Vec2Processor.from_pretrained(N); M=Wav2Vec2ForCTC.from_pretrained(N).eval(); V=P.tokenizer.get_vocab(); cc=opencc.OpenCC('t2s'); torch.set_num_threads(4); SR=16000; HP=160; X=[]; I=[]; bad=[]; oov=0; t0=time.time()
def one(x):
    global oov
    y,_=librosa.load(os.path.join(root,x['f']),sr=SR); s=cc.convert(x['h']); assert len(s)==len(x['h'])
    with torch.inference_mode(): e=torch.log_softmax(M(P(y,sampling_rate=SR,return_tensors='pt').input_values).logits[0],-1)
    e=torch.cat([e,e[:,1:].max(-1,keepdim=True)[0]-1.],1); star=e.shape[1]-1; k=[V.get(c,star) for c in s]; oov+=sum(q==star for q in k); bl=P.tokenizer.pad_token_id
    al,sc=torchaudio.functional.forced_align(e[None],torch.tensor([k]),blank=bl); sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp(),blank=bl); assert len(sp)==len(k)
    r=len(y)/SR/e.shape[0]; c=np.array([(q.start+q.end)/2*r for q in sp]); conf=np.array([q.score for q in sp])
    f,v,p=librosa.pyin(y,fmin=80,fmax=520,sr=SR,frame_length=1024,hop_length=HP); s_=12*np.log2(f); en=20*np.log10(librosa.feature.rms(y=y,frame_length=512,hop_length=HP)[0]+1e-5); med=np.nanmedian(s_); s_=s_-med; en=en-np.percentile(en,95); T=np.arange(len(s_))*HP/SR; ok=~np.isnan(s_)
    on=np.where(en>-35)[0]*HP/SR; lo,hi=on[0],on[-1]; m=np.r_[max(lo,c[0]-.2),(c[1:]+c[:-1])/2,min(hi,c[-1]+.3)]; out=[]
    for i in range(len(k)):
        A,B=m[i],m[i+1]; g=np.linspace(A,B,14); j=(T>=A)&(T<B); u=ok&j
        ff=np.interp(g,T[ok],s_[ok]) if ok.sum()>3 else np.zeros(14); vv=np.interp(g,T,ok.astype(float)); ee=np.interp(g,T,en[:len(T)]); st=ff[vv>.5]
        out.append(np.r_[ff,vv,ee[::2],np.log(max(B-A,.02)),(c[i]-A)/max(B-A,.02),u.sum()/max(j.sum(),1),med,A/hi,conf[i]])
    return np.array(out,np.float32)
for n,x in enumerate(L):
    if n%b!=a: continue
    try: o=one(x); X.append(o); I+=[(n,i) for i in range(len(o))]
    except Exception as e: bad.append([x['f'],repr(e)[:120]])
np.savez_compressed(sys.argv[5],X=np.concatenate(X),I=np.array(I)); print('SUM 句',len(X),'字',len(I),'失敗',len(bad),bad[:5],'模型沒有的字',oov,'秒',round(time.time()-t0))
