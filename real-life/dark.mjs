// Two things people put on every page they read: Dark Reader (the real extension), and their browser's reader view (Firefox's own engine).
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { AS_LIVE, chromium, madeReel, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], home = '/tmp/dark'; mkdirSync(home, { recursive: true });
const sh = (cmd) => { const r = spawnSync('bash', ['-c', cmd], { encoding: 'utf8' }); if (r.status) console.log(`[dark] ${cmd}: ${r.stderr.slice(-300)}`); };
sh(`cd ${home} && curl -sL -o d.zip https://github.com/darkreader/darkreader/releases/latest/download/darkreader-chrome-mv3.zip && mkdir -p ext && unzip -qo d.zip -d ext && npm install --prefix ${home} --no-audit --no-fund @mozilla/readability jsdom`);
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const look = async (name, dark) => {
  const folder = join(out, name); mkdirSync(folder, { recursive: true });
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport: { width: 1280, height: 720 }, args: dark ? [`--disable-extensions-except=${home}/ext`, `--load-extension=${home}/ext`] : [] });
  await sleep(2500);
  const page = await context.newPage(); let n = 0;
  const shot = async (what, full = false) => { await page.screenshot({ path: join(folder, `${String(++n).padStart(2, '0')}-${what}.jpg`), type: 'jpeg', quality: 72, fullPage: full }); console.log(`[${name}] ${what}: dark reader ${await page.evaluate(() => document.documentElement.getAttribute('data-darkreader-mode') ?? 'not on')}; body ${await page.evaluate(() => getComputedStyle(document.body).backgroundColor + ' ' + getComputedStyle(document.body).color)}`); };
  const go = async (path) => { await page.goto(path.startsWith('http') ? path : `${here.url}${path}`); await sleep(1500); };
  await go('/'); await shot('front', true);
  await go(made.url); await shot('reel');
  await page.locator('#watch .reel-big').click(); await sleep(3000); await shot('reel-playing');
  await go('/plans'); await shot('plans', true);
  await go('/how'); await shot('how', true);
  await go('/bank'); await shot('bank');
  await go('/'); await page.locator('.top-account:visible').first().click(); await sleep(1200); await shot('sign-in');
  await signIn({ page, url: here.url }, `${name}@example.org`); await sleep(1000);
  await go('/you'); await shot('account', true); await go('/yours'); await shot('yours');
  await context.close();
};
await Promise.all([look('dark-reader', true), look('without', false)]);
const need = createRequire(join(home, 'x.js')), { Readability, isProbablyReaderable } = need('@mozilla/readability'), { JSDOM } = need('jsdom');
const browser = await chromium.launch(), page = await browser.newPage(), rows = [];
for (const [name, path] of [['a reel somebody sent', made.url], ['the front page', '/'], ['how it works', '/how'], ['prices', '/plans'], ['privacy', '/privacy'], ['terms', '/terms'], ['delete', '/delete'], ['add to Claude', '/claude'], ['press', '/press']]) {
  await page.goto(path.startsWith('http') ? path : `${here.url}${path}`); await sleep(1200);
  const doc = new JSDOM(await page.content(), { url: page.url() }).window.document, offers = isProbablyReaderable(doc), got = new Readability(doc).parse(), words = (got?.textContent ?? '').replace(/\s+/g, ' ').trim();
  rows.push({ name, offers, title: got?.title, length: words.length, words }); console.log(`[reader-view] ${name}: ${offers ? 'offered' : 'not offered'}; "${got?.title}"; ${words.length} letters; ${words.slice(0, 420)}`);
}
writeFileSync(join(out, 'reader.json'), JSON.stringify(rows, null, 1)); await browser.close(); await here.stop(); process.exit(0);
