// Phones in other tongues and calendars (Arabic from right to left, a Thai one in the year 2569, Persian figures), and a Kindle: grey, slow, no sound.
import { ask, AS_LIVE, finish, PHONE, madeReel, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const text = (page, q = 'main', n = 420) => page.evaluate(([sel, most]) => document.querySelector(sel)?.innerText.replace(/\s+/g, ' ').slice(0, most), [q, n]);
await together(
  () => story('arabic', { who: 'Layla types her question in Arabic', out, url: here.url, device: PHONE, context: { locale: 'ar-EG', timezoneId: 'Africa/Cairo' } }, async (s) => {
    const words = 'لماذا تتشقق الطماطم عندما تمطر؟ أريد إجابة قصيرة.';
    await s.step('Types it', async () => { await s.page.goto(here.url); await sleep(1500); await s.page.locator('.mynotes textarea').first().fill(words); await sleep(500); return s.page.evaluate(() => { const t = document.querySelector('.mynotes textarea'), c = getComputedStyle(t); return `the box reads ${c.direction}, lines up ${c.textAlign}, letters ${c.fontFamily.slice(0, 40)}`; }); });
    await s.step('Presses Make it', async () => { await s.page.locator('#mynotes-make').click(); await s.page.waitForURL(/\/r\//, { timeout: 15000 }).catch(() => {}); await sleep(1500); return s.page.evaluate(() => { const h = document.querySelector('h1'); return `"${h?.innerText}" reads ${h && getComputedStyle(h).direction}, dir=${h?.dir}`; }); });
    await s.step('While it is made', () => sleep(2500));
    await s.step('Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(1800); return text(s.page); });
    s.end('look', 'whether her words read the right way');
  }),
  ...[['thai', 'th-TH', 'Asia/Bangkok'], ['persian', 'fa-IR', 'Asia/Tehran'], ['turkish', 'tr-TR', 'Europe/Istanbul']].map(([name, locale, timezoneId]) => () => story(`calendar-${name}`, { who: `A phone set to ${name}, living in London`, out, url: here.url, device: PHONE, film: false, context: { locale, timezoneId } }, async (s) => {
    await s.step('Signs in, and buys Small', async () => { await signIn(s, `${name}@example.org`); await sleep(600); await s.page.evaluate(() => { try { localStorage.setItem('pixelreel-place', 'GB-ENG'); } catch { /* */ } }); await s.page.goto(`${here.url}/plans`); await sleep(1500); const k = s.page.locator('button:has-text("Choose Small")'); if (!await k.count()) return `no Small here: ${await text(s.page, 'main', 260)}`; await k.click(); await sleep(700); const step = await text(s.page, '#till-step, main', 300); await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 12000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.port === '8800', { timeout: 12000 }); await sleep(2500); return step; });
    await s.step('Your account', async () => { await s.page.goto(`${here.url}/you`); await sleep(1800); return text(s.page); });
    s.end('look', 'what year it is');
  })),
  () => story('kindle', { who: 'Ruth opens a friend\'s reel on her Kindle: sixteen greys, a picture a second, no sound at all', out, url: made.url, device: { viewport: { width: 618, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 11; KFTT) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }, setup: (c) => c.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{filter:grayscale(1) contrast(.8)}'; document.documentElement.append(s); const sheet = new CSSStyleSheet(); sheet.replaceSync('html{filter:grayscale(1) contrast(.8)}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; }); let last = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const wait = Math.max(0, 900 - (t - last)); setTimeout(() => { last = performance.now(); f(last); }, wait); }); HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('no sound here', 'NotSupportedError')); window.AudioContext = undefined; window.webkitAudioContext = undefined; delete window.speechSynthesis; }) }, async (s) => {
    await s.step('Opens it', async () => { await s.page.goto(made.url); await sleep(2500); });
    await s.step('Presses Play', async () => { await s.page.keyboard.press(' '); await sleep(4000); return text(s.page, '.reel', 200); });
    await s.step('Ten seconds more', async () => { await sleep(10000); return text(s.page, '.reel', 200); });
    await s.step('Next', async () => { await s.page.keyboard.press('ArrowRight'); await sleep(2500); return text(s.page, '.reel', 200); });
    s.end('look', 'whether it can be read and gone through');
  })
);
await finish(out); await here.stop(); process.exit(0);
