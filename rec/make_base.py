# 參考音分析一次，存成 base.pt（只留在執行機上，不上傳）
import sys,os,glob; T='/Volumes/ProjectsData/tts'; H=T+'/say/fast'; sys.path[:0]=[H,T+'/shim',T+'/BreezyVoice',T+'/BreezyVoice/third_party/Matcha-TTS']; os.chdir(T+'/BreezyVoice')
import torch; from hyperpyyaml import load_hyperpyyaml; from cosyvoice.cli.frontend import CosyVoiceFrontEnd; from cosyvoice.utils.file_utils import load_wav
torch.set_num_threads(4); d=os.path.dirname(glob.glob(T+'/hf-cache/hub/models--MediaTek-Research--BreezyVoice/snapshots/*/cosyvoice.yaml')[0])
c=load_hyperpyyaml(open(d+'/cosyvoice.yaml'),overrides={k:None for k in ('llm','flow','hift')})
fe=CosyVoiceFrontEnd(c['get_tokenizer'],c['feat_extractor'],d,d+'/campplus.onnx',d+'/speech_tokenizer_v1.onnx',allowed_special=c['allowed_special'])
b=fe.frontend_zero_shot('好',open(H+'/ref.txt',encoding='utf-8').read(),load_wav(sys.argv[1],16000)); torch.save({k:v for k,v in b.items() if k not in ('text','text_len')},H+'/base.pt'); print('參考音分析好',b['llm_prompt_speech_token'].shape)
