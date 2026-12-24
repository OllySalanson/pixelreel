// The signal goes and comes back, and they press again, and again: which press works, and how long each keeps them.
import { AS_LIVE, finish, IPHONE, PHONE, sleep, stand, story, together } from './kit.mjs';
import { asFile, photos } from './letter-kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), pics = await photos(), files = [asFile(pics.front, 'IMG_1.jpeg'), asFile(pics.back, 'IMG_2.jpeg')];
const Q = 'It says I have to pay all of it by the 8th, what can I do?';
const tale = (name, device, browser, { photo = true, rest = 0, away = 3000, early = false } = {}) => () => story(name, { who: JSON.stringify({ photo, rest, away, early }), out, url: here.url, device, browser, film: false }, async (s) => {
  const says = () => s.page.evaluate(() => document.querySelector('#mynotes-says')?.textContent ?? ''), log = []; s.page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/try')) log.push(r.status()); }); const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1), net = []; s.page.on('request', (r) => { if (/\/try|challenges|turnstile/.test(r.url()) && !/\.js/.test(r.url())) net.push(`${at()} asks ${r.method()} ${r.url().replace(here.url, '').slice(0, 44)}`); }); s.page.on('requestfailed', (r) => { if (/\/try|challenges|turnstile/.test(r.url())) net.push(`${at()} FAILED ${r.url().replace(here.url, '').slice(0, 44)}`); }); let last = ''; const eye = setInterval(async () => { const w = await s.page.evaluate(() => `${document.querySelector('#mynotes-says')?.textContent ?? ''}${document.querySelector('#mynotes-make')?.disabled ? ' [key held]' : ''}`).catch(() => null); if (w !== null && w !== last) { last = w; net.push(`${at()} "${w}"`); } }, 250);
  await s.page.goto(here.url); await sleep(2000);
  if (photo) { await s.page.locator('#mynotes-files').setInputFiles(files); await s.page.waitForFunction(() => /2 photos/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 40000 }); }
  if (early) await s.context.setOffline(true);
  await s.page.locator('#mynotes-box').fill(Q); await sleep(400); await s.context.setOffline(true);
  await s.step('Presses with no signal', async () => { await s.page.locator('#mynotes-make').click(); await sleep(away); const said = await says(); await s.context.setOffline(false); return `says "${said}"`; });
  await sleep(rest);
  for (let i = 1; i <= 4 && !s.page.url().includes('/r/'); i++) await s.step(`Signal back, press ${i}`, async () => {
    const from = Date.now(); for (; Date.now() - from < 45000 && await s.page.evaluate(() => document.querySelector('#mynotes-make')?.disabled).catch(() => false); await sleep(300)); const waited = Date.now() - from;
    if (s.page.url().includes('/r/')) return `went by itself after ${waited} ms`;
    const pressed = Date.now(); await s.page.locator('#mynotes-make').click({ timeout: 3000 }); await s.page.waitForFunction(() => location.pathname.startsWith('/r/') || (!document.querySelector('#mynotes-make')?.disabled && !/One moment|Sending/.test(document.querySelector('#mynotes-says')?.textContent ?? '')), null, { timeout: 45000, polling: 250 }).catch(() => {});
    return `${waited > 400 ? `(the first held the key ${waited} ms more) ` : ''}${s.page.url().includes('/r/') ? 'GOT THERE' : `NOT: "${await says()}"`} after ${Date.now() - pressed} ms | ${log.join(',')}`;
  });
  clearInterval(eye); s.end(s.page.url().includes('/r/') ? 'there' : 'never', net.join(' > ').slice(0, 1500));
});
// The same words pressed with no signal, six times, back after 3 seconds: does the first press go, or must they press again?
await together(...[1, 2, 3].map((n) => tale(`words-${n}`, PHONE, 'chromium', { photo: false }))); await together(...[4, 5, 6].map((n) => tale(`words-${n}`, PHONE, 'chromium', { photo: false, away: n * 1000 + 1000 })));
await finish(out); await here.stop(); process.exit(0);
