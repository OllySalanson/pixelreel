// The live site's front page opened twice, in five ages of Safari's engine, each in a box of its own.
import { spawn } from 'node:child_process'; import { copyFileSync, mkdirSync } from 'node:fs';
const out = process.argv[3], site = 'https://pixelreel.pro/';
await Promise.all('1.33.0-jammy 1.40.1-jammy 1.48.2-jammy 1.50.1-jammy'.split(' ').map((box) => new Promise((done) => { const work = `/tmp/twice-${box}`, image = `mcr.microsoft.com/playwright:v${box}`; mkdirSync(work, { recursive: true }); mkdirSync(out, { recursive: true }); copyFileSync('real-life/twice-box.mjs', `${work}/visit.mjs`);
  spawn('bash', ['-c', `chmod -R 777 ${work} ${out}; docker pull --quiet ${image} > /dev/null && timeout 100 docker run --rm --ipc=host --network host -v ${work}:/work -v ${out}:/out -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box.split('-')[0]} > /dev/null 2>&1; node visit.mjs ${site} ${box}"; echo "[twice ${box}] ended $?"`], { stdio: 'inherit' }).on('exit', done); })));
process.exit(0);
