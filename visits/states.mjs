// A prices page through every state it can be in, whoever drew it: what it says, what can be pressed, whether it fits, where the keyboard is. A visit, never merged.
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
    if (!node.data.trim() || !shown(node.parentElement) || node.parentElement.closest('.sr-only') || node.parentElement.getBoundingClientRect().width < 3) continue;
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
// who is who, made ready side by side
const PEOPLE = { free: null, small: ['small'], big: ['big'], 'stopped from small': ['small', stop], 'stopped from big': ['big', stop], late: ['small', (page) => card(page, '#refused-card')], asks: ['small', (page) => card(page, '#always')], ended: ['small', (page) => card(page, '#refused-card')], unchecked: null };
const states = {};
await Promise.all(Object.entries(PEOPLE).map(async ([who, does]) => { const page = await fresh(), email = `jo.${who.replace(/\W/g, '')}@example.org`; try { if (who === 'unchecked') await enter(page, email, {}, 'facebook'); else await enter(page, email); if (does) { await buy(page, does[0]); await does[1]?.(page); } states[who] = await page.context().storageState(); } catch (err) { console.log(`STUCK making ${who}: ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/${name}-stuck-${who.replace(/\W/g, '')}.png` }).catch(() => {}); } await page.context().close(); }));
const each = async (what, how, sizes = Object.keys(SIZES)) => { await Promise.all(sizes.map(async (size) => { try { await how(size); } catch (err) { fault(`${name} ${what} ${size}: STUCK ${err.message.split('\n')[0].slice(0, 200)}`); } })); };
const as = (who, more = {}, wants = {}) => each(who, async (size) => { const page = await fresh({ size, state: states[who], ...more }); await plans(page); await look(page, `${more.called ?? who}`, size, wants); await page.context().close(); });
await as('new', { called: 'signed out' }, { words: ['Free|free', '30', '120', '£2', '£6'] });
await Promise.all([as('free', {}, { words: ['30', '120'], none: ['Start free'] }), as('small', {}, { words: ['120'], none: ['Start free'] })]);
await Promise.all([as('big', {}, { words: ['biggest'], none: ['Start free', 'Get 30'] }), as('stopped from small', {}, { words: ['You have stopped', 'Get 120'], none: ['Start free'] })]);
await Promise.all([as('stopped from big', {}, { words: ['You have stopped'], none: ['Start free'] }), as('unchecked', {}, { words: ['30', '120'] })]);
await Promise.all([as('new', { called: 'signed out, in Ohio', zone: 'America/New_York' }, { words: ['\\$4.49', '\\$8.99'], none: ['£'] }), as('new', { called: 'signed out, in Paris', zone: 'Europe/Paris' }, { words: ['Paid plans are only in', 'Start free|free'], none: ['£', 'Get 30'], press: 'free' })]);
await Promise.all([as('small', { called: 'pays, and is in Paris', zone: 'Europe/Paris' }, { words: ['Get 120', '£6'] }), as('free', { called: 'free, in Paris', zone: 'Europe/Paris' }, { words: ['Paid plans are only in'], none: ['£'] })]);
await as('new', { called: 'no scripts', js: false }, { words: ['30', '120'] });
await each('nowhere known', async (size) => { const page = await fresh({ size, zone: 'Asia/Tokyo' }); let go; const held = new Promise((done) => { go = done; }); await page.context().route('**/account/plans', async (route) => { await held; await route.continue(); }); await page.goto(`${site}/plans`); await wait(900); const before = await look(page, 'country not known yet', size, { none: ['£\\d', '\\$\\d'] }); go(); await wait(900); await look(page, 'country not known, answered', size, { press: 'free' }); if (!before) return; await page.context().close(); });
await each('choosing', async (size) => {   // 16: signed in, the step and back; and moving on by keyboard
  const page = await fresh({ size, state: states.free }); await plans(page); await page.locator('[data-plan=big] [data-choose]').focus(); await page.keyboard.press('Enter'); await page.waitForSelector('#till-pay:not([hidden])'); await wait(1800); const step = await look(page, 'the step before Pay', size);
  if (step.keys.some((k) => /^Get /.test(k.says))) fault(`${name} the step before Pay ${size}: the prices show under it`);
  await page.click('#till-back'); await wait(400); const back = await look(page, 'back from the step', size); if (!/Get 120/.test(back.on)) fault(`${name} back from the step ${size}: the keyboard is on ${back.on}`); await page.context().close(); });
await each('signing in', async (size) => {   // 17
  const page = await fresh({ size }); await plans(page); const was = (await seen(page)).keys; await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('dialog[open]'); await wait(1800); await look(page, 'signed out, Get 30', size); await page.keyboard.press('Escape'); await wait(400); const now = await look(page, 'the panel closed', size, { shot: false }); if (JSON.stringify(now.keys) !== JSON.stringify(was)) fault(`${name} the panel closed ${size}: the page is not as it was`); if (!/Get 30/.test(now.on)) fault(`${name} the panel closed ${size}: the keyboard is on ${now.on}`);
  await page.click('[data-plan=big] [data-choose]'); await page.waitForSelector('dialog[open]'); await page.click('dialog[open] :is(a, button):has-text("Google")'); await page.fill('input[name=email]', `jo.choose.${size}@example.org`); await page.click('button:not([name])'); await page.waitForSelector('#till-pay:not([hidden])'); await wait(1800); await look(page, 'signed in, on the step they chose', size, { words: ['120'] }); await page.context().close(); });
await each('moving up', async (size) => {   // 18, 35
  const page = await fresh({ size }), email = `jo.up.${size}@example.org`; await enter(page, email); await buy(page, 'small'); await plans(page); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.getElementById('till-sure').disabled); await wait(1800); await look(page, 'moving up', size, { words: ['From 30 to 120'] });
  await page.locator('#till-move').click(); await page.click('#till-go'); await page.waitForFunction(() => location.pathname === '/'); await wait(700); await page.goBack(); await wait(1500); const after = await look(page, 'the back button, after paying', size, { shot: true }); if (/plans/.test(after.path) && after.keys.some((k) => /Get 120|^Pay/.test(k.says))) fault(`${name} the back button ${size}: offers what they have just bought`); await page.context().close(); });
await each('back from the pay page', async (size) => { const page = await fresh({ size }); await enter(page, `jo.no.${size}@example.org`); await page.click('[data-plan=small] [data-choose]'); await wait(300); await page.click('#till-go'); await page.click('#back'); await page.waitForURL(/\/plans/); await wait(900); await look(page, 'back from the pay page, unpaid', size, { words: ['Nothing was taken'] }); await page.context().close(); });
await each('no signal', async (size) => { const page = await fresh({ size }); await page.context().route('**/account/plans', (route) => route.abort()); await plans(page); await page.click('[data-plan=small] [data-choose]'); await wait(1500); const now = await look(page, 'no signal', size); if (!now.says) fault(`${name} no signal ${size}: nothing is said`); await page.context().close(); });
await each('a press before it wakes', async (size) => { const page = await fresh({ size, state: states.free }); await page.context().route('**/account/plans', async (route) => { await wait(2500); await route.continue(); }); await page.goto(`${site}/plans`, { waitUntil: 'commit' }); await page.waitForSelector('[data-plan=small] [data-choose]'); await wait(500); await page.click('[data-plan=small] [data-choose]', { force: true }); await wait(700); const now = await seen(page); console.log(`${name} a press before it wakes ${size}: ${now.keys.map((k) => k.says).join('; ')}`); if (!/One moment/.test(now.main)) fault(`${name} a press before it wakes ${size}: nothing says so`); await page.waitForSelector('#till-pay:not([hidden])'); await page.context().close(); });
await each('another country chosen', async (size) => { const page = await fresh({ size }); await plans(page); await page.locator('[data-open=place]').first().click(); await page.fill('input[name=place-find]', 'United States'); await page.locator('.place-list button:visible').first().click(); await page.locator('dialog[open]').waitFor({ state: 'hidden', timeout: 2000 }).catch(() => page.keyboard.press('Escape')); await wait(1200); await look(page, 'the US chosen on the page', size, { words: ['\\$4.49'], none: ['£'] }); await page.context().close(); });
// the longest and the narrowest
for (const [what, sized] of [['320', [320, 568]], ['820', [820, 1180]], ['1366', [1366, 650]], ['1920', [1920, 1080]], ['200 per cent', [195, 422]]]) for (const who of ['signed out', 'stopped from small', 'small']) try { const page = await fresh({ sized, state: states[who], zone: 'America/New_York' }); await plans(page); await look(page, `${who}, dollars, at ${what}`, what.replace(/\W/g, '')); await page.context().close(); } catch (err) { fault(`${name} ${who} at ${what}: STUCK ${err.message.split('\n')[0]}`); }
await as('small', { called: 'still pictures', still: true });
// and once the month has come round
console.log('the month ends:', (await fetch(`${stripe}/month`)).status); await wait(2500);
for (const who of ['late', 'asks', 'ended']) try { const page = await fresh({ state: states[who] }); await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(600); await page.reload(); await page.waitForSelector('[data-settled]'); await wait(400); if (who === 'asks' && await page.locator('#till-card').isVisible()) { await page.click('#till-card'); await page.click('#always'); await page.waitForURL(/\/you/); await wait(800); } if (who === 'ended') await stop(page); await page.context().close(); } catch (err) { console.log(`STUCK ${who}, after the month: ${err.message.split('\n')[0]}`); }
await Promise.all([as('late', {}, { words: ['Your card did not pay', 'Change card'], none: ['Get 30', 'Get 120'] }), as('asks', {}, { words: ['Your bank wants to check it is you', 'Go to the check'], none: ['Get 120'] })]);
await as('ended', {}, { words: ['Get 30', 'Get 120'] });
await browser.close(); console.log(`${name}: ${faults.length} FAULTS`); for (const one of faults) console.log(`  - ${one}`);
