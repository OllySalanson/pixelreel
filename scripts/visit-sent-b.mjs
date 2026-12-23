// A visit on the stand (--stand): Sam makes a reel and sends it, and friends open what was sent, watch it, make one of
// their own from it and send that on. Every press is counted. And the reel in a frame on another website.
/* global document */
import { createServer } from 'node:http';
import { chromium, devices, webkit } from 'playwright';

const [site, out] = process.argv.slice(2);
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const quiet = () => localStorage.setItem('pixelreel-count', 'off');
const note = (...words) => console.log('NOTE', ...words);
const laptop = { viewport: { width: 1366, height: 650 } };

async function open(engine, look, film) {
  const browser = await engine.launch();
  const context = await browser.newContext({ ...british, ...look, ...(film ? { recordVideo: { dir: `${out}/film-${film}`, size: look.viewport } } : {}) });
  await context.addInitScript(quiet);
  const page = await context.newPage();
  page.on('pageerror', (fault) => note(film, 'FAULT', fault.message));
  let presses = 0;
  const press = async (what) => { presses += 1; const it = typeof what === 'string' ? page.locator(what).first() : what; await (look.hasTouch ? it.tap() : it.click()); };
  const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
  return { browser, context, page, press, shot, presses: () => presses };
}

/** Types `words` in the box that is on the page and makes it. Resolves to the reel's address, once it can be played. */
async function make(me, words) {
  const box = me.page.locator('#mynotes-box').first();
  await me.press(box);
  await box.fill(words);
  await me.press('#mynotes-make');
  await me.page.waitForURL(/\/r\//, { timeout: 60000 });
  const at = new URL(me.page.url());
  await me.page.waitForFunction(() => document.querySelector('#watch') && !document.querySelector('#watch .reel').classList.contains('is-waiting'), null, { timeout: 120000 });
  return at.pathname;
}

// Sam, on a laptop: makes one, watches to the end, sends it
const sam = await open(chromium, laptop, 'sam-laptop');
await sam.context.grantPermissions(['clipboard-read', 'clipboard-write']);
await sam.page.goto(site);
await sam.page.waitForTimeout(1200);
await sam.shot('sam-0-home');
const reel = await make(sam, 'why is the sky blue at noon but red at teatime');
note('Sam made', reel, 'in presses:', sam.presses());
await sam.page.waitForTimeout(1500);
await sam.shot('sam-1-ready');
const toEnd = async (me) => { for (let i = 0; i < 14 && !(await me.page.locator('#watch .reel-end').isVisible()); i++) { await me.page.locator('#watch .reel-next').click(); await me.page.waitForTimeout(700); } await me.page.waitForTimeout(1200); };
if (await sam.page.locator('#watch .reel-big').isVisible()) await sam.press('#watch .reel-big');
await sam.page.waitForTimeout(1500);
await toEnd(sam);
await sam.shot('sam-2-end');
await sam.press('#watch .reel-end [data-send-it]');
await sam.page.waitForTimeout(900);
await sam.shot('sam-3-send');
note('on the clipboard:', await sam.page.evaluate(() => navigator.clipboard.readText()));
note('WhatsApp gets:', await sam.page.locator('[data-send-by=whatsapp]').getAttribute('href'));
note('Email gets:', await sam.page.locator('[data-send-by=email]').getAttribute('href'));
await sam.press('#send [data-close]');

// the friends: each opens the link and nothing else
for (const [name, engine, look, words] of [
  ['jo-android', chromium, devices['Pixel 7'], 'how do I read my gas meter'],
  ['bea-iphone', webkit, devices['iPhone 13'], 'what does the offside rule mean'],
  ['lee-laptop', chromium, laptop, 'what does this pension letter mean']
]) {
  const me = await open(engine, look, name);
  try {
    const began = Date.now();
    await me.page.goto(site + reel);
    await me.page.waitForTimeout(1500);
    await me.shot(`${name}-0-opens`);
    await me.press('#watch .reel-big');
    await me.page.waitForTimeout(4000);
    await me.shot(`${name}-1-plays`);
    await toEnd(me);
    await me.shot(`${name}-2-end`);
    note(name, 'the end says:', JSON.stringify(await me.page.locator('#watch .reel-end').innerText()));
    await me.press('#watch .reel-end [data-own]');
    await me.page.waitForTimeout(1500);
    await me.shot(`${name}-3-own`);
    note(name, 'the box says:', JSON.stringify((await me.page.locator('.mynotes').first().innerText()).slice(0, 700)));
    const own = await make(me, words);
    note(name, 'has one of their own:', own, 'presses in all:', me.presses(), 'seconds:', Math.round((Date.now() - began) / 1000));
    await me.page.waitForTimeout(1200);
    await me.shot(`${name}-4-theirs`);
    if (await me.page.locator('#watch .reel-big').isVisible()) note(name, 'their own did not start by itself: Play is showing');
    await toEnd(me);
    await me.shot(`${name}-5-their-end`);
    await me.page.goto(`${site}/yours`);
    await me.page.waitForTimeout(2000);
    await me.page.screenshot({ path: `${out}/${name}-6-yours.png`, fullPage: true });
  } catch (fault) {
    note(name, 'STOPPED', fault.message.split('\n')[0]);
    await me.shot(`${name}-stopped`);
  }
  await me.context.close();
  await me.browser.close();
}

// the reel on somebody's own website, in the frame Put it on my website gives
await sam.press('#watch .watch-foot [data-website]');
await sam.page.waitForTimeout(700);
await sam.shot('sam-4-website');
const lines = await sam.page.locator('#website-code').inputValue();
note('the lines for a website:', lines);
const host = createServer((_, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(`<!doctype html><meta name=viewport content="width=device-width"><body style="font:18px/1.6 Georgia;max-width:720px;margin:2em auto;padding:0 1em"><h1>Hill Road Garden Club</h1><p>We asked why the sky is blue. Here is the answer.</p>${lines}<p>Next meeting: the first Monday.</p>`)).listen(8799);
for (const [name, look] of [['embed-laptop', laptop], ['embed-phone', devices['Pixel 7']]]) {
  const me = await open(chromium, look, name);
  await me.page.goto('http://127.0.0.1:8799/');
  await me.page.waitForTimeout(2500);
  await me.page.screenshot({ path: `${out}/${name}-0.png`, fullPage: true });
  const frame = me.page.frameLocator('iframe');
  await me.press(frame.locator('.reel-big'));
  await me.page.waitForTimeout(3500);
  for (let i = 0; i < 14 && !/Again/.test(await frame.locator('.reel-play .on').innerText()); i++) { await frame.locator('.reel-next').click(); await me.page.waitForTimeout(700); }
  await me.page.waitForTimeout(1200);
  await me.page.screenshot({ path: `${out}/${name}-1-end.png`, fullPage: true });
  const [opened] = await Promise.all([me.context.waitForEvent('page'), me.press(frame.locator('.embed-from a'))]);
  await opened.waitForLoadState();
  await opened.waitForTimeout(1200);
  note(name, 'Made with Pixel Reel leads to', opened.url());
  await opened.screenshot({ path: `${out}/${name}-2-leads-to.png` });
  await me.browser.close();
}
host.close();

// what a friend meets where a reel has gone, and at an address cut short on its way
const lost = await open(chromium, devices['Pixel 7'], null);
for (const [name, path] of [['gone', '/r/AAAAAAAAAAAAAAAAAAAAAA'], ['cut-short', reel.slice(0, -4)], ['full-stop', `${reel}.`], ['with-words', `${reel}?fbclid=abc123`]]) {
  const res = await lost.page.goto(site + path);
  await lost.page.waitForTimeout(900);
  await lost.shot(`lost-${name}`);
  note(name, res.status(), await lost.page.title());
}
await lost.browser.close();
await sam.context.close();
await sam.browser.close();
