// How far everything under the picture moves as a made reel's page gets its script: as it is, and with the hidden guess of its room mended two ways.
import { launch, open, SIZES, wait } from './lib8.mjs';
const out = process.argv[2], browser = await launch(), at = 'http://localhost:8793';
SIZES[375] = { ...SIZES[390], viewport: { width: 375, height: 667 } }; SIZES[360] = { ...SIZES[390], viewport: { width: 360, height: 640 } }; SIZES[414] = { ...SIZES[390], viewport: { width: 414, height: 896 } };
const asks = ['Why is the sky blue?', 'How do I read my gas meter?', 'how does noise cancelling work', 'why does popcorn pop', 'what is the offside rule', 'how do bees make honey'], made = [];
for (const ask of asks) {
  const { context, page } = await open(browser, 1280);
  try {
    await page.goto(`${at}/`, { waitUntil: 'load' }); await wait(1500);
    await page.locator('#make textarea').first().fill(ask); await wait(1500); const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await key.click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    const path = new URL(page.url()).pathname;
    let play = null;
    for (let i = 0; i < 90 && play?.state !== 'ready'; i++) { await wait(1000); play = await (await fetch(`${at}${path}/play.json`)).json(); }
    if (play.state === 'ready' && !made.some((one) => one.title === play.title)) made.push({ path, title: play.title, names: play.reel.scenes.map((s) => s.title), says: play.reel.scenes.map((s) => s.caption) });
    console.log('MADE', ask, '->', play.state, play.title);
  } catch (err) { console.log('MADE', ask, 'STOPPED', err.message.split('\n')[0]); await page.screenshot({ path: `${out}/stopped-${ask.slice(4, 9).trim()}.png` }).catch(() => {}); }
  await context.close();
}
const ROOM = 'Under each picture go a few words, and Peter says more about them.';
const longest = (all) => all.reduce((most, one) => ((one ?? '').length > most.length ? one : most), '');
const BIG = { font: 'opendyslexic', size: '3', space: '3' };
const where = () => { const top = (at) => { const e = document.querySelector(at); return e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null; }, tall = (at) => { const e = document.querySelector(at); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : null; }; const reel = document.querySelector('#watch .reel').getBoundingClientRect(); return { foot: Math.round((reel.bottom) * 10) / 10, keys: top('#watch .reel-keys'), cap: tall('#watch .reel-cap'), name: tall('#watch .reel-title'), words: tall('#watch .reel-words'), room: tall('#watch .cap-room'), says: tall('#watch .cap-words'), under: document.querySelector('#watch .reel-cap').className }; };
const see = async (size, n, how, big) => {
  const { context, page } = await open(browser, size, { ...(big ? { comfort: BIG } : {}), more: { serviceWorkers: 'block' } }), reel = made[n];
  try {
    await context.route(/\/js\/.*\.js|\/src\/.*\.js/, async (route) => { if (/boot\.js/.test(route.request().url())) return route.continue(); await wait(2500); return route.continue().catch(() => {}); });
    if (how === 'before') await context.route(/\/site\/css\/site\.css/, async (route) => { const res = await route.fetch(); return route.fulfill({ response: res, body: `${await res.text()}\n@media (max-width: 47.99rem) { .cap-words { font-size: 1.1875rem; } }\n@container reel (18.5rem <= width < 26rem) { html:not([data-made], [data-asked], [data-low]) .watch .reel.big-shown:not(.is-full, .play-low) .reel-keys:not(.as-four, .paired) .reel-sound { padding-block: 0.15rem; } }` }); });
    if (how === 'before') await context.route((url) => url.pathname === reel.path, async (route) => { const res = await route.fetch(); return route.fulfill({ response: res, body: (await res.text()).replace(/(<p data-held>|<span class="cap-words">)[^<]*/g, `$1${ROOM}`) }); });
    await page.goto(`${at}${reel.path}`, { waitUntil: 'commit' });
    await page.waitForSelector('#watch .reel-keys', { state: 'attached' }); await page.evaluate(() => document.fonts.ready); await wait(900);
    const shoot = (when) => (size === 390 && !big ? page.screenshot({ path: `${out}/${size}-${n}-${how}-${when}.png` }) : null); await shoot('first'); const before = await page.evaluate(where), early = await page.evaluate(() => Boolean(document.querySelector('#watch .reel').pixelreel));
    await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player, null, { timeout: 40000 }); await wait(900);
    const after = await page.evaluate(where);
    const moved = Math.round((after.foot - before.foot) * 10) / 10;
    console.log(`${big ? 'big ' : ''}${size} ${how} "${reel.title.slice(0, 24)}" moved ${moved}${early ? ' TOO LATE' : ''}${moved ? ` ${JSON.stringify(before)} ${JSON.stringify(after)}` : ''}`);
    await shoot('then');
  } catch (err) { console.log(size, n, how, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [];
for (const how of ['before', 'now']) for (let n = 0; n < made.length; n++) { for (const size of [320, 360, 375, 390, 414, 820, 1280]) jobs.push(() => see(size, n, how, false)); for (const size of [390, 1280]) jobs.push(() => see(size, n, how, true)); }
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
