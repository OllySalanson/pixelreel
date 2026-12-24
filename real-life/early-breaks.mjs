// Safari 17.5 to 18.5 shares lines out evenly, and breaks them far too soon. What upsets it, and what cures it? Four ages of the engine.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[3];
import { AS_LIVE, stand } from './kit.mjs';
const photos = async () => ({ front: '', back: '' });
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), pics = await photos();
await Promise.all('1.44.1-jammy 1.48.2-jammy 1.50.1-jammy 1.52.0-jammy'.split(' ').map((v) => new Promise((done) => {
  const work = `/tmp/crash-${v}`; mkdirSync(work, { recursive: true }); copyFileSync('real-life/early-box.mjs', `${work}/visit.mjs`); writeFileSync(`${work}/front.jpg`, pics.front); writeFileSync(`${work}/back.jpg`, pics.back);
  const image = `mcr.microsoft.com/playwright:v${v}`, p = spawn('bash', ['-c', `mkdir -p ${out}; chmod -R 777 ${work} ${out}; docker pull --quiet ${image} > /dev/null && timeout 230 docker run --rm --ipc=host --network host -v ${work}:/work -v ${out}:/out -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${v.split('-')[0]} > /dev/null 2>&1; node visit.mjs ${here.url} ${v}"; echo "[crash ${v}] ended $?"; dmesg 2>/dev/null | grep -i "killed process" | tail -2`], { stdio: 'inherit' });
  p.on('exit', done);
})));
await here.stop(); process.exit(0);
