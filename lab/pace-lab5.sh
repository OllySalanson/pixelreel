# Every recording kept in the repository before and after it was slowed: how it is marked, how deep it is, and what is misheard. Nothing here is merged.
set -x; O="$VISIT_OUT"; W=$(mktemp -d); D=$(dirname "$0"); BASE=$(cat "$D/base.txt")
sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1; git fetch -q --depth 1 origin "$BASE"
python3 -m venv "$W/ears" && "$W/ears/bin/pip" -q install torch==2.9.1 torchaudio==2.9.1 --index-url https://download.pytorch.org/whl/cpu && "$W/ears/bin/pip" -q install soundfile faster-whisper praat-parselmouth
git clone -q --depth 1 -b v1.2.0 https://github.com/tarepan/SpeechMOS "$W/mos"
"$W/ears/bin/python" "$D/pace-lab5.py" "$BASE" "$W" "$O" 2>&1 | grep -v '%|' | tail -40
