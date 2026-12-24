import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const HEAD = { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const helper = await (await browser.newContext()).newPage();
// the contrast there is in a picture of a key: between the lightest and the darkest of the colours that cover at least one part in fifty of it
const told = (png) => helper.evaluate(async (data) => {
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(image.width, image.height), g = c.getContext('2d'); g.drawImage(image, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, seen = new Map(); let n = 0;
  for (let y = 3; y < c.height - 3; y++) for (let x = 3; x < c.width - 3; x++) { const i = 4 * (y * c.width + x), key = (d[i] >> 4 << 8) | (d[i + 1] >> 4 << 4) | (d[i + 2] >> 4); seen.set(key, (seen.get(key) ?? 0) + 1); n++; }
  const lum = (key) => [key >> 8, (key >> 4) & 15, key & 15].map((v) => { const s = (v * 17) / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const main = [...seen].filter(([, k]) => k > n / 50).map(([key]) => lum(key)); return main.length < 2 ? 1 : Math.round(10 * (Math.max(...main) + 0.05) / (Math.min(...main) + 0.05)) / 10;
}, png.toString('base64'));
const PLACES = [['home', '/'], ['wall', '/examples'], ['how', '/how'], ['prices', '/plans'], ['claude', '/claude'], ['press', '/press'], ['answer', '/watch/why-does-popcorn-pop'], ['privacy', '/privacy'], ['lost', '/not-a-page']];
for (const [theme, scheme, width, height, mobile] of [['dark', 'dark', 1366, 768, false], ['light', 'light', 1366, 768, false]]) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, forcedColors: 'active', isMobile: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(), errors = [], done = new Set(); page.setDefaultTimeout(12000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
  const keys = async (place) => {
    const low = []; let n = 0;
    for (const key of await page.locator('a, button, input, select, textarea, summary, [role=button]').all()) {
      const what = await key.evaluate((el) => { const r = el.getBoundingClientRect(); return el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('[hidden]') && r.width > 6 && r.height > 6 && !el.disabled ? `${el.tagName} ${el.className} ${(el.getAttribute('aria-label') || el.innerText || el.placeholder || el.id || '').trim().slice(0, 34)}` : null; }).catch(() => null);
      if (!what || done.has(what) || n > 70) continue; done.add(what); n++;
      try { const ratio = await told(await key.screenshot({ timeout: 2500, animations: 'disabled' })); if (ratio < 3) low.push([what, ratio]); } catch { low.push([what, 'no picture']); }
    }
    console.log(theme, place, n, 'keys,', low.length, 'hard to see', JSON.stringify(low.slice(0, 12)), JSON.stringify(errors.splice(0)));
  };
  const shot = async (name) => { await page.screenshot({ path: `${out}/${theme}-${name}.jpg`, type: 'jpeg', quality: 45 }); };
  for (const [name, path] of PLACES) try { await page.goto(site + path); await wait(1000); await shot(name); await keys(name); } catch (err) { console.log(theme, name, 'FELL', err.message.split('\n')[0]); }
  try { // a reel playing, held, and its end; and the box as somebody types
    await page.goto(`${site}/watch/why-does-popcorn-pop`); await wait(700); await page.locator('.reel').getByRole('button', { name: /^Play/ }).filter({ visible: true }).first().click(); await wait(2500); await shot('playing'); await keys('playing'); await page.locator('.reel').getByRole('button', { name: /^Pause/ }).first().click(); await wait(500); await shot('held');
    await page.goto(site); await wait(800); await page.fill('#mynotes-box', 'Why do cats purr?'); await wait(700); await shot('typed'); await keys('typed');
    await page.locator('#mynotes-make').click(); await wait(6000); await shot('making'); await keys('making');
    for (let i = 0; i < 40 && !/\/r\//.test(page.url()); i++) await wait(500); await wait(4000); await shot('made'); await keys('made');
  } catch (err) { console.log(theme, 'reel', 'FELL', err.message.split('\n')[0], page.url()); }
  try { await page.goto(site); await wait(700); await page.getByRole('button', { name: /sign in/i }).or(page.getByRole('link', { name: /sign in/i })).first().click(); await wait(1500); await shot('signin'); await keys('signin'); } catch (err) { console.log(theme, 'signin FELL', err.message.split('\n')[0]); }
  await context.close(); }
await browser.close();
