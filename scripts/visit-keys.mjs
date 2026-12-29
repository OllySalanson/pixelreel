// Each key of a reel's player, pressed on an iPhone, an Android and a laptop, and what it did.
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), safari = await webkit.launch(), chrome = await chromium.launch(); let wrong = 0;
const WAYS = { iphone: [safari, devices['iPhone 13']], android: [chrome, { ...devices['Pixel 7'], viewport: { width: 360, height: 640 } }], laptop: [chrome, { viewport: { width: 1280, height: 720 } }] };
await Promise.all(Object.entries(WAYS).map(async ([way, [browser, look]]) => {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 160))); page.setDefaultTimeout(9000);
  const is = () => page.evaluate(() => { const root = document.querySelector('main .reel'), { player } = root.pixelreel, key = (name) => { const one = root.querySelector(name), b = one.getBoundingClientRect(); return one.checkVisibility() ? { says: (one.innerText.trim() || one.getAttribute('aria-label') || one.title).replace(/\s+/g, ' '), in: b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth, y: Math.round(b.top + scrollY) } : null; };
    return { index: player.index, playing: player.playing, muted: player.muted, full: root.classList.contains('is-full'), play: key('.reel-play'), before: key('.reel-back'), after: key('.reel-next'), sound: key('.reel-sound'), fill: key('.reel-full'), big: key('.reel-big') }; });
  const press = (name) => page.locator(`main .reel ${name}`).click(), say = (ok, what, now) => { if (!ok) wrong++; console.log(`KEYS ${ok ? 'right' : 'WRONG'} ${way} ${what}: ${JSON.stringify(now)}`); };
  let step = 'open';
  try {
    await page.goto(`${site}/watch/how-chatgpt-talks`); await page.waitForFunction(() => document.querySelector('main .reel')?.pixelreel?.show); await page.waitForTimeout(700);
    const first = await is(); say(!first.playing && [first.play, first.big].filter((one) => one && /Play/.test(one.says)).length === 1, 'before it plays, one Play', first);
    step = 'play'; await press('.reel-play'); await page.waitForTimeout(1200); const plays = await is(); say(plays.playing && plays.play.in && /Pause/.test(plays.play.says) && plays.before && plays.after, 'plays, Pause in sight', plays);
    step = 'next'; await press('.reel-next'); await page.waitForTimeout(500); const next = await is(); say(next.index === 1 && next.play.y === plays.play.y, 'the next scene, and Pause has not moved', { index: next.index, y: next.play.y });
    step = 'before'; await press('.reel-back'); await page.waitForTimeout(500); const back = await is(); say(back.index === 0, 'the scene before', { index: back.index });
    step = 'pause'; await press('.reel-play'); await page.waitForTimeout(400); const still = await is(); say(!still.playing && /Play/.test(still.play.says), 'paused', still.play);
    step = 'sound'; const was = still.muted; await press('.reel-sound'); await page.waitForTimeout(300); const off = await is(); await press('.reel-sound'); await page.waitForTimeout(300); const on = await is(); say(off.muted !== was && on.muted === was, 'the sound off and on', { was, off: off.muted, on: on.muted, says: [still.sound?.says, off.sound?.says] });
    step = 'fill'; await press('.reel-full'); await page.waitForTimeout(700); const full = await is(); await page.screenshot({ path: `${out}/full-${way}.jpg`, type: 'jpeg', quality: 55 }); await press('.reel-full'); await page.waitForTimeout(700); const left = await is(); say(full.full && !left.full, 'fills the screen and leaves it', { full: full.full, left: left.full });
    if (way === 'laptop') { step = 'keyboard'; await page.keyboard.press('Escape'); await page.locator('main .reel .reel-play').focus(); await page.keyboard.press('Space'); await page.waitForTimeout(400); const space = await is(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400); const right = await is(); say(space.playing && right.index === space.index + 1, 'Space plays, the arrow goes on', { playing: space.playing, from: space.index, to: right.index }); }
    await page.screenshot({ path: `${out}/keys-${way}.jpg`, type: 'jpeg', quality: 55 });
  } catch (fault) { wrong++; console.log(`KEYS WRONG ${way} at "${step}": ${fault.message.split('\n')[0]}`); }
  if (faults.length) { wrong++; console.log(`KEYS WRONG ${way} complained: ${faults.join(' / ')}`); }
  await context.close();
}));
await safari.close(); await chrome.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
