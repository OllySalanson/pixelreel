import json,re,sys,subprocess,os,statistics as st
again,ten,W,O=json.load(open(sys.argv[1])),json.load(open(sys.argv[2])),sys.argv[3],sys.argv[4]
import numpy as np,soundfile as sf,torch,torchaudio
from faster_whisper import WhisperModel
os.makedirs(O,exist_ok=True); torch.set_num_threads(4)
words=lambda t:re.findall(r"[a-z0-9']+",t.lower().replace('’',"'").replace('-',' '))
utmos=torch.hub.load('tarepan/SpeechMOS:v1.2.0','utmos22_strong',trust_repo=True); m=WhisperModel('small.en',compute_type='int8',cpu_threads=4)
def at16(f):
    x,sr=sf.read(f,dtype='float32'); return torchaudio.functional.resample(torch.from_numpy(x)[None],sr,16000)
def mark(f):
    with torch.no_grad(): return float(utmos(at16(f),16000))
def wrong(f,t):
    h=words(' '.join(s.text for s in m.transcribe(at16(f)[0].numpy(),beam_size=1)[0])); w=words(t); D=list(range(len(h)+1))
    for a,x in enumerate(w,1):
        p,D[0]=D[0],a
        for b,y in enumerate(h,1): p,D[b]=D[b],min(D[b]+1,D[b-1]+1,p+(x!=y))
    return D[-1]/len(w)
def ff(a,b,af): subprocess.run(['ffmpeg','-loglevel','error','-y','-i',a,*(['-af',af] if af else []),'-ar','24000','-ac','1',b],check=True)
got=[]
for i,t in enumerate(again):
    takes=[]
    for k in range(10):
        f=f'{W}/a{i}-{k}.wav'; takes.append((sf.info(f).duration,mark(f),wrong(f,t),k))
    fine=min(x[2] for x in takes); mid=st.median(x[1] for x in takes); d,u,w,k=max(x for x in takes if x[2]<=fine and x[1]>=mid-0.15)
    n=len(words(t)); print(i,t[:40],'| takes',sorted(round(n/x[0]*60) for x in takes),'chosen',round(n/d*60),'wpm utmos',round(u,2),'of',round(mid,2),'misheard',round(w,2),flush=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f'{W}/a{i}-{k}.wav','-c:a','flac',f'{O}/{i}.flac'],check=True); got.append(dict(text=t,seconds=d,utmos=u,wrong=w))
json.dump(got,open(O+'/got.json','w'),ensure_ascii=False,indent=1)
for by in (1,1.15,1.3,1.45,1.6):
    s=[]
    for i,t in enumerate(ten):
        for k in range(3):
            f=f'{W}/x.wav'; ff(f'{W}/{i}-{k}.wav',f,'' if by==1 else f'atempo={1/by:.4f}'); s.append(wrong(f,t))
    print('misheard, slowed',by,round(100*st.mean(s),2),'in 100 words',flush=True)
