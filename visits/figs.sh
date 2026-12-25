set -e
npm ci > /dev/null 2>&1
command -v ffmpeg || (sudo apt-get install -y ffmpeg > /dev/null 2>&1)
sh scripts/setup-voices.sh 2>&1 | tail -1
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
node -e "
import('./answers/voice/reel.js').then(async ({ default: reel }) => {
  const fs = await import('node:fs'), scenes = JSON.parse(fs.readFileSync('visits/figs-lines.json')).flat().map((say, i) => ({ ...reel.scenes[0], title: String(i), say }));
  fs.mkdirSync('figs', { recursive: true }); fs.writeFileSync('figs/reel.js', 'export default ' + JSON.stringify({ ...reel, scenes }) + ';');
});"
THREADS=4 node scripts/voices.mjs figs 2>&1 | tail -1
tar -cf "$VISIT_OUT/figs.tar" figs
.venv/bin/python visits/figs.py
