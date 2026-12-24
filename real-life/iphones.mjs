// A person sent a reel, on an old iPhone: Safari's engine as it was in iOS 15.4, 16.4 and 17.4, each in Playwright's own box of its time, side by side.
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { AS_LIVE, madeReel, stand } from './kit.mjs';
import { photos } from './letter-kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const [made, pics] = await Promise.all([madeReel(here.url, 'Why is the sky blue'), photos()]);
await Promise.all([['1.22.2', 'focal'], ['1.33.0', 'jammy'], ['1.40.1', 'jammy']].map(([v, from]) => new Promise((done) => {
  const work = `/tmp/iphone-${v}`, to = `${out}/${v}`; mkdirSync(work, { recursive: true }); mkdirSync(to, { recursive: true });
  copyFileSync('real-life/iphone-box.mjs', `${work}/visit.mjs`); writeFileSync(`${work}/front.jpg`, pics.front); writeFileSync(`${work}/back.jpg`, pics.back);
  const image = `mcr.microsoft.com/playwright:v${v}-${from}`;
  const p = spawn('bash', ['-c', `chmod -R 777 ${work} ${to}; docker pull --quiet ${image} > /dev/null && timeout 280 docker run --rm --ipc=host --network host -v ${work}:/work -v ${to}:/out -w /work ${image} sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${v} > /dev/null 2>&1; node visit.mjs ${here.url} ${made.url} ${v}"`], { stdio: 'inherit' });
  p.on('exit', (code) => { console.log(`[iphone-box ${v}] ended ${code}`); done(); });
})));
await here.stop(); process.exit(0);
