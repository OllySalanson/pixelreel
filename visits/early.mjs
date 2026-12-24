// A key pressed before the page's script has come, on a slow phone line: whether anything comes of it. A visit, never merged.
import { chromium } from 'playwright';
const out = process.argv[2], sides = Object.fromEntries(process.argv.slice(3).map((one) => one.split('='))), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch();
const LINES = { 'slow 4G': [200_000, 150], 'slow phone': [50_000, 300] };
const KEYS = {
  'prices, Get 10': ['/plans', '[data-plan=small] [data-choose]', () => document.querySelector('#account')?.open || document.querySelector('#till-pay:not([hidden])') !== null],
  'account, Join or sign in': ['/you', '.you-out [data-open=account]', () => document.querySelector('#account')?.open],
};
const one = async (side, port, line, name, twice) => {
  const [path, key, came] = KEYS[name], [down, latency] = LINES[line], context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London', hasTouch: true, isMobile: true });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage(); page.on('pageerror', (err) => console.log(`THREW ${side} ${name}: ${err.message.slice(0, 160)}`)); page.setDefaultTimeout(60_000);
  const cdp = await context.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: down, uploadThroughput: down / 2 });
  const from = Date.now(), at = () => ((Date.now() - from) / 1000).toFixed(1);
  await page.goto(`http://localhost:${port}${path}`, { waitUntil: 'commit' });
  await page.locator(key).first().waitFor({ state: 'visible' }); await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length); const drawn = at();
  await wait(700); await page.locator(key).first().tap({ force: true, noWaitAfter: true }); const pressed = at();
  await wait(400); const atOnce = await page.evaluate(() => document.querySelector('#plans-says, #you-out-says')?.innerText.trim() ?? ''); await page.screenshot({ path: `${out}/${name.replace(/[ ,]+/g, '-')}-${line.replace(' ', '-')}-${side}-pressed.png` });
  let opened = null, awake = null; for (let n = 0; n < 100 && !opened; n++) { awake ??= await page.evaluate(() => document.documentElement.dataset.ready) ? at() : null; if (await page.evaluate(came)) opened = at(); else await wait(200); }
  const says = await page.evaluate(() => document.querySelector('#plans-says, #you-out-says')?.innerText.trim() ?? '');
  let control = ''; if (!opened) { await page.locator(key).first().tap(); await wait(1500); control = await page.evaluate(came) ? ', a second press then opened it' : ', NOR OF A SECOND'; }
  console.log(`${line} | ${name} | ${side} | drawn ${drawn} s, pressed ${pressed} s, ${opened ? `opened ${opened} s` : 'NOTHING CAME OF IT'}${control}, awake ${awake} s, said at once [${atOnce}], at the end [${says}]`);
  await page.screenshot({ path: `${out}/${name.replace(/[ ,]+/g, '-')}-${line.replace(' ', '-')}-${side}-end.png` });
  await context.close();
};
for (const line of Object.keys(LINES)) await Promise.all(Object.entries(sides).flatMap(([side, port]) => Object.keys(KEYS).map((name) => one(side, port, line, name).catch((err) => console.log(`STUCK ${side} ${line} ${name}: ${err.message.split('\n')[0].slice(0, 160)}`)))));
await browser.close();
