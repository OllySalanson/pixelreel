// Walks Your ending on a stand of its own: joins the big plan, gives a name, an address and a logo, makes a reel, watches its end.
/* global document, window, innerWidth, innerHeight */
import { spawn } from 'node:child_process';
import { chromium, devices, webkit } from 'playwright';
const out = process.argv[3], wait = (ms) => new Promise((wake) => setTimeout(wake, ms));
const visitors = [
  { name: 'phone', port: 8840, is: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 }, locale: 'en-GB', timezoneId: 'Europe/London' }, logo: 'dark' },
  { name: 'laptop', port: 8850, is: { viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' }, logo: 'light' },
  { name: 'iphone', port: 8860, engine: 'webkit', is: { ...devices['iPhone 13'], locale: 'en-GB', timezoneId: 'Europe/London' }, logo: 'dark' },
  { name: 'small-phone-big-letters', port: 8870, is: { ...devices['Pixel 7'], viewport: { width: 320, height: 640 }, locale: 'en-GB', timezoneId: 'Europe/London' }, logo: 'light', reading: { size: '3', font: 'opendyslexic' } }
];
const LOGOS = {
  dark: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="300"><rect x="20" y="60" width="180" height="180" rx="40" fill="#b3261e"/><circle cx="110" cy="150" r="50" fill="#fff"/><text x="240" y="185" font-size="110" font-family="sans-serif" font-weight="bold" fill="#1b2a41">Mill Lane</text></svg>',
  light: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><circle cx="300" cy="300" r="260" fill="none" stroke="#fff" stroke-width="40"/><path d="M180 380 L300 160 L420 380 Z" fill="#fff"/></svg>'
};
const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
async function visit({ name, port, is, logo, reading, engine = 'chromium' }) {
  const site = `http://localhost:${port}`, lines = [], from = Date.now(); let bad = 0, shots = 0;
  const say = (text) => lines.push(`  ${((Date.now() - from) / 1000).toFixed(1)}s ${text}`), fail = (text) => { bad++; say(`WRONG ${text}`); };
  const stand = spawn('node', ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, PIXELREEL_FLOW_READY: '2', PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_FLOW_PACE: '0.1', ...(name === 'laptop' ? { PIXELREEL_FLOW_VIDEO: 'real', PIXELREEL_VIDEOS_PER_HOUR: '1000' } : {}) }, stdio: 'ignore' });
  const context = await browsers[engine].newContext(is), page = await context.newPage();
  page.on('pageerror', (e) => fail(`a script broke: ${e.message.slice(0, 200)}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/turnstile|challenges|favicon/i.test(m.text())) say(`console: ${m.text().slice(0, 160)}`); });
  page.on('response', (r) => { if (r.status() === 404) say(`404: ${new URL(r.url()).pathname}`); });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  page.setDefaultTimeout(12_000);
  const press = (w) => (is.hasTouch ? page.locator(w).first().tap() : page.locator(w).first().click()), shows = (w) => page.locator(w).first().waitFor({ state: 'visible' });
  const shot = async (what, more = {}) => { if (reading) await page.evaluate((want) => Object.assign(document.documentElement.dataset, want), reading); await wait(300); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), panel = await page.evaluate(() => { const it = document.querySelector('#account[open]'); return it ? it.scrollWidth - it.clientWidth : 0; }); if (panel > 0) fail(`${what}: the panel is ${panel} too wide`); if (wide > 0) fail(`${what} ${wide} too wide`); await page.screenshot({ path: `${out}/${name}-${++shots}-${what}.png`, ...more }); };
  const panel = async () => { if (await page.locator('#account[open]').count()) return; for (const key of await page.locator('[data-open="account"]').all()) if (await key.isVisible()) { await (is.hasTouch ? key.tap() : key.click()); return; } await press('[data-open="menu"]'); await page.locator('dialog[open] [data-open="account"], #menu [data-open="account"]').first().click(); };
  const says = () => page.locator('#own-end-says').textContent();
  try {
    for (let i = 0; i < 100; i++) { if (await fetch(site).then((r) => r.ok, () => false)) break; await wait(300); }
    await page.goto(site); await wait(500); await panel(); await shows('#account-ways');
    await press('.account-google'); await page.locator('input[name="code"]').fill(`${name}@example.org`); await page.locator('form button, form input[type="submit"]').first().click();
    await page.waitForURL(`${site}/**`); await wait(500); await panel(); await shows('.till-plan');
    if (await page.locator('#own-end-key').isVisible()) fail('the key is there before paying');
    await shot('plans');
    await press('.till-plan >> nth=-1'); await shows('#till-go'); say((await page.locator('#till-facts li').allTextContents()).join(' ')); await shot('before-paying');
    await press('#till-go'); await page.waitForURL(/\/pay\//); await page.locator('#pays').click(); await page.waitForURL(`${site}/**`); await shows('#own-end-key'); await shot('paid');
    await press('#own-end-key'); await shows('#own-end'); say(`focus: ${await page.evaluate(() => document.activeElement.id)}`); await shot('empty');
    { const at = () => page.evaluate(() => document.querySelector('#own-end-name').getBoundingClientRect().top), before = await at(); await page.fill('#own-end-name', 'Mill Lane Bikes'); const moved = await at() - before; if (Math.abs(moved) > 1) fail(`the field moved ${moved} as it was typed in`); } await page.fill('#own-end-web', 'nowhere'); await press('#own-end button[type="submit"]'); await page.waitForFunction(() => !/One moment/.test(document.querySelector('#own-end-says').textContent)); say(`a bad address: ${await says()}`); await shot('bad-address');
    await page.fill('#own-end-web', 'https://www.mill-lane.example/');
    await page.setInputFiles('#own-end-file', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') }); await page.waitForFunction(() => !/One moment/.test(document.querySelector('#own-end-says').textContent)); say(`a bad logo: ${await says()}`);
    await page.setInputFiles('#own-end-file', { name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(LOGOS[logo]) }); await shows('#own-end-off'); await shot('filled');
    await press('#own-end button[type="submit"]'); await page.waitForFunction(() => /Saved/.test(document.querySelector('#own-end-says').textContent)); say(await says()); if (!await page.evaluate(() => { const b = document.querySelector('#own-end-says').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })) fail('Saved is out of sight'); await shot('saved');
    await press('#own-end-back'); await shows('#own-end-key'); await press('#own-end-key'); await shows('#own-end-off'); say(`kept: ${await page.inputValue('#own-end-name')} / ${await page.inputValue('#own-end-web')}`);
    await page.keyboard.press('Escape'); await wait(300);
    // a reel of theirs
    const id = await page.evaluate(async () => { const r = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': 'good', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['Why do bicycle chains need oil?'] }) }); return r.json(); });
    const reel = id.id ?? id.url?.split('/r/')[1]?.slice(0, 22);
    let play; for (let i = 0; i < 110; i++) { play = await (await fetch(`${site}/r/${reel}/play.json`)).json(); if (play.state === 'ready' && play.video) break; await wait(500); }
    say(`its state: ${play.state}, video ${play.video ? 'made' : 'not made'}`);
    for (const [what, path] of [['reel', ''], ['embed', '/embed']]) {
      await page.goto(`${site}/r/${reel}${path}`); await wait(900);
      if (path && !await page.locator('.reel-by').count()) fail('no ending on the embed');
      await page.evaluate(() => { const end = document.querySelector('.reel-end'); end.hidden = false; window.dispatchEvent(new Event('resize')); }); await shot(`${what}-end`);
      say(`${what}: ${(await page.locator('.reel-end').innerText()).replace(/\s+/g, ' ')} | ours under it: ${await page.locator('.embed-from').count()}`);
    }
    if (play.video) { const bytes = Buffer.from(await (await fetch(`${site}/r/${reel}/video.mp4`)).arrayBuffer()); (await import('node:fs')).writeFileSync(`${out}/${name}.mp4`, bytes); if (bytes.length) spawn('ffmpeg', ['-loglevel', 'error', '-y', '-sseof', '-0.4', '-i', `${out}/${name}.mp4`, '-frames:v', '1', `${out}/${name}-video-end.png`]); await wait(3000); }
  } catch (e) { fail(e.message.split('\n')[0].slice(0, 220)); await page.screenshot({ path: `${out}/${name}-wrong.png` }).catch(() => {}); }
  await context.close(); stand.kill();
  if (bad) process.exitCode = 1;
  console.log(`${bad ? 'WRONG' : 'ok'} ${name}\n${lines.join('\n')}`);
}
for (const one of visitors) await visit(one); await Promise.all(Object.values(browsers).map((one) => one.close()));
