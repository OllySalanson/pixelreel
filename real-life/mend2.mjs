// Two mends, tried: www. going to the main address (by somebody the old site left something with), and Google with other tabs open.
import { ask, AS_LIVE, chromium, finish, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname, www = 'http://www.localhost:8800';
const says = (page) => page.evaluate(async () => { const key = [...document.querySelectorAll('.top-account')].find((k) => k.getClientRects().length); const a = await fetch('/account', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})); return `${location.href} bar "${key?.innerText.trim() || key?.getAttribute('aria-label')}" service ${a.signedIn ? a.email : 'signed out'}`; });
const atGoogle = async (page, email) => { await page.fill('input[name=email]', email); await page.click('button:has-text("Continue")'); await page.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); await sleep(2500); };
const toGoogle = async (page) => { await page.locator('.top-account:visible').first().click(); await sleep(900); await page.locator('dialog[open] a[data-way=google]').click(); await page.waitForURL((u) => u.origin !== here.url, { timeout: 15000 }); };
await together(
  () => story('www-again', { who: 'Malcolm, 71, types www. first, on the mended site', out, url: here.url, device: LAPTOP }, async (s) => {
    for (const to of ['/', '/plans?from=paper', `${path}?a=1#t=3`, '/yours', '/no-such-page']) await s.step(`Types www.${to}`, async () => { const r = await s.page.goto(www + to); await sleep(900); return `${r.status()} ${s.page.url()}`; });
    await s.step('Makes one from www.', async () => { await s.page.goto(www); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); return s.page.url(); });
    s.end('look', 'where he ends');
  }),
  () => story('www-was-here-before', { who: 'Malcolm came by www. last week, and the old site kept a copy of itself there', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.step('Last week', async () => { await s.page.goto(`${www}/health`); return s.page.evaluate(async () => { try { const r = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; const c = await caches.keys(); return `kept: ${r.active?.state} ${c.join(',')}`; } catch (e) { return `could not: ${e.message}`; } }); });
    for (const to of ['/', '/plans', path, '/']) await s.step(`Types www.${to}`, async () => { const r = await s.page.goto(www + to).catch((e) => ({ status: () => e.message.split('\n')[0] })); await sleep(1500); return `${r?.status()} ${s.page.url()} "${await s.page.title()}"`; });
    s.end('look', 'where he ends');
  }),
  () => story('two-of-them-at-google', { who: 'Tom and Anna each have a tab at Google at the same moment, on one laptop', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const two = await s.page.context().newPage(), third = await s.page.context().newPage(); await third.goto(made.url);
    await s.step('Both go to Google', async () => { await s.page.goto(here.url); await sleep(900); await toGoogle(s.page); await two.goto(here.url); await sleep(900); await toGoogle(two); });
    await s.step('Tom is back first', async () => { await atGoogle(s.page, 'tom@example.org'); return says(s.page); });
    await s.step('Then Anna', async () => { await atGoogle(two, 'anna@example.org'); return `anna's: ${await says(two)} | tom's, untouched: ${await says(s.page)} | the third: ${await says(third)}`; });
    await s.step('Tom presses Your account', async () => { await s.page.bringToFront(); await s.page.goto(`${here.url}/you`); await sleep(1500); return `${await says(s.page)} ${await s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').match(/Signed in \S+/)?.[0])}`; });
    s.end('look', 'who each tab says it is');
  }),
  () => story('back-and-back', { who: 'Priya signs in, with another tab open, then presses Back twice, then Forward; then signs out in the other tab', out, url: here.url, device: PHONE, film: false }, async (s) => {
    const two = await s.page.context().newPage(); await two.goto(made.url); await s.page.bringToFront();
    await s.step('Signs in', async () => { await s.page.goto(here.url); await sleep(900); await toGoogle(s.page); await atGoogle(s.page, 'priya@example.org'); return `${await says(s.page)} | other tab ${await says(two)}`; });
    await s.step('Back', async () => { await s.page.goBack().catch(() => {}); await sleep(1500); return s.page.url().slice(0, 90); });
    await s.step('Back again', async () => { await s.page.goBack().catch(() => {}); await sleep(1500); return s.page.url().startsWith(here.url) ? says(s.page) : s.page.url().slice(0, 90); });
    await s.step('Opens it afresh', async () => { await s.page.goto(here.url); await sleep(1500); return says(s.page); });
    await s.step('Signs out in the other tab', async () => { await two.bringToFront(); await two.goto(`${here.url}/you`); await sleep(1500); await two.locator('button:has-text("Sign out"):visible').first().click(); await sleep(2500); return `other tab: ${await says(two)} | this one: ${await says(s.page)}`; });
    await s.step('A link somebody sent that says she is in', async () => { await s.page.goto('about:blank'); await s.page.goto(`${here.url}/#in=1`); await sleep(2500); return says(s.page); });
    s.end('look', 'what the bar says');
  }),
  ...[made.url, `localhost:8800${path}`, `www.localhost:8800${path}`, `Look at this ${made.url}`].map((words, i) => () => story(`puts-it-back-${i + 1}`, { who: `Nan was sent a reel, and puts its link in the box: ${['as it came', 'with no http', 'with www.', 'with the words it came with'][i]}`, out, url: here.url, device: PHONE, film: i === 0 }, async (s) => {
    await s.step('Pastes it and presses Make it', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, words); await sleep(6500); const l = await s.look(); return `${l.path === '/r/<id>' ? (s.page.url().includes(path) ? 'THE SAME REEL' : 'A NEW REEL') : l.path} ${l.says ?? ''} | ${l.tab}`; });
    await s.step('Then asks something of her own', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, 'My knee hurts on the stairs'); await sleep(4500); const l = await s.look(); return `${l.path} ${l.says ?? ''}`; });
    s.end('look', 'what it cost her');
  }))
);
await finish(out); await here.stop(); process.exit(0);
