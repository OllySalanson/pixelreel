import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
// a reader's own spacing over the page's (WCAG 1.4.12): what is cut off, laid over another's words, or off the side, that was not before
const SPACED = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
const LOOK = () => {
  const cut = [], range = document.createRange(), words = [], tree = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''}`;
  while (tree.nextNode()) {
    const node = tree.currentNode, el = node.parentElement; if (!node.data.trim() || el.closest('script, style, svg, noscript, .sr-only, template, [aria-hidden="true"]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    range.selectNodeContents(node); const says = node.data.trim().replace(/\s+/g, ' ').slice(0, 36);
    for (const r of range.getClientRects()) {
      if (r.width < 3 || r.height < 5) continue;
      if (r.right > document.documentElement.clientWidth + 1 || r.left < -1) { let up = el, held = false; while (up && up !== document.body) { if (['auto', 'scroll'].includes(getComputedStyle(up).overflowX)) held = true; up = up.parentElement; } if (!held) cut.push(`off the side ${name(el)} "${says}"`); }
      for (let up = el; up && up !== document.body; up = up.parentElement) { const style = getComputedStyle(up); if (!/hidden|clip/.test(style.overflowX + style.overflowY)) continue; const box = up.getBoundingClientRect(), mid = r.height * 0.22; if (box.width < 3) break; if (/hidden|clip/.test(style.overflowY) && (r.bottom - mid > box.bottom + 1 && r.top < box.bottom || r.top + mid < box.top - 1 && r.bottom > box.top) || /hidden|clip/.test(style.overflowX) && (r.right > box.right + 2 && r.left < box.right)) cut.push(`cut by ${name(up)} ${name(el)} "${says}"`); break; }
      const x = r.left + r.width / 2, y = r.top + r.height / 2; words.push({ el, says, l: r.left, t: r.top + r.height * 0.25, r: r.right, b: r.bottom - r.height * 0.25 });
    }
  }
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) { const a = words[i], b = words[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue; if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 6 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3) cut.push(`over each other ${name(a.el)} "${a.says}" and ${name(b.el)} "${b.says}"`); }
  const side = document.documentElement.scrollWidth - innerWidth; if (side > 0) cut.push(`page wider by ${side}`);
  return [...new Set(cut)];
};
const pages = [['home', '/'], ['wall', '/examples'], ['how', '/how'], ['prices', '/plans'], ['answer', '/watch/why-does-popcorn-pop'], ['claude', '/claude'], ['press', '/press'], ['privacy', '/privacy'], ['terms', '/terms'], ['bank', '/bank'], ['yours', '/yours'], ['lost', '/not-a-page'], ['easier', '/terms', '.foot-key[data-open="comfort"]'], ['country', '/terms', '.foot-key[data-open="place"]']];
for (const [shape, width, height] of [['phone', 390, 844], ['small', 320, 640], ['laptop', 1280, 800]]) for (const [name, path, open] of pages) {
  const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(9000);
  try {
    await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await wait(400); if (open) { await page.locator(open).first().click(); await wait(400); }
    const before = new Set(await page.evaluate(LOOK)); await page.addStyleTag({ content: SPACED }); await wait(500); const after = (await page.evaluate(LOOK)).filter((one) => !before.has(one));
    console.log(shape, name, before.size ? `(before: ${[...before].slice(0, 3).join('; ')})` : '', after.length ? `NEW ${after.length}: ${after.slice(0, 7).join('; ')}` : 'nothing');
    if (after.length) await page.screenshot({ path: `${out}/${shape}-${name}.jpg`, type: 'jpeg', quality: 55, fullPage: !open && !['wall', 'home'].includes(name) });
  } catch (error) { console.log(shape, name, 'MISSED', error.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
