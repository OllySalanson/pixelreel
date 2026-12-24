// Inside an older Playwright box: the same address opened again. Ours whole, ours with one thing taken away (each on a port of its own), and other people's sites, as the control.
/* global document, location */
import { createRequire } from 'node:module';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const tag = process.argv[2], within = (p, ms) => Promise.race([p.then((v) => v ?? true, () => false), new Promise((r) => setTimeout(() => r(null), ms))]), nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function once(name, url, how) {
  const browser = await webkit.launch(), context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', viewport: { width: 375, height: 553 } }), page = await context.newPage(); let crash = '', said = ''; const open = new Set();
  page.on('crash', () => { crash = ' | THE PAGE CRASHED'; }); await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } });
  try {
    await page.goto(url, { timeout: 15000 }); await nap(1500); page.on('request', (r) => open.add(r.url())); for (const e of ['requestfinished', 'requestfailed']) page.on(e, (r) => open.delete(r.url()));
    const b = Date.now(); let went = 'opened';
    const go = { goto: () => page.goto(url, { timeout: 7000 }), reload: () => page.reload({ timeout: 7000 }), itself: async () => { await within(page.evaluate(() => { window.__old = 1; setTimeout(() => location.reload(), 50); }), 2000); for (const till = Date.now() + 7000; ; await nap(250)) { if (await within(page.evaluate(() => !window.__old && document.readyState === 'complete'), 1500)) return; if (Date.now() > till) throw new Error('never came'); } }, logo: async () => { await within(page.evaluate(() => { window.__old = 1; }), 2000); await page.locator('header a[href="/"], a.brand, a[href="/"]').first().tap({ timeout: 4000 }); for (const till = Date.now() + 7000; ; await nap(250)) { if (await within(page.evaluate(() => !window.__old && document.readyState === 'complete'), 1500)) return; if (Date.now() > till) throw new Error('never came'); } } };
    await go[how]().catch((e) => { went = `HUNG (${e.message.split('\n')[0].slice(0, 50)})`; }); const took = Date.now() - b;
    const now = went === 'opened' ? '' : ` | after it: ${await within(page.evaluate(() => `${document.readyState}, old page still there: ${Boolean(window.__old)}, title "${document.title.slice(0, 30)}"`), 3000) ?? 'no answer from the page'} | not come: ${[...open].slice(0, 4).map((u) => u.replace(/^https?:\/\/[^/]+/, '').slice(0, 50)).join(', ') || 'nothing'}`;
    said = `${went} ${took} ms${now}`;
  } catch (e) { said = `the first did not open: ${e.message.split('\n')[0].slice(0, 80)}`; }
  console.log(`[reload ${tag} ${browser.version()}] ${name}, ${how}: ${said}${crash}`); await within(browser.close(), 4000);
}
const ours = (port) => `http://localhost:${port}/`, all = [['ours', ours(8800), 'goto'], ['ours', ours(8800), 'reload'], ['ours', ours(8800), 'itself'], ['ours', ours(8800), 'logo'], ['example.com', 'https://example.com/', 'goto'], ['gov.uk', 'https://www.gov.uk/', 'goto'], ['wikipedia', 'https://en.wikipedia.org/wiki/Cartoon', 'goto'], ['gov.uk', 'https://www.gov.uk/', 'reload'],
  ['ours passed through', ours(8901), 'goto'], ['ours never 304', ours(8902), 'goto'], ['ours with no modulepreload', ours(8903), 'goto'], ['ours with no security policy', ours(8904), 'goto'], ['ours with no scripts', ours(8905), 'goto'], ['ours with no styles', ours(8906), 'goto'], ['ours with no pictures or fonts', ours(8907), 'goto']];
const NAMES = ['no boot', 'no main', 'no bottle', 'no letter', 'boot alone', 'main alone', 'boot without fitting the bar', 'no preloads', 'boot without --bar', 'main without the app', 'no print rules'];
if (process.argv[3] === 'parts') { all.length = 0; for (const i of [1, 2]) NAMES.forEach((n, k) => all.push([`${n} (${i})`, ours(8911 + k), 'goto'])); all.push(['whole', ours(8800), 'goto']); }
await Promise.all([0, 1, 2].map(async (lane) => { for (let k = lane; k < all.length; k += 3) await once(...all[k]); }));
