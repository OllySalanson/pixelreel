import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms)), axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const WORDS = () => {
  const found = [], tree = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (tree.nextNode()) {
    const node = tree.currentNode, el = node.parentElement; if (!node.data.trim() || el.closest('script, style, noscript, .sr-only, template') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(el); let fade = 1, clip = false; for (let up = el; up; up = up.parentElement) { const s = getComputedStyle(up); fade *= Number(s.opacity); if (/inset\(50%/.test(s.clipPath)) clip = true; } if (clip || fade < 0.05) continue;
    range.selectNodeContents(node); const size = parseFloat(style.fontSize), bold = Number(style.fontWeight) >= 700, off = Boolean(el.closest('[disabled], [aria-disabled="true"]'));
    for (const r of range.getClientRects()) if (r.width > 3 && r.height > 5) found.push({ says: node.data.trim().replace(/\s+/g, ' ').slice(0, 40), at: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''}`, color: el.closest('svg') ? style.fill : style.color, fade, off: off || (el.closest('svg') && style.stroke !== 'none'), big: size >= 24 || bold && size >= 18.66, size: Math.round(size), x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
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
const judge = await (await browser.newContext()).newPage(), faults = new Map(), faint = new Map(); let looked = 0, words = 0;
const look = async (page, name) => {
  await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 45 }); looked += 1;
  await page.evaluate(axe); const said = await page.evaluate(() => axe.run(document, { resultTypes: ['violations'], runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }));
  for (const rule of said.violations) for (const node of rule.nodes) { const key = `${rule.impact} ${rule.id} | ${String(node.target).slice(0, 90)} | ${(node.any[0]?.message ?? node.all[0]?.message ?? node.none[0]?.message ?? '').replace(/\s+/g, ' ').slice(0, 170)}`; faults.set(key, [...(faults.get(key) ?? []), name]); }
  const scope = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (!d) return null; const r = d.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: Math.min(r.height, innerHeight) }; });
  const list = (await page.evaluate(WORDS)).filter((word) => word.y >= 0 && !/Skip to/.test(word.says)), mine = scope ? list.filter((word) => word.x >= scope.x && word.x + word.w <= scope.x + scope.w && word.y >= scope.y && word.y + word.h <= scope.y + scope.h) : list; words += mine.length;
  const style = await page.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; } svg text { fill: transparent !important; stroke: none !important; } ::placeholder { color: transparent !important; }' }); await wait(150);
  const png = `data:image/png;base64,${(await page.screenshot({ fullPage: true })).toString('base64')}`; await style.evaluate((el) => el.remove());
  for (const bad of await judge.evaluate(JUDGE, { png, words: mine })) { const key = `${bad.at} "${bad.says}" ${bad.size}px`, was = faint.get(key); faint.set(key, { ...(was && was.tenth < bad.tenth ? was : bad), where: [...(was?.where ?? []), name] }); }
};
const step = async (name, act) => { try { await act(); } catch (error) { console.log('MISSED', name, error.message.split('\n')[0]); } };
for (const paper of ['', 'night']) for (const [shape, width, height] of [['phone', 390, 844], ['laptop', 1280, 800]]) {
  const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  if (paper) await context.addInitScript((value) => localStorage.setItem('pixelreel-comfort', JSON.stringify({ paper: value })), paper);
  const page = await context.newPage(), at = (name) => `${paper || 'day'}-${shape}-${name}`; page.setDefaultTimeout(12000); let made = null;
  await step(at('sign-in'), async () => { await page.goto(`${site}/account/google?back=%2Fyou`); await page.fill('input[name=email]', `pat${shape}${paper}${Date.now().toString(36)}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/you'); await wait(900); await look(page, at('you')); });
  await step(at('yours-empty'), async () => { await page.goto(`${site}/yours`); await wait(900); await look(page, at('yours-empty')); });
  await step(at('home-in'), async () => { await page.goto(`${site}/`); await page.waitForSelector('html[data-account=in]'); await wait(900); await look(page, at('home-in')); });
  await step(at('menu'), async () => {
    await page.locator('.top-account').focus(); await page.keyboard.press('Enter'); await page.waitForSelector('#person-menu:not([hidden])'); await wait(400); await look(page, at('menu'));
    const state = () => page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return `${a.tagName}.${a.className || a.id} "${(a.getAttribute('aria-label') ?? a.textContent).trim().replace(/\\s+/g, ' ').slice(0, 40)}" seen ${r.top >= 0 && r.bottom <= innerHeight && r.width > 0} expanded ${document.querySelector('.top-account').getAttribute('aria-expanded')}`; });
    const path = [await state()]; for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); path.push(await state()); } console.log('KEYS', at('menu'), JSON.stringify(path)); await page.locator('.top-account').focus(); await page.keyboard.press('Escape'); await wait(200); console.log('ESCAPE', at('menu'), await page.evaluate(() => document.getElementById('person-menu').hidden), await state());
  });
  await step(at('waiting'), async () => { await page.fill('#mynotes-box', 'how does a tent zip close so tightly'); await wait(500); await page.click('#mynotes-make'); await page.waitForURL(/\/r\//); made = page.url().split(/[?#]/)[0]; await wait(700); await look(page, at('waiting')); });
  await step(at('ready'), async () => { await page.waitForFunction(() => document.querySelector('.reel') && !document.querySelector('[data-made]') === false || [...document.querySelectorAll('.reel button')].some((b) => /^Play/.test(b.getAttribute('aria-label') ?? b.textContent) && b.checkVisibility()), null, { timeout: 45000 }); await wait(1500); await look(page, at('ready')); });
  await step(at('sheet'), async () => { await page.goto(`${made}/sheet`); await wait(900); await look(page, at('sheet')); });
  await step(at('yours'), async () => { await page.goto(`${site}/yours`); await wait(1200); await look(page, at('yours')); });
  await step(at('edit'), async () => { await page.getByRole('button', { name: /^Edit/ }).first().click(); await wait(500); await look(page, at('edit')); console.log('EDIT', at('edit'), JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#mine button, #mine a, #mine input')].filter((b) => b.checkVisibility()).map((b) => { const r = b.getBoundingClientRect(); return `${(b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 50)} ${Math.round(r.width)}x${Math.round(r.height)}`; })))); });
  await step(at('rename'), async () => { await page.locator('#mine button').filter({ hasText: /name/i, visible: true }).first().click(); await wait(400); await look(page, at('rename')); await page.keyboard.press('Escape'); await wait(300); console.log('RENAME ESC', at('rename'), await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.textContent.trim().slice(0, 40)}`)); });
  await step(at('delete'), async () => { await page.goto(`${site}/yours`); await wait(900); await page.getByRole('button', { name: /^Edit/ }).first().click(); await wait(300); await page.locator('#mine button').filter({ hasText: /^Delete/, visible: true }).first().click(); await wait(400); await look(page, at('delete')); });
  await step(at('close'), async () => { await page.goto(`${site}/you`); await wait(900); await page.getByText('Delete account', { exact: true }).filter({ visible: true }).first().click(); await wait(600); await look(page, at('close')); });
  await step(at('plans-in'), async () => { await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(900); await look(page, at('plans-in')); });
  await step(at('pay-step'), async () => { await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('#till-pay:not([hidden])'); await wait(700); await look(page, at('pay-step')); });
  await step(at('friend'), async () => { const other = await browser.newContext({ viewport: { width, height }, bypassCSP: true, locale: 'en-GB', serviceWorkers: 'block', reducedMotion: 'reduce' }); await other.route(/google-analytics|googletagmanager/, (route) => route.abort()); if (paper) await other.addInitScript((value) => localStorage.setItem('pixelreel-comfort', JSON.stringify({ paper: value })), paper); const friend = await other.newPage(); await friend.goto(made); await wait(1500); await look(friend, at('friend')); await other.close(); });
  await context.close();
}
console.log(looked, 'looks,', words, 'lines,', faults.size, 'faults,', faint.size, 'too faint'); for (const [key, at] of [...faults].sort()) console.log('FAULT', key, '|', at.length, at.slice(0, 4).join(' ')); for (const [key, bad] of [...faint].sort((a, b) => a[1].tenth - b[1].tenth)) console.log('FAINT', bad.tenth, bad.middle, 'of', bad.need, key, '|', bad.where.length, bad.where.slice(0, 4).join(' '));
await browser.close();
