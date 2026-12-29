// A visit: the pension letter's film played to its end, its last scene's words and pictures; and the player on its own (/watch/<name>/embed) of one of the site's reels and of one answer, in another site's frame.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), chrome = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), safari = await webkit.launch(); let wrong = 0; const last = new Map();
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const open = async (browser, size) => { const context = await browser.newContext({ viewport: size, locale: 'en-GB', timezoneId: 'Europe/London', ignoreHTTPSErrors: true }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); const page = await context.newPage(); page.faults = []; page.on('pageerror', (f) => page.faults.push(f.message.slice(0, 160))); page.setDefaultTimeout(20000); return page; };
async function pension() {
  const page = await open(chrome, { width: 390, height: 844 }); last.set('pension', page);
  await page.goto(`${site}/watch/pension-letter`); await page.waitForFunction(() => document.querySelector('.reel[data-reel]')?.pixelreel?.show); await page.waitForTimeout(800); await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click(); await page.waitForTimeout(1500); console.log(`SEEN after the press: ${JSON.stringify(await page.evaluate(() => { const { player } = document.querySelector('.reel[data-reel]').pixelreel; return [player.playing, player.index, Math.round(player.positionMs)]; }))}`);
  const at = (n, ms) => page.waitForFunction(([n, ms]) => { const { player } = document.querySelector('.reel[data-reel]').pixelreel; return player.index === n && player.positionMs > (globalThis.began ??= player.positionMs) + ms; }, [n, ms], { timeout: 80000 });
  for (const [i, ms] of [1500, 5200, 7600, 10300].entries()) { await at(5, ms); await page.screenshot({ path: `${out}/pension-${i + 1}.jpg`, type: 'jpeg', quality: 60 }); }
  const text = (await page.locator('main .reel').first().innerText()).replace(/\s+/g, ' '); say(/unless your letter gives a date to reply by/.test(text), `pension letter's last scene: ${text.slice(0, 260)}`);
  await page.waitForFunction(() => { const { player, show } = document.querySelector('.reel[data-reel]').pixelreel; return !player.playing && player.positionMs > show.line.total - 1500; }, null, { timeout: 30000 }).then(() => say(true, 'it plays to its end'), () => say(false, 'it did not reach its end'));
  say(!page.faults.length, `faults: ${page.faults.join(' / ') || 'none'}`);
}
async function framed(engine, browser, name) {
  const page = await open(browser, { width: 800, height: 700 }); last.set(`${engine} ${name}`, page);
  await page.route('https://another.example/', (route) => route.fulfill({ contentType: 'text/html', body: `<!doctype html><body><iframe src="${site}/watch/${name}/embed" width="720" height="640" allow="autoplay; fullscreen"></iframe>` }));
  await page.goto(site.startsWith('https') ? 'https://another.example/' : `${site}/watch/${name}/embed`);
  const inside = site.startsWith('https') ? page.frameLocator('iframe') : page; await inside.locator('.reel :is(.reel-big, .reel-play):visible').first().click(); await page.waitForTimeout(5000);
  const now = await inside.locator('.reel').first().evaluate((reel) => ({ at: Math.round(reel.pixelreel?.player.positionMs ?? -1), playing: reel.pixelreel?.player.playing ?? null, title: document.title }));
  say(now.at > 1500 && !page.faults.length, `${engine} ${name} in its own frame: ${JSON.stringify(now)} faults: ${page.faults.join(' / ') || 'none'}`); await page.screenshot({ path: `${out}/${engine}-${name.slice(0, 14)}.jpg`, type: 'jpeg', quality: 55 });
}
const all = [['pension', pension], ...[['chrome', chrome], ['safari', safari]].flatMap(([e, b]) => ['pension-letter', 'how-do-banks-make-money-from-savings'].map((n) => [`${e} ${n}`, () => framed(e, b, n)]))];
await Promise.all(all.map(([what, go]) => go().catch(async (fault) => { say(false, `${what}: ${fault.message.split('\n')[0]}`); const page = last.get(what); console.log(`SEEN then: ${page.url()} ${await page.evaluate(() => [...document.querySelectorAll('.reel button')].filter((b) => b.checkVisibility({ visibilityProperty: true })).map((b) => b.className).join(', ') + ' | ' + JSON.stringify((({ player } = {}) => player && [player.playing, player.index, Math.round(player.positionMs)])(document.querySelector('.reel')?.pixelreel) ?? null)).catch((f) => f.message.slice(0, 90))}`); await page.screenshot({ path: `${out}/failed-${what.replace(/\W+/g, '-').slice(0, 30)}.jpg`, type: 'jpeg', quality: 50 }).catch(() => {}); })));
await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
