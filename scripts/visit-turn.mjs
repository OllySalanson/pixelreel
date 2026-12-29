// What visit-batch.sh does there: signs in, pays, moves up, stops and starts again; asks about a bill, and opens its reel as somebody it was sent to; and looks at every page.
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const safari = await webkit.launch(), chrome = await chromium.launch(), at = { locale: 'en-GB', timezoneId: 'Europe/London' };
const WAYS = { iphone: [safari, devices['iPhone 13']], android: [chrome, devices['Pixel 7']], laptop: [chrome, { viewport: { width: 1280, height: 800 } }] };
let wrong = 0;
const sayFor = (name) => (ok, what) => { if (!ok) wrong++; console.log(`${name} ${ok ? 'right' : 'WRONG'} ${what}`); return ok; };
async function open(way) {
  const [browser, look] = WAYS[way], context = await browser.newContext({ ...look, ...at }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 200))); page.setDefaultTimeout(20000); return { context, page, faults };
}
/** A phone turned on its side while a film plays, and back. */
async function turns(way, site, name) {
  const { context, page, faults } = await open(way), say = sayFor(name); let step = 'open'; const cdp = way === 'android' ? await context.newCDPSession(page) : null;
  const turn = async (to) => { if (cdp) await cdp.send('Emulation.setDeviceMetricsOverride', { ...to, deviceScaleFactor: 2, mobile: true, screenWidth: to.width, screenHeight: to.height, screenOrientation: to.width > to.height ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); else await page.setViewportSize(to); };
  const tall = { width: 390, height: 664 }, side = { width: 844, height: 340 };
  const seen = () => page.evaluate(() => { const reel = document.querySelector('.reel[data-reel]'), box = reel.getBoundingClientRect(), cap = reel.querySelector('.reel-cap')?.getBoundingClientRect(), play = reel.querySelector('.reel-play').getBoundingClientRect(); return { full: reel.classList.contains('is-full'), way: reel.classList.contains('is-filling') ? 'over the page' : document.fullscreenElement ? 'full screen' : 'in the page', box: [box.x, box.y, box.width, box.height].map(Math.round), captionIn: Boolean(cap) && cap.bottom <= innerHeight + 1, keysIn: play.bottom <= innerHeight + 1 && play.top >= 0, room: [innerWidth, innerHeight], type: screen.orientation?.type ?? String(globalThis.orientation), playing: reel.pixelreel.player.playing }; });
  try {
    await page.setViewportSize(tall); await page.goto(`${site}/watch/how-chatgpt-talks`); await page.waitForFunction(() => document.querySelector('.reel[data-reel]')?.pixelreel?.show); await page.waitForTimeout(700); await page.locator('main .reel .reel-play').first().click(); await page.waitForTimeout(1800);
    step = 'turn it'; await turn(side); await page.waitForTimeout(400); let got = await seen(); if (!got.full) { await page.evaluate(() => { globalThis.dispatchEvent(new Event('orientationchange')); screen.orientation?.dispatchEvent(new Event('change')); }); await page.waitForTimeout(900); got = await seen(); }
    say(!got.type.startsWith('landscape') || (got.full && got.captionIn && got.keysIn), `${way} turned: ${JSON.stringify(got)}`); await page.screenshot({ path: `${out}/${name}-turned-${way}.jpg`, type: 'jpeg', quality: 50, scale: 'css' });
    step = 'turn it back'; await turn(tall); await page.waitForTimeout(500); got = await seen(); if (got.full) { await page.evaluate(() => { globalThis.dispatchEvent(new Event('orientationchange')); screen.orientation?.dispatchEvent(new Event('change')); }); await page.waitForTimeout(1200); got = await seen(); }
    say(!got.full, `${way} turned back: ${JSON.stringify(got)}`);
  } catch (fault) { say(false, `${way} turned, at "${step}": ${fault.message.split('\n')[0]}`); }
  if (faults.length) say(false, `${way} turned: the page complained: ${faults.join(' / ')}`); await context.close();
}

await Promise.all([turns('android', site.replace(/\/$/, ''), 'lot'), turns('iphone', site.replace(/\/$/, ''), 'lot')]);
await pause(100); await safari.close(); await chrome.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
