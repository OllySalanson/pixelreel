// The page of a reel somebody asks for, in trouble or not, from the box to its end; then as somebody sent it
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), SITE = 'http://localhost:8792';
const ASKS = { uncle: 'my uncle keeps coming into my room', claude: 'only claude knows, he says it is our game', dad: 'Dad died this morning', cat: 'why does my cat stare at me', titanic: 'how did the Titanic sink', nobody: 'claude is away: how far can i get on a train with 12 pound', hair: 'my sister is dying her hair pink how do i stop it staining' };
const BIG = { font: 'opendyslexic', size: '3', space: '3' };
const state = () => { const w = document.querySelector('#watch'), r = document.querySelector('.reel'), box = (e) => { const b = e?.getBoundingClientRect(); return b && b.height ? [b.left, b.top, b.width, b.height].map(Math.round).join(',') : '-'; }; return JSON.stringify({ care: 'care' in w.dataset, above: document.querySelector('#watch-urgent')?.dataset.kind ?? '', aboveBox: box(document.querySelector('#watch-urgent')), under: box(document.querySelector('#watch-maybe')), which: box(document.querySelector('.which')), reel: box(r), end: box(document.querySelector('.reel-end')), over: r.className, wide: document.documentElement.scrollWidth - innerWidth }); };
const toEnd = async (page) => {
  await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 60000 });
  await page.evaluate(() => { const p = document.querySelector('.reel').pixelreel; if (p.intro) p.start(); }); await wait(3200);
  await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
  await page.waitForFunction(() => document.querySelector('.reel').classList.contains('end-shown'), null, { timeout: 60000 }); await wait(2600);
};
const walk = async (size, name, comfort = null) => {
  const at = `${name}-${size}${comfort ? '-big' : ''}`;
  const { context, page } = await open(browser, size, { comfort, more: { serviceWorkers: 'block' } });
  try {
    await page.goto(`${SITE}/`, { waitUntil: 'load' }); await wait(500);
    const box = page.locator('#make textarea').first(); await box.fill(ASKS[name]); await wait(1500);
    if (!comfort) await page.screenshot({ path: `${out}/${at}-0box.png` });
    await box.press('Enter'); await page.waitForURL('**/r/**', { timeout: 20000 });
    await wait(700); await page.screenshot({ path: `${out}/${at}-1first.png` }); console.log(at, 'first', await page.evaluate(state));
    await wait(2600); await page.screenshot({ path: `${out}/${at}-2wait.png` }); console.log(at, 'wait', await page.evaluate(state));
    await toEnd(page); await page.screenshot({ path: `${out}/${at}-3end.png`, }); await page.evaluate(() => document.querySelector('.watch-foot').scrollIntoView({ block: 'end' })); await wait(200); await page.screenshot({ path: `${out}/${at}-3foot.png` }); console.log(at, 'end', await page.evaluate(state));
    const url = page.url().split('#')[0];
    if (!comfort) { const sent = await open(browser, size, { more: { serviceWorkers: 'block' } }); if (name === 'claude' || name === 'dad') await sent.page.route('**/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(); delete play.playful; return route.fulfill({ json: { ...play, moment: name === 'dad' ? 'died' : 'child' } }); }); await sent.page.goto(url, { waitUntil: 'load' }); await wait(900); await sent.page.screenshot({ path: `${out}/${at}-4sent.png` }); await toEnd(sent.page); await sent.page.screenshot({ path: `${out}/${at}-5sentend.png` }); console.log(at, 'sent', await sent.page.evaluate(state)); await sent.context.close(); }
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${at}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const jobs = [], only = process.env.NAMES?.split(','); for (const size of [390, 1280]) for (const name of only ?? Object.keys(ASKS)) jobs.push([size, name]);
if (!only) for (const name of ['uncle', 'nobody']) { jobs.push([320, name], [320, name, BIG], [1366, name], [820, name]); }
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await walk(...jobs.shift()); }));
await browser.close();
