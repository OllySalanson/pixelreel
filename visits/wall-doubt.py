# which of several readings of a line says its own words, as two listeners hear it: python wall-doubt.py <folder of tries>/<n>/audio
import json, re, sys, glob
from faster_whisper import WhisperModel
def words(t): return re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ').replace("'", '')).split()
def off(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
for name in ['medium.en', 'small.en']:
    model = WhisperModel(name, device='cpu', compute_type='int8')
    for at in sorted(glob.glob(sys.argv[1] + '/*/audio')):
        for c in json.load(open(at + '/manifest.json'))['clips']:
            heard = ' '.join(s.text.strip() for s in model.transcribe(f"{at}/{c['file']}", beam_size=5)[0])
            print(name, at.split('/')[-2], c['file'][:8], round(c['seconds'], 2), off(words(c['text']), words(heard)), '|', heard, flush=True)
