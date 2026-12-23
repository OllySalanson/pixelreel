// A visit on the branch's own site: a friend is sent a reel, watches it to the end and taps a question, on phones and laptops; then every
// way a tap can fail, Ask my own, and the end of the reel they tapped, which is theirs. Nothing on live is touched.
/* global document, innerHeight, location */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const quiet = () => localStorage.setItem('pixelreel-count', 'off');
const until = async (what, most = 60) => { for (let i = 0; i < most * 2; i++) { try { const got = await what(); if (got) return got; } catch { /* not yet */ } await new Promise((done) => setTimeout(done, 500)); } return null; };
const askOf = async (at, words) => {
  const said = await (await fetch(`${at}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: at, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [words] }) })).json();
  if (!said.watch) { note(`${words}: not made`, said.error); return null; }
  await until(async () => (await (await fetch(`${at}${said.watch}/play.json`)).json()).state === 'ready');
  return said.watch;
};
const browsers = { webkit: await webkit.launch(), chromium: await chromium.launch() };
const toEnd = async (page) => {
  await page.waitForSelector('#watch .reel-play:not([disabled])', { timeout: 20000 });
  if (await page.locator('#watch .reel-big').isVisible()) await page.locator('#watch .reel-big').click({ timeout: 5000 }).catch(() => {});   // or it plays already
  await page.waitForTimeout(1500);
  for (let i = 0; i < 20 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(350); }
  await page.waitForTimeout(600);
};
const laptop = (width, height) => ({ viewport: { width, height } });
// every way a tap can fail to give a reel, answered as the service would (service/server.mjs): none may be a dead end
const FAILS = {
  'used up': { status: 429, body: { error: 'No more reels just now. That is 5 in the last hour from here. Try again in 60 minutes.', full: true, hour: true, ready: ['Why does popcorn pop?'] } },
  'day full': { status: 429, body: { error: 'All of today\'s reels are made.', full: true, ready: ['Why does popcorn pop?'] } },
  'odd fault': { status: 500, body: { error: 'That did not work. Try again in a minute.' } }, 'no signal': null
};
const dead = async (how, engine, look, reel) => {
  const context = await browsers[engine].newContext({ ...look, ...british, serviceWorkers: 'block' });
  await context.addInitScript(quiet);
  const page = await context.newPage();
  await page.goto(site + reel);
  await toEnd(page);
  const said = FAILS[how];
  await context.route('**/try', (route) => (route.request().method() !== 'POST' ? route.continue() : said ? route.fulfill({ status: said.status, contentType: 'application/json', body: JSON.stringify(said.body) }) : route.abort('internetdisconnected')));
  await page.locator('#watch-next button').first().click();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/dead-${how.replaceAll(' ', '-')}.png` });
  note(`tap, ${how}:`, JSON.stringify(await page.evaluate(() => ({ at: location.pathname.replace(/r\/.*/, 'r/...') + location.hash, says: document.getElementById('watch-next-says')?.textContent, buttons: [...document.querySelectorAll('#watch-next .on')].map((one) => one.textContent), home: document.getElementById('mynotes')?.innerText.replaceAll('\n', ' / ').slice(0, 260) }))));
  if (!said) {   // the signal back, the same tap works
    await context.unroute('**/try');
    await page.locator('#watch-next button').first().click();
    await page.waitForURL((url) => !url.pathname.endsWith(reel.slice(3)), { timeout: 10000 }).catch(() => {});
    note('tap again, the signal back:', await page.evaluate(() => `${!document.getElementById('watch-next')?.children.length ? 'its reel, called ' : 'still here, '}${document.title}`));
  }
  await context.close();
};
// Ask my own goes to the box; played again, the one had is not offered; and whoever made the reel has the end they had
const rest = async (name, engine, look, reel) => {
  const context = await browsers[engine].newContext({ ...look, ...british, serviceWorkers: 'block' });
  await context.addInitScript(quiet);
  const page = await context.newPage();
  await page.goto(site + reel);
  await toEnd(page);
  const first = await page.locator('#watch-next button .on').allInnerTexts();
  await page.locator('#watch .reel-end [data-own]').click();
  await page.waitForTimeout(900);
  note(`${name}: Ask my own:`, JSON.stringify(await page.evaluate(() => ({ typing: document.activeElement?.id, box: Math.round(document.getElementById('mynotes-box').getBoundingClientRect().top), foot: innerHeight }))));
  await page.locator('#watch .reel-play').click();
  await page.waitForTimeout(400);
  for (let i = 0; i < 20 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(250); }
  note(`${name}: played again, the end has`, JSON.stringify(await page.locator('#watch-next button .on').allInnerTexts()));
  await page.locator('#watch-next button').first().click();
  await page.waitForURL((url) => !url.pathname.endsWith(reel.slice(3)), { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(500);
  await toEnd(page);
  note(`${name}: the end of the one they tapped, now theirs:`, (await page.locator('#watch .reel-end').innerText()).replaceAll('\n', ' / '));
  await page.screenshot({ path: `${out}/${name.replaceAll(' ', '-')}-maker-end.png` });
  await page.goto(site + reel);
  await toEnd(page);
  note(`${name}: the first reel once more: had`, JSON.stringify(first), 'now', JSON.stringify(await page.locator('#watch-next button .on').allInnerTexts()));
  // Things to try pressed on the home page: whether the reel starts by itself in this browser, as after a tap here
  await page.goto(site);
  await page.locator('#mynotes button', { hasText: '?' }).first().click();
  await page.waitForURL((url) => url.pathname.startsWith('/r/'), { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(3000);
  note(`${name}: one pressed on the home page, its Play key says`, await page.locator('#watch .reel-play').innerText().catch(() => 'none'), 'on', new URL(page.url()).pathname.slice(0, 3));
  await context.close();
};
const cat = await askOf(site, 'Why do cats knead blankets?'), money = await askOf(site, 'How does insurance make any money?');
const jobs = [
  ...Object.keys(FAILS).map((how, i) => () => dead(how, i ? 'chromium' : 'webkit', [devices['iPhone 13'], laptop(1366, 768), devices['Pixel 7'], devices['Pixel 7']][i], cat)),
  () => rest('iPhone 13 rest', 'webkit', devices['iPhone 13'], cat), () => rest('laptop rest', 'chromium', laptop(1366, 768), money)
];
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.shift());) await job().catch((err) => note('STOPPED', err.message.slice(0, 300))); }));
await Promise.all(Object.values(browsers).map((one) => one.close()));
