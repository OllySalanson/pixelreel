set -e
sh scripts/setup-voices.sh 2>&1 | tail -1
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
.venv/bin/python - <<'PY'
import json
from faster_whisper import WhisperModel
for name in ('small.en', 'medium.en'):
    m = WhisperModel(name, device='cpu', compute_type='int8')
    for o in json.load(open('visits/kept8-list.json')):
        print(name, '\n  WRITTEN', o['text'], '\n  HEARD  ', ' '.join(s.text.strip() for s in m.transcribe('visits/kept8-' + o['file'], beam_size=5)[0]), flush=True)
PY
