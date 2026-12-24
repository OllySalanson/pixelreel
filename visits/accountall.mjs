// The account page in every state, and the step before Pay, at every size: what it says, whether it fits, where the keyboard is. A visit, never merged.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, name] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), SIZES = { phone: [390, 844], laptop: [1280, 800] }, faults = [];
const fault = (words) => { faults.push(words); console.log(`FAULT ${words}`); };
const fresh = async ({ size = 'phone', zone = 'Europe/London', state = undefined, js = true, still = false, sized = null } = {}) => {
  const [width, height] = sized ?? SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, locale: 'en-GB', timezoneId: zone, storageState: state, javaScriptEnabled: js, ...(still ? { reducedMotion: 'reduce' } : {}), ...(size === 'phone' && !sized ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), page = await context.newPage();
  page.setDefaultTimeout(10_000); await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); if (js) await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  page.on('pageerror', (err) => fault(`${name}: the page threw: ${err.message.slice(0, 200)}`)); return page;
};
const seen = (page) => page.evaluate(() => {
  const shown = (el) => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden', flat = (words) => words.replace(/\s+/g, ' ').trim(), main = document.querySelector('main');
  const keys = [...main.querySelectorAll('a.btn, button, .plan a, .size a')].filter(shown).map((key) => { const at = key.getBoundingClientRect(); return { says: flat(key.innerText || key.getAttribute('aria-label') || '?'), foot: Math.round(at.bottom + scrollY), w: Math.round(at.width), h: Math.round(at.height) }; });
  // words that run in under a key which is not theirs, and words cut by a box that hides what does not fit
  const under = [], cut = [], walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.data.trim() || !shown(node.parentElement)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    for (const at of range.getClientRects()) {
      for (const key of main.querySelectorAll('.btn')) { if (!shown(key) || key.contains(node)) continue; const k = key.getBoundingClientRect(); if (Math.min(at.right, k.right) - Math.max(at.left, k.left) > 2 && Math.min(at.bottom, k.bottom) - Math.max(at.top, k.top) > 4) under.push(`"${flat(node.data).slice(0, 30)}" under "${flat(key.innerText)}"`); }
      for (let box = node.parentElement; box && box !== main; box = box.parentElement) { const how = getComputedStyle(box); if (how.overflow === 'visible' || how.position === 'absolute' && at.width < 2) continue; const b = box.getBoundingClientRect(); if (b.width > 2 && (at.bottom - b.bottom > 3 || at.right - b.right > 3)) cut.push(`"${flat(node.data).slice(0, 30)}"`); }
    }
  }
  const speaks = document.querySelector('#plans-says'), on = document.activeElement;
  return { path: location.pathname, h1: [...document.querySelectorAll('h1')].filter(shown).map((h) => flat(h.innerText)), says: shown(speaks) ? flat(speaks.innerText) : '', main: flat(main.innerText), keys, wide: document.scrollingElement.scrollWidth - document.documentElement.clientWidth,
    on: on === document.body ? 'nothing' : flat(on.innerText || on.id || on.tagName).slice(0, 40), panel: flat(document.querySelector('dialog[open]')?.innerText ?? '').slice(0, 170), size: innerHeight, under: [...new Set(under)], cut: [...new Set(cut)] };
});
const look = async (page, what, size, { words = [], none = [], press = null, shot = true } = {}) => {
  const now = await seen(page), at = `${name} ${what} ${size}`;
  console.log(`${at} | h1: ${now.h1.join(' + ') || 'NONE'} | says: "${now.says}" | ${now.main.slice(0, 330)} | keys: ${now.keys.map((k) => `${k.says} (${k.w}x${k.h}, foot ${k.foot})`).join('; ')} | on: ${now.on}${now.panel ? ` | panel: ${now.panel}` : ''}`);
  if (now.wide > 0) fault(`${at}: slides sideways by ${now.wide}`);
  for (const one of now.under) fault(`${at}: ${one}`);
  for (const one of now.cut) fault(`${at}: cut short, ${one}`);
  if (now.h1.length !== 1 && !now.panel) fault(`${at}: ${now.h1.length} main headings show`);
  for (const key of now.keys) if (key.h < 44 && key.path !== 'x') fault(`${at}: "${key.says}" is ${key.h} high`);
  for (const w of words) if (!new RegExp(w).test(`${now.h1} ${now.main}`)) fault(`${at}: never says ${w}`);
  for (const w of none) if (new RegExp(w).test(now.main)) fault(`${at}: says ${w}`);
  if (press && !now.keys.some((k) => new RegExp(press, 'i').test(k.says))) fault(`${at}: nothing to press for ${press}`);
  if (shot) await page.screenshot({ path: `${out}/${name}-${what.replace(/\W+/g, '-')}-${size}.png` });
  return now;
};
const plans = async (page) => { await page.goto(`${site}/plans`); await page.waitForLoadState('networkidle').catch(() => {}); await wait(500); };
const enter = async (page, email, more = { checked: 'on' }, company = 'google') => { for (let tries = 0; ; tries++) try { await page.goto(`${site}/account/${company}/back?${new URLSearchParams({ email, ...more, back: '/plans' })}`); break; } catch (err) { if (tries > 2) throw err; await wait(500); } await page.waitForSelector('html[data-account=in]'); await wait(400); };
const buy = async (page, plan) => { await page.click(`[data-plan=${plan}] [data-choose]`); await page.waitForSelector('#till-pay:not([hidden])'); await wait(200); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500); };
const card = async (page, press) => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(200); await page.click('#till-card'); await page.click(press); await page.waitForURL(/\/you|added|done/).catch(() => {}); await wait(500); };
const stop = async (page) => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await page.click('#till-stop'); await page.waitForFunction(() => document.querySelector('#till-stop').hidden); await wait(400); };

const ALL = { 320: { sized: [320, 568] }, 390: { size: 'phone' }, 'biggest letters': { size: 'phone', kept: '{"size":"3","space":"3","font":"opendyslexic"}' }, dark: { size: 'phone', kept: '{"paper":"night"}' }, 820: { sized: [820, 1180] }, 1280: { size: 'laptop' }, 1366: { sized: [1366, 650] }, 'biggest at 1366': { sized: [1366, 650], kept: '{"size":"3"}' }, 1920: { sized: [1920, 1080] }, '200 per cent': { sized: [195, 422] } };
const settled = async (page, at) => { await page.goto(`${site}${at}`); await page.waitForSelector(at === '/you' ? '[data-settled]' : 'main').catch(() => {}); await wait(500); };
const upto = async (page) => { await page.click('#till-stop'); await page.waitForFunction(() => document.querySelector('#till-stop').hidden); await wait(400); };
const at = async (who, one) => { const { kept, ...more } = ALL[one], page = await fresh({ ...more, state: states[who] }); if (kept) await page.context().addInitScript((all) => localStorage.setItem('pixelreel-comfort', all), kept); return page; };
const PEOPLE = { free: null, 'nothing left': null, small: ['small'], big: ['big'], stopped: ['small', stop], late: ['small', (page) => card(page, '#refused-card')], asks: ['small', (page) => card(page, '#always')], ended: ['small', (page) => card(page, '#refused-card')], unchecked: null };
const states = {}, WANTS = { free: ['free reels'], small: ['Small', 'Stop paying', 'Change plan', 'Card and receipts'], big: ['Big', 'Stop paying', 'Your name and logo'], stopped: ['You have stopped', 'Nothing more will be taken', 'Start paying again'], late: ['Your card did not pay', 'Change card'], asks: ['Your bank wants to check it is you', 'Go to the check'], ended: ['free reels'], unchecked: ['check'], 'nothing left': [] };
await Promise.all(Object.entries(PEOPLE).map(async ([who, does]) => { const page = await fresh(), email = `jo.${who.replace(/\W/g, '')}@example.org`; try { if (who === 'unchecked') await enter(page, email, {}, 'facebook'); else await enter(page, email); if (does) { await buy(page, does[0]); await does[1]?.(page); } states[who] = await page.context().storageState(); } catch (err) { console.log(`STUCK making ${who}: ${err.message.split('\n')[0]}`); } await page.context().close(); }));
const some = async (list, how) => { const left = [...list]; await Promise.all(Array.from({ length: 4 }, async () => { while (left.length) { const one = left.shift(); try { await how(one); } catch (err) { fault(`${name} ${one.join(' ')}: STUCK ${err.message.split('\n')[0].slice(0, 160)}`); } } })); };
const walk = (who) => Object.keys(ALL).map((one) => [who, one]);
await some(['free', 'small', 'big', 'stopped', 'unchecked'].flatMap(walk), async ([who, one]) => { const page = await at(who, one); await settled(page, '/you'); await look(page, `account, ${who}`, one, { words: WANTS[who] }); await page.context().close(); });
await some(Object.keys(ALL).map((one) => ['the step', one]), async ([, one]) => { const page = await at('free', one); await settled(page, '/plans'); await page.click('[data-plan=big] [data-choose]'); await page.waitForSelector('#till-pay:not([hidden])'); await wait(400); await look(page, 'the step before Pay', one, { words: ['Stop any time', '14 days', 'Stripe'] }); await page.context().close(); });
await some(Object.keys(ALL).map((one) => ['moving up', one]), async ([, one]) => { const page = await at('small', one); await settled(page, '/plans'); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.getElementById('till-sure').disabled); await wait(300); await look(page, 'moving up', one, { words: ['From 30 to 120', 'Yes, move me up'] }); await page.context().close(); });
// stopping and starting again by keyboard alone, and what has the keyboard after
await some([['390'], ['1366']], async ([one]) => { const page = await fresh(ALL[one]); await enter(page, `jo.keys.${one}@example.org`); await buy(page, 'small'); await settled(page, '/you'); await page.locator('#till-stop').focus(); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('#till-stop').hidden); await wait(500); const off = await look(page, 'stopped by keyboard', one); if (!/stopped/i.test(off.on)) fault(`${name} stopped by keyboard ${one}: the keyboard is on ${off.on}`); await page.locator('#till-keep').focus(); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('#till-keep').hidden); await wait(500); await look(page, 'started again by keyboard', one); await page.context().close(); });
await some([['390'], ['1366']], async ([one]) => { const page = await fresh(ALL[one]); await enter(page, `jo.pay.${one}@example.org`); await buy(page, 'small'); await wait(600); await look(page, 'just paid', one, { words: ['£2'] }); await page.context().close(); });
console.log('the month ends:', (await fetch(`${stripe}/month`)).status); await wait(2500);
for (const who of ['late', 'asks', 'ended']) try { const page = await fresh({ state: states[who] }); await settled(page, '/you'); await wait(500); await page.reload(); await page.waitForSelector('[data-settled]'); await wait(400); if (who === 'asks') { await page.click('#till-card'); await page.click('#always'); await page.waitForURL(/\/you/); await wait(900); } if (who === 'ended') await upto(page); await page.context().close(); } catch (err) { console.log(`STUCK ${who}, after the month: ${err.message.split('\n')[0]}`); }
await some(['late', 'asks', 'ended'].flatMap(walk), async ([who, one]) => { const page = await at(who, one); await settled(page, '/you'); await look(page, `account, ${who}`, one, { words: WANTS[who] }); await page.context().close(); });
await browser.close(); console.log(`${name}: ${faults.length} FAULTS`); for (const one of faults) console.log(`  - ${one}`);
