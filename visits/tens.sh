set -e
npm ci > /dev/null 2>&1
command -v ffmpeg || (sudo apt-get install -y ffmpeg > /dev/null 2>&1)
sh scripts/setup-voices.sh 2>&1 | tail -1
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
for r in answers/voice reels/butterfly-tornado; do THREADS=4 node scripts/voices.mjs $r 2>&1 | tail -1; done
git status --short | head -20
git status --short --porcelain -uall | grep -v "^ D\|visits/\|years\|tens" | awk '{print $2}' | tar -cf "$VISIT_OUT/read-again.tar" -T -
.venv/bin/python visits/tens-again.py
node visits/tens.mjs
for n in 1 2; do THREADS=4 node scripts/voices.mjs tens/$n 2>&1 | tail -1; done
.venv/bin/python visits/tens.py
