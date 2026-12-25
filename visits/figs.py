import json
from faster_whisper import WhisperModel
A = 'figs/audio'
by = {c['text']: c for c in json.load(open(A + '/manifest.json'))['clips']}
pairs = json.load(open('visits/figs-lines.json')); out = {}
for name in ['small.en', 'medium.en']:
    model = WhisperModel(name, device='cpu', compute_type='int8')
    for pair in pairs:
        for which, text in zip(['figures', 'words'], pair):
            out[name, text] = ' '.join(s.text.strip() for s in model.transcribe(f"{A}/{by[text]['file']}", beam_size=5)[0])
for a, b in pairs:
    print('WRITTEN', a); print('  figures:', out['small.en', a], '||', out['medium.en', a]); print('  words:  ', out['small.en', b], '||', out['medium.en', b], flush=True)
