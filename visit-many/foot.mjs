import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const WIDE = '.foot-nav { grid-template-columns: repeat(3, auto) !important; justify-content: space-between; }';
for (const [name, css] of [['was', ''], ['new', process.env.FOOT_CSS || WIDE]]) for (const [width, comfort] of [[320], [390], [600], [768], [834], [1024], [1100], [1180], [1280], [1366], [1440], [1920], [1280, { size: '3', space: '3', font: 'opendyslexic' }], [1024, { size: '3' }]]) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'en-GB', bypassCSP: true, serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  if (comfort) await context.addInitScript((value) => localStorage.setItem('pixelreel-comfort', JSON.stringify(value)), comfort);
  const page = await context.newPage(); await page.goto(site + '/terms'); if (css) await page.addStyleTag({ content: css }); await page.evaluate(() => document.fonts.ready); await wait(300);
  const says = await page.evaluate(() => { const nav = document.querySelector('.foot-nav'), all = [...nav.querySelectorAll('a')].filter((a) => a.checkVisibility()), range = document.createRange(); const rows = new Map(); for (const a of all) { const top = Math.round(a.getBoundingClientRect().top); rows.set(top, [...(rows.get(top) ?? []), a]); } const two = all.filter((a) => { range.selectNodeContents(a); return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1; }).map((a) => a.textContent.trim()); return { links: all.length, across: Math.max(...[...rows.values()].map((r) => r.length)), rows: rows.size, two, navWide: Math.round(nav.clientWidth), over: nav.scrollWidth - nav.clientWidth, page: document.documentElement.scrollWidth - innerWidth, longest: Math.round(Math.max(...all.map((a) => { range.selectNodeContents(a); return range.getBoundingClientRect().width; }))) }; });
  console.log(name, width, comfort ? 'big' : '', JSON.stringify(says));
  if ([768, 1280].includes(width) && !comfort) await page.locator('.foot-in').screenshot({ path: `${out}/${name}-${width}.png` });
  await context.close();
}
await browser.close();
