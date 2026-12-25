// What is new in the batch after, on the stand: prices abroad from the first drawing, two Stops at one moment, a film kept by Keep it after a week away, Your reels with none, a heading at every step of paying
import { AS_LIVE, browserOf, closeAll, clockAt, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], browser = await browserOf(), here = await stand(9300 + 3 * (Math.floor(Date.now() / 1000) % 40), { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '5/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }); mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, LAPTOP = { viewport: { width: 1280, height: 800 } }, CHECK = 'XXXX.DUMMY.TOKEN.XXXX', WEEK = 8 * 86_400_000;
const said = (ok, what) => console.log(`THIRD ${ok ? 'right' : 'WRONG'} ${what}`);
const prices = async (who, timezoneId, want, place = null) => {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId });
  await context.route((u) => u.pathname === '/account/plans', async (r) => { await sleep(2500); await r.continue(); });   // the service is slow to say
  await context.addInitScript((at) => {
    if (at) localStorage.setItem('pixelreel-place', at);
    window.seenPrices = [];
    const look = () => { const now = [...document.querySelectorAll('[data-price]')].filter((e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && e.getBoundingClientRect().height > 0; }).map((e) => e.textContent).join(' '), last = window.seenPrices.at(-1); if (document.body && now !== last && (now || last !== undefined)) window.seenPrices.push(now); requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }, place);
  const page = await context.newPage(); await page.goto(`${here.url}/plans`); await sleep(900); const early = await page.evaluate(() => window.seenPrices.slice()); await sleep(4200); const all = await page.evaluate(() => window.seenPrices), words = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 130);
  await page.screenshot({ path: `${out}/prices-${who.replaceAll(' ', '-')}.png` }); said(want(early.filter(Boolean), all.filter(Boolean), words), `prices, ${who}: before the service said ${JSON.stringify(early)}, in all ${JSON.stringify(all)}; "${words}"`); await context.close();
};
const twice = async () => {
  const context = await browser.newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(12000); await page.goto(here.url); await sleep(1200); await signIn({ url: here.url, page }, 'twice@example.org'); await sleep(1500);
  const told = await page.evaluate(async (check) => {
    const left = async () => (await (await fetch('/account')).json()).left, was = await left(), of = (words) => fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': check, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [words] }) }).then((r) => r.json());
    const one = await of('why do owls turn their heads so far round'), kept = await of('why do frogs jump instead of walking'), after = await left();
    const stop = (reel) => fetch(`/r/${reel.id}`, { method: 'DELETE', headers: { 'x-reel-key': reel.key } }).then(async (r) => ({ status: r.status, ...(await r.json()) })), both = await Promise.all([stop(one), stop(one)]), late = await stop(one);
    return { was, after, both: both.map((b) => b.status), late: late.status, left: await left(), given: Object.keys(one) };
  }, CHECK);
  said(told.was === 3 && told.after === 1 && told.left === 2, `two Stops at one moment on an account: ${JSON.stringify(told)}`); await context.close();
};
const week = async () => {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(15000);
  const make = async (words) => { await page.goto(here.url); await sleep(1500); await page.locator('#mynotes-box').fill(words); await sleep(700); await page.locator('#mynotes-make').click(); for (let i = 0; i < 80 && !/\/r\//.test(page.url()); i++) await sleep(250); return page.url().match(/\/r\/([\w-]{22})/)?.[1] ?? null; }, key = (name) => page.getByRole('button', { name, exact: true });
  const never = await make('i am scared of my stepdad'); await key('Keep it').waitFor({ timeout: 60000 }).catch(async (e) => { await page.screenshot({ path: `${out}/week-stopped.png` }); throw e; }); await sleep(1500); const kept = await make('my dad hits me when he is angry'); await key('Keep it').waitFor({ timeout: 60000 }).catch(async (e) => { await page.screenshot({ path: `${out}/week-stopped.png` }); throw e; }); await sleep(1200); await key('Keep it').click(); await sleep(4000);
  await page.goto(`${here.url}/yours`); await sleep(2500); const on = (p, id) => p.evaluate((i) => document.querySelector('main').innerHTML.includes(i), id), before = [await on(page, kept), await on(page, never)];
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.close(); await clockAt(new Date(Date.now() + WEEK).toISOString())(context); const later = await context.newPage(); await later.goto(here.url); await sleep(3000); await later.goto(`${here.url}/yours`); await sleep(3500); await later.reload(); await sleep(3000);
  const back = [await on(later, kept), await on(later, never)]; await later.screenshot({ path: `${out}/week.png` }); said(before[0] && !before[1] && back[0] && !back[1], `eight days later, on a browser that forgot everything: the film kept by Keep it is listed ${back[0]} (before ${before[0]}), the one never kept ${back[1]} (before ${before[1]})`); await context.close();
};
const none = async (name, size) => {
  const context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); await page.goto(`${here.url}/yours`); for (const n of [1, 2, 3]) { await sleep(n === 1 ? 2500 : 5000); await page.screenshot({ path: `${out}/none-${name}-${n}.png` }); }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)), words = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 220); said(wide === 0 && /Make/.test(words), `Your reels with none, ${name}: ${wide} off the side; "${words}"`); await context.close();
};
const heads = async () => {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(12000); const head = () => page.evaluate(() => [...document.querySelectorAll('h1')].filter((h) => h.getBoundingClientRect().height > 0).map((h) => h.innerText.replace(/\s+/g, ' ').trim()));
  await page.goto(here.url); await sleep(1200); await signIn({ url: here.url, page }, 'heads@example.org'); await sleep(1500); await page.goto(`${here.url}/plans`); await sleep(2000); const first = await head(); await page.getByRole('button', { name: /^Get\s40$/ }).first().click(); await sleep(1500); const second = await head(); await page.screenshot({ path: `${out}/pay-step.png` });
  said(first.length === 1 && second.length === 1 && first[0] !== second[0], `a main heading at each step: ${JSON.stringify(first)}, then ${JSON.stringify(second)}`); await context.close();
};
const pounds = (list) => list.length > 0 && list.every((t) => /£/.test(t) && !/\$/.test(t)), dollars = (list) => list.length > 0 && list.every((t) => /\$/.test(t) && !/£/.test(t));
const all = [prices('Leeds', 'Europe/London', (e, a) => pounds(e) && pounds(a)), prices('Ohio', 'America/New_York', (e, a) => dollars(e) && dollars(a)), prices('Leeds with the United States chosen', 'Europe/London', (e, a) => dollars(e) && dollars(a), 'US'), prices('Paris', 'Europe/Paris', (e) => e.length === 0), twice(), week(), none('phone', PHONE), none('laptop', LAPTOP), heads()];
await Promise.all(all.map((p) => p.catch((e) => console.log(`THIRD WRONG stopped: ${e.message.split('\n').slice(0, 3).join(' ')} ${e.stack.match(/batch-three\.mjs:\d+/g)?.at(-1)}`))));
await closeAll(); await here.stop(); process.exit(0);
