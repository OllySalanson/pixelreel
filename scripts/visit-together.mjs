// Every page of the site, all the branches joined, as live has it (door and till on): what does not fit at any setting of Easier reading, and what does not do what it should when pressed
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`FIT ${what}: ${String(o).split('\n').slice(0, 14).join(' // ').slice(0, 1500)}`);
const FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8'), PRESS = readFileSync(new URL('./site-press.js', import.meta.url), 'utf8');
const open = async (browser, w, h) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, ...(w < 700 ? { hasTouch: true, isMobile: true } : {}) });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say(`page error ${w}`, e.message)); return page;
};
const [c, s] = await Promise.all([chromium.launch(), webkit.launch()]);
const PAGES = { home: '/', examples: '/examples', ready: '/watch/pension-letter', answer: '/watch/why-does-popcorn-pop', flamingo: '/watch/why-do-flamingos-stand-on-one-leg', gone: '/r/AAAAAAAAAAAAAAAAAAAAAA', how: '/how', app: '/app', claude: '/claude', press: '/press', credits: '/credits', terms: '/terms', privacy: '/privacy', plans: '/plans', yours: '/yours', bank: '/bank', stop: '/stop', frame: '/watch/pension-letter/embed' };
const jobs = [];
for (const [name, at] of Object.entries(PAGES)) for (const [w, h] of [[320, 640], [1024, 768], [1280, 800]]) jobs.push([c, 'chrome', name, at, w, h]);
for (const name of ['home', 'terms', 'answer', 'how']) jobs.push([s, 'safari', name, PAGES[name], 390, 844]);
const foot = () => { const cols = [...document.querySelectorAll('footer a')].filter((a) => a.offsetWidth); return `foot ${cols.length} links, two lines: ${cols.filter((a) => a.getClientRects().length > 1).map((a) => a.textContent.trim()).join(', ') || 'none'}; off the side ${document.documentElement.scrollWidth - innerWidth}`; };
const one = async ([browser, engine, name, at, w, h]) => {
  const what = `${name} ${engine} ${w}`; let page;
  try {
    page = await open(browser, w, h); const got = await page.goto(at, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    say(`${what} ${got.status()}`, await page.evaluate(foot)); if (w !== 1024) await page.screenshot({ path: `${out}/${what.replace(/ /g, '-')}.jpg`, type: 'jpeg', quality: 40, scale: 'css', fullPage: true });
    say(what, await Promise.race([page.evaluate(FIT), new Promise((ok) => { setTimeout(() => ok('TOO LONG: over 120 seconds'), 120000); })]));
    if (engine === 'chrome' && w === 1280 && name !== 'frame') { await page.goto(at, { waitUntil: 'load' }); await page.waitForTimeout(1200); say(`PRESSED ${what}`, await Promise.race([page.evaluate(PRESS), new Promise((ok) => { setTimeout(() => ok('TOO LONG: over 60 seconds'), 60000); })])); }
  } catch (e) { say(what, `STOPPED ${e.message.slice(0, 240)}`); } finally { await page?.context().close(); }
};
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await one(job); }));
await Promise.all([c.close(), s.close()]); process.exit(0);
