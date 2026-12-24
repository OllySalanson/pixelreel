// The key pressed before the page is awake: whether it stays where and as big as it was, and its words fit. A visit, never merged.
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch();
const KEYS = { 'Get 10': ['/plans', '[data-plan=small] [data-choose]'], Join: ['/you', '.you-out [data-open=account]'] };
const LOOKS = { 320: [320, 640, {}], 390: [390, 844, {}], '390 biggest': [390, 844, { 'pixelreel-comfort': '3' }], '320 biggest': [320, 640, { 'pixelreel-comfort': '3' }], 1280: [1280, 800, {}] };
const one = async (look, name) => {
  const [width, height, stored] = LOOKS[look], [path, key] = KEYS[name], context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', deviceScaleFactor: 2 });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) new MutationObserver(() => { if (document.documentElement) document.documentElement.dataset.size = '3'; }).observe(document, { childList: true }); }, Boolean(stored['pixelreel-comfort']));
  await context.route(/\/site\/js\/main\.js/, async (route) => { await wait(3000); await route.continue(); });
  const page = await context.newPage(); page.on('pageerror', (err) => console.log(`THREW ${look} ${name}: ${err.message.slice(0, 160)}`));
  await page.goto(`http://localhost:${port}${path}`, { waitUntil: 'commit' });
  const button = page.locator(key).first(); await button.waitFor({ state: 'visible' }); await page.evaluate(() => document.fonts.ready); await wait(500);
  const where = () => button.evaluate((el) => { const { x, y, width: w, height: h } = el.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(el); const words = range.getBoundingClientRect(); return { box: [x, y, w, h].map(Math.round).join(' '), words: el.innerText.replace(/\n/g, ' / '), spare: [w - words.width, h - words.height].map(Math.round).join(' x '), page: document.documentElement.scrollHeight }; });
  const was = await where(); await button.click({ noWaitAfter: true }); await page.mouse.move(2, 2); await wait(300); const is = await where();
  await page.screenshot({ path: `${out}/${name.replace(' ', '-')}-${look.replace(' ', '-')}.png` });
  let opened = null; for (let n = 0; n < 60 && !opened; n++) { opened = await page.evaluate(() => document.querySelector('#account')?.open) || null; await wait(100); }
  const back = await where();
  console.log(`${name} | ${look} | was ${was.box} [${was.words}] page ${was.page} | pressed ${is.box} [${is.words}] spare ${is.spare} page ${is.page} | ${opened ? 'opened' : 'NOT OPENED'}, then ${back.box} [${back.words}]`);
  await context.close();
};
for (const name of Object.keys(KEYS)) await Promise.all(Object.keys(LOOKS).map((look) => one(look, name).catch((err) => console.log(`STUCK ${look} ${name}: ${err.message.split('\n')[0].slice(0, 160)}`))));
await browser.close();
