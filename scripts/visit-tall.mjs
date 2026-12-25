// Headings in OpenDyslexic: how many have lines that run into each other, at which widths, and what of the front page is on the first screen
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`TALL ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 1200)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const c = await chromium.launch(), PAGES = ['/', '/examples', '/how', '/yours', '/claude', '/app', '/press', '/bank', '/watch/volcano', '/r/aaaaaaaaaaaaaaaa', '/privacy', '/about'];
for (const [w, h] of [[320, 640], [390, 780], [820, 1100], [1280, 800], [1366, 650], [1920, 1000]]) {
  const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', baseURL: site });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify({ font: 'opendyslexic' })); });
  let touch = 0, wrapped = 0; const which = [];
  for (const path of PAGES) {
    const page = await context.newPage(); page.on('pageerror', (e) => say('page error', `${path} ${e.message}`)); const answer = await page.goto(path, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
    const found = await page.evaluate(() => { const list = [];
      for (const el of document.querySelectorAll('h1, h2, h3, a, button, legend, strong, span, p, li')) {
        if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 6)) continue;
        const range = document.createRange(); const text = [...el.childNodes].find((n) => n.nodeType === 3 && n.data.trim().length > 6); range.selectNodeContents(text);
        const tops = [...new Set([...range.getClientRects()].map((r) => Math.round(r.top)))], style = getComputedStyle(el), size = parseFloat(style.fontSize), lead = parseFloat(style.lineHeight) / size;
        if (tops.length > 1 && style.fontFamily.includes('OpenDyslexic')) list.push([lead, el.closest('h1, h2, h3') ? 'heading' : 'words', `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ''}`, text.data.trim().slice(0, 24)]);
      } return list; });
    wrapped += found.length; const close = found.filter(([lead]) => lead < 1.3); touch += close.length; which.push(...close.map(([lead, , tag, words]) => `${path} ${tag} ${lead.toFixed(2)} "${words}"`));
    if (path === '/') { say(`front ${w}x${h}`, await page.evaluate(() => { const at = (q) => { const el = [...document.querySelectorAll(q)].find((e) => e.checkVisibility()); return el ? Math.round(el.getBoundingClientRect().bottom) : null; }; return `heading ends ${at('h1')}, box ends ${at('#make textarea, #make .mynotes-box')}, key ends ${at('.mynotes-make')}, of ${innerHeight}`; })); await page.screenshot({ path: `${out}/front-${w}.jpg`, type: 'jpeg', quality: 72 }); }
    if (['/app', '/examples', '/r/aaaaaaaaaaaaaaaa', '/claude'].includes(path) && [320, 1280].includes(w)) await page.screenshot({ path: `${out}/${path.split('/')[1]}-${w}.jpg`, type: 'jpeg', quality: 66 });
    if ([320, 1280].includes(w) && ['/', '/examples', '/app'].includes(path)) say(`fit ${path} ${w}`, await page.evaluate(FIT));
    if (!answer.ok() && !path.startsWith('/r/')) say('status', `${path} ${answer.status()}`);
    await page.close();
  }
  say(`${w}x${h}`, `${touch} of ${wrapped} things on two lines or more run into each other: ${which.slice(0, 12).join(' ; ')}`);
  await context.close();
}
for (const [w, h] of [[1366, 650], [1280, 720], [1366, 768], [390, 780]]) { const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', baseURL: site }); await context.route(/google|doubleclick/, (r) => r.abort());
  for (const font of ['lexend', 'opendyslexic']) { const page = await context.newPage(); await page.addInitScript((font) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify({ font })); }, font); await page.goto('/privacy', { waitUntil: 'load' }); await page.waitForTimeout(700); const key = page.locator('button[data-reel]:visible, button[data-reels]:visible, a[data-reel]:visible').first(); if (!await key.count()) { say('theatre', 'no key'); continue; } await key.click(); await page.waitForTimeout(1500);
    say(`theatre ${w}x${h} ${font}`, await page.evaluate(() => { const box = document.querySelector('.theatre'); return `scrolls ${box.scrollHeight - box.clientHeight} | name "${box.querySelector('h2').textContent}" ${Math.round(box.querySelector('h2').getBoundingClientRect().height)} tall`; })); if (font === 'opendyslexic') await page.screenshot({ path: `${out}/theatre-${w}x${h}.jpg`, type: 'jpeg', quality: 60, scale: 'css' }); await page.close(); } await context.close(); }
await c.close(); process.exit(0);
