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


const settled = async (page, at) => { await page.goto(`${site}${at}`); await page.waitForSelector('[data-settled]').catch(() => {}); await wait(500); };
const how = (page) => page.evaluate(() => { const k = document.querySelector('#till-keep'), s = document.querySelector('#till-stop'), a = document.activeElement; return `on ${a.id || a.tagName} "${(a.innerText ?? '').slice(0, 30)}"; stop hidden ${s.hidden} off ${s.disabled}; keep hidden ${k.hidden} off ${k.disabled}; says "${document.querySelector('#till-says').textContent}"`; });
await Promise.all([['press', 1366], ['keyboard', 1366], ['keyboard slowly', 390], ['Tab', 1366], ['space', 390]].map(async ([by, w]) => {
  const page = await fresh({ sized: [w, 844] }), asked = []; page.on('response', async (r) => { if (/till|pay/.test(new URL(r.url()).pathname) && r.request().method() === 'POST') asked.push(`${new URL(r.url()).pathname} ${r.request().postData()?.slice(0, 80)} ${r.status()}`); });
  await enter(page, `jo.${by.replace(/\W/g, '')}@example.org`); await buy(page, 'small'); await settled(page, '/you');
  await page.click('#till-stop'); await page.waitForFunction(() => document.querySelector('#till-stop').hidden); if (by === 'keyboard slowly') await wait(3000); else await wait(500);
  const before = await how(page);
  if (by === 'press') await page.click('#till-keep');
  else if (by === 'Tab') { for (let n = 0; n < 6 && await page.evaluate(() => document.activeElement.id !== 'till-keep'); n++) { await page.keyboard.press('Tab'); console.log(`  Tab: ${(await how(page)).split(';')[0]}`); } await page.keyboard.press('Enter'); }
  else { await page.locator('#till-keep').focus(); console.log(`  ${by} focus: ${await how(page)}`); await page.keyboard.press(by === 'space' ? 'Space' : 'Enter'); }
  await wait(2500); console.log(`${name} ${by}: before ${before} | after ${await how(page)} | asked ${asked.join(' , ')}`); await page.context().close();
}));
await browser.close();
