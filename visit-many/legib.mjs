import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
// every line of words against what is really painted behind it: the page is taken without its words, and each word's own colour set against the pixels where it stands
const WORDS = () => {
  const found = [], tree = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (tree.nextNode()) {
    const node = tree.currentNode, el = node.parentElement; if (!node.data.trim() || el.closest('script, style, noscript, .sr-only, template') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(el); let fade = 1, clip = false; for (let up = el; up; up = up.parentElement) { const s = getComputedStyle(up); fade *= Number(s.opacity); if (/inset\(50%/.test(s.clipPath)) clip = true; } if (clip || fade < 0.05) continue;
    range.selectNodeContents(node); const size = parseFloat(style.fontSize), bold = Number(style.fontWeight) >= 700, off = Boolean(el.closest('[disabled], [aria-disabled="true"]'));
    for (const r of range.getClientRects()) if (r.width > 3 && r.height > 5) found.push({ says: node.data.trim().replace(/\s+/g, ' ').slice(0, 40), at: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''}`, color: el.closest('svg') ? style.fill : style.color, fade, off, big: size >= 24 || bold && size >= 18.66, size: Math.round(size), x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
  }
  return found;
};
const JUDGE = async ({ png, words }) => {
  const image = await createImageBitmap(await (await fetch(png)).blob()), canvas = new OffscreenCanvas(image.width, image.height), pen = canvas.getContext('2d', { willReadFrequently: true }); pen.drawImage(image, 0, 0);
  const light = ([r, g, b]) => { const [x, y, z] = [r, g, b].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x + 0.7152 * y + 0.0722 * z; }, ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), bad = [];
  for (const word of words) {
    const x = Math.max(0, Math.round(word.x)), y = Math.max(0, Math.round(word.y + word.h * 0.15)), w = Math.min(image.width - x, Math.round(word.w)), h = Math.min(image.height - y, Math.round(word.h * 0.7)); if (w < 2 || h < 2) continue;
    const colour = (word.color.match(/[\d.]+/g) ?? []).map(Number); if (colour.length < 3) continue; const alpha = (colour[3] ?? 1) * word.fade, data = pen.getImageData(x, y, w, h).data, all = [];
    for (let i = 0; i < data.length; i += 4 * 3) { const back = [data[i], data[i + 1], data[i + 2]], front = back.map((v, k) => v * (1 - alpha) + colour[k] * alpha); all.push(ratio(light(front), light(back))); }
    all.sort((a, b) => a - b); const tenth = all[Math.floor(all.length * 0.1)], middle = all[Math.floor(all.length / 2)], need = word.big ? 3 : 4.5; if (tenth < need && !word.off) bad.push({ ...word, tenth: Number(tenth.toFixed(2)), middle: Number(middle.toFixed(2)), need });
  }
  return bad;
};
const pages = [['home', '/'], ['wall', '/examples'], ['how', '/how'], ['prices', '/plans'], ['answer', '/watch/why-does-popcorn-pop'], ['answer2', '/watch/why-is-space-dark-if-the-sun-is-so-bright'], ['claude', '/claude'], ['press', '/press'], ['privacy', '/privacy'], ['terms', '/terms'], ['bank', '/bank'], ['credits', '/credits'], ['yours', '/yours'], ['app', '/app'], ['lost', '/not-a-page'], ['easier', '/terms', '.foot-key[data-open="comfort"]'], ['country', '/terms', '.foot-key[data-open="place"]']];
const judge = await (await browser.newContext()).newPage(), all = new Map(); let looked = 0, words = 0;
const turns = ['', 'blue', 'peach', 'rose', 'lilac', 'night'].flatMap((paper) => [['phone', 390, 844], ['laptop', 1280, 800]].flatMap((shape) => pages.map((one) => [paper, ...shape, ...one])));
const one = async ([paper, shape, width, height, name, path, open]) => {
  const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  if (paper) await context.addInitScript((value) => localStorage.setItem('pixelreel-comfort', JSON.stringify({ paper: value })), paper);
  const page = await context.newPage(); page.setDefaultTimeout(9000);
  try {
    await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 40)); } scrollTo(0, 0); }); await wait(500); if (open) { await page.locator(open).first().click(); await wait(400); }
    const list = open ? (await page.evaluate(WORDS)).filter((word) => word.y >= 0) : await page.evaluate(WORDS), scope = open ? await page.evaluate(() => { const r = document.querySelector('dialog[open]').getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: Math.min(r.height, innerHeight) }; }) : null;
    const mine = scope ? list.filter((word) => word.x >= scope.x && word.x + word.w <= scope.x + scope.w && word.y >= scope.y && word.y + word.h <= scope.y + scope.h) : list;
    await page.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; } svg text { fill: transparent !important; stroke: none !important; } ::placeholder { color: transparent !important; }' }); await wait(200);
    const png = `data:image/png;base64,${(await page.screenshot({ fullPage: true })).toString('base64')}`; looked += 1; words += mine.length;
    for (const bad of await judge.evaluate(JUDGE, { png, words: mine })) { const key = `${bad.at} "${bad.says}" ${bad.size}px`, was = all.get(key); if (!was || bad.tenth < was.tenth) all.set(key, { ...bad, where: [...(was?.where ?? []), `${paper || 'day'}-${shape[0]}-${name}`] }); else was.where.push(`${paper || 'day'}-${shape[0]}-${name}`); }
  } catch (error) { console.log('MISSED', paper, shape, name, error.message.split('\n')[0]); }
  await context.close();
};
await Promise.all([1, 2, 3, 4].map(async () => { while (turns.length) await one(turns.shift()); }));
console.log(looked, 'looks,', words, 'lines of words,', all.size, 'too faint'); for (const [key, bad] of [...all].sort((a, b) => a[1].tenth - b[1].tenth)) console.log(bad.tenth, bad.middle, 'of', bad.need, key, '|', bad.where.length, bad.where.slice(0, 4).join(' '));
await browser.close();
