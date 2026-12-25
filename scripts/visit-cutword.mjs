// Which element cuts "pressure" and "movement" in two on a phone, at the fullest Easier reading
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`CUT ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 1500)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const c = await chromium.launch();
for (const [path, word] of [['/watch/why-do-your-feet-get-pins-and-needles', 'pressure'], ['/watch/why-does-your-tummy-rumble', 'movement'], ['/watch/why-do-cats-purr', 'purr'], ['/watch/volcano', 'volcano']]) for (const width of [320, 360, 390]) {
  const context = await c.newContext({ viewport: { width, height: 844 }, locale: 'en-GB', baseURL: site });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify({ font: 'opendyslexic', size: '3', space: '3' })); });
  const page = await context.newPage(); await page.goto(path, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
  say(`${path} ${width}`, await page.evaluate((w) => { const found = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/[\p{L}'-]{5,}/gu)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const tops = new Set([...r.getClientRects()].filter((b) => b.width > 1).map((b) => Math.round(b.top))); if (tops.size > 1 && n.parentElement.checkVisibility()) { const box = n.parentElement.closest('p, li, h1, h2, h3, a, button') ?? n.parentElement, s = getComputedStyle(box); found.push(`"${m[0]}" in ${n.parentElement.tagName}.${n.parentElement.className || n.parentElement.parentElement.className} (${s.visibility}) ${Math.round(box.getBoundingClientRect().width)} wide, letters ${s.fontSize}, seen ${s.visibility === 'visible' && s.opacity > 0}`); } }
    return found.slice(0, 8).join(' ; ') || 'none cut'; }, word));
  if (width === 390) { await page.screenshot({ path: `${out}/${word}.jpg`, type: 'jpeg', quality: 70 }); say(`${path} fit`, await page.evaluate(FIT)); }
  await context.close();
}
await c.close(); process.exit(0);
