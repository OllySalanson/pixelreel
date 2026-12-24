// Four more lives. The reel on a tablet in a shop window, all day. A reel put on at bedtime, and the phone's own sleep. Somebody who hits Refresh over and over
// while it is made. And two reels asked for at once by one person, in two windows side by side, then both watched.
import { ask, AS_LIVE, finish, IPHONE, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const state = (page) => page.evaluate(() => `${document.querySelector('.reel-time')?.innerText ?? 'no time'} "${document.querySelector('.reel-words, .reel-says')?.innerText.slice(0, 60) ?? ''}" ${document.querySelector('#watch .reel')?.className ?? ''}`);
const heap = async (page) => { const c = await page.context().newCDPSession(page); await c.send('HeapProfiler.collectGarbage'); const { nodes } = await c.send('Memory.getDOMCounters'); const m = await page.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1e5) / 10); await c.detach(); return `${m} MB, ${nodes} bits of page`; };
await together(
  () => story('shop-window', { who: 'A cafe puts its reel on a tablet in the window. Somebody presses Play again, thirty times', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.step('Plays it', async () => { await s.page.goto(made.url); await sleep(1200); await s.page.keyboard.press('Space'); await sleep(1500); return `${await state(s.page)} ${await heap(s.page)}`; });
    for (const n of [1, 2, 3]) await s.step(`Ten more times (${n})`, async () => { for (let i = 0; i < 10; i++) { for (let j = 0; j < 6; j++) { await s.page.keyboard.press('ArrowRight'); await sleep(120); } await sleep(300); const again = s.page.locator('button:has-text("Play again"):visible').first(); if (await again.count()) await again.click().catch(() => {}); else await s.page.keyboard.press('Home'); await sleep(350); } return `${await state(s.page)} ${await heap(s.page)}`; });
    s.end('look', 'whether it grows');
  }),
  () => story('refresh-refresh', { who: 'Marcus is impatient: Refresh, every three seconds, while it is made', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Makes one', async () => { await s.page.goto(here.url); await sleep(900); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); return state(s.page); });
    for (let i = 1; i <= 9; i++) await s.step(`Refresh ${i}`, async () => { await s.page.reload(); await sleep(2600); const w = await s.page.evaluate(() => document.querySelector('#watch')?.innerText.replace(/\s+/g, ' ').slice(0, 130)); return `${await state(s.page)} | ${w}`; });
    s.end('look', 'whether what it says goes forwards');
  }),
  () => story('bookmark-while-made', { who: 'Jo sends the link to her sister before it is made. The sister opens it on her iPhone, then again a minute later', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Jo makes one, and copies the address at once', async () => { await s.page.goto(here.url); await sleep(900); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); return s.page.url().replace(here.url, ''); });
    const c = await s.page.context().browser().newContext({ ...IPHONE, locale: 'en-GB' }), p = await c.newPage(); s.watch(p, 'sister: ');
    await s.step('Her sister opens it straight away', async () => { await p.goto(s.page.url()); await sleep(2500); await p.screenshot({ path: `${s.dir}/sister-1.jpg`, type: 'jpeg', quality: 70 }); return p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 260)); });
    await s.step('She leaves it open till it is ready', async () => { await p.waitForFunction(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, { timeout: 40000 }).catch(() => {}); await p.screenshot({ path: `${s.dir}/sister-2.jpg`, type: 'jpeg', quality: 70 }); return `${await state(p)} | ${await p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 200))}`; });
    s.end('look', 'what the sister sees');
  }),
  () => story('photo-of-a-screen', { who: 'Bea sends a photo of a letter, taken sideways, and huge', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Clips a 12 megapixel photo on', async () => {
      await s.page.goto(here.url); await sleep(900);
      const big = await s.page.evaluate(async () => { const c = new OffscreenCanvas(3024, 4032), g = c.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, 3024, 4032); for (let i = 0; i < 60000; i++) { g.fillStyle = `hsl(${Math.random() * 360} 60% 50%)`; g.fillRect(Math.random() * 3024, Math.random() * 4032, 40, 40); } const b = await c.convertToBlob({ type: 'image/jpeg', quality: 0.95 }), a = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < a.length; i += 8192) t += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(t); });
      const file = Buffer.from(big, 'base64'); await s.page.locator('input[type=file]').first().setInputFiles({ name: 'IMG_2041.jpg', mimeType: 'image/jpeg', buffer: file }); await sleep(3000); return `${(file.length / 1e6).toFixed(1)} MB: ${await s.page.evaluate(() => document.querySelector('.mynotes')?.innerText.replace(/\s+/g, ' ').slice(0, 200))}`; });
    await s.step('Makes it', async () => { await s.page.locator('button:has-text("Make it")').first().click(); await sleep(6000); const l = await s.look(); return `${l.path} ${l.says ?? ''}`; });
    s.end('look', 'whether a big photo goes');
  })
);
await finish(out); await here.stop(); process.exit(0);
