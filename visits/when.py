"""Speaks each line in two of the site's voices, and writes down when each word is said."""
import json, os, subprocess, sys
import numpy as np
root, out = sys.argv[1], sys.argv[2]
lines = [l for l in open(os.path.join(root, "visits/when-lines.txt"), encoding="utf8").read().split("\n") if l.strip()]
wavs = []
for v in ["peter_yearsley", "stuart_bell"]:
    job = {"voice": v, "threads": 4, "lines": [{"text": t, "wav": f"/tmp/w-{v}-{i:02d}.wav"} for i, t in enumerate(lines)]}
    subprocess.run([sys.executable, os.path.join(root, "scripts/pocket_speak.py")], input=json.dumps(job), text=True, check=True, stdout=subprocess.DEVNULL)
    wavs += [(v, t, f"/tmp/w-{v}-{i:02d}.wav") for i, t in enumerate(lines)]
from faster_whisper import WhisperModel
model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
rows = []
for v, t, w in wavs:
    s = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", w, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    segs, _ = model.transcribe(s, language="en", beam_size=5, word_timestamps=True, condition_on_previous_text=False)
    words = [[x.word.strip(), round(float(x.start), 2)] for g in segs for x in g.words]
    rows.append({"voice": v, "line": t, "seconds": round(len(s) / 16000, 2), "words": words}); print("WHEN |", json.dumps(rows[-1], ensure_ascii=False), flush=True)
json.dump(rows, open(os.path.join(out, "when.json"), "w"), ensure_ascii=False)
