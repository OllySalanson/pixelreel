// The picture bank's search: everyday things, two at once, spelt by ear; a picture put in the cartoon after a search; and the internet lost as the page opens
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`FIND ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 700)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const c = await chromium.launch(), k = await webkit.launch();
const open = async (b, w, h) => {
  const phone = w < 700, context = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); return page;
};
const shot = (page, name, full) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 72, scale: 'css', fullPage: Boolean(full) });
const look = (page) => page.evaluate(() => { const seen = (id) => { const el = document.getElementById(id); return el && el.offsetHeight ? el.innerText.trim() : ''; }; return `${seen('bank-found')} | ${[...document.querySelectorAll('#bank-results .bank-name')].slice(0, 6).map((n) => n.textContent).join(', ')} | ${seen('bank-none-says')}`; });
for (const [name, b, w, h] of [['laptop', c, 1280, 800], ['phone', k, 390, 800]]) {
  const page = await open(b, w, h); await page.goto('/bank', { waitUntil: 'load' }); await page.waitForSelector('.bank-tile', { timeout: 20000 }); await page.waitForTimeout(1500); await shot(page, `${name}-top`);
  for (const [words, still] of [['dog', 1], ['sun', 0], ['washing machine', 1], ['elefant', 1], ['cats and dogs', 1], ['fone', 0], ['red bus', 0], ['quokka', 1]]) {
    const began = Date.now(); await page.fill('#bank-q', words); await page.waitForTimeout(100); await page.waitForFunction(() => document.getElementById('bank-found').textContent !== 'Looking', null, { timeout: 15000 }); await page.waitForTimeout(900);
    say(`${name} "${words}"`, `${await look(page)} (${Date.now() - began - 900} ms)`); if (still) await shot(page, `${name}-${words.replace(/ /g, '-')}`);
  }
  await page.fill('#bank-q', 'penguin'); await page.waitForTimeout(900); await page.locator('#bank-results .bank-tile[data-name="penguin"]').click(); await page.waitForTimeout(700); await shot(page, `${name}-look`);
  await page.locator('#bank-look-into').click(); await page.waitForTimeout(1800); say(`${name} put in the cartoon`, await page.evaluate(() => { const d = document.getElementById('daft'), r = d.getBoundingClientRect(); return `cartoon in sight ${d.offsetHeight > 0 && r.top < innerHeight && r.bottom > 0} | ${[...d.querySelectorAll('.daft-words')].map((w) => w.textContent).join(' ')} | box "${document.getElementById('bank-q').value}"`; })); await shot(page, `${name}-put`);
}
for (const words of ['', 'elefant', 'quokka']) for (const w of [320, 1280]) { const p = await open(c, w, 780); await p.goto('/bank', { waitUntil: 'load' }); await p.waitForSelector('.bank-tile', { timeout: 20000 }); await p.fill('#bank-q', words); await p.waitForTimeout(1200); say(`fit ${w} "${words}"`, await p.evaluate(FIT)); }
{ // the internet goes as the page opens, and comes back
  const page = await open(c, 390, 800); let off = true; await page.route(/\/bank\/(names|cartoon)\.json/, (r) => (off ? r.abort() : r.continue()));
  await page.goto('/bank', { waitUntil: 'load' }); await page.waitForTimeout(1500); say('lost', await page.evaluate(() => `${document.querySelector('.daft-says').textContent} | ${document.getElementById('bank-loading')?.textContent}`)); await shot(page, 'lost');
  off = false; await page.locator('.daft-flap').first().click(); await page.waitForTimeout(1200); await page.fill('#bank-q', 'penguin'); await page.waitForTimeout(1800);
  say('back', `cartoon drawn ${await page.evaluate(() => document.getElementById('daft').dataset.drawn !== undefined)} | says "${await page.evaluate(() => document.querySelector('.daft-says').textContent)}" | ${await look(page)}`); await shot(page, 'back');
}
await c.close(); await k.close(); process.exit(0);
