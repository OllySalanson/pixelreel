set -e
npm ci > /dev/null 2>&1
command -v ffmpeg || (sudo apt-get install -y ffmpeg > /dev/null 2>&1)
sh scripts/setup-voices.sh 2>&1 | tail -1
.venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2"
node -e "
import('./answers/voice/reel.js').then(async ({ default: reel }) => {
  const fs = await import('node:fs');
  const want = ['At about 180', 'Most people do it now', 'The cold makes small blood', 'A phone made for this', 'An insurer charges', 'Farm animals', 'bank keeps some handy', 'Relight it', 'driver who braked', 'Packed inside is starch', 'A torn QR', 'most coasts get two', 'Egyptian tombs'];
  const scenes = reel.scenes.filter(({ say }) => want.some((w) => say.includes(w)));
  console.log(scenes.length, 'lines');
  for (let n = 1; n <= 4; n++) { fs.mkdirSync('doubt/' + n, { recursive: true }); fs.writeFileSync('doubt/' + n + '/reel.js', 'export default ' + JSON.stringify({ ...reel, scenes }) + ';'); }
});"
for n in 1 2 3 4; do THREADS=4 node scripts/voices.mjs doubt/$n 2>&1 | tail -1; done
.venv/bin/python visits/wall-doubt.py doubt
tar -cf "$VISIT_OUT/doubt.tar" doubt
