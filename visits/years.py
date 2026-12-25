import json
from faster_whisper import WhisperModel
pairs = json.load(open('years-pairs.json')); out = {}
for name in ['small.en', 'medium.en']:
    model = WhisperModel(name, device='cpu', compute_type='int8')
    for n in '12':
        by = {c['text']: c for c in json.load(open(f'years/{n}/audio/manifest.json'))['clips']}
        for t in {x for p in pairs for x in p}: out[name, n, t] = ' '.join(s.text.strip() for s in model.transcribe(f"years/{n}/audio/{by[t]['file']}", beam_size=5)[0])
for a, b in pairs:
    print('WRITTEN', a)
    for label, t in (('figures', a), ('words  ', b)): print('  ', label, ' || '.join(out[m, n, t] for n in '12' for m in ['small.en', 'medium.en']), flush=True)
