"""Speaks each line as the site does (Pocket TTS, the voice given), then writes down what is heard, numbers spelled out."""
import json, os, subprocess, sys
root, out = sys.argv[1], sys.argv[2]
voices = os.environ.get("VOICES", "peter_yearsley").split()
lines = [l for l in open(os.path.join(root, "visits/hear-lines.txt"), encoding="utf8").read().split("\n") if l.strip()][int(os.environ.get("HALF", "0"))::2]
os.makedirs(out, exist_ok=True)
wavs = []
for v in voices:
    job = {"voice": v, "threads": 4, "lines": [{"text": t, "wav": f"/tmp/{v}-{i:02d}.wav"} for i, t in enumerate(lines)]}
    subprocess.run([sys.executable, os.path.join(root, "scripts/pocket_speak.py")], input=json.dumps(job), text=True, check=True, stdout=subprocess.DEVNULL)
    wavs += [(v, i, t, f"/tmp/{v}-{i:02d}.wav") for i, t in enumerate(lines)]
for v, i, t, w in wavs:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-b:a", "48k", os.path.join(out, f"{v}-{i:02d}.mp3")], check=False)
from faster_whisper import WhisperModel
model = WhisperModel(os.environ.get("LISTENER", "medium.en"), device="cpu", compute_type="int8", cpu_threads=4)
spelled = [-1] + [n for w, n in model.hf_tokenizer.get_vocab().items() if any(c in "0123456789%$£€°" for c in w)]
rows = []
import numpy as np
def sound(w):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", w, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
for v, i, t, w in wavs:
    segs, _ = model.transcribe(sound(w), language="en", beam_size=5, suppress_tokens=spelled, condition_on_previous_text=False, initial_prompt="Numbers are written as the words that are said: eight point four five, eight forty-five, nine nine nine, nine hundred and ninety-nine.")
    said = " ".join(s.text.strip() for s in segs)
    rows.append({"voice": v, "line": t, "heard": said}); print(f"HEARD | {v} | {t} | {said}", flush=True)
json.dump(rows, open(os.path.join(out, "heard.json"), "w"), ensure_ascii=False, indent=1)
