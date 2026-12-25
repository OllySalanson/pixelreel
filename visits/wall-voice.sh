set -e
npm ci > /dev/null 2>&1
command -v ffmpeg || (sudo apt-get install -y ffmpeg > /dev/null 2>&1)
python3 --version
sh scripts/setup-voices.sh 2>&1 | tail -3
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
date +%T
THREADS=4 node scripts/voices.mjs answers/voice 2>&1 | tail -3
date +%T
du -sh answers/voice/audio
.venv/bin/python visits/wall-heard.py answers/voice/audio "$VISIT_OUT/heard.json"
tar -cf "$VISIT_OUT/voice.tar" -C answers/voice audio
