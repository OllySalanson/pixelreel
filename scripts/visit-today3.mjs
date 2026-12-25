// the question of the day on a day with the longest name ("Electricity"), in the letters that cut it: names whole, nothing moved by a press, what is left to press, and yesterday's page asked for again
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), DAY = new Date('2027-01-07T12:00:00Z');
const say = (what, o) => console.log(`TODAY ${what}: ${(typeof o === 'string' ? o : JSON.stringify(o)).slice(0, 900)}`);
const open = async (w, h, more = {}) => { const x = await c.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', ...more }); await x.route(/google-analytics|googletagmanager/, (r) => r.abort()); return x; };
const go = async (p, look = {}, day = DAY) => { p.on('pageerror', (e) => say('PAGE ERROR', e.message)); if (day) await p.clock.setFixedTime(day); await p.goto('/examples', { waitUntil: 'load' }); await p.evaluate((one) => Object.assign(document.documentElement.dataset, one), look); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); };
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('.today > li')].map((li) => { const b = li.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.top + scrollY)} ${Math.round(b.width)}x${Math.round(b.height)}`; }).join(' | '));
/** Names cut in two, names over their edge, drawings over their column. */
const faults = (p) => p.evaluate(() => {
  const bad = [];
  for (const key of document.querySelectorAll('.today-who')) {
    const name = key.querySelector('span'), text = name.firstChild, own = key.getBoundingClientRect(), pic = key.querySelector('.px').getBoundingClientRect(); let at = 0;
    for (const word of text.data.split(' ')) { const r = document.createRange(); r.setStart(text, at); r.setEnd(text, at + word.length); const tops = new Set([...r.getClientRects()].map((b) => Math.round(b.top))); if (tops.size > 1) bad.push(`cut: ${word}`); at += word.length + 1; }
    if (name.scrollWidth > name.clientWidth + 1) bad.push(`over: ${text.data}`);
    if (pic.left < own.left - 1 || pic.right > own.right + 1) bad.push(`drawing ${Math.round(pic.width)} in ${Math.round(own.width)}: ${text.data}`);
  }
  const size = parseFloat(getComputedStyle(document.querySelector('.today-who span')).fontSize); return { size, row: getComputedStyle(document.querySelector('.today-three')).gridTemplateColumns.split(' ').length, wide: document.documentElement.scrollWidth - innerWidth, bad };
});
const LOOKS = { plain: {}, dys: { font: 'opendyslexic' }, big: { size: '3', space: '3' }, both: { font: 'opendyslexic', size: '2', space: '2' } }, jobs = [];
for (const [w, h] of [[320, 640], [360, 740], [390, 844], [412, 915], [820, 1180], [1280, 800]]) for (const [name, look] of Object.entries(LOOKS)) jobs.push(async () => {
  const x = await open(w, h, { reducedMotion: 'reduce' }), p = await x.newPage(); await go(p, look); const before = await rows(p), at = await faults(p);
  const shot = (which) => (w < 500 || name === 'plain' ? p.locator('.today-now').screenshot({ path: `${out}/${w}-${name}-${which}.jpg`, type: 'jpeg', quality: 55 }) : null);
  await shot('1'); await p.locator('.today-who:not([data-did])').first().click(); await p.waitForTimeout(500);
  const key = await p.evaluate(() => { const b = document.querySelector('.asked-why').getBoundingClientRect(), s = document.querySelector('.today-three').getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { why: `${Math.round(b.left)},${Math.round(b.top - s.top)} ${Math.round(b.width)}x${Math.round(b.height)}`, inside: b.left >= s.left && b.right <= s.right + 1 && b.top >= s.top - 1 && b.bottom <= s.bottom + 1, pressed: Boolean(top?.closest('.asked-why')) }; });
  await shot('2'); say(`${w} ${name}`, { ...at, moved: before === await rows(p) ? 'nothing' : `${before} >> ${await rows(p)}`, ...key }); await x.close();
});
jobs.push(async () => { const x = await open(1280, 800), p = await x.newPage(); await go(p); await p.keyboard.press('Tab'); for (let i = 0; i < 30 && !(await p.evaluate(() => document.activeElement.classList.contains('today-who'))); i++) await p.keyboard.press('Tab'); await p.locator('.today-now').screenshot({ path: `${out}/ring.jpg`, type: 'jpeg', quality: 70 }); await p.keyboard.press('Enter'); await p.waitForTimeout(2600); say('by keyboard', await p.evaluate(() => [document.activeElement.textContent, document.querySelector('.today-says').textContent])); say('heard', await p.locator('.today-now').ariaSnapshot()); await x.close(); });
jobs.push(async () => { const x = await open(1280, 800, { javaScriptEnabled: false }), p = await x.newPage(); await p.goto('/examples', { waitUntil: 'load' }); await p.locator('.today-now').screenshot({ path: `${out}/no-scripts.jpg`, type: 'jpeg', quality: 60 }); say('heard with no scripts', await p.locator('.today-now').ariaSnapshot()); await x.close(); });
jobs.push(async () => { const x = await open(390, 844), p = await x.newPage(); let asked = 0; p.on('request', (r) => { if (r.isNavigationRequest()) asked++; }); await go(p, {}, new Date('2027-01-08T08:00:00Z')); await p.waitForTimeout(1500); const first = asked; await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(1200); say('another day\'s page', { asked: first, 'and looked at again within the hour': asked }); await x.close(); });
jobs.push(async () => { const x = await open(390, 844), p = await x.newPage(); await go(p); await p.locator('.today-next .asked-one').click(); await p.locator('.today-next .asked-one').hover(); await p.waitForTimeout(600); say('tomorrow pressed', p.url().replace(site, '')); const [had] = await Promise.all([p.waitForURL(/\/watch\//), (async () => { await p.locator('.today-who').nth(1).click(); await p.locator('.asked-why').click(); })()]); void had; await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(900); say('on Back', await p.evaluate(() => document.querySelector('.today-says').textContent)); await x.close(); });
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await job().catch((e) => say('STOPPED', e.message.slice(0, 260))); }));
await c.close(); process.exit(0);
