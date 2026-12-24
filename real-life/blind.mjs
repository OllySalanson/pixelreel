// A blind visitor, with their own tool: the real NVDA on Windows with Chrome, or the real VoiceOver on a Mac with Safari's engine.
// Everything it says is written down, press by press, as that person would hear it. TALE names the story.
import { mkdirSync } from 'node:fs';
import { macOSActivate, nvda, voiceOver } from '@guidepup/guidepup';
import { AS_LIVE, chromium, sleep, stand, webkit } from './kit.mjs';
import { photo } from './feed-kit.mjs';
const win = process.platform === 'win32', reader = win ? nvda : voiceOver, tale = process.env.TALE ?? 'front', out = process.env.VISIT_OUT ?? 'out';
mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (w) => console.log(`[${tale}] ${Math.round((Date.now() - t0) / 1000)}s ${w}`);
setTimeout(() => { say('CUT: out of time'); process.exit(0); }, Number(process.env.BLIND_BRAKE_MS ?? 780_000)).unref();
const pays = tale === 'paying'; process.env.STAND_FILE = pays ? 'real-life/stand-pay.mjs' : 'real-life/stand-now.mjs';
const live = tale.startsWith('live'), here = live ? { url: 'https://pixelreel.pro', stop: async () => {}, log: [] } : await stand(8800, { ...(pays ? AS_LIVE : {}), PIXELREEL_FLOW_PACE: '4' }).catch((e) => { say(`the practice site did not start: ${e.message.slice(0, 1200)}`); process.exit(1); });
say(`${process.platform}, ${reader.name ?? ''} ${reader.version ?? ''}, at ${here.url}`);
const browser = win ? await chromium.launch({ channel: 'chrome', headless: false, args: ['--start-maximized', '--no-first-run', '--no-default-browser-check'] }) : await webkit.launch({ headless: false });
const context = await browser.newContext({ ...(win ? { viewport: null } : {}), locale: 'en-GB', timezoneId: 'Europe/London' }); await context.route(/google-analytics|googletagmanager/, (r) => r.abort());
if (live) await context.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
const p = await context.newPage(); p.on('pageerror', (e) => say(`FAULT in the page: ${e.message.slice(0, 160)}`));
await reader.start({ capture: true }); const key = reader.keyboardCommands; say('the screen reader is on');
const tidy = (s) => String(s).replace(/\s+/g, ' ').trim();
/** What it has said since the last asking, as one line. */
let read = 0; const heard = async () => { const all = await reader.spokenPhraseLog(), fresh = all.slice(read).map(tidy).filter(Boolean); read = all.length; return fresh; };
const line = (l, n = 420) => (l.length ? `"${l.join(' // ').slice(0, n)}"` : '(silence)');
const tryIt = async (fn) => { try { return await fn(); } catch (e) { return say(`(the reader's driver: ${tidy(e.message).slice(0, 140)})`); } };
/** One press, and what is said for it. */
const late = async () => { const l = await heard(); if (l.length) say(`   (a moment later: ${line(l, 300)})`); };
const press = async (what, fn, wait = 450) => { await late(); await tryIt(fn); await sleep(wait); const l = await heard(); say(`${what} -> ${line(l)}`); return l.join(' // '); };
const into = async () => { await tryIt(() => macOSActivate('Playwright')); await sleep(1500); await p.locator('body').focus().catch(() => {}); say(`the Mac says: ${line(await heard())}`); await tryIt(() => voiceOver.interact()); say(`goes in: ${line(await heard())}`); };
const open = async (path) => { await p.goto(here.url + path, { waitUntil: 'load' }); await p.bringToFront(); await sleep(2500); if (win) { await p.mouse.click(4, 300).catch(() => {}); await tryIt(() => nvda.perform(key.exitFocusMode)); await tryIt(() => nvda.press('Control+Home')); } else await into(); await sleep(800); say(`--- OPENS ${path}: ${line(await heard(), 900)}`); };
const where = () => p.evaluate(() => { const a = document.activeElement; return `${location.pathname}${location.hash.slice(0, 12)}; focus on ${a?.localName ?? 'nothing'}${a?.id ? `#${a.id}` : ''} "${(a?.getAttribute?.('aria-label') || a?.innerText || a?.value || '').replace(/\s+/g, ' ').slice(0, 50)}"`; }).catch(() => 'the page is changing');
const many = async (what, fn, n, stop = null) => { const got = []; for (let i = 0; i < n; i++) { await late(); await tryIt(fn); await sleep(420); const l = (await heard()).join(' // '); say(`   ${what} ${i + 1}: ${l || '(silence)'}`.slice(0, 360)); if (stop?.test(l)) break; if (l && l === got.at(-1)) break; got.push(l); } return got; };
// what the page itself puts in its status lines, to lay beside what is said
const lines = () => p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert], [aria-live]')].filter((e) => !e.closest('[aria-hidden=true]') && getComputedStyle(e).display !== 'none' && e.checkVisibility()).map((e) => [e.id || e.className, e.innerText.replace(/\s+/g, ' ').trim().slice(0, 130)]).filter((x) => x[1])).catch(() => []);
const listen = async (what, ms) => { await late(); const t = Date.now(); let last = ''; while (Date.now() - t < ms) { await tryIt(() => reader.capture(async () => {}, { capture: true, captureOptions: { initialTimeout: 2200 } })); const l = await heard(), page = JSON.stringify(await lines()), at = ((Date.now() - t) / 1000).toFixed(1); if (page !== last) { last = page; say(`   ${what}, at ${at}s the page's status lines: ${page.slice(0, 300)}`); } if (l.length) say(`   ${what}, at ${at}s SAID: ${line(l, 300)}`); } };
const heading = () => reader.nextHeading(), tab = () => (win ? reader.press('Tab') : reader.next()), down = () => reader.next();
const shot = (name) => p.screenshot({ path: `${out}/${tale}-${name}.png` }).catch(() => {});
const TALES = {
  // A control: a plain page whose status line changes three times. It must be said, or a silence proves nothing
  async control() {
    await p.setContent('<title>A plain page</title><h1>Plain</h1><button>Press</button><p role=status id=a></p><p aria-live=polite id=b></p><div role=alert id=c></div>'); await p.bringToFront(); if (!win) await into(); await sleep(1500); await p.locator('button').focus(); await sleep(1500); await late();
    for (const [id, w] of [['a', 'One moment please.'], ['b', 'Your reel is ready.'], ['c', 'Something went wrong.'], ['a', 'Two moments please.']]) { await p.evaluate(([i, t]) => { document.getElementById(i).textContent = t; }, [id, w]); await listen(`#${id} "${w}"`, 3500); }
  },
  // The front page: what is it, where is the box, ask it something, and the reel that comes
  async front() {
    await open('/'); say('--- goes by headings'); await many('H', heading, 14); await tryIt(() => reader.press(win ? 'Control+Home' : 'Home'));
    say('--- goes by Tab from the top'); await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); }); await many('Tab', tab, 14, /your letter|write|type|ask/i);
    say(`now: ${await where()}`); await p.locator('#make textarea').first().focus(); await sleep(900); say(`in the box: ${line(await heard())}`);
    await press('types a question', () => (win ? reader.type('How do volcanoes erupt?') : p.locator('#mynotes-box').fill('How do volcanoes erupt?')), 1500); await many('Tab', tab, 8, /watch|make it|make a reel/i); say(`now: ${await where()}`); await shot('box');
    await press('Enter on it', () => reader.press('Enter'), 1500); say(`now: ${await where()}`); await listen('while it is made', 45_000); say(`now: ${await where()}`); await shot('making');
    await press('reads from here', () => reader.next(), 600); await many('Tab', tab, 10); await shot('reel');
  },
  // A reel already made: play it, pause it, go to the next picture, and read its words
  async reel() {
    await open('/watch/offside-rule'); await many('H', heading, 8); await tryIt(() => reader.press(win ? 'Control+Home' : 'Home')); await p.evaluate(() => document.activeElement?.blur()); say('--- Tab to Play'); if (!win) await open('/watch/offside-rule'); await many('to the next key', win ? tab : () => reader.perform(key.findNextButton), 16, /\bplay\b/i); say(`now: ${await where()}`);
    await press('presses it', () => (win ? reader.press('Enter') : reader.act()), 1200); await listen('while it plays', 24_000); say(`now: ${await where()}; playing: ${await p.evaluate(() => document.querySelector('main .reel')?.className)}`); await shot('playing');
    await press('Space', () => reader.press('Space'), 1200); say(`playing: ${await p.evaluate(() => document.querySelector('main .reel')?.className)}`); say('--- and on, by Tab'); await many('Tab', tab, 14); say('--- reads on, line by line'); await many('Down', down, 22); await shot('after');
  },
  // Feed me yours: a photo of a letter, and the pen that blacks out a name
  async feed() {
    await open('/'); await p.evaluate(() => document.activeElement?.blur()); await many('Tab', tab, 14, /feed me/i); say(`now: ${await where()}`); const got = p.waitForEvent('filechooser', { timeout: 12_000 }).catch(() => null);
    await press('Enter on it', () => reader.press('Enter'), 1500); let f = await got; say(`the computer's own window for a file: ${Boolean(f)}; ${await where()}`); if (!f) { await many('Tab', tab, 8); const again = p.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null); await p.locator('input[type=file]').first().evaluate((e) => e.click()).catch(() => {}); f = await again; }
    await heard(); await f?.setFiles(photo('#fff')); await listen('the letter is in', 7000); say(`now: ${await where()}`); await shot('in'); await many('Tab', tab, 12); await shot('tabbed'); say('--- line by line'); await many('Down', down, 24); await shot('lines');
  },
  // Prices, and as far as the till
  async prices() {
    await open('/plans'); await many('H', heading, 10); await tryIt(() => reader.press(win ? 'Control+Home' : 'Home')); say('--- line by line'); await many('Down', down, 46); await shot('prices'); await p.evaluate(() => document.activeElement?.blur()); say('--- by Tab'); await many('Tab', tab, 18); say(`now: ${await where()}`); await press('Enter', () => reader.press('Enter'), 2500); say(`now: ${await where()}`); await listen('then', 5000); await many('Tab', tab, 8); await shot('pressed');
  },
  // Somebody who cannot see buys ten a month, and stops it again. Only the pretend Google and the pretend Stripe are walked past by hand
  async paying() {
    const tabTo = async (re, n = 26) => { for (let i = 0; i < n; i++) { const w = await where(); if (re.test(w)) { say(`now: ${w}`); return true; } await many('Tab', tab, 1); } say(`NOT FOUND by Tab: ${re}; now: ${await where()}`); return false; };
    const read = async (what, n = 14) => { say(`--- reads ${what}`); await many('Down', down, n); };
    await open('/plans'); await p.evaluate(() => document.activeElement?.blur()); await tabTo(/get 10/i); await press('Enter on it', () => reader.press('Enter'), 2500); say(`now: ${await where()}`); await listen('after Get 10', 4000); await many('Tab', tab, 7); await shot('asked');
    if (!(await p.locator('#till-go').isVisible().catch(() => false))) { say('--- signs in, by the pretend Google'); await p.evaluate(() => localStorage.removeItem('pixelreel-account')); const g = p.locator('a:visible, button:visible').filter({ hasText: /google/i }).first(); if (await g.count()) { await g.focus(); await press('Enter on Google', () => reader.press('Enter'), 3000); } else await p.goto(`${here.url}/account/google?back=${encodeURIComponent('/plans')}`); await p.fill('input[name=email]', 'nadia@example.org').catch((e) => say(tidy(e.message).slice(0, 120))); await p.click('button:has-text("Continue")').catch(() => {}); await p.waitForURL((u) => u.port === '8800', { timeout: 20000 }).catch(() => {}); await sleep(2500); say(`now: ${await where()}`); await listen('back, signed in', 5000); await shot('back'); }
    if (!(await p.locator('#till-go').isVisible().catch(() => false))) { say('she must choose again'); if (!/plans/.test(p.url())) await open('/plans'); await tabTo(/get 10/i); await press('Enter on it', () => reader.press('Enter'), 2500); say(`now: ${await where()}`); await listen('after Get 10', 4000); }
    say('--- reads what she is about to pay'); await many('Down', down, 16, /button, Pay/); await shot('step'); const box = p.locator('#till-pay input[type=checkbox]:visible'); if (await box.count()) { await p.locator('#till-title').focus().catch(() => {}); await tabTo(/on input/, 8); await press('Space on the tick box', () => reader.press('Space'), 900); }
    if (await p.locator('#till-go').isVisible().catch(() => false)) { say(`now: ${await where()}`); await press('Enter on Pay', () => reader.press('Enter'), 800); await listen('after Pay', 3000); say(`now: ${p.url().replace(/\?.*/, '')}`); await p.click('#pays', { timeout: 15000 }).catch((e) => say(tidy(e.message).slice(0, 120))); await p.waitForURL((u) => u.port === '8800', { timeout: 20000 }).catch(() => {}); await sleep(1500); say(`now: ${await where()}`); await listen('back from paying', 9000); await read('the page she comes back to', 12); await shot('paid'); }
    await open('/you'); await many('H', heading, 8); await p.evaluate(() => document.activeElement?.blur()); await tabTo(/on (button|a).*(stop|cancel)/i, 34); await press('Enter on Stop', () => reader.press('Enter'), 1500); say(`now: ${await where()}`); await listen('after Stop', 4000); await many('Tab', tab, 5); await shot('stop');
    if (await tabTo(/on button.*(stop|yes)/i, 6)) { await press('Enter on it', () => reader.press('Enter'), 1500); await listen('stopped', 6000); say(`now: ${await where()}`); await read('what it says now', 8); } await shot('stopped');
  },
  // The shredder on the privacy page
  async shredder() {
    await open('/privacy'); const b = () => reader.perform(win ? key.moveToNextButton : key.findNextButton); await many('next button', b, 8, /a file/i); say(`now: ${await where()}`); await press('Enter', () => reader.act(), 900); await listen('it shreds a file', 9000); await many('next button', b, 1); await press('Enter', () => reader.act(), 900); await listen('it shreds a voice', 9000); await shot('shredded');
  }
};
await TALES[tale.replace(/^live-/, '')]().catch((e) => say(`STOPPED: ${tidy(e.message).slice(0, 300)}`)); await shot('end');
say('done'); await tryIt(() => reader.stop()); await browser.close().catch(() => {}); await here.stop(); process.exit(0);
