// The site on an iPhone 7's Safari (iOS 15.4), main's and the branch's: the pictures side by side.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { beside, standOf } from './pair.mjs';
const out = process.argv[3], BOX = '1.22.2', work = '/tmp/old-box';
mkdirSync(work, { recursive: true });
copyFileSync('visits/old-inside.mjs', `${work}/visit.mjs`);
execFileSync('chmod', ['-R', '777', work, out]);
for (const [side, ref, port] of [['before', 'main', 8801], ['after', 'mend/older-iphones', 8802]]) {
  const stand = await standOf(ref, port, { PIXELREEL_FLOW_PACE: '0.2' });
  // a reel to send, made in a browser of today
  const browser = await chromium.launch(), page = await (await browser.newContext({ locale: 'en-GB' })).newPage();
  await page.goto(stand.url);
  await page.fill('#mynotes-box', 'How does a volcano work?');
  await page.click('#mynotes-make');
  await page.waitForURL(/\/r\//, { timeout: 60_000 });
  await page.waitForTimeout(20_000);
  const reel = new URL(page.url()).pathname;
  await browser.close();
  try {
    console.log(execFileSync('docker', ['run', '--rm', '--ipc=host', '--network', 'host', '-v', `${work}:/work`, '-v', `${out}:/out`, '-w', '/work', `mcr.microsoft.com/playwright:v${BOX}-focal`,
      'sh', '-c', `[ -d node_modules/playwright ] || { npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${BOX} > /dev/null 2>&1; }; node visit.mjs ${stand.url} ${reel} ${side}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch (err) { console.log(`${side} stopped: ${err.stdout ?? err.message}`); process.exitCode = 1; }
  writeFileSync(`${out}/${side}-stand.txt`, stand.said());
  stand.stop();
}
for (const name of ['sent', 'home', 'frame', 'example']) await beside(['before', 'after'].map((side) => `${out}/${side}-${name}.png`), `${out}/pair-${name}.png`).catch((err) => console.log(`${name}: no pair, ${err.message}`));
