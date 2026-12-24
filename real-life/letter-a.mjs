// Margaret's final notice has two sides. She photographs both with her phone. On an iPhone, on an Android, when a reel needs an account, when the phone throws the page away, and with no signal.
import { writeFileSync } from 'node:fs';
import { AS_LIVE, finish, IPHONE, line, PHONE, sleep, stand, story, together } from './kit.mjs';
import { asFile, box, photos, sentBy } from './letter-kit.mjs';
const out = process.argv[3], [here, pics] = await Promise.all([stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), photos()]);
const front = asFile(pics.front, 'IMG_4021.jpeg'), back = asFile(pics.back, 'IMG_4022.jpeg');
writeFileSync(`${out}/photo-front.jpg`, pics.front); console.log(`[photos] front ${pics.front.length} bytes, back ${pics.back.length}`);
const said = (sent) => sent.map((b, i) => `${i + 1}: notes ${JSON.stringify(b.notes)} photo ${b.file ? `${Math.round(b.file.data.length * 0.75 / 1000)} KB` : 'none'}`).join(' ; ') || 'nothing sent';
const reelPage = (s) => s.page.evaluate(() => { const seen = (el) => el && el.getClientRects().length > 0, t = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 170) : ''; }; return `heading "${t('h1')}" | words "${t('.reel-words')}" | what "${t('#watch-what')}" | help "${t('#watch-help')}" | side "${t('#mynotes-wait')}" | faces ${[...document.querySelectorAll('.which-one')].filter(seen).length} | tab "${document.title}"`; });
await together(
  () => story('margaret-iphone', { who: 'Margaret, 71, an iPhone: picks both photos at once', out, url: here.url, device: IPHONE, browser: 'webkit' }, async (s) => {
    const sent = sentBy(s.page, s.dir, writeFileSync);
    await s.step('Opens the front page', async () => { await s.page.goto(here.url); await sleep(2500); return box(s.page); });
    await s.step('Presses the paperclip, picks both photos', async () => { const [c] = await Promise.all([s.page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), s.page.locator('#mynotes-file').tap()]); if (c) await c.setFiles([front, back]); else await s.page.locator('#mynotes-files').setInputFiles([front, back]); await s.page.waitForFunction(() => /added|could not/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 40000 }); await sleep(700); return `the paperclip opened the photos: ${Boolean(c)} | ${await box(s.page)}`; });
    await s.step('Types a question about it', async () => { await s.page.locator('#mynotes-box').fill('what do I have to do'); await sleep(500); return box(s.page); });
    await s.step('Presses the gold key', async () => { await s.page.locator('#mynotes-make').tap(); await s.page.waitForURL(/\/r\//, { timeout: 25000 }).catch(() => {}); await sleep(1500); return `${said(sent)} || ${s.page.url().includes('/r/') ? await reelPage(s) : await box(s.page)}`; });
    await s.step('Five seconds on', async () => { await sleep(5000); return reelPage(s); });
    await s.step('Back to the front page', async () => { await s.page.goto(here.url); await sleep(2200); return box(s.page); });
    s.end('look', said(sent));
  }),
  () => story('margaret-android', { who: 'Margaret\'s neighbour, an Android: one photo, then the other, when a reel needs an account', out, url: here.url, device: PHONE }, async (s) => {
    const sent = sentBy(s.page, s.dir, writeFileSync), files = s.page.locator('#mynotes-files');
    await s.step('Has had this month\'s free one', async () => { await s.page.goto(here.url); await sleep(1500); await s.page.locator('#mynotes-box').fill('My first morning at the cafe'); await s.page.locator('#mynotes-make').tap(); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(1500); });
    await s.step('Front page: the first side', async () => { await s.page.goto(here.url); await sleep(1500); await files.setInputFiles([front]); await s.page.waitForFunction(() => /added/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }); await sleep(500); return box(s.page); });
    await s.step('Then the other side', async () => { await files.setInputFiles([back]); await s.page.waitForFunction(() => /2 photos/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }); await sleep(500); return box(s.page); });
    await s.step('Presses the gold key', async () => { await s.page.locator('#mynotes-make').tap(); await sleep(5000); return box(s.page); });
    await s.step('Joins with Google', async () => { await s.page.locator('dialog[open] :is(a, button):has-text("Google"):visible').first().tap(); await s.page.waitForURL((u) => u.port !== '8800', { timeout: 15000 }); await s.page.fill('input[name=email]', 'neighbour@example.org'); await s.page.click('button:has-text("Continue")'); await s.page.waitForURL((u) => u.port === '8800', { timeout: 15000 }); await sleep(3500); return `${s.page.url().replace(here.url, '')} || ${s.page.url().includes('/r/') ? await reelPage(s) : await box(s.page)}`; });
    await s.step('Presses again if it is still there', async () => { if (s.page.url().includes('/r/')) return 'already making'; await s.page.locator('#mynotes-make').tap(); await s.page.waitForURL(/\/r\//, { timeout: 20000 }).catch(() => {}); await sleep(1500); return s.page.url().includes('/r/') ? reelPage(s) : box(s.page); });
    s.end('look', said(sent));
  }),
  () => story('thrown-away', { who: 'The phone throws the page away as the camera opens, and she looks at the prices half way', out, url: here.url, device: PHONE }, async (s) => {
    const files = s.page.locator('#mynotes-files'), both = async () => { await files.setInputFiles([front, back]); await s.page.waitForFunction(() => /2 photos/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }); await sleep(400); };
    await s.step('Both photos in', async () => { await s.page.goto(here.url); await sleep(1500); await both(); return box(s.page); });
    await s.step('The page is loaded afresh', async () => { await s.page.reload(); await sleep(2500); return box(s.page); });
    await s.step('Presses the gold key', async () => { const k = s.page.locator('#mynotes-make'); if (await k.isDisabled()) return 'it is off'; await k.tap(); await sleep(2500); return box(s.page); });
    await s.step('Both in again, then a look at Prices, and Back', async () => { await both(); await s.page.goto(`${here.url}/plans`); await sleep(1500); await s.page.goBack(); await sleep(2500); return box(s.page); });
    s.end('look', 'what is left of two photos');
  }),
  async () => { const l = await line(9100); await story('no-signal', { who: 'No signal on the landing, with both photos in and a long question', out, url: here.url, device: { ...PHONE, viewport: { width: 360, height: 640 } }, context: { proxy: l.proxy } }, async (s) => {
    const sent = sentBy(s.page, s.dir, writeFileSync), files = s.page.locator('#mynotes-files');
    await s.step('Both in, and a question', async () => { await s.page.goto(here.url); await sleep(2000); await files.setInputFiles([front, back]); await s.page.waitForFunction(() => /2 photos/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }); await s.page.locator('#mynotes-box').fill('It says I have to pay all of it by the 8th but I only get paid on the 28th and I am on my own with two children, what can I do?'); await sleep(400); return box(s.page); });
    await s.step('Presses with no signal', async () => { await s.context.setOffline(true); await s.page.locator('#mynotes-make').tap(); await sleep(3500); return box(s.page); });
    await s.step('Signal back, presses again', async () => { await s.context.setOffline(false); await s.page.locator('#mynotes-make').tap(); await s.page.waitForURL(/\/r\//, { timeout: 25000 }).catch(() => {}); await sleep(1500); return `${said(sent)} || ${s.page.url().includes('/r/') ? await reelPage(s) : await box(s.page)} || the line: ${l.seen.slice(-9).map((r) => `${r.method} ${r.path.slice(0, 40)} ${r.status}${r.lost ? ' lost' : ''}`).join(', ')}`; });
    s.end('look', said(sent));
  }); await l.stop(); }
);
await finish(out); await here.stop(); process.exit(0);
