import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
import { readFileSync } from 'node:fs';
const asks = ['how does my phone know which way is up', 'why does swiss cheese have holes', 'why does honey last so long'];
const ready = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8')), REAL = [[0, 'Your phone feels which way gravity pulls.'], [2, 'Tiny germs blow gas bubbles in the cheese.'], [11, 'It is too dry for germs to live in.']];
const real = (page, n, old = false) => page.route('**/r/*/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(), [at, taught] = REAL[n], reel = ready[at]; return route.fulfill({ json: play.state === 'ready' ? { ...play, title: reel.title, reel, clips: [], taught: old ? undefined : taught, from: { what: 'question' }, checked: undefined } : play }); });
const BIG = { font: 'opendyslexic', size: '3', space: '3' };
const made = [];
for (let n = 0; n < asks.length; n++) {
  const { context, page } = await open(browser, 1280);
  await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(400);
  await page.locator('#make textarea').first().fill(asks[n]); await page.getByRole('button', { name: /^Make it/ }).first().click();
  await page.waitForURL(/\/r\//, { timeout: 30000 }); made.push(new URL(page.url()).pathname);
  await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player && !document.querySelector('#watch .reel').classList.contains('is-waiting'), null, { timeout: 60000 }); await context.close();
}
const see = async (size, kind, n, name, how = '') => {
  const called = `${kind}-${size}-q${n}${how && `-${how}`}`;
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', ...(how === 'still' ? { reducedMotion: 'reduce' } : {}) } });
  try {
    await real(page, n);
    await page.goto(`http://localhost:8792${made[n]}${kind === 'today' ? '' : `#for=${encodeURIComponent(name)}${kind === 'present' ? '&as=present' : ''}`}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player, null, { timeout: 40000 }); await wait(900);
    if (how === 'full') { await page.locator('#watch .reel-full').click(); await wait(900); }
    await page.screenshot({ path: `${out}/${called}.png` });
    const at = await page.evaluate(() => ({ address: location.href, lit: document.querySelector('#watch .reel').className, over: document.documentElement.scrollWidth - innerWidth }));
    await page.locator('#watch .reel-big').click();
    for (const ms of [250, 600, 950, 1300, 2600]) { await page.waitForTimeout(ms === 250 ? 250 : ms === 2600 ? 1300 : 350); if (size !== 1920) await page.locator('#watch .reel-screen').screenshot({ path: `${out}/${called}-t${ms}.png` }); }
    console.log(called, JSON.stringify(at), await page.evaluate(() => { const r = document.querySelector('#watch .reel').pixelreel; return `playing ${r.player.playing}, scene ${r.player.index}, ${document.querySelector('#watch .reel').classList.contains('has-before') ? 'STILL SHUT' : 'open'}`; }));
  } catch (err) { console.log(called, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [];
for (const kind of ['today', 'present', 'show']) for (const size of [390, 1280]) for (const n of [0, 1, 2]) jobs.push(() => see(size, kind, n, ['Sue', 'Grandad Trevor', 'Priya'][n]));
for (const size of [320, 820, 1366, 1920]) jobs.push(() => see(size, 'show', 1, 'Grandad Trevor'));
for (const [size, how] of [[390, 'big'], [320, 'big'], [1280, 'big'], [1280, 'full'], [390, 'still']]) jobs.push(() => see(size, 'show', 0, how === 'big' ? 'Mum and Dad & the boys' : 'Sue', how));
// whoever made it: Send it at the end on a laptop, and Put a name on it under the reel on a phone
const maker = async (size, n, name, how = '') => {
  const called = `maker-${size}-q${n}${how && `-${how}`}`;
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', permissions: size > 1000 ? ['clipboard-read', 'clipboard-write'] : [] }, ...(size < 1000 ? { init: { fn: () => { globalThis.sent = []; navigator.share = async (what) => { globalThis.sent.push({ ...what, files: what.files?.length }); }; navigator.canShare = () => true; } } } : {}) });
  try {
    await real(page, n);
    await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(400);
    await page.locator('#make textarea').first().fill(asks[n]); await page.getByRole('button', { name: /^Make it/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player && !document.querySelector('#watch .reel').classList.contains('is-waiting'), null, { timeout: 60000 }); await wait(1500);
    if (size > 1000) { await page.locator('.watch-foot [data-send-it]').click(); await wait(700); await page.screenshot({ path: `${out}/${called}-panel.png` }); await page.locator('#send-name').click(); } else { await page.screenshot({ path: `${out}/${called}-foot.png` }); await page.locator('.watch-foot [data-lights]').click(); await wait(700); await page.screenshot({ path: `${out}/${called}-panel.png` }); }
    await page.locator('#send-name').fill(name); await wait(400); await page.screenshot({ path: `${out}/${called}-named.png` });
    const box = await page.evaluate(() => { const d = document.getElementById('send'), over = [...d.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && el.offsetWidth).length; return { over, title: document.getElementById('send-title').textContent, whatsapp: decodeURIComponent(d.querySelector('[data-send-by=whatsapp]').href.replace(/\+/g, ' ')) }; });
    await page.locator('#send-lights button').click(); await wait(500); await page.screenshot({ path: `${out}/${called}-done.png` });
    console.log(called, JSON.stringify(box), size > 1000 ? `copied: ${await page.evaluate(() => navigator.clipboard.readText())}` : `sent: ${JSON.stringify(await page.evaluate(() => globalThis.sent))}`);
  } catch (err) { console.log(called, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
for (const [size, how] of [[390, ''], [1280, ''], [320, ''], [1366, ''], [390, 'big'], [820, '']]) jobs.push(() => maker(size, 0, 'Sue', how));
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
