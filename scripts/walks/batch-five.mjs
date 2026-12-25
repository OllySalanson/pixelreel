// The front page's way to one's own letter, as it was: Dracula's letter, Now do mine, a photo. is every edge of every photo shown before anybody is asked whether a name is covered, is nothing sent till they press, and does a reel come of it? And a fire or a smell of gas typed in the box.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], browser = await browserOf(), base = 9200 + 6 * (Math.floor(Date.now() / 1000) % 30), ALL = { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '50/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100' }; mkdirSync(out, { recursive: true });
const here = await stand(base, ALL), hurt = await stand(base + 3, { ...ALL, PIXELREEL_FLOW_MADE: 'child' });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, SMALL = { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }, LAPTOP = { viewport: { width: 1280, height: 800 } };
const said = (ok, what) => console.log(`FIVE ${ok ? 'right' : 'WRONG'} ${what}`);
const EDGES = [['#ff0000', '#0000ff', '#00ff00', '#ff00ff'], ['#ff8000', '#00ffff', '#804000', '#8000ff'], ['#008080', '#ff0080', '#808000', '#4040c0']];   // left, right, top, foot, of each page
const photo = (page, [w, h], n) => page.evaluate(async ([w, h, colours]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), t = Math.round(Math.min(w, h) * 0.05); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let y = t * 3; y < h - t * 2; y += t * 1.6) g.fillRect(t * 3, y, w - t * 6, t * 0.5);
  [[0, 0, t, h], [w - t, 0, t, h], [t, 0, w - 2 * t, t], [t, h - t, w - 2 * t, t]].forEach((r, i) => { g.fillStyle = colours[i]; g.fillRect(...r); }); return c.toDataURL('image/png').split(',')[1];
}, [w, h, EDGES[n]]).then((data) => ({ name: `page-${n + 1}.png`, mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }));
/** How much of each colour's own bar is seen: its pixels over the box they lie in, and that box. */
const seen = async (page, shot, count) => page.evaluate(async ([data, all]) => {
  const bits = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (x) => x.charCodeAt(0))], { type: 'image/png' })), c = Object.assign(document.createElement('canvas'), { width: bits.width, height: bits.height }), g = c.getContext('2d'); g.drawImage(bits, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
  return all.map((bars) => bars.map((hex) => { const want = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - want[0]) + Math.abs(d[i + 1] - want[1]) + Math.abs(d[i + 2] - want[2]) < 60) { const p = i / 4, x = p % c.width, y = (p - x) / c.width; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return n ? { share: Math.round(100 * n / ((x1 - x0 + 1) * (y1 - y0 + 1))), w: x1 - x0 + 1, h: y1 - y0 + 1 } : null; }));
}, [shot.toString('base64'), EDGES.slice(0, count)]);
const feed = async (name, size, sizes, { url = here.url, go = false, want = 'film' } = {}) => {
  const context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(20000); let sent = 0; page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/try') sent++; });
  await page.goto(url); await sleep(2500); const mine = page.locator('.munch-yours:visible').first();
  if (!await mine.count()) { await page.locator('#munch-ask').click(); await mine.waitFor({ timeout: 40000 }); }
  await mine.scrollIntoViewIfNeeded(); await sleep(400); const files = await Promise.all(sizes.map((s, i) => photo(page, s, i))), chooser = page.waitForEvent('filechooser'); await mine.click(); await (await chooser).setFiles(files); await page.locator('.munch-go:visible').waitFor(); await sleep(2500);
  const shot = await page.screenshot({ path: `${out}/${name}.png` }), bars = await seen(page, shot, sizes.length), asks = (await page.locator('#munch-bubble').innerText()).replace(/\s+/g, ' ').slice(0, 120);
  // a bar is whole where nothing stands on it, and each of a page's bars is as long as the page is, by its own shape
  const whole = bars.every(([l, r, t, f], i) => [l, r, t, f].every((b) => b && b.share > 88) && Math.abs(l.h - r.h) <= 2 && Math.abs((r.w && l.h) / ((t.w + l.w + r.w)) - sizes[i][1] / sizes[i][0]) < 0.12 * sizes[i][1] / sizes[i][0]);
  said(whole && sent === 0, `${name}: "${asks}"; edges ${bars.map((page) => page.map((b) => (b ? `${b.share}%` : 'NOT SEEN')).join(' ')).join(' | ')}; sent before the press ${sent}`);
  if (go) {
    await page.locator('.munch-go:visible').click(); let ended = null; for (let i = 0; i < 160 && !ended; i++) { await sleep(500); ended = /\/r\//.test(page.url()) ? 'its own page' : await page.locator('.munch-see:visible').count() ? 'film' : null; }
    await sleep(1500); await page.screenshot({ path: `${out}/${name}-after.png` }); const words = (await page.locator(ended === 'film' ? '#munch' : 'main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160), ring = await page.locator('a[href^="tel:"]:visible').count(); said(ended === want && sent === 1 && (want === 'film' || ring > 0), `${name}, fed: ends at ${ended}, sent ${sent}, numbers to ring ${ring}: "${words}"`);
  }
  await context.close();
};
const typed = async () => {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); await page.goto(here.url); await sleep(1800);
  for (const [words, want] of [['my kitchen is on fire', /Get out, stay out and call\s999/], ['i can smell gas', /0800\s111\s999/], ['the chip pan is on fire', /Never throw water/], ['someone is breaking into my house', /999 now and ask for the police/], ['there was a loud bang and my boiler is on fire', /999/], ['how do fire engines work', null], ['what does this gas bill mean', null], ['why does my boiler bang when it starts up', null]]) {
    await page.locator('#mynotes-box').fill(words); await sleep(900); const over = await page.evaluate(() => [...document.querySelectorAll('.urgent, [id$="-urgent"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' ')); if (want && /kitchen|gas/.test(words)) await page.screenshot({ path: `${out}/typed-${words.split(' ')[1]}-${words.split(' ').at(-1)}.png` });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)); said((want ? want.test(over) : !over) && wide === 0, `typed "${words}": ${over.slice(0, 200) || 'nothing over the box'}`);
  }
  await context.close();
};
const mine = async (name, size, { url = here.url, want = 'film' } = {}) => {
  const phone = !/laptop/.test(name), context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(30000); const errors = []; let sent = 0; page.on('pageerror', (e) => errors.push(e.message.slice(0, 90))); page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/try') sent++; });
  await page.goto(url); await sleep(2500); const line = (await page.evaluate(() => [...document.querySelectorAll('.mynotes-get, .hero-in p, #make p')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText).join(' '))).replace(/\s+/g, ' '); await page.screenshot({ path: `${out}/${name}-1.png` });
  said(phone ? /You get back a short cartoon/.test(line) : /turns anything wordy/.test(line), `${name}: the front page's line: "${line.slice(0, 170)}"; Feed me yours to be seen: ${await page.locator('.munch-yours').count()}`);
  if (phone) await page.locator('#munch-ask').click(); else await page.locator('#munch .munch-press').click();
  const key = page.locator(phone ? '.munch-photo:visible' : '.munch-mine:visible'); await key.waitFor({ timeout: 40000 }); await sleep(1500); await page.screenshot({ path: `${out}/${name}-2.png` }); const over = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)), words = (await page.locator('#munch').innerText()).replace(/\s+/g, ' ').slice(0, 170);
  said(over === 0 && /Now do mine/.test(words), `${name}: the letter eaten: "${words}"; off the side ${over}`);
  if (!phone) { await key.click(); await sleep(900); const at = await page.evaluate(() => document.activeElement?.id); said(at === 'mynotes-box', `${name}: Now do mine leads to ${at}`); }
  const chooser = page.waitForEvent('filechooser'); await (phone ? key : page.locator('#mynotes-file')).click(); await (await chooser).setFiles([await photo(page, [900, 1270], 0)]); await sleep(3500); await page.screenshot({ path: `${out}/${name}-3.png` });
  const held = (await page.locator('#make').innerText()).replace(/\s+/g, ' ').slice(0, 200); said(sent === 0 && await page.locator('.mynotes-list:not(:empty)').count() === 1, `${name}: the photo waits in the box, sent ${sent}: "${held}"`);
  await page.locator('#mynotes-make').click(); for (let i = 0; i < 100 && !/\/r\//.test(page.url()); i++) await sleep(300); const from = Date.now(), ringing = () => page.locator('a[href^="tel:"]:visible').count(), written = () => page.evaluate(() => [...document.querySelectorAll('main button')].some((b) => b.getBoundingClientRect().height > 0 && /^Play$/.test(b.innerText.trim())) || /Sound will start/.test(document.querySelector('main')?.innerText ?? '')); while (Date.now() - from < 80000 && !await ringing() && !await written()) await sleep(500); if (want === 'ring' && !await ringing()) { await page.reload(); await sleep(4000); } const waited = Math.round((Date.now() - from) / 1000); await sleep(2500); await page.screenshot({ path: `${out}/${name}-4.png` }); const ring = await ringing(), words4 = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 150);
  said(/\/r\//.test(page.url()) && sent === 1 && (want === 'film' ? ring === 0 : ring > 0) && !errors.length, `${name}: made, at its own page ${/\/r\//.test(page.url())}, sent ${sent}, numbers to ring ${ring} after ${waited} s: "${words4}"${errors.length ? `, errors ${errors.join(' | ')}` : ''}`); await context.close();
};
const jobs = [() => mine('phone', PHONE), () => mine('child-phone', PHONE, { url: hurt.url, want: 'ring' }), () => mine('child-laptop', LAPTOP, { url: hurt.url, want: 'ring' })];
await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift());) await job().catch((e) => console.log(`FIVE WRONG stopped: ${e.message.split('\n').slice(0, 3).join(' ')} ${e.stack.match(/batch-five\.mjs:\d+/g)?.at(-1)}`)); }));
await closeAll(); await Promise.all([here.stop(), hurt.stop()]); process.exit(0);
