// The player's keys as built, everywhere they stand: pictures, and every key's place, size and words
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = {};
const ua = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const SCREENS = { laptop: [1440, 900], small: [1280, 640], phone: [390, 844, 1], little: [320, 568, 1], side: [844, 390, 1], iphone: [390, 664, 1], android: [360, 640, 1] };
const keysOf = (page) => page.evaluate(() => { const r = (el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 10) / 10); };
  const reel = document.querySelector('.reel'), shown = [...reel.querySelectorAll('button, [role="slider"], .reel-seek')].filter((el) => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }));
  return { reel: reel.className, sideways: document.documentElement.scrollWidth - innerWidth, keys: shown.map((el) => { const b = el.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    const spill = [...el.querySelectorAll('span')].filter((s) => s.offsetWidth && s.getBoundingClientRect().width > b.width - 4).map((s) => s.textContent);
    return `${el.className} "${el.getAttribute('aria-label') || el.innerText.replace(/\s+/g, ' ').trim() || el.textContent.trim().slice(0, 30)}" ${r(el)} ${getComputedStyle(el).fontSize}${el.disabled || el.getAttribute('aria-disabled') === 'true' ? ' off' : ''}${b.y < innerHeight && b.bottom > 0 && top && !el.contains(top) && !top.contains(el) ? ` COVERED by ${top.className || top.tagName}` : ''}${spill.length ? ` SPILLS ${spill}` : ''}`; }) }; });
const one = async (name, screen, path, looks, steps) => {
  const [width, height, touch] = SCREENS[screen], notes = said[`${name}-${screen}`] = {};
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: ua } : {}) });
  await context.addInitScript((kept) => { localStorage.setItem('pixelreel-count', 'off'); for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v); }, looks ?? {});
  const page = await context.newPage(), shot = async (when) => { await page.screenshot({ path: `${out}/${name}-${screen}-${when}.png` }); notes[when] = await keysOf(page); };
  page.on('pageerror', (err) => { (notes.errors ??= []).push(String(err).slice(0, 200)); });
  const press = async () => { const big = page.locator('.reel-big').first(), key = page.locator('.reel-play').first(); await ((await big.isVisible()) ? big : key).click(); await page.waitForTimeout(6000); if (!touch) await page.mouse.move(5, 5); };
  try { await page.goto(`${site}${path}`, { waitUntil: 'load' }); await page.waitForTimeout(2500); await steps({ page, shot, press, touch, wait: (ms) => page.waitForTimeout(ms), key: page.locator('.reel-play').first() }); } catch (err) { notes.broke = String(err).slice(0, 400); }
  await context.close();
};
const W = '/watch/why-does-popcorn-pop';
const whole = async ({ page, shot, press, key, wait }) => { await shot('1-before'); await press(); await shot('2-during'); await key.click(); await wait(900); await shot('3-paused');
  await page.locator('.reel-seek').first().focus(); await page.keyboard.press('End'); await wait(700); if (!(await page.locator('.reel.is-playing').count()) && !(await page.locator('.reel.end-shown').count())) await key.click();
  for (let n = 0; n < 25 && !(await page.locator('.reel.end-shown').count()); n++) await wait(1000); await wait(2500); await shot('4-after'); };
const short = async ({ shot, press }) => { await shot('1-before'); await press(); await shot('2-during'); };
const full = async ({ page, shot, press, wait, key }) => { await press(); await page.locator('.reel-full').first().click(); await wait(1200); await shot('full-shown'); await wait(5000); await shot('full-rested'); await page.keyboard.press('Tab'); await wait(500); await shot('full-tab'); };
const walk = async ({ page, shot, press }) => { await press(); const seen = said['keys-laptop'].walk = []; for (const k of ['.reel-back']) await page.locator(k).first().focus(); for (let n = 0; n < 6; n++) { seen.push(await page.evaluate(() => { const el = document.activeElement; return `${el.className || el.tagName}: ${el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40)} [${el.title}]`; })); await page.keyboard.press('Tab'); } await page.locator('.reel-sound').first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400); await shot('muted'); };
const run = async (list) => { for (let n = 0; n < list.length; n += 4) await Promise.all(list.slice(n, n + 4).map((job) => one(...job))); };
const big = { 'pixelreel-comfort': JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' }) };
await run([['watch', 'laptop', W, null, whole], ['watch', 'small', W, null, whole], ['watch', 'phone', W, null, whole], ['watch', 'little', W, null, whole], ['watch', 'side', W, null, whole],
  ['letters', 'phone', W, big, whole], ['letters', 'little', W, big, whole], ['letters', 'laptop', W, big, whole], ['letters', 'side', W, big, short],
  ['home', 'laptop', '/', null, short], ['home', 'phone', '/', null, short], ['frame', 'laptop', '/watch/offside-rule/embed', null, whole], ['frame', 'small', '/watch/offside-rule/embed', null, short], ['frame', 'phone', '/watch/offside-rule/embed', null, short],
  ['full', 'laptop', W, null, full], ['full', 'phone', W, null, full], ['made', 'phone', '/watch/offside-rule', null, whole], ['watch', 'iphone', W, null, whole], ['watch', 'android', W, null, whole], ['home', 'android', '/', null, short], ['keys', 'laptop', W, null, walk]]);
writeFileSync(`${out}/keys.json`, JSON.stringify(said, null, 1)); await browser.close();
for (const [name, notes] of Object.entries(said)) console.log(name, notes.broke ?? 'fine', (notes.errors ?? []).join(' | '));
