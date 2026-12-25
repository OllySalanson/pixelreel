// On live, pressing nothing that makes a reel. Feed me yours: is every edge of every photo shown before anybody is asked whether a name is covered, is nothing sent till they press, and does a reel come of it? And a fire or a smell of gas typed in the box.
import { browserOf, closeAll, sleep } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], browser = await browserOf(), here = { url: 'https://pixelreel.pro' }; mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, SMALL = { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }, LAPTOP = { viewport: { width: 1280, height: 800 } };
const fresh = async (size) => { const context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.route(/google-analytics|googletagmanager/, (x) => x.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await context.route('**/try', (x) => (x.request().method() === 'POST' ? x.abort() : x.continue())); return context; };
const said = (ok, what) => console.log(`SIXTEEN ${ok ? 'right' : 'WRONG'} ${what}`);
const EDGES = [['#ff0000', '#0000ff', '#00ff00', '#ff00ff'], ['#ff8000', '#00ffff', '#804000', '#8000ff'], ['#008080', '#c000c0', '#808000', '#4040c0']];   // left, right, top, foot, of each page
const photo = (page, [w, h], n) => page.evaluate(async ([w, h, colours]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), t = Math.round(Math.min(w, h) * 0.1); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let y = t * 1.6; y < h - t * 1.4; y += t * 0.8) g.fillRect(t * 1.6, y, w - t * 3.2, t * 0.25);
  [[0, 0, t, h], [w - t, 0, t, h], [t, 0, w - 2 * t, t], [t, h - t, w - 2 * t, t]].forEach((r, i) => { g.fillStyle = colours[i]; g.fillRect(...r); }); return c.toDataURL('image/png').split(',')[1];
}, [w, h, EDGES[n]]).then((data) => ({ name: `page-${n + 1}.png`, mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }));
/** How much of each colour's own bar is seen: its pixels over the box they lie in, and that box. */
const seen = async (page, shot, count) => page.evaluate(async ([data, all]) => {
  const bits = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (x) => x.charCodeAt(0))], { type: 'image/png' })), c = Object.assign(document.createElement('canvas'), { width: bits.width, height: bits.height }), g = c.getContext('2d'); g.drawImage(bits, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
  return all.map((bars) => bars.map((hex) => { const want = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - want[0]) + Math.abs(d[i + 1] - want[1]) + Math.abs(d[i + 2] - want[2]) < 60) { const p = i / 4, x = p % c.width, y = (p - x) / c.width; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return n ? { share: Math.round(100 * n / ((x1 - x0 + 1) * (y1 - y0 + 1))), w: x1 - x0 + 1, h: y1 - y0 + 1 } : null; }));
}, [shot.toString('base64'), EDGES.slice(0, count)]);
const feed = async (name, size, sizes, { url = here.url, go = false, want = 'film' } = {}) => {
  const context = await fresh(size), page = await context.newPage(); page.setDefaultTimeout(20000); let sent = 0; page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/try') sent++; });
  await page.goto(url); await sleep(2500); const mine = page.locator('.munch-yours:visible').first();
  if (!await mine.count()) { await page.locator('#munch-ask').click(); await mine.waitFor({ timeout: 40000 }); }
  await mine.scrollIntoViewIfNeeded(); await sleep(400); const files = await Promise.all(sizes.map((s, i) => photo(page, s, i))), chooser = page.waitForEvent('filechooser'); await mine.click(); await (await chooser).setFiles(files); await page.locator('.munch-go:visible').waitFor(); await sleep(2500);
  const shot = await page.screenshot({ path: `${out}/${name}.png` }), bars = await seen(page, shot, sizes.length), asks = (await page.locator('#munch-bubble').innerText()).replace(/\s+/g, ' ').slice(0, 120);
  // a bar is whole where nothing stands on it, and each of a page's bars is as long as the page is, by its own shape
  const whole = bars.every(([l, r, t, f], i) => [l, r, t, f].every((b) => b && b.share > 78) && Math.abs(l.h - r.h) <= 2 && Math.abs((r.w && l.h) / ((t.w + l.w + r.w)) - sizes[i][1] / sizes[i][0]) < 0.12 * sizes[i][1] / sizes[i][0]);
  said(whole && sent === 0, `${name}: "${asks}"; edges ${bars.map((page) => page.map((b) => (b ? `${b.share}%` : 'NOT SEEN')).join(' ')).join(' | ')}; sent before the press ${sent}`);
  if (go) {
    await page.locator('.munch-go:visible').click(); let ended = null; for (let i = 0; i < 160 && !ended; i++) { await sleep(500); ended = /\/r\//.test(page.url()) ? 'its own page' : await page.locator('.munch-see:visible').count() ? 'film' : null; }
    await sleep(1500); await page.screenshot({ path: `${out}/${name}-after.png` }); const words = (await page.locator(ended === 'film' ? '#munch' : 'main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160), ring = await page.locator('a[href^="tel:"]:visible').count(); said(ended === want && sent === 1 && (want === 'film' || ring > 0), `${name}, fed: ends at ${ended}, sent ${sent}, numbers to ring ${ring}: "${words}"`);
  }
  await context.close();
};
const typed = async () => {
  const context = await fresh(PHONE), page = await context.newPage(); await page.goto(here.url); await sleep(1800);
  for (const [words, want] of [['my kitchen is on fire', /Get out, stay out and call\s999/], ['i can smell gas', /0800\s111\s999/], ['the chip pan is on fire', /Never throw water/], ['someone is breaking into my house', /999 now and ask for the police/], ['there was a loud bang and my boiler is on fire', /999/], ['how do fire engines work', null], ['what does this gas bill mean', null], ['why does my boiler bang when it starts up', null]]) {
    await page.locator('#mynotes-box').fill(words); await sleep(1700); const over = await page.evaluate(() => [...document.querySelectorAll('.urgent, [id$="-urgent"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' ')); if (want && /kitchen|gas/.test(words)) await page.screenshot({ path: `${out}/typed-${words.split(' ')[1]}-${words.split(' ').at(-1)}.png` });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)); said((want ? want.test(over) : !over) && wide === 0, `typed "${words}": ${over.slice(0, 200) || 'nothing over the box'}`);
  }
  await context.close();
};
const pages = async () => { for (const [name, size] of [['phone', PHONE], ['laptop', LAPTOP]]) { const context = await fresh(size), page = await context.newPage(); await page.goto(here.url); await sleep(2000);
  const line = (await page.evaluate(() => [...document.querySelectorAll('.mynotes-get, .hero-in p, #make p')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText).join(' '))).replace(/\s+/g, ' '); said(/Pixel Reel turns anything wordy into a short cartoon/.test(line), `${name}: the front page's line: "${line.slice(0, 110)}"`);
  await page.goto(`${here.url}/yours`); await sleep(2500); const yours = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 130), wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)); await page.screenshot({ path: `${out}/yours-${name}.png` }); said(/No reels here yet/.test(yours) && wide === 0, `${name}: Your reels with none: "${yours}", ${wide} off the side`); await context.close(); } };
const jobs = [() => feed('sideways-phone', PHONE, [[1600, 900]]), () => feed('three-phone', PHONE, [[900, 1270], [900, 1270], [900, 1270]]), () => feed('three-laptop', LAPTOP, [[900, 1270], [900, 1270], [900, 1270]]), () => feed('tall-phone', PHONE, [[900, 2200]]), typed, pages];
await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift());) await job().catch((e) => console.log(`SIXTEEN WRONG stopped: ${e.message.split('\n').slice(0, 3).join(' ')} ${e.stack.match(/batch-four\.mjs:\d+/g)?.at(-1)}`)); }));
await closeAll(); process.exit(0);
