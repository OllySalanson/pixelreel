set -e
npm ci > /dev/null 2>&1
command -v ffmpeg || (sudo apt-get install -y ffmpeg > /dev/null 2>&1)
sh scripts/setup-voices.sh 2>&1 | tail -1
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
THREADS=4 node scripts/voices.mjs answers/voice 2>&1 | tail -1
date +%T
.venv/bin/python visits/wall-two.py new
node -e "
import('./answers/voice/reel.js').then(async ({ default: reel }) => {
  const fs = await import('node:fs'), want = JSON.parse(fs.readFileSync('doubt.json')), scenes = reel.scenes.filter(({ say }) => want.includes(say));
  for (let n = 1; n <= 3; n++) { fs.mkdirSync('doubt/' + n, { recursive: true }); fs.writeFileSync('doubt/' + n + '/reel.js', 'export default ' + JSON.stringify({ ...reel, scenes }) + ';'); }
});"
for n in 1 2 3; do THREADS=4 node scripts/voices.mjs doubt/$n 2>&1 | tail -1; done
date +%T
tar -cf "$VISIT_OUT/two.tar" answers/voice/audio doubt
node --test test/spoken.test.js 2>&1 | grep -E "^# (pass|fail)|not ok|^ℹ (pass|fail)|✖" | head || true
.venv/bin/python visits/wall-two.py tries
date +%T
