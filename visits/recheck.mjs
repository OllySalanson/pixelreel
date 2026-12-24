// A press whose answer never comes (what was sent gets there), and a signal that goes and comes back. 8791 as it is on main, 8801 as it is on this branch, both with the front door on
import { chromium, webkit } from 'playwright';
import { writeFileSync } from 'node:fs';
const out = process.argv[2], wait = (ms) => new Promise((done) => setTimeout(done, ms));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
let n = 20;
const SAYS = () => [...document.querySelectorAll('[role=status], [role=alert]')].filter((e) => e.getClientRects().length && e.textContent.trim()).map((e) => e.querySelector('[data-says]')?.dataset.says ?? e.textContent.trim().replace(/\s+/g, ' ').slice(0, 90)).join(' / ');
async function story(browser, kind, which, port, name, { quiet = 0, ready = false, photo = false, offline = null, after = 0, words = 'why do boats float' }) {
  const id = `${kind}-${which}-${name}`, context = await browser.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'en-GB', timezoneId: 'Europe/London', extraHTTPHeaders: { 'x-forwarded-for': `203.0.113.${n++}` } });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(id, 'FAULT', e.message));
  const reels = new Set(), sent = []; let left = quiet, began = 0;
  await page.route('**/try', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    began ||= Date.now(); sent.push(((Date.now() - began) / 1000).toFixed(0) + 's');
    try {
      const res = await route.fetch(), text = await res.text(); try { const { id: reel } = JSON.parse(text); if (reel) reels.add(reel); else sent.push(res.status() + ' ' + text.slice(0, 80)); } catch { /* not a reel */ }
      if (left > 0) { left -= 1; return; }   // it got there, and nothing ever comes back
      await route.fulfill({ response: res, body: text });
    } catch (err) { sent.push('x ' + err.message.split('\n')[0].slice(0, 60)); await route.abort().catch(() => {}); }
  });
  const told = []; let last = null;
  const look = async (from) => { const now = page.url().includes('/r/') ? 'its reel' : await page.evaluate(SAYS).catch(() => last); if (now !== last) { told.push(`${((Date.now() - from) / 1000).toFixed(1)}s "${now}"`); last = now; } return now === 'its reel'; };
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(1500);
    let gone = null;
    if (offline === 'half') { let seen = 0; page.on('request', (req) => { if (!gone && /challenges\.cloudflare\.com/.test(req.url()) && !/api\.js/.test(req.url()) && ++seen === 2) gone = wait(after).then(() => context.setOffline(true)).then(() => { told.push(`cut off at ${req.url().replace(/.*cloudflare.com/, '').slice(0, 40)}`); }); }); }
    if (ready) { await page.locator('button[data-try-note]').first().scrollIntoViewIfNeeded(); await page.locator('button[data-try-note]').first().tap(); }
    else {
      if (photo) { await page.setInputFiles('#mynotes-files', { name: 'letter.png', mimeType: 'image/png', buffer: PNG }).catch((e) => console.log(id, e.message.split('\n')[0])); await wait(1500); }
      if (offline === 'typing') { await page.locator('#mynotes-box').tap(); await context.setOffline(true); }
      await page.locator('#mynotes-box').fill(words); await wait(offline === 'half' ? 250 : 400);
      if (offline && offline !== 'half') await context.setOffline(true);
      await page.locator('#mynotes-make').tap();
    }
    let from = Date.now(); let there = false;
    if (offline) {
      for (; Date.now() - from < 3000;) { await look(from); await wait(200); }
      await context.setOffline(false); told.push(`${((Date.now() - from) / 1000).toFixed(1)}s SIGNAL BACK`);
      let pressed = false;
      for (; Date.now() - from < 60000 && !there;) {
        there = await look(from); await wait(200);
        if (!there && !pressed && !(await page.evaluate(() => !document.querySelector('#mynotes-make') || document.querySelector('#mynotes-make').disabled || /One moment|Still/.test(document.querySelector('#mynotes-says')?.textContent)).catch(() => true))) { pressed = true; await page.locator('#mynotes-make').tap(); told.push(`${((Date.now() - from) / 1000).toFixed(1)}s PRESSED AGAIN`); }
      }
    } else for (let shot = false; Date.now() - from < 95000 && !there;) { there = await look(from); await wait(250); if (!shot && !there && Date.now() - from > 12000) { shot = true; await page.screenshot({ path: `${out}/${id}.png` }); } if (last && /reached|internet|did not work/i.test(last)) break; }
    console.log(id, '|', told.join(' -> '), '| sent at', sent.join(', '), '| different reels made:', reels.size);
  } catch (err) { console.log(id, 'STOPPED', err.message.split('\n')[0]); }
  await page.screenshot({ path: `${out}/${id}-end.png` }).catch(() => {});
  await context.close();
}
for (const [kind, engine] of [['chrome', chromium]]) {
  const browser = await engine.launch(), jobs = [];
  for (const [which, port] of [['before', 8791], ['now', 8801]]) for (const n of [1, 2, 3, 4, 5, 6]) jobs.push(() => story(browser, kind, which, port, `cut-off-half-way-${n}`, { offline: 'half', after: [0, 30, 60, 100, 150, 300][n - 1], words: `how do bees fly ${n}` }));
  for (const [which, port] of [['before', 8791], ['now', 8801]]) jobs.push(() => story(browser, kind, which, port, 'nothing-wrong', { words: 'how do trains stop' }));
  await Promise.all(Array.from({ length: 2 }, async () => { while (jobs.length) await jobs.shift()(); }));
  await browser.close();
}
