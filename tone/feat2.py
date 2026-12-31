"""第二版：每個字中心前後各 0.3 秒的頻譜＋音高（只有附近的聲音，沒有整句語意），加 tone-me 的判定。feat2.py <清單> <根> <份> <共> <輸出>"""
import sys,json,os,random,hashlib,numpy as np,librosa,torch,torchaudio,opencc,parselmouth,time,warnings; warnings.filterwarnings('ignore')
from transformers import Wav2Vec2ForCTC,Wav2Vec2Processor,AutoModelForAudioClassification,AutoFeatureExtractor
L=json.load(open(sys.argv[1])); root=sys.argv[2]; a,b=int(sys.argv[3]),int(sys.argv[4]); N='jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn'; Q='cge7/wav2vec2-base-version3'; RV='80bcaaa38d30bc6160bb5737442d36745e61f841'; SR=16000; HP=160
P=Wav2Vec2Processor.from_pretrained(N); M=Wav2Vec2ForCTC.from_pretrained(N).eval(); V=P.tokenizer.get_vocab(); cc=opencc.OpenCC('t2s'); FE=AutoFeatureExtractor.from_pretrained(Q,revision=RV); TM=AutoModelForAudioClassification.from_pretrained(Q,revision=RV,use_safetensors=True).eval(); torch.set_num_threads(4); bl=P.tokenizer.pad_token_id; R=30
F=[];T=[];I=[];E=[];bad=[];t0=time.time()
Q_=[(n,x) for n,x in enumerate(L) if n%b==a]; random.Random(7).shuffle(Q_); Q_.sort(key=lambda q:bool(q[1].get('x'))); LIM=float(os.environ.get('LIM','1260')); hold=lambda l: int(hashlib.sha256(('tone0101'+l).encode()).hexdigest(),16)%5>2; no=0      # 原來的句子先做；加料的做到時間到為止
for n,x in Q_:
    if x.get('x') and time.time()-t0>LIM: no+=1; continue
    try:
        y,_=librosa.load(os.path.join(root,x['f']),sr=SR); s=cc.convert(x['h'])
        with torch.inference_mode():
            e=torch.log_softmax(M(P(y,sampling_rate=SR,return_tensors='pt').input_values).logits[0],-1); e=torch.cat([e,e[:,1:].max(-1,keepdim=True)[0]-1.],1); al,sc=torchaudio.functional.forced_align(e[None],torch.tensor([[V.get(c,e.shape[1]-1) for c in s]]),blank=bl); sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp(),blank=bl); assert len(sp)==len(s)
        c=np.array([(q.start+q.end)/2 for q in sp])*len(y)/SR/e.shape[0]; en=librosa.feature.rms(y=y,frame_length=512,hop_length=HP)[0]; on=np.where(en>en.max()*.018)[0]*.01; m=np.r_[max(on[0],c[0]-.2),(c[1:]+c[:-1])/2,min(on[-1],c[-1]+.3)]
        ps=parselmouth.Sound(y.astype(float),SR).to_pitch_ac(time_step=.01,pitch_floor=80,pitch_ceiling=550,very_accurate=False); g=np.arange(len(en))*.01; f=np.array([ps.get_value_at_time(q) for q in g]); ok=~np.isnan(f); f=12*np.log2(np.where(ok,f,1)); med=np.median(f[ok]); f=np.where(ok,f-med,0)
        ml=np.log(librosa.feature.melspectrogram(y=y,sr=SR,n_fft=512,hop_length=HP,n_mels=32,fmin=60,fmax=5000)+1e-6); ml=(ml-ml.mean())/ml.std(); Z=np.vstack([f/6,ok,20*np.log10(en/en.max()+1e-4)/20,ml[:,:len(en)]]); Z=np.pad(Z,((0,0),(R,R+1)))
        for i in range(len(s)):
            k=int(round(c[i]*100)); w=Z[:,k:k+2*R]; v=np.arange(-R,R)*.01+c[i]; F.append(np.vstack([w,(v<m[i])[None],(v>=m[i+1])[None]]).astype(np.float16)); I.append((n,i)); E.append([m[i+1]-m[i],sp[i].score,c[i]/len(y)*SR])
            if x.get('x') or not hold(x['l']): T.append(np.zeros(6))      # tone-me 只比調門檻、驗證那兩份課
            else:
                q=y[int(m[i]*SR):max(int(m[i+1]*SR),int(m[i]*SR)+1600)]
                with torch.inference_mode(): T.append(torch.log_softmax(TM(**FE(q,sampling_rate=SR,return_tensors='pt')).logits[0],-1).numpy())
    except Exception as q: bad.append([x['f'],repr(q)[:100]])
np.savez_compressed(sys.argv[5],F=np.array(F),T=np.array(T,np.float32),I=np.array(I),E=np.array(E,np.float32)); print('SUM 字',len(I),'失敗',len(bad),bad[:3],'時間到沒做',no,'秒',round(time.time()-t0))
