set -e
python3 -m venv .hear && .hear/bin/pip install --quiet "faster-whisper>=1.1,<2"
.hear/bin/python - <<'PY'
import json
from faster_whisper import WhisperModel
for name in ('small.en', 'medium.en'):
    m = WhisperModel(name, device='cpu', compute_type='int8')
    for o in json.load(open('visits/kept8/list.json')):
        print(name, '\n  WRITTEN', o['text'], '\n  HEARD  ', ' '.join(s.text.strip() for s in m.transcribe('visits/kept8/' + o['file'], beam_size=5)[0]), flush=True)
PY
