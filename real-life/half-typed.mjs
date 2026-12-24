// Ruth has typed two hundred words about her letter with one thumb. Before she presses Make it, life happens: she looks at the prices, signs in, opens an example, her phone drops the page. Are her words still there?
import { AS_LIVE, browserOf, finish, IPHONE, LAPTOP, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const WORDS = 'The letter came on Tuesday and I have read it four times. It says my pension will be looked at again in April, that the lump sum is worked out a new way, and that I must choose between two things by the end of the month. '.repeat(4).trim();
const box = (page) => page.locator('.mynotes textarea').first(), left = async (page) => { const n = await box(page).inputValue().then((v) => v.length).catch(() => -1); return `${n === WORDS.length ? 'ALL there' : n > 0 ? `${n} of ${WORDS.length} letters` : n === 0 ? 'GONE, the box is empty' : 'no box'} (${await page.evaluate(() => location.pathname + location.hash)})`; };
const home = async (page) => { const logo = page.locator('header a[href="/"], a.brand, header a').first(); await logo.click(); await sleep(1800); };
const life = {
  'looks at the prices, and presses Back': async (s) => { await s.page.locator('header a[href="/plans"]:visible, a[href="/plans"]:visible').first().click(); await sleep(1800); await s.page.goBack(); await sleep(1800); },
  'looks at the prices, and presses the name at the top to come back': async (s) => { await s.page.locator('header a[href="/plans"]:visible, a[href="/plans"]:visible').first().click(); await sleep(1800); await home(s.page); },
  'signs in first, with Google': async (s) => { await s.page.locator('.top-account:visible').first().click(); await sleep(800); await s.page.locator('dialog[open] a[data-way=google]').click(); await s.page.waitForURL((u) => u.origin !== here.url, { timeout: 12000 }); await s.page.fill('input[name=email]', `ruth-${s.name}@example.org`); await s.page.click('button:has-text("Continue")'); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); await sleep(2000); },
  'opens the example, and comes back by the name at the top': async (s) => { await s.page.goto(`${here.url}/how`); await sleep(1500); await home(s.page); },
  'loads the page again': async (s) => { await s.page.reload(); await sleep(1800); },
  'her phone drops the page while she is in her photos': async (s) => { const u = s.page.url(); await s.page.goto('about:blank'); await sleep(300); await s.page.goto(u); await sleep(1800); },
  'closes it by accident, and opens it again': async (s) => { const u = s.page.url(), c = s.context; await s.page.close(); s.page = await c.newPage(); await s.page.goto(u); await sleep(1800); }
};
const who = { 'an-android': [PHONE, 'chromium'], 'an-iphone': [IPHONE, 'webkit'], 'firefox-laptop': [LAPTOP, 'firefox'] }, tales = [];
for (const [name, [device, browser]] of Object.entries(who)) tales.push(() => story(`half-typed-${name}`, { who: `Ruth, on ${name}`, out, url: here.url, device, browser, film: name === 'an-iphone' }, async (s) => {
  s.name = name;
  for (const [what, does] of Object.entries(life)) await s.step(`She ${what}`, async () => { await s.page.goto(here.url).catch(() => {}); await sleep(1000); await box(s.page).fill(WORDS); await sleep(500); try { await does(s); } catch (e) { return `could not: ${e.message.split('\n')[0]} | ${await left(s.page).catch(() => '')}`; } return left(s.page); }, { on: s.page });
  s.end('look', 'whether her words live');
}));
await together(...tales);
await finish(out); await here.stop(); process.exit(0);
