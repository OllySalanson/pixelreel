// What a reel is called on Your reels while it is made, and once it is ready, as the browser hands it to a screen reader.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
const page = await context.newPage(); page.setDefaultTimeout(20000); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const called = async (when) => { console.log(when, JSON.stringify(await page.getByRole('link').filter({ has: page.locator('.poster-title') }).evaluateAll((all) => all.map((one) => [one.getAttribute('aria-label'), one.querySelector('.poster-title').textContent])))); await page.screenshot({ path: `${out}/${when}.png` }); };
await page.goto(site + '/'); await page.fill('#mynotes-box', 'how does a tent zip close so tightly'); await wait(500); await page.click('#mynotes-make'); await page.waitForURL(/\/r\//); await wait(600);
const made = page.url().split(/[?#]/)[0], id = made.split('/r/')[1]; let as = null;
await page.route('**/play.json*', async (route) => { const answer = await route.fetch(), play = await answer.json().catch(() => ({})); await route.fulfill({ response: answer, json: as ? { ...play, ...as } : play }); });
for (const [when, state] of [['making', null], ['writing', { state: 'writing', reel: undefined }], ['recording', { state: 'recording', reel: undefined }], ['failed', { state: 'failed', reel: undefined }]]) { as = state; await page.goto(site + '/yours'); await wait(1800); await called(when); }
as = null; for (let i = 0; i < 40; i++) { const play = await page.evaluate((at) => fetch(`/r/${at}/play.json`).then((r) => r.json()).catch(() => null), id); if (play?.state === 'ready') break; await wait(1000); }
await page.goto(site + '/yours'); await wait(2500); await called('ready'); console.log('errors', errors.length, errors.slice(0, 3)); await browser.close();
