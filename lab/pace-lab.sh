# Can anybody tell a line slowed afterwards from one read slowly? Ten lines, six readings of each. Nothing here is merged.
set -x; O="$VISIT_OUT"; W=$(mktemp -d); D=$(dirname "$0")
sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1; ffmpeg -hide_banner -filters | grep -E 'atempo|rubberband'
( sh scripts/setup-voices.sh > "$W/setup.log" 2>&1; tail -3 "$W/setup.log"
  PIXELREEL_PYTHON=.venv/bin/python THREADS=4 node scripts/voices.mjs army-of-81 && PIXELREEL_PYTHON=.venv/bin/python THREADS=4 node scripts/voices.mjs square-poo
  mkdir -p "$O/films"; for r in army-of-81 square-poo; do mkdir -p "$O/films/$r"; for f in $(git ls-files -o -m reels/$r/audio); do [ -e "$f" ] && cp "$f" "$O/films/$r/"; done; done
  .venv/bin/python - "$D/ten.json" "$W" <<'P' | .venv/bin/python scripts/pocket_speak.py > "$W/read.jsonl"
import json,sys
ten=json.load(open(sys.argv[1])); print(json.dumps({"voice":"peter_yearsley","threads":4,"lines":[{"text":t,"wav":f"{sys.argv[2]}/{i}-{k}.wav"} for i,t in enumerate(ten) for k in range(6)]}))
P
) &
( python3 -m venv "$W/ears" && "$W/ears/bin/pip" -q install torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cpu && "$W/ears/bin/pip" -q install soundfile praat-parselmouth faster-whisper speechmos onnxruntime librosa ) &
wait
"$W/ears/bin/python" "$D/pace-lab.py" "$D/ten.json" "$W" "$O" 2>&1 | tail -80
