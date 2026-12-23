// Runs scripts/site-press.js and scripts/site-fit.js in the pages a change touches, at a phone's width and a laptop's.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const said = await (await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['How do bees make honey?'] }) })).json();
for (let i = 0; i < 40 && (await (await fetch(`${site}${said.watch}/play.json`)).json()).state !== 'ready'; i++) await new Promise((done) => setTimeout(done, 500));
const browser = await chromium.launch();
const jobs = ['press', 'fit'].flatMap((which) => [[390, 844], [1366, 650]].flatMap(([width, height]) => ['/', said.watch].map((path) => ({ which, width, height, path }))));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = jobs.shift());) {
    const { which, width, height, path } = job, context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', bypassCSP: true });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    await page.goto(site + path);
    await page.waitForTimeout(800);
    const answer = await page.evaluate(readFileSync(new URL(`site-${which}.js`, import.meta.url), 'utf8')).catch((err) => `STOPPED ${err.message.slice(0, 300)}`);
    note(`${which} ${width}x${height} ${path === '/' ? 'home' : 'a sent reel'}: ${String(answer).replaceAll('\n', ' | ').slice(0, 900)}`);
    await context.close();
  }
}));
await browser.close();
