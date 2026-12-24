import { chromium, devices, webkit, firefox } from 'playwright';
import { writeFileSync } from 'node:fs';
const [out] = process.argv.slice(2), WAS = 'http://localhost:8901', NOW = 'http://localhost:8951', said = [];
const say = (line) => { console.log(line); said.push(line); writeFileSync(`${out}/numbers.txt`, said.join('\n')); };
const middle = (all) => all.toSorted((a, b) => a - b)[Math.floor(all.length / 2)];
const quiet = (c) => c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
// 1. a slow phone: Slow 4G as Lighthouse has it, and a processor four times slower, five fresh visits each, in turns
const browser = await chromium.launch(), rows = { was: [], now: [] };
for (let n = 0; n < 5; n++) for (const [name, site] of [['was', WAS], ['now', NOW]]) {
  const c = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London' }); await quiet(c);
  const page = await c.newPage(), cdp = await c.newCDPSession(page); let bytes = 0; const files = [];
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562, downloadThroughput: 1.6e6 * 0.9 / 8, uploadThroughput: 750e3 * 0.9 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const names = new Map(); cdp.on('Network.requestWillBeSent', (e) => names.set(e.requestId, e.request.url)); cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; files.push([Math.round(e.encodedDataLength / 1024), names.get(e.requestId)?.replace(site, '')]); });
  await page.addInitScript(() => {
    window.seen = {}; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.seen.lcp = Math.round(e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
    let shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) { shift += e.value; window.seen.shift = shift; } }).observe({ type: 'layout-shift', buffered: true });
    const look = () => { const b = document.querySelector('[data-price]'); if (b && getComputedStyle(b).visibility === 'visible' && performance.getEntriesByName('first-contentful-paint')[0]) window.seen.price ??= Math.round(performance.now()); if (document.querySelector('.sofa')?.dataset.drawn !== undefined) window.seen.sofa ??= Math.round(performance.now()); const s = document.querySelector('.sofa-screen > canvas'); if (window.seen.sofa && s?.getContext('2d').getImageData(50, 30, 1, 1).data[3]) window.seen.reel ??= Math.round(performance.now()); if (document.querySelector('[data-choose]')?.disabled === false && window.pixelreelAwake) window.seen.awake ??= Math.round(performance.now()); if (performance.now() < 25000) requestAnimationFrame(look); }; requestAnimationFrame(look);
  });
  await page.goto(`${site}/plans`, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(n === 0 ? 14000 : 9000);
  const seen = await page.evaluate(() => ({ ...window.seen, fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), film: Math.round(performance.getEntriesByType('resource').find((e) => e.name.endsWith('wall-3.films'))?.responseEnd ?? 0), main: Math.round(performance.getEntriesByType('resource').filter((e) => e.name.includes('/js/')).at(-1)?.responseEnd ?? 0) }));
  rows[name].push({ ...seen, kb: Math.round(bytes / 1024) }); if (n === 0) say(`${name} files, KB: ${files.toSorted((a, b) => b[0] - a[0]).slice(0, 14).map((f) => f.join(' ')).join(', ')}`);
  await c.close();
}
for (const name of ['was', 'now']) say(`${name}: ${['fcp', 'price', 'lcp', 'sofa', 'film', 'reel', 'main', 'shift', 'kb'].map((k) => `${k} ${middle(rows[name].map((r) => r[k] ?? 0))}`).join(', ')}   (${rows[name].map((r) => r.price).join(' ')})`);
// 2. how each of the words on the velvet stands out, and how big each key is
{
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London' }); await quiet(c); const page = await c.newPage(); await page.goto(`${NOW}/plans`); await page.waitForTimeout(1500);
  say(`keys: ${JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.seat .btn, .foot-nav a')].filter((b) => b.offsetWidth).map((b) => { const r = b.getBoundingClientRect(); return `${b.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`; }).slice(0, 4)))}`);
  say(`read out: ${JSON.stringify(await page.locator('#plans-pick').ariaSnapshot())}`);
  await c.close();
}
// 3. it works with keys alone, with less movement, with no scripts, and in the other two browsers
const looks = [
  ['firefox', firefox, {}, null], ['safari', webkit, { ...devices['iPhone 13'] }, null], ['still', chromium, { reducedMotion: 'reduce', viewport: { width: 390, height: 844 } }, null], ['forced', chromium, { forcedColors: 'active' }, null], ['noscript', chromium, { javaScriptEnabled: false, viewport: { width: 390, height: 844 } }, null],
  ['keys', chromium, {}, async (p) => { for (let i = 0; i < 30; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(() => document.activeElement?.textContent?.trim() === 'Get 100')) break; } say(`by keys: ${await p.evaluate(() => document.activeElement?.textContent?.trim())}`); await p.waitForTimeout(4200); }],
  ['ohio', chromium, { timezoneId: 'America/New_York', locale: 'en-US' }, null], ['mars', chromium, { timezoneId: 'Africa/Nairobi', locale: 'en-KE' }, null],
  ['press', chromium, { ...devices['Pixel 7'] }, async (p) => { await p.locator('.sofa').tap({ position: { x: 350, y: 420 } }); await p.waitForTimeout(4500); }],
  ['get', chromium, { ...devices['Pixel 7'] }, async (p) => { await p.locator('[data-plan="big"] [data-choose]').tap(); await p.waitForTimeout(2500); say(`after Get 100: ${await p.evaluate(() => document.querySelector('#account-top')?.innerText.replace(/\s+/g, ' '))}`); }]
];
for (const [name, engine, how, does] of looks) {
  const b = engine === chromium ? browser : await engine.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London', ...how }); await quiet(c); const page = await c.newPage(), wrong = []; page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  try { await page.goto(`${NOW}/plans`, { waitUntil: 'load' }); await page.waitForTimeout(2500); await does?.(page); await page.screenshot({ path: `${out}/${name}.png` }); say(`${name}: ${wrong.length ? wrong.join(' | ').slice(0, 300) : 'no faults'}; prices ${name === 'noscript' ? 'as written' : await page.evaluate(() => [...document.querySelectorAll('.seat-price strong')].filter((s) => s.offsetWidth).map((s) => s.textContent).join(' '))}; slides sideways ${name === 'noscript' ? '?' : await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)}`); } catch (e) { say(`${name}: BROKE ${e.message.split('\n')[0]}`); }
  await c.close(); if (b !== browser) await b.close();
}
await browser.close();
