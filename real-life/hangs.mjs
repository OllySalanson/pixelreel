// Two photos and no signal, then signal again: is it the box, the pretend line, or the browser's own offline switch that holds the press? And a photo with a question typed beside it: do the thirty-six faces stand under it?
import { readFileSync } from 'node:fs';
import { AS_LIVE, finish, IPHONE, LAPTOP, line, PHONE, sleep, stand, story, together } from './kit.mjs';
import { asFile, box, photos } from './letter-kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), pics = await photos(), front = asFile(pics.front, 'IMG_1.jpeg'), back = asFile(pics.back, 'IMG_2.jpeg');
const Q = 'It says I have to pay all of it by the 8th, what can I do?'; let port = 9100;
const press = (name, { proxy = false, off = false, photo = true, cut = false }) => async () => { const l = proxy ? await line(port++) : null; await story(name, { who: JSON.stringify({ proxy, off, photo, cut }), out, url: here.url, device: PHONE, film: false, ...(l ? { context: { proxy: l.proxy } } : {}) }, async (s) => {
  const asks = []; s.page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/try')) asks.push('sent'); }); s.page.on('requestfailed', (r) => { if (r.url().endsWith('/try')) asks.push(`failed ${r.failure()?.errorText}`); }); s.page.on('response', (r) => { if (r.url().endsWith('/try')) asks.push(`answered ${r.status()}`); });
  await s.page.goto(here.url); await sleep(2000); if (photo) { await s.page.locator('#mynotes-files').setInputFiles([front, back]); await s.page.waitForFunction(() => /2 photos/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }); } await s.page.locator('#mynotes-box').fill(Q); await sleep(400);
  if (off) await s.step('Presses with no signal', async () => { await s.context.setOffline(true); await s.page.locator('#mynotes-make').tap(); await sleep(3000); await s.context.setOffline(false); return `${asks.join(', ')} | ${await box(s.page)}`; });
  await s.step('Presses', async () => { await s.page.locator('#mynotes-make').tap(); const from = Date.now(); await s.page.waitForURL(/\/r\//, { timeout: 40000 }).catch(() => {}); return `${s.page.url().includes('/r/') ? `GOT THERE in ${Date.now() - from} ms` : 'STILL WAITING after 40 s'} | ${asks.join(', ')} | ${s.page.url().includes('/r/') ? '' : await box(s.page)}`; });
  s.end('look', '');
}); await l?.stop(); };
const beside = (name, device, browser, words, files) => () => story(name, { who: `${files.length} photo(s) and "${words}"`, out, url: here.url, device, browser, film: false }, async (s) => {
  await s.page.goto(here.url); await sleep(2000);
  await s.step('Photo in, a question beside it, pressed', async () => { await s.page.locator('#mynotes-files').setInputFiles(files); await s.page.waitForFunction(() => /added/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 40000 }); if (words) await s.page.locator('#mynotes-box').fill(words); await sleep(300); await s.page.locator('#mynotes-make').click(); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(1500); return s.page.evaluate(() => `heading "${document.querySelector('h1')?.innerText}" | faces ${[...document.querySelectorAll('.which-one')].filter((e) => e.getClientRects().length).length} | help "${document.querySelector('#watch-help')?.innerText ?? ''}"`); });
  if (await s.page.locator('.which-one').count()) await s.step('Presses a face', async () => { await s.page.locator('.which-one').nth(7).click(); await sleep(2600); return ''; });
  s.end('look', '');
});
await together(press('plain', {}), press('line-only', { proxy: true }), press('off-only', { off: true }), press('off-and-line', { off: true, proxy: true }), press('off-and-line-words', { off: true, proxy: true, photo: false }));
await together(beside('iphone-photo-question', IPHONE, 'webkit', 'what do I have to do', [front, back]), beside('android-photo-question', PHONE, 'chromium', 'what does this mean', [front]), beside('laptop-photo-alone', LAPTOP, 'chromium', '', [front]));
await finish(out); await here.stop(); process.exit(0);
