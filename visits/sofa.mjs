// The prices page: how much of the drawing (a bubble, hair) lies under the letters of its heading and the line below, by width and height
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const judge = await (await browser.newContext()).newPage();
const COUNT = async ({ png, boxes }) => { const bits = await createImageBitmap(await (await fetch(png)).blob()), c = new OffscreenCanvas(bits.width, bits.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bits, 0, 0); let bad = 0, all = 0; for (const b of boxes) { const w = Math.max(1, Math.round(b.w)), h = Math.max(1, Math.round(b.h)), d = g.getImageData(Math.round(b.x), Math.round(b.y), w, h).data; for (let i = 0; i < d.length; i += 4) { const [r, gr, bl] = [d[i], d[i + 1], d[i + 2]]; all++; if (!(r > 215 && gr > 140 && bl > 110) || (r > 248 && gr > 244 && bl > 222)) bad++; } } return [bad, all]; };
const words = () => { const boxes = []; for (const el of [document.getElementById('plans-title'), document.querySelector('.sofa-lead')]) { if (!el?.checkVisibility()) continue; const range = document.createRange(); range.selectNodeContents(el); for (const r of range.getClientRects()) { const cut = parseFloat(getComputedStyle(el).fontSize) * 0.16; if (r.width > 4) boxes.push({ x: r.left, y: r.top + cut, w: r.width, h: Math.max(4, r.height - 2 * cut) }); } } return boxes; };
let looks = 0;
for (const [what, more] of [['ordinary', {}], ['bigger', { big: true }]]) for (const height of [600, 673, 700, 740, 768, 834, 1024]) { const row = [];
  for (const width of [720, 768, 841, 920, 980, 1000, 1024, 1064, 1080, 1111, 1112, 1180, 1280, 1500, 1536, 1920]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', serviceWorkers: 'block', reducedMotion: 'reduce', bypassCSP: true }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
    if (more.big) await context.addInitScript(() => localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: 'big' })));
    const page = await context.newPage(); await page.goto(site + '/plans'); await page.evaluate(() => document.fonts.ready); await page.waitForSelector('.sofa[data-drawn]').catch(() => {}); await wait(350);
    const boxes = await page.evaluate(words); if (what === 'ordinary' && ([1000, 1024, 1111].includes(width) && [700, 768].includes(height) || [720, 841, 980].includes(width) && [600, 673].includes(height) || width === 1536 && height === 1024)) await page.screenshot({ path: `${out}/${width}x${height}.jpg`, type: 'jpeg', quality: 55 });
    await page.addStyleTag({ content: '#plans-title, .sofa-lead { color: transparent !important; }' }); await wait(120);
    const [bad] = await judge.evaluate(COUNT, { png: `data:image/png;base64,${(await page.screenshot()).toString('base64')}`, boxes }); const low = await page.evaluate(() => { const keys = [...document.querySelectorAll('.seat > .btn')].filter((k) => k.offsetParent).map((k) => k.getBoundingClientRect().bottom); return Math.round(Math.max(...keys) - innerHeight); }); row.push(`${width}:${bad}${low > 0 ? `(keys ${low} below)` : ''}`); looks++; await context.close();
  } console.log(what, `high ${height}`, row.join(' ')); }
console.log(looks, 'looks'); await browser.close();
