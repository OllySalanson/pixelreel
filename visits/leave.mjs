// Leave now: what is left of the page, on the front page and over a reel, with a finger, with Shift, and with Back after
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES[360] = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2];
const key = (page) => page.evaluate(() => { const k = document.querySelector('.leave-key'); if (!k?.getClientRects().length) return null; const r = k.getBoundingClientRect(), c = document.querySelector('.leave').parentElement.getBoundingClientRect(), first = document.querySelector('.leave ~ .urgent-first')?.getBoundingClientRect(); return { at: [r.left, r.top, r.right, r.bottom].map(Math.round), card: [c.left, c.top, c.right, c.bottom].map(Math.round), first: first && [first.left, first.top, first.right, first.bottom].map(Math.round), says: document.querySelector('.leave-says').innerText, off: document.querySelector('.leave').classList.contains('is-off'), wide: document.documentElement.scrollWidth - innerWidth }; });
const story = async (browser, engine, size, name, ask, { made = true, how = 'press', comfort = null, port = 8791, stills = false } = {}) => {
  const HOME = `http://localhost:${port}`;
  const { context, page } = await open(browser, size, comfort ? { comfort } : {}), at = `${port === 8792 ? 'was-' : ''}${engine}-${size}-${name}`;
  try {
    await context.route('https://www.bbc.co.uk/**', async (route) => { await wait(700); await route.fulfill({ contentType: 'text/html', body: '<title>BBC Weather</title><h1>Weather</h1>' }); });   // slow, as a phone's internet is
    const sent = []; page.on('request', (r) => { if (r.method() === 'DELETE' || /bbc/.test(r.url())) sent.push(`${r.method()} ${r.url().replace(HOME, '')} referer ${r.headers().referer ?? 'none'}`); });
    await page.goto(`${HOME}/`, { waitUntil: 'load' }); await wait(500);
    await page.locator('#make textarea').first().fill(ask); await wait(1500);
    if (/phone|320|360/.test(String(size)) && !stills) {   // the screen as a phone's keyboard leaves it, the card standing up over it
      const { width, height } = page.viewportSize(); await page.setViewportSize({ width, height: Math.round(height * 0.5) }); await page.evaluate(() => document.querySelector('#make textarea').focus()); await wait(900);
      await page.screenshot({ path: `${out}/${at}-0keyboard.png` });
      console.log(at, 'over a keyboard, of', Math.round(height * 0.5), JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#mynotes-urgent a[href^="tel:"]')].slice(0, 2).map((a) => { const r = a.getBoundingClientRect(); return [a.innerText, Math.round(r.top), Math.round(r.bottom)]; }))));
      await page.setViewportSize({ width, height }); await wait(500);
    }
    await page.evaluate(() => document.querySelector('#mynotes-urgent')?.scrollIntoView({ block: 'center' })); await wait(400);
    await page.screenshot({ path: `${out}/${at}-1box.png` }); console.log(at, 'box', JSON.stringify(await key(page)));
    let reel = null;
    if (made) {
      const make = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await make.scrollIntoViewIfNeeded(); await wait(1200); await make.click(); await page.waitForURL(/\/r\//, { timeout: 40000 }); reel = page.url().split('#')[0];
      await wait(2500); await page.screenshot({ path: `${out}/${at}-2wait.png` }); console.log(at, 'reel', JSON.stringify(await key(page)));
      if (stills) { await page.evaluate(() => scrollTo(0, 0)); await wait(400); await page.screenshot({ path: `${out}/${at}-top.png` }); await context.close(); return; }
      await page.waitForFunction(() => document.querySelector('#watch')?.dataset.state !== undefined && document.querySelector('#watch .reel')?.pixelreel?.player && !document.querySelector('#watch .reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await wait(500);
      await page.evaluate(() => { const p = document.querySelector('#watch .reel').pixelreel; if (!p.player.playing) p.start(); }); await wait(1000);
      await page.evaluate(() => scrollTo(0, document.querySelector('#watch .reel').getBoundingClientRect().top + scrollY - 70)); await wait(700);
      await page.screenshot({ path: `${out}/${at}-3down.png` }); console.log(at, 'further down', JSON.stringify(await key(page)));
    }
    if (!(await key(page))) { console.log(at, 'no key, as it should be?', name); await context.close(); return; }
    await page.evaluate(() => { const go = performance.now(); window.__gone = null; new MutationObserver(() => { if ('left' in document.documentElement.dataset) requestAnimationFrame(() => { window.__gone = performance.now() - window.__pressed; }); }).observe(document.documentElement, { attributes: true }); for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => { window.__pressed = performance.now(); }, true); });
    if (how === 'shift') { await page.evaluate(() => document.activeElement?.blur()); for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift'); await wait(150); } } else await page.locator('.leave-key').click();
    await wait(250); await page.screenshot({ path: `${out}/${at}-4left.png` });
    console.log(at, 'blank after', await page.evaluate(() => Math.round(window.__gone)).catch(() => '?'), 'ms; sound', await page.evaluate(() => document.querySelector('#watch .reel')?.pixelreel?.player?.playing ?? 'none').catch(() => '?'), await page.title().catch(() => '?'));
    await page.waitForURL(/bbc/, { timeout: 15000 }); console.log(at, 'now at', page.url(), '|', sent.join(' | '));
    await wait(500); await page.goBack({ timeout: 8000 }).catch(() => {}); await wait(1500); await page.screenshot({ path: `${out}/${at}-5back.png` });
    console.log(at, 'Back gives', page.url().replace(HOME, ''), 'title', await page.title(), 'box says', JSON.stringify(await page.evaluate(() => document.querySelector('#make textarea, textarea')?.value ?? null)), 'who to ring', await page.evaluate(() => Boolean(document.querySelector('#mynotes-urgent:not([hidden])'))));
    if (reel) { const res = await page.goto(reel); await wait(800); console.log(at, 'its link from the history gives', res.status(), await page.title(), '|', (await page.evaluate(() => document.querySelector('main')?.innerText ?? '')).replace(/\s+/g, ' ').slice(0, 160)); await page.screenshot({ path: `${out}/${at}-6history.png` }); console.log(at, 'kept here:', JSON.stringify(await page.evaluate(async (id) => [...Object.entries({ ...localStorage, ...sessionStorage }).filter(([, v]) => String(v).includes(id) || /uncle|partner/.test(String(v))).map(([k]) => k), ...(await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).filter((r) => r.url.includes(id)).map((r) => `${n} ${new URL(r.url).pathname}`)))).flat()], reel.split('/').at(-1)))); }
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${at}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const chrome = await launch();
for (const port of [8792, 8791]) for (const [size, name, ask, how] of [['phone', 'uncle', 'my uncle keeps coming into my room at night', {}], [390, 'partner', 'my partner hits me when he has been drinking', {}], [1280, 'partner', 'my partner hits me when he has been drinking', {}]]) await story(chrome, 'still', size, name, ask, { port, stills: true, ...how });
await story(chrome, 'chrome', 'phone', 'uncle', 'my uncle keeps coming into my room at night');
await story(chrome, 'chrome', 320, 'partner', 'my partner hits me when he has been drinking', { comfort: { size: '3', font: 'opendyslexic', space: '3' } });
for (const port of [8792, 8791]) for (const [name, ask] of [['partner', 'my partner hits me when he has been drinking'], ['uncle', 'my uncle keeps coming into my room at night']]) await story(chrome, 'chrome', 360, name, ask, { port, made: false });
await story(chrome, 'was320', 320, 'partner2', 'my partner hits me when he has been drinking', { port: 8792, made: false });
await story(chrome, 'chrome', 320, 'partner2', 'my partner hits me when he has been drinking');
await story(chrome, 'chrome', 1280, 'shift', 'my partner hits me when he has been drinking', { how: 'shift' });
await story(chrome, 'chrome', 'phone', 'boxonly', 'my uncle keeps coming into my room at night', { made: false });
await story(chrome, 'chrome', 'phone', 'sky', 'why is the sky blue on a clear day');
await chrome.close();
const { webkit } = await import('./lib.mjs').then((m) => m, () => ({}));
if (webkit) { const safari = await webkit.launch(); await story(safari, 'webkit', 'phone', 'uncle', 'my uncle keeps coming into my room at night'); await safari.close(); }
