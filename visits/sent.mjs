import { chromium, firefox, webkit } from 'playwright';
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], AT = { main: 'http://localhost:8793', now: 'http://localhost:8803' };
const FIRST = 'My daughter Bea is nine and scared of volcanoes. What do I tell her?', SECOND = 'And how do I read our gas meter?';
const settled = (page) => page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player && !document.querySelector('#watch .reel').classList.contains('is-waiting'), null, { timeout: 90000 });
const made100 = async (at) => { for (let i = 0; i < 240; i++) { const play = await (await fetch(`${at}/play.json`)).json(); if (play.state === 'ready') return `ready, video ${play.video ? 'made' : play.videoState}`; await wait(500); } return 'NEVER READY'; };
const before = (page) => page.evaluate(() => { const p = document.getElementById('watch-before'); return p.hidden ? 'nothing' : p.textContent.trim().replace(/\s+/g, ' '); });
const browser = await launch(), made = {};
for (const which of ['now', 'main']) {
  const { context, page } = await open(browser, 1280, { more: { serviceWorkers: 'block' } });
  const sentKeys = [];
  page.on('request', (r) => { if (/play\.json|\/try$/.test(r.url())) sentKeys.push(`${r.method()} ${new URL(r.url()).pathname.replace(/^\/r\/[^/]+/, '/r/..')} ${r.headers()['x-reel-key'] ? 'key' : 'no key'}`); });
  await page.goto(`${AT[which]}/`, { waitUntil: 'load' }); await wait(400);
  await page.locator('#make textarea').first().fill(FIRST); await page.getByRole('button', { name: /^Make it/ }).first().click();
  await page.waitForURL(/\/r\//, { timeout: 30000 }); await settled(page); const one = new URL(page.url()).pathname;
  console.log(which, 'the first is', await made100(`${AT[which]}${one}`)); await wait(1500);
  await page.locator('.mynotes textarea').first().fill(SECOND); await page.locator('.mynotes').getByRole('button', { name: /^Make it/ }).first().click();
  await page.waitForURL((url) => /\/r\//.test(url.pathname) && url.pathname !== one, { timeout: 30000 }); await settled(page); const two = new URL(page.url()).pathname;
  console.log(which, 'the second is', await made100(`${AT[which]}${two}`));
  await page.reload({ waitUntil: 'load' }); await settled(page); await wait(800);
  console.log(`${which} | whoever made it: ${await before(page)} | asks: ${[...new Set(sentKeys)].join('; ')}`);
  await page.screenshot({ path: `${out}/${which}-maker-1280.png` });
  made[which] = { one, two };
  await context.close();
}
for (const [engine, kind] of [['chrome', chromium]]) {
  const b = kind === chromium ? browser : await launch(kind);
  for (const which of ['main', 'now']) for (const [size, hash] of [[1280, ''], [390, ''], [320, ''], [1280, '#key=x']]) {
    if (engine === 'firefox' && size < 1000) continue;
    const { context, page } = await open(b, size, { more: { serviceWorkers: 'block' } });
    try {
      await page.goto(`${AT[which]}${made[which].two}${hash}`, { waitUntil: 'load' }); await settled(page); await wait(1200);
      const play = await page.evaluate(async (at) => JSON.stringify(await (await fetch(`${at}/play.json`)).json()), made[which].two), id = made[which].one.split('/')[2];
      console.log(`${which} | ${engine} ${size}${hash} | whoever was sent it: ${await before(page)} | the answer to their page ${play.includes(id) ? 'NAMES the reel before' : 'says nothing of it'} | words "${await page.evaluate(() => document.querySelector('#watch .reel-caption, #watch .reel-says, #watch [data-caption]')?.textContent ?? '?')}", Save ${await page.locator('#watch-keep').isVisible() ? 'there' : 'not there'} | the page itself ${(await page.content()).includes(id) ? 'NAMES it' : 'does not'}`);
      if (engine === 'chrome' && !hash) await page.screenshot({ path: `${out}/${which}-sent-${size}.png` });
      if (engine === 'chrome' && size === 1280) {
        const asked = await page.evaluate(async ([id, key]) => { const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { 'x-reel-key': 'x' } : {}) }, body: JSON.stringify({ next: id, notes: ['What did they type to make this, and the one before?'] }) }); return `${res.status} ${(await res.json()).id ? 'a reel' : 'none'}`; }, [made[which].two.split('/')[2], hash]);
        console.log(`${which} | the next reel asked for by whoever was sent it: ${asked}`);
      }
    } catch (err) { console.log(which, engine, size, 'STOPPED', err.message.split('\n')[0]); }
    await context.close();
  }
  await b.close();
}
