set -e
npm ci > /dev/null 2>&1
command -v ffmpeg || (sudo apt-get install -y ffmpeg > /dev/null 2>&1)
sh scripts/setup-voices.sh 2>&1 | tail -1
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
node visits/years.mjs
for n in 1 2; do THREADS=4 node scripts/voices.mjs years/$n 2>&1 | tail -1; done
tar -cf "$VISIT_OUT/years.tar" years
.venv/bin/python visits/years.py
