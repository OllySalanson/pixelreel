# what Whisper hears in each recording, beside what it was to say: the lines with most words other than theirs first
import json, re, sys
from faster_whisper import WhisperModel
at = sys.argv[1]
clips = json.load(open(f'{at}/manifest.json'))['clips']
model = WhisperModel('small.en', device='cpu', compute_type='int8')
def words(t): return re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ').replace("'", '')).split()
def off(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
rows = []
for c in clips:
    heard = ' '.join(s.text.strip() for s in model.transcribe(f"{at}/{c['file']}", beam_size=5)[0])
    rows.append((off(words(c['text']), words(heard)), c['seconds'], round(c['seconds'] / len(c['text']), 3), c['file'], c['text'], heard))
rows.sort(key=lambda r: -r[0])
json.dump(rows, open(sys.argv[2], 'w'), indent=1)
print('lines', len(rows), 'just as written', sum(r[0] == 0 for r in rows), 'seconds', round(sum(r[1] for r in rows)))
for r in rows[:45]:
    if r[0]: print(r[0], r[2], '|', r[4], '|', r[5])
slow = sorted(rows, key=lambda r: r[2])
print('fastest', [(r[2], r[4][:50]) for r in slow[:4]], 'slowest', [(r[2], r[4][:50]) for r in slow[-4:]])
