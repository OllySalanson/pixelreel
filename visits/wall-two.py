# listens to every line read just now, and says which are not heard as written: python wall-two.py new|tries
import glob, json, re, sys
from faster_whisper import WhisperModel
def words(t): return re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ').replace("'", '')).split()
def off(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
def hear(model, at, c): return ' '.join(s.text.strip() for s in model.transcribe(f"{at}/{c['file']}", beam_size=5)[0])
A = 'answers/voice/audio'
def clips(at): return json.load(open(at + '/manifest.json'))['clips']
if sys.argv[1] == 'new':
    had = set(json.load(open('visits/wall-had.json'))); model = WhisperModel('small.en', device='cpu', compute_type='int8'); doubt = []
    new = [c for c in clips(A) if c['text'] not in had]
    for c in new:
        heard = hear(model, A, c); n = off(words(c['text']), words(heard)); pace = c['seconds'] / len(c['text'])
        if n or not 0.045 < pace < 0.08: doubt.append(c['text']); print(n, round(pace, 3), '|', c['text'], '|', heard, flush=True)
    old = ['At about 180', 'Most people do it now', "body's warmth in", 'A phone made for this', 'An insurer charges', 'especially cockerels', 'keeps some handy', 'driver who braked', 'A torn QR', 'Egyptian tombs', 'which traps the caffeine']
    doubt += [c['text'] for c in clips(A) if c['text'] in had and any(w in c['text'] for w in old)]
    print('new', len(new), 'doubtful', len(doubt)); json.dump(doubt, open('doubt.json', 'w'))
else:
    doubt = json.load(open('doubt.json'))
    for name in ['medium.en', 'small.en']:
        model = WhisperModel(name, device='cpu', compute_type='int8')
        for at in [A] + sorted(glob.glob('doubt/*/audio')):
            for c in clips(at):
                if c['text'] in doubt:
                    heard = hear(model, at, c); print(name, at.split('/')[1], c['file'][:8], round(c['seconds'], 2), off(words(c['text']), words(heard)), '|', heard, flush=True)
