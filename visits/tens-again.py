import json
from faster_whisper import WhisperModel
model = WhisperModel('medium.en', device='cpu', compute_type='int8')
for d, find in (('answers/voice', 'shell gives way'), ('answers/voice', '212 Fahrenheit'), ('reels/butterfly-tornado', 'Edward Lorenz')):
    for c in json.load(open(f'{d}/audio/manifest.json'))['clips']:
        if find in c['text']: print('AGAIN', d, c['file'], c['seconds'], '|', c['text'], '| HEARD', ' '.join(s.text.strip() for s in model.transcribe(f"{d}/audio/{c['file']}", beam_size=5)[0]), flush=True)
