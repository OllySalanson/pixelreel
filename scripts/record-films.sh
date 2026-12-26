#!/bin/bash
# Records what two reels' lines lack, and listens to every line of both.
set -eu
OUT=$VISIT_OUT; REELS="the-dog-was-driving the-snail-and-the-council dracula-letter"
command -v ffmpeg >/dev/null || sudo apt-get install -y -q ffmpeg >/dev/null
( python3 -m venv /tmp/ears && /tmp/ears/bin/pip install -q faster-whisper numpy ) > /tmp/ears.log 2>&1 & ears=$!
sh scripts/setup-voices.sh 2>&1 | tail -2
for r in the-dog-was-driving the-snail-and-the-council; do node scripts/voices.mjs "$r"; mkdir -p "$OUT/$r"; cp -r "reels/$r/audio" "$OUT/$r/"; done
wait $ears || { cat /tmp/ears.log; exit 0; }
cat > /tmp/hear.py <<'P'
import json,subprocess,sys,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small.en',device='cpu',compute_type='int8')
for r in sys.argv[1:]:
    d=f'reels/{r}/audio/'
    for c in json.load(open(d+'manifest.json'))['clips']:
        a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',d+c['file'],'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,np.float32)
        s,_=m.transcribe(a,beam_size=5); print('SAID ',c['text']); print('HEARD',''.join(x.text for x in s).strip(),flush=True)
P
/tmp/ears/bin/python /tmp/hear.py $REELS | tee "$OUT/heard.txt"
