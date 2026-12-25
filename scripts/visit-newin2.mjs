// the front page as somebody new meets it: a, as it is, with one to watch first; b, the day's question in its place
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`NEWIN ${what}: ${JSON.stringify(o)}`);
// and as somebody who has been before does: c, as it is; d, as it was
for (const which of ['a', 'e']) for (const [w, h] of [[390, 844], [1280, 800]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage();
  await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await x.route(/\/r\/reel0\d\w+\/play\.json/, (r) => r.fulfill({ json: { state: 'ready', title: 'Why do cats purr?', clips: [], playful: true } }));
  if ('cd'.includes(which)) await x.addInitScript(() => localStorage.setItem('pixelreel-mine', JSON.stringify([0, 1, 2].map((i) => ({ id: `reel0${i}aaaaaaaaaaaaaaaa`, title: 'Why do cats purr?', key: 'k'.repeat(24), made: Date.now() - (i + 1) * 3600000 })))));
  await p.goto('/', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
  if (which === 'b') await p.evaluate(async () => { const s = new CSSStyleSheet(); s.replaceSync('.home-first { display: none !important; } :root:root:root:root .asked-cut > .today { display: grid !important; }'); document.adoptedStyleSheets = [s]; await import('/site/js/today.js'); });
  if (which === 'e') await p.evaluate(async () => { const s = new CSSStyleSheet(); s.replaceSync(':root:root:root:root .asked-cut > .today { display: grid !important; }'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; await import('/site/js/today.js'); });
  if (which === 'd') await p.evaluate(() => { const s = new CSSStyleSheet(); s.replaceSync('.promise-today, .asked-cut > .today { display: none !important; } :root:root #make .promise-start { display: flex !important; }'); document.adoptedStyleSheets = [s]; });
  for (let y = 0; y < 6000; y += 500) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(120); }
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(500);
  say(`${which} at ${w}`, await p.evaluate(() => ({ first: document.querySelector('.home-first').checkVisibility(), today: document.querySelector('.today').checkVisibility(), high: document.documentElement.scrollHeight })));
  await p.screenshot({ path: `${out}/new-${which}-${w}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await x.close();
}
await c.close(); process.exit(0);
