import { chromium } from 'playwright';
import { LASTING } from '../service/lasting.mjs';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
// a word that stands on two lines, cut where nobody would cut it: at a hyphen, a dash or a slash it may go over
const CUT = () => {
  const found = [], tree = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (tree.nextNode()) {
    const node = tree.currentNode, el = node.parentElement; if (!node.data.trim() || el.closest('script, style, svg, noscript, .sr-only, [hidden], template') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    for (const { 0: word, index } of node.data.matchAll(/[\p{L}\p{N}'’.]{3,}/gu)) { range.setStart(node, index); range.setEnd(node, index + word.length); const rows = new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 6))); if (rows.size > 1) found.push(`${word} (${el.closest('[class]')?.className.toString().split(' ')[0]} ${el.tagName.toLowerCase()} ${Math.round(parseFloat(getComputedStyle(el).fontSize))}px in ${Math.round(el.getBoundingClientRect().width)})`); }
  }
  return [...new Set(found)];
};
const pages = ['/', '/examples', '/how', '/plans', '/claude', '/press', '/privacy', '/terms', '/not-a-page', ...LASTING.map((name) => `/watch/${name}`)], all = new Map(); let looked = 0;
for (const [kind, width, comfort] of [['big390', 390, { font: 'opendyslexic', size: '3', space: '3' }], ['big360', 360, { font: 'opendyslexic', size: '3', space: '3' }], ['big320', 320, { font: 'opendyslexic', size: '3', space: '3' }], ['wide390', 390, { size: '2', space: '3' }]]) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((kept) => localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)), comfort);
  const turn = [...pages]; await Promise.all([1, 2, 3].map(async () => { const page = await context.newPage(); page.setDefaultTimeout(15000); while (turn.length) { const path = turn.shift(); try { await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await wait(350); const cut = await page.evaluate(CUT); looked++; for (const one of cut) { const key = `${kind} ${one}`; all.set(key, [...(all.get(key) ?? []), path]); } } catch (err) { console.log(kind, path, 'FELL', err.message.split('\n')[0]); } } }));
  await context.close();
}
console.log(looked, 'pages looked at'); for (const [key, where] of all) console.log(key, where.length, where.slice(0, 2).join(' '));
await browser.close();
