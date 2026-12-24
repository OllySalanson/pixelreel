"""Listens to every recording of the site's own reels, and writes down when each word is said."""
import glob, json, os, subprocess, sys
import numpy as np
root, out = sys.argv[1], sys.argv[2]
from faster_whisper import WhisperModel
model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
rows = []
for manifest in sorted(glob.glob(os.path.join(root, "reels/*/audio/manifest.json"))):
    reel = manifest.split(os.sep)[-3]
    if reel.startswith("voice-"):
        continue
    for clip in json.load(open(manifest, encoding="utf8"))["clips"]:
        path = os.path.join(os.path.dirname(manifest), clip["file"])
        s = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af", "volume=14dB", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
        segs, _ = model.transcribe(s, language="en", beam_size=5, word_timestamps=True, condition_on_previous_text=False)
        rows.append({"reel": reel, "text": clip["text"], "seconds": round(len(s) / 16000, 2), "words": [[x.word.strip(), round(float(x.start), 2)] for g in segs for x in g.words]})
    print(reel, len(rows), flush=True)
json.dump(rows, open(os.path.join(out, "words.json"), "w"), ensure_ascii=False)
