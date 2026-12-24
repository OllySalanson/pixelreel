// Films of what until now was kept only as pictures: the second with no signal as the page opens, every cookie refused, letters set bigger.
import { ask, AS_LIVE, chromium, firefox, LAPTOP, madeReel, PHONE, sleep, stand } from './kit.mjs';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '900/month', PIXELREEL_REELS_PER_CONNECTION: '900', PIXELREEL_TRIES_PER_HOUR: '900' });
const made = await madeReel(here.url);
const filmed = async (browser, device, name, tell) => {
  const dir = join(out, name); mkdirSync(dir, { recursive: true }); const { width, height } = device.viewport, opts = { ...device, locale: 'en-GB', timezoneId: 'Europe/London', recordVideo: { dir, size: { width: 2 * Math.round(width * 0.35), height: 2 * Math.round(height * 0.35) } } }; if (browser.browserType().name() === 'firefox') delete opts.isMobile;
  const context = await browser.newContext(opts), page = await context.newPage(); page.setDefaultTimeout(8000); await page.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* refused */ } });
  let keep = true; const say = (w) => console.log(`[films] ${name}: ${w}`);
  try { keep = (await tell(page, context, say)) !== false; } catch (e) { say(`!! ${e.message.split('\n')[0]}`); }
  await page.screenshot({ path: join(dir, 'end.jpg'), type: 'jpeg', quality: 72 }).catch(() => {});
  const video = page.video(); await context.close(); const p = await video.path().catch(() => null); if (keep && p && existsSync(p)) renameSync(p, join(dir, 'film.webm')); else rmSync(dir, { recursive: true, force: true }); return keep;
};
const c = await chromium.launch(), f = await firefox.launch({ firefoxUserPrefs: { 'network.cookie.cookieBehavior': 2 } }), big = await firefox.launch({ firefoxUserPrefs: { 'font.size.variable.x-western': 24, 'font.size.monospace.x-western': 24 } });
let dead = 0;
const doorstep = (at, kind) => filmed(c, PHONE, `doorstep-${kind}-${at}`, async (page, context, say) => {
  if (dead >= 3) return false;
  const cdp = await context.newCDPSession(page), net = { latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 }; await cdp.send('Network.enable'); const set = (offline) => cdp.send('Network.emulateNetworkConditions', { offline, ...net }); await set(false);
  const going = page.goto(kind === 'front' ? here.url : made.url, { waitUntil: 'commit' }).catch(() => null); await sleep(at); await set(true); await sleep(1000); await set(false); if (!(await going)) return false;
  await sleep(3500);
  if (kind === 'front') { await page.locator('.mynotes textarea').first().pressSequentially('My first morning at the cafe', { delay: 40 }).catch(() => {}); await page.locator('.mynotes button[type=submit]').first().click({ timeout: 3000 }).catch(() => {}); await sleep(5000); const l = await page.evaluate(() => `${location.pathname} ${document.querySelector('#mynotes-says')?.innerText}`); if (/\/r\/|One moment|Sign/.test(l)) return false; }
  else { await page.locator('#watch .reel-big').click({ timeout: 3000 }).catch(() => {}); await sleep(5000); if (await page.evaluate(() => document.querySelector('#watch .reel')?.classList.contains('is-playing'))) return false; }
  dead++; say('dead, and filmed'); return true;
});
const steps = [150, 200, 250, 300, 350, 400, 450, 500];
await Promise.all([
  (async () => { for (const at of steps) await doorstep(at, 'front'); })(), (async () => { for (const at of steps) await doorstep(at, 'reel'); })(),
  filmed(f, LAPTOP, 'cookies-refused', async (page, _, say) => { await page.goto(here.url); await sleep(1500); await ask(page, 'My first morning at the cafe').catch(() => {}); await sleep(4000); say(await page.evaluate(() => location.pathname)); await page.goto(made.url); await sleep(1500); await page.locator('#watch .reel-big').click().catch(() => {}); await sleep(4000); say(await page.evaluate(() => document.querySelector('#watch .reel').className)); await page.goto(here.url); await sleep(1000); await page.locator('.top-account:visible').first().click(); await sleep(2500); }),
  filmed(big, { viewport: { width: 390, height: 750 } }, 'letters-one-size-bigger', async (page, _, say) => { await page.goto(here.url); await sleep(1000); await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 25000 }); await page.waitForFunction(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, { timeout: 40000 }); await sleep(800); for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 130); await sleep(350); } await sleep(1500); say(await page.evaluate(() => { const e = document.querySelector('.mynotes-ask'); return `${Math.round(Math.max(...[...e.querySelectorAll('*')].filter((x) => x.getClientRects().length && getComputedStyle(x).position !== 'absolute').map((x) => x.getBoundingClientRect().right)) - innerWidth)} pixels past the edge`; })); })
]);
await Promise.all([c.close(), f.close(), big.close()]); await here.stop(); process.exit(0);
