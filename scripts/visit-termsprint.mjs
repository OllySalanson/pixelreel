// the terms and an answer's comic, on a screen and on paper, once the two share one strip (who the seller is, is never in a picture)
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`TERMSPRINT ${what}: ${JSON.stringify(o).slice(0, 500)}`);
const rows = () => { const all = [...document.querySelectorAll('.strip > li')], by = {}; for (const e of all) { const r = e.getBoundingClientRect(); (by[Math.round(r.top + scrollY)] ??= []).push(`${Math.round(r.left)}-${Math.round(r.right)}`); } const l = document.querySelector('.strip').getBoundingClientRect(); return { strip: `${Math.round(l.left)}-${Math.round(l.right)}`, rows: Object.values(by).map((r) => r.join(' ')), off: document.documentElement.scrollWidth - innerWidth, numbers: getComputedStyle(all[0]).listStyleType, cut: [...document.querySelectorAll('.strip > li :is(h2, p, a)')].filter((e) => e.scrollWidth > e.clientWidth + 1).length }; };
for (const [w, h] of [[1280, 800], [820, 1180], [390, 844], [320, 640]]) for (const at of ['/terms', '/watch/why-do-cut-apples-go-brown']) {
  const x = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await p.goto(at, { waitUntil: 'load' }); await p.evaluate(() => document.querySelector('#who')?.nextElementSibling?.remove()); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
  say(`${at} at ${w}`, await p.evaluate(rows)); const name = at === '/terms' ? 'terms' : 'answer';
  if (w !== 820) await p.screenshot({ path: `${out}/${name}-${w}.jpg`, type: 'jpeg', quality: 62, fullPage: true });
  if (w === 1280) { await p.setViewportSize({ width: 794, height: 1123 }); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(400); say(`${at} on paper`, await p.evaluate(rows)); await p.screenshot({ path: `${out}/${name}-paper.jpg`, type: 'jpeg', quality: 62, fullPage: true }); }
  await x.close();
}
await c.close(); process.exit(0);
