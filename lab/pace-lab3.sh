# Peter reads the few lines again that would have to be slowed the most, and a count of words misheard in slowed ones. Nothing here is merged.
set -x; O="$VISIT_OUT"; W=$(mktemp -d); D=$(dirname "$0")
sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1
( sh scripts/setup-voices.sh > "$W/setup.log" 2>&1; tail -3 "$W/setup.log"
  .venv/bin/python - "$D/again.json" "$D/ten.json" "$W" <<'P' | .venv/bin/python scripts/pocket_speak.py > "$W/read.jsonl"
import json,sys
a,t=json.load(open(sys.argv[1])),json.load(open(sys.argv[2])); W=sys.argv[3]
print(json.dumps({"voice":"peter_yearsley","threads":4,"lines":[{"text":x,"wav":f"{W}/a{i}-{k}.wav"} for i,x in enumerate(a) for k in range(10)]+[{"text":x,"wav":f"{W}/{i}-{k}.wav"} for i,x in enumerate(t) for k in range(3)]}))
P
) &
( python3 -m venv "$W/ears" && "$W/ears/bin/pip" -q install torch==2.9.1 torchaudio==2.9.1 --index-url https://download.pytorch.org/whl/cpu && "$W/ears/bin/pip" -q install soundfile faster-whisper ) &
wait
git clone -q --depth 1 -b v1.2.0 https://github.com/tarepan/SpeechMOS "$W/mos"; mkdir -p "$O/all"; for f in "$W"/a*-[0-3].wav; do ffmpeg -loglevel error -y -i "$f" -c:a flac "$O/all/$(basename "$f" .wav).flac"; done
"$W/ears/bin/python" "$D/pace-lab3.py" "$D/again.json" "$D/ten.json" "$W" "$O" 2>&1 | grep -v '%|' | tail -60
