import json,glob,re,sys,subprocess,os,statistics as st,random
BASE,W,O=sys.argv[1:4]
import numpy as np,soundfile as sf,torch,torchaudio,parselmouth
from faster_whisper import WhisperModel
os.makedirs(O,exist_ok=True); torch.set_num_threads(4)
utmos=torch.hub.load(W+'/mos','utmos22_strong',source='local'); m=WhisperModel('small.en',compute_type='int8',cpu_threads=4)
words=lambda t:re.findall(r"[a-z0-9']+",t.lower().replace('’',"'").replace('-',' '))
show=lambda p:subprocess.run(['git','show',f'{BASE}:{p}'],capture_output=True).stdout
pairs=[]
for f in sorted(glob.glob('reels/*/audio/manifest.json'))+['answers/voice/audio/manifest.json']:
    now=json.load(open(f)); d=os.path.dirname(f)
    if now.get('engine') not in ('pocket','speechify'): continue
    try: was={c['text']:c for c in json.loads(show(f))['clips']}
    except Exception: continue
    for c in now['clips']:
        b=was.get(c['text'])
        if b and b['file']!=c['file']: pairs.append((now['engine'],d,c['text'],b,c))
random.seed(7); P=[p for p in pairs if p[0]=='pocket']; S=[p for p in pairs if p[0]=='speechify']; random.shuffle(P); P=P[:90]
print(len(pairs),'pairs;',len(P),'of Peter and',len(S),'of Speechify listened to',flush=True)
def wav(src,out): subprocess.run(['ffmpeg','-loglevel','error','-y','-i',src,'-ar','16000','-ac','1',out],check=True); return torch.from_numpy(sf.read(out,dtype='float32')[0])[None]
def mark(x):
    with torch.no_grad(): return float(utmos(x,16000))
def pitch(x):
    p=parselmouth.Sound(x[0].numpy().astype('float64'),16000).to_pitch(pitch_floor=60,pitch_ceiling=400).selected_array['frequency']; p=p[p>0]; return float(np.median(p)) if len(p) else None
def wrong(x,t):
    h=words(' '.join(s.text for s in m.transcribe(x[0].numpy(),beam_size=1)[0])); w=words(t); D=list(range(len(h)+1))
    for a,q in enumerate(w,1):
        p,D[0]=D[0],a
        for b,y in enumerate(h,1): p,D[b]=D[b],min(D[b]+1,D[b-1]+1,p+(q!=y))
    return D[-1]/max(1,len(w))
rows=[]
for n,(e,d,t,b,c) in enumerate(P+S):
    open(W+'/b.mp3','wb').write(show(f"{d}/{b['file']}")); xb,xc=wav(W+'/b.mp3',W+'/b.wav'),wav(f"{d}/{c['file']}",W+'/c.wav')
    r=dict(who=e,at=d,text=t,by=round(c['seconds']/b['seconds'],3),lasts=[xb.shape[1]/16000,b['seconds'],xc.shape[1]/16000,c['seconds']],utmos=[mark(xb),mark(xc)],pitch=[pitch(xb),pitch(xc)],wrong=[wrong(xb,t),wrong(xc,t)] if n<50 or e=='speechify' and n%3==0 else None); rows.append(r)
json.dump(rows,open(O+'/both.json','w'),ensure_ascii=False)
for e in ('pocket','speechify'):
    R=[r for r in rows if r['who']==e]
    if not R: continue
    d=[r['utmos'][1]-r['utmos'][0] for r in R]; q=[(r['pitch'][1]/r['pitch'][0]-1)*100 for r in R if r['pitch'][0] and r['pitch'][1]]; w=[r['wrong'] for r in R if r['wrong']]
    print(e,len(R),'utmos before',round(st.mean(r['utmos'][0] for r in R),2),'now',round(st.mean(r['utmos'][1] for r in R),2),'change',round(st.mean(d),3),'worst',round(min(d),2),'| pitch change %',round(st.median(q),2),'most',round(max(map(abs,q)),1),'| misheard in 100 before',round(100*st.mean(x[0] for x in w),2),'now',round(100*st.mean(x[1] for x in w),2),'| longest gap between file and list',round(max(abs(r['lasts'][2]-r['lasts'][3]) for r in R),3),flush=True)
    for lo,hi in ((1,1.15),(1.15,1.3),(1.3,1.4),(1.4,1.6)):
        k=[r['utmos'][1]-r['utmos'][0] for r in R if lo<=r['by']<hi]
        if k: print('  by',lo,'to',hi,len(k),'lines, change',round(st.mean(k),3))
    for r in sorted(R,key=lambda r:r['utmos'][1]-r['utmos'][0])[:4]: print('  least:',r['at'],r['by'],[round(u,2) for u in r['utmos']],r['text'][:60])
