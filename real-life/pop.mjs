// Small things a real phone and a real desk do that no test does: a mail program that shows the email's own preview, a password keeper that adds
// its own things to the page, Windows' high contrast, a phone set to save data, a page zoomed to 400%, a reel in a window that is resized while it plays, and the browser's find.
import { ask, AS_LIVE, chromium, finish, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const big = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width && r.right > innerWidth + 2 && c.position !== 'fixed' && c.visibility !== 'hidden' && !e.closest('[aria-hidden=true], .scenery'); }).slice(0, 3).map((e) => `${e.tagName}.${e.className}`.slice(0, 40)); return `sideways ${document.documentElement.scrollWidth - innerWidth}${b.length ? ` past the edge: ${b.join(', ')}` : ''}`; });
const state = (page) => page.evaluate(() => { const r = document.querySelector('.reel-screen, .reel, [data-reel]'), t = document.querySelector('.reel-time')?.innerText; return `${t ?? 'no time'} "${document.querySelector('.reel-words, .reel-says')?.innerText.slice(0, 60) ?? ''}"`; });
const play = async (page) => { await page.locator('.reel button:has-text("Play"), button.reel-start, .reel-big').first().click({ timeout: 6000 }).catch(() => {}); await sleep(2500); };
await together(
  () => story('high-contrast', { who: 'Joan, 68, whose Windows is in high contrast', out, url: here.url, device: { ...LAPTOP, forcedColors: 'active', colorScheme: 'dark' } }, async (s) => {
    for (const to of ['/', new URL(made.url).pathname, '/plans']) await s.step(`Opens ${to.slice(0, 6)}`, async () => { await s.page.goto(here.url + to); await sleep(1500); return big(s.page); });
    await s.step('Makes one', async () => { await s.page.goto(here.url); await sleep(900); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); await sleep(7000); return state(s.page); });
    s.end('look', 'the pictures');
  }),
  () => story('password-keeper', { who: 'Dev, whose password keeper and spelling helper put their own things in every page', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
      const add = () => { for (const f of document.querySelectorAll('input[type=email], input[inputmode], textarea')) { if (f.dataset.lp) continue; f.dataset.lp = '1'; f.setAttribute('data-gramm', 'true'); f.setAttribute('spellcheck', 'false'); const i = document.createElement('div'); i.className = 'helper-icon'; i.style.cssText = 'position:absolute;width:22px;height:22px;background:#c00;z-index:2147483647'; f.after(i); } };
      const g = document.createElement('spelling-helper'); g.style.cssText = 'position:absolute;top:0;left:0'; document.documentElement.append(g); const h = document.createElement('style'); h.textContent = 'body{}'; document.head.append(h); add(); new MutationObserver(add).observe(document.body, { childList: true, subtree: true });
    }));
    await s.step('Opens it, and looks', async () => { await s.page.goto(here.url); await sleep(1500); return big(s.page); });
    await s.step('Makes one', async () => { await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); await sleep(7000); return state(s.page); });
    await s.step('Opens the sign in panel', async () => { await s.page.goto(here.url); await sleep(900); await s.page.locator('.top-account:visible').first().click(); await sleep(900); const box = await s.page.locator('dialog[open]').boundingBox(); return JSON.stringify(box); });
    s.end('look', 'the pictures');
  }),
  () => story('four-times-bigger', { who: 'Ruth, whose laptop is zoomed to 400%', out, url: here.url, device: { ...LAPTOP, viewport: { width: 320, height: 200 }, deviceScaleFactor: 4 } }, async (s) => {
    for (const to of ['/', new URL(made.url).pathname, '/plans']) await s.step(`Opens ${to.slice(0, 6)}`, async () => { await s.page.goto(here.url + to); await sleep(1500); return big(s.page); });
    await s.step('Plays it', async () => { await s.page.goto(made.url); await sleep(1000); await play(s.page); const pic = await s.page.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return `picture ${Math.round(c.width)}x${Math.round(c.height)} at ${Math.round(c.top)} of ${innerHeight}`; }); return `${await state(s.page)} ${pic}`; });
    await s.step('Presses Make it at 400%', async () => { await s.page.goto(here.url); await sleep(900); await ask(s.page, 'My first morning at the cafe'); await sleep(4000); return `${new URL(s.page.url()).pathname.slice(0, 4)} ${await big(s.page)}`; });
    s.end('look', 'whether everything can be reached');
  }),
  () => story('window-dragged', { who: 'Leo drags the window about while it plays: wide, thin, tiny, and back', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('Plays it', async () => { await s.page.goto(made.url); await sleep(900); await play(s.page); return state(s.page); });
    for (const [w, h] of [[1900, 900], [500, 900], [340, 420], [900, 300], [1280, 800]]) await s.step(`${w} by ${h}`, async () => { await s.page.setViewportSize({ width: w, height: h }); await sleep(1300); const pic = await s.page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth - a.clientWidth)[0].getBoundingClientRect(); return `picture ${Math.round(c.width)}x${Math.round(c.height)} at ${Math.round(c.top)}`; }); return `${await state(s.page)} ${pic} ${await big(s.page)}`; });
    s.end('look', 'whether it plays on, and the picture is seen');
  }),
  () => story('emoji-and-odd-letters', { who: 'Amara types on a phone, with a smiley, a flag, a name in Yoruba, and a sum', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Makes one', async () => { await s.page.goto(here.url); await sleep(900); await ask(s.page, 'Ṣé ọmọ mi Ọlúwaṣeun 👩🏾‍🍳🇳🇬 can cook rice in ½ an hour?? <3'); await s.page.waitForURL(/\/r\//, { timeout: 12000 }); await sleep(7000); return state(s.page); });
    await s.step('Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(1200); return `${await big(s.page)} ${await s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 200))}`; });
    await s.step('Renames it, long, with a smiley', async () => { await s.page.locator('button:has-text("Rename")').first().click(); await sleep(500); await s.page.keyboard.press('Control+A'); await s.page.keyboard.type('Ọlúwaṣeun’s 👩🏾‍🍳 rice, the way Grandma-in-Abẹ́òkúta-makes-it-on-Sundays-and-never-otherwise'); await s.page.keyboard.press('Enter'); await sleep(1500); return `${await big(s.page)} ${await s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 260))}`; });
    s.end('look', 'the pictures');
  })
);
await finish(out); await here.stop(); process.exit(0);
