// A visit: the home page's first screen on an iPhone, an Android and a laptop: whether its cartoon moves, plays with sound, pauses and closes, and whether anything on the page jumps.
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), safari = await webkit.launch(), chrome = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let wrong = 0;
const WAYS = { iphone: [safari, devices['iPhone 13']], android: [chrome, { ...devices['Pixel 7'], viewport: { width: 360, height: 640 } }], laptop: [chrome, { viewport: { width: 1280, height: 720 } }], still: [chrome, { ...devices['Pixel 7'], reducedMotion: 'reduce' }] };
await Promise.all(Object.entries(WAYS).map(async ([way, [browser, look]]) => {
  const context = await browser.newContext({ ...look, ...(way === 'android' ? { recordVideo: { dir: out, size: { width: 360, height: 640 } } } : way === 'iphone' ? { recordVideo: { dir: out, size: { width: 390, height: 664 } } } : {}), locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 160))); page.setDefaultTimeout(12000);
  const say = (ok, what, now) => { if (!ok) wrong++; console.log(`FIRST ${ok ? 'right' : 'WRONG'} ${way} ${what}: ${JSON.stringify(now)}`); }, shot = (name) => page.screenshot({ path: `${out}/${way}-${name}.jpg`, type: 'jpeg', quality: 55 });
  const watch = (ms) => page.evaluate((ms) => new Promise((done) => {
    const canvas = document.querySelector('.ff-film'), box = document.querySelector('#mynotes-box'), small = Object.assign(document.createElement('canvas'), { width: 160, height: 90 }), pen = small.getContext('2d', { willReadFrequently: true });
    const seen = new Set(), places = new Set(), words = new Set(), began = performance.now();
    const go = () => { places.add(Math.round(box.getBoundingClientRect().top)); words.add(document.querySelector('.ff-says').textContent); if (canvas.offsetWidth) { pen.drawImage(canvas, 0, 0, 160, 90); let sum = 0; for (const one of new Uint32Array(pen.getImageData(0, 0, 160, 90).data.buffer)) sum = (Math.imul(sum, 31) + one) | 0; seen.add(sum); }
      if (performance.now() - began < ms) setTimeout(go, 80); else done({ pictures: seen.size, boxAt: [...places], words: [...words].length }); };
    go(); }), ms);
  let step = 'open';
  try {
    await page.goto(site); await page.waitForSelector('#first-film'); await page.waitForTimeout(900); await shot('1-arrives');
    step = 'watch'; const now = await watch(way === 'still' ? 5000 : 13000), high = page.viewportSize().height;
    if (way === 'still') { say(now.pictures === 0 && now.boxAt.length === 1, 'stays still where less movement is asked', now); await shot('2-still'); await context.close(); return; }
    say(now.pictures > 20 && now.words > 1 && now.boxAt.length === 1 && now.boxAt[0] < high, 'moves, its words change, the box stays where it is and on the first screen', { ...now, high }); await shot('2-later');
    step = 'hold'; await page.locator('.ff-hold').click(); await page.waitForTimeout(300); const held = await watch(1500); say(held.pictures <= 1, 'pauses', held); await page.locator('.ff-hold').click(); await page.waitForTimeout(300); const on = await watch(3000); say(on.pictures > 3, 'goes on again', on);
    step = 'play'; await page.locator('.ff-press').click(); await page.waitForFunction(() => [...document.querySelectorAll('.reel')].some((one) => one.pixelreel?.player?.playing)); await page.waitForTimeout(2500);
    const film = await page.evaluate(() => { const root = [...document.querySelectorAll('.reel')].find((one) => one.pixelreel?.player?.playing), { player } = root.pixelreel, key = root.querySelector('.reel-play'), at = key?.getBoundingClientRect(); return { playing: player.playing, muted: player.muted, ms: Math.round(player.positionMs), key: key?.textContent.trim() || key?.getAttribute('aria-label'), keyIn: at ? at.top >= 0 && at.bottom <= innerHeight : null, dialog: Boolean(document.querySelector('dialog[open]')) }; });
    say(film.playing && !film.muted && film.ms > 800 && film.keyIn && /Pause/.test(film.key), 'plays over the page with its voice, Pause in sight', film); await shot('3-plays');
    step = 'close'; await page.keyboard.press('Escape'); await page.waitForTimeout(900); const shut = await page.evaluate(() => ({ dialog: Boolean(document.querySelector('dialog[open]')), playing: [...document.querySelectorAll('.reel')].some((one) => one.pixelreel?.player?.playing), y: Math.round(scrollY) })); say(!shut.dialog && !shut.playing && shut.y === 0, 'closes, back where they were', shut);
    step = 'danger'; await page.locator('#mynotes-box').fill('my dad has chest pain and is sweating'); await page.waitForTimeout(1500); const rung = await page.evaluate(() => ({ ring: document.documentElement.hasAttribute('data-ring'), says999: /999/.test(document.body.innerText.slice(0, 1500)), film: (() => { const one = document.querySelector('.ff-film'); return Boolean(one?.offsetWidth) && getComputedStyle(one).visibility !== 'hidden'; })() })); say(rung.ring && rung.says999 && !rung.film, 'a danger typed: 999, and no cartoon beside it', rung); await shot('4-danger');
  } catch (fault) { wrong++; console.log(`FIRST WRONG ${way} at "${step}": ${fault.message.split('\n')[0]}`); await shot('fault').catch(() => {}); }
  if (faults.length) { wrong++; console.log(`FIRST WRONG ${way} complained: ${faults.join(' / ')}`); }
  await context.close();
}));
await safari.close(); await chrome.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
