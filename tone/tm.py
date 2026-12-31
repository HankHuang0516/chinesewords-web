"""tone-me（MIT；模型 cge7/wav2vec2-base-version3，Apache-2.0）逐字判聲調。照它原本的做法：把一個字的聲音切出來直接丟進模型。
tm.py <清單> <音檔根> <第幾份> <共幾份> <輸出> [part]；切點跟 feat.py 同一套；part＝只跑調門檻和驗證那兩份課"""
import sys,json,os,hashlib,numpy as np,librosa,torch,torchaudio,opencc,time
from transformers import Wav2Vec2ForCTC,Wav2Vec2Processor,AutoModelForAudioClassification,AutoFeatureExtractor
L=json.load(open(sys.argv[1])); root=sys.argv[2]; a,b=int(sys.argv[3]),int(sys.argv[4]); N='jonatasgrosman/wav2vec2-large-xlsr-53-chinese-zh-cn'; Q='cge7/wav2vec2-base-version3'; RV='80bcaaa38d30bc6160bb5737442d36745e61f841'
P=Wav2Vec2Processor.from_pretrained(N); M=Wav2Vec2ForCTC.from_pretrained(N).eval(); V=P.tokenizer.get_vocab(); cc=opencc.OpenCC('t2s'); FE=AutoFeatureExtractor.from_pretrained(Q,revision=RV); TM=AutoModelForAudioClassification.from_pretrained(Q,revision=RV,use_safetensors=True).eval(); torch.set_num_threads(4); SR=16000
half=lambda l: int(hashlib.sha256(('tone0101'+l).encode()).hexdigest(),16)%5; X=[];I=[];bad=[];t0=time.time(); bl=P.tokenizer.pad_token_id
for n,x in enumerate(L):
    if n%b!=a or (len(sys.argv)>6 and half(x['l'])<3): continue
    try:
        y,_=librosa.load(os.path.join(root,x['f']),sr=SR); s=cc.convert(x['h'])
        with torch.inference_mode():
            e=torch.log_softmax(M(P(y,sampling_rate=SR,return_tensors='pt').input_values).logits[0],-1); e=torch.cat([e,e[:,1:].max(-1,keepdim=True)[0]-1.],1); al,sc=torchaudio.functional.forced_align(e[None],torch.tensor([[V.get(c,e.shape[1]-1) for c in s]]),blank=bl); sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp(),blank=bl)
            c=np.array([(q.start+q.end)/2 for q in sp])*len(y)/SR/e.shape[0]; en=librosa.feature.rms(y=y,frame_length=512,hop_length=160)[0]; on=np.where(en>en.max()*.018)[0]*.01; m=np.r_[max(on[0],c[0]-.2),(c[1:]+c[:-1])/2,min(on[-1],c[-1]+.3)]
            for i in range(len(s)):
                w=y[int(m[i]*SR):max(int(m[i+1]*SR),int(m[i]*SR)+1600)]; X.append(torch.log_softmax(TM(**FE(w,sampling_rate=SR,return_tensors='pt')).logits[0],-1).numpy()); I.append((n,i))
    except Exception as q: bad.append([x['f'],repr(q)[:100]])
np.savez_compressed(sys.argv[5],T=np.array(X),I=np.array(I)); print('SUM tone-me 字',len(I),'失敗',len(bad),bad[:3],'秒',round(time.time()-t0))
