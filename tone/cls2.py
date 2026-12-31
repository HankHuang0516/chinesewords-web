import numpy as np,torch,torch.nn as nn
from cls import skip as _sk
def real(h,t): return [2 if t[i]==3 and i+1<len(t) and t[i+1]==3 else t[i] for i in range(len(t))]
def skip(h,t): return [a or t[i]==0 for i,a in enumerate(_sk(h,t))]
class Net(nn.Module):
    def __init__(s,ch=37):
        super().__init__(); f=lambda a,b,k,d=1: nn.Sequential(nn.Conv1d(a,b,k,padding=k//2*d,dilation=d),nn.BatchNorm1d(b),nn.GELU(),nn.Dropout(.15)); s.c=nn.Sequential(f(ch,96,5),f(96,96,5),nn.MaxPool1d(2),f(96,128,3),f(128,128,3,2),nn.MaxPool1d(2),f(128,160,3)); s.o=nn.Sequential(nn.Linear(160*2+160*15+15,192),nn.GELU(),nn.Dropout(.4),nn.Linear(192,4))
    def forward(s,x,c): h=s.c(x); return s.o(torch.cat([h.mean(2),h.max(2)[0],h.flatten(1),c],1))
def ctx(t,i,dur): c=np.zeros(15,np.float32); c[t[i-1] if i else 0]=1; c[7+(t[i+1] if i+1<len(t) else 0)]=1; c[14]=np.log(max(dur,.03))+1.2; return c
def logp(nets,X,C):
    with torch.inference_mode(): return np.mean([torch.log_softmax(torch.cat([n(torch.tensor(X[k:k+2048].astype(np.float32)),torch.tensor(C[k:k+2048])) for k in range(0,len(X),2048)]),1).numpy() for n in nets],0)
