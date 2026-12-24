"""Speaks each line as it is written and as the voice would be given it, three times each, and writes down what is heard and how long it took."""
import json, os, subprocess, sys
import numpy as np
root, out, shard = sys.argv[1], sys.argv[2], int(os.environ["SHARD"])
pairs = json.load(open(os.path.join(root, "visits/both.json"), encoding="utf8"))
jobs = [(i, form, take, pairs[i][form]) for take in range(3) for i in range(len(pairs)) for form in (0, 1)][shard::4]
voice = os.environ.get("VOICE", "peter_yearsley")
name = lambda j: f"/tmp/{j[0]:02d}-{'ba'[j[1]]}-{j[2]}.wav"
job = {"voice": voice, "threads": 4, "lines": [{"text": j[3], "wav": name(j)} for j in jobs]}
subprocess.run([sys.executable, os.path.join(root, "scripts/pocket_speak.py")], input=json.dumps(job), text=True, check=True, stdout=subprocess.DEVNULL)
for j in jobs:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", name(j), "-b:a", "48k", os.path.join(out, os.path.basename(name(j)).replace("wav", "mp3"))], check=False)
from faster_whisper import WhisperModel
model = WhisperModel("medium.en", device="cpu", compute_type="int8", cpu_threads=4)
spelled = [-1] + [n for w, n in model.hf_tokenizer.get_vocab().items() if any(c in "0123456789%$£€°" for c in w)]
def heard(s, **more):
    segs, _ = model.transcribe(s, language="en", beam_size=5, condition_on_previous_text=False, **more)
    return " ".join(x.text.strip() for x in segs)
for j in jobs:
    s = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", name(j), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    print("BOTH |", json.dumps({"i": j[0], "form": ["written", "words"][j[1]], "take": j[2], "seconds": round(len(s) / 16000, 2), "letters": len(j[3]), "plain": heard(s), "spelled": heard(s, suppress_tokens=spelled)}, ensure_ascii=False), flush=True)
