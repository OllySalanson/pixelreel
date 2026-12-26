import json,re,sys,subprocess,os,statistics as st,random
ten,W,O=json.load(open(sys.argv[1])),sys.argv[2],sys.argv[3]
import numpy as np,soundfile as sf,torch,parselmouth
os.makedirs(O+'/sound',exist_ok=True)
words=lambda t:re.findall(r"[a-z0-9']+",t.lower().replace('’',"'").replace('-',' '))
def ff(a,b,af): subprocess.run(['ffmpeg','-loglevel','error','-y','-i',a,'-af',af+(',' if af else '')+'loudnorm=I=-16:TP=-1.5:LRA=11','-ar','24000','-ac','1',b],check=True)
WAYS={'atempo':lambda f:f'atempo={1/f:.4f}','rubber':lambda f:f'rubberband=tempo={1/f:.4f}','rubberlong':lambda f:f'rubberband=tempo={1/f:.4f}:window=long:pitchq=quality','rubbersoft':lambda f:f'rubberband=tempo={1/f:.4f}:transients=smooth:detector=soft:phase=laminar'}
made=[]   # (file, line, kind, factor)
for i,t in enumerate(ten):
    takes=sorted((sf.info(f'{W}/{i}-{k}.wav').duration,k) for k in range(6)); n=len(words(t)); print(i,n,'words, wpm of six takes',[round(n/d*60) for d,_ in takes],flush=True)
    for d,k in takes:
        f=f'{W}/r{i}-{k}.wav'; ff(f'{W}/{i}-{k}.wav',f,''); made.append((f,i,'read',1.0,n/d*60))
    (df,kf),(ds,ks)=takes[0],takes[-1]
    for way,af in WAYS.items():
        f=f'{W}/same-{way}-{i}.wav'; ff(f'{W}/{i}-{kf}.wav',f,af(ds/df)); made.append((f,i,f'fast as slow, {way}',ds/df,n/ds*60))
        for by in (1.15,1.3,1.45,1.6):
            f=f'{W}/by-{way}-{by}-{i}.wav'; ff(f'{W}/{i}-{takes[2][1]}.wav',f,af(by)); made.append((f,i,f'{way} x{by}',by,n/takes[2][0]/by*60))
    for f,name in ((f'{W}/r{i}-{ks}.wav','slow'),(f'{W}/r{i}-{kf}.wav','fast'),*[(f'{W}/same-{w}-{i}.wav',w) for w in WAYS]): subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f,'-b:a','48k',f'{O}/sound/{i}-{name}.mp3'])
torch.set_num_threads(4)
import torchaudio
utmos=torch.hub.load('tarepan/SpeechMOS:v1.2.0','utmos22_strong',trust_repo=True)
try:
    from speechmos import dnsmos
except Exception as e: print('no dnsmos',e); dnsmos=None
rows=[]
for f,i,kind,by,wpm in made:
    x,sr=sf.read(f,dtype='float32'); y=torchaudio.functional.resample(torch.from_numpy(x)[None],sr,16000)
    with torch.no_grad(): u=float(utmos(y,16000))
    d=None
    if dnsmos:
        try: d=dnsmos.run(np.clip(y[0].numpy(),-1,1),16000); d=[float(d['ovrl_mos']),float(d['sig_mos'])]
        except Exception as e: d=None
    p=parselmouth.Sound(x.astype('float64'),sr).to_pitch(pitch_floor=60,pitch_ceiling=300).selected_array['frequency']; p=p[p>0]
    rows.append(dict(line=i,kind=kind,by=round(by,3),wpm=round(wpm),utmos=u,dns=d,pitch=float(np.median(p)) if len(p) else None))
json.dump(rows,open(O+'/rows.json','w'))
def show(k):
    r=[x for x in rows if x['kind']==k]; base={x['line']:x for x in rows if x['kind']=='read'}
    print(f"{k:32s} n {len(r):3d} utmos {st.mean(x['utmos'] for x in r):.2f}  dns {st.mean(x['dns'][0] for x in r) if r[0]['dns'] else 0:.2f} sig {st.mean(x['dns'][1] for x in r) if r[0]['dns'] else 0:.2f}  pitch {st.median(x['pitch'] for x in r):.1f}  wpm {st.mean(x['wpm'] for x in r):.0f}",flush=True)
for k in dict.fromkeys(r['kind'] for r in rows): show(k)
# is a slow reading itself marked lower than a quick one?
a=[(r['wpm'],r['utmos']) for r in rows if r['kind']=='read']; print('readings: slow half',round(st.mean(u for w,u in sorted(a)[:30]),2),'quick half',round(st.mean(u for w,u in sorted(a)[30:]),2))
from faster_whisper import WhisperModel
m=WhisperModel('small.en',compute_type='int8',cpu_threads=4)
def wrong(f,t):
    h=words(' '.join(s.text for s in m.transcribe(f,beam_size=1)[0])); w=words(t); D=list(range(len(h)+1))
    for a,x in enumerate(w,1):
        p,D[0]=D[0],a
        for b,y in enumerate(h,1): p,D[b]=D[b],min(D[b]+1,D[b-1]+1,p+(x!=y))
    return D[-1]/len(w)
for k in ['read']+[f'{w} x{b}' for w in ('atempo','rubber') for b in (1.3,1.6)]:
    fs=[(f,i) for f,i,kind,*_ in made if kind==k][:10 if k!='read' else 60:1 if k!='read' else 6]; print('misheard',k,round(100*st.mean(wrong(f,ten[i]) for f,i in fs),1),'in 100',flush=True)
