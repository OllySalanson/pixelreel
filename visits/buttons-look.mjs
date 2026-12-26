// Examples, then one of them, before, during, stopped and after, on four screens: pictures, and every key's place, size and words
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = {};
const SCREENS = { laptop: [1440, 900], small: [1280, 640], phone: [390, 844, 1], little: [360, 640, 1] };
const keysOf = (page) => page.evaluate(() => [...document.querySelectorAll('main .reel button, main .reel [role="slider"], main .reel ~ * button, main .reel ~ * a, main .reel a')].filter((el) => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })).slice(0, 24).map((el) => { const b = el.getBoundingClientRect(), s = getComputedStyle(el); return { is: el.className || el.tagName, words: (el.getAttribute('aria-label') || el.innerText).trim().replace(/\s+/g, ' ').slice(0, 60), x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height), size: s.fontSize, off: el.disabled || el.getAttribute('aria-disabled') === 'true' }; }));
const ways = readFileSync(new URL('./ways.js', import.meta.url), 'utf8').replace(/^\/\/.*\n/, '');
for (const way of (process.env.WAYS ?? '1,2').split(',')) await Promise.all(Object.entries(SCREENS).map(async ([screen, [width, height, touch]]) => {
  const name = `${way || 'today'}-${screen}`, notes = said[name] = {};
  const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); if (way) await context.addInitScript(`(${ways.trim().replace(/;$/, '')})(${JSON.stringify(way)})`);
  const page = await context.newPage(), shot = async (when) => { await page.screenshot({ path: `${out}/${name}-${when}.png` }); notes[when] = await keysOf(page); };
  page.on('pageerror', (err) => { (notes.errors ??= []).push(String(err).slice(0, 200)); });
  try {
    await page.goto(`${site}/watch/${process.env.REEL ?? 'why-does-popcorn-pop'}`, { waitUntil: 'load' }); await page.waitForTimeout(2500); await shot('1-before');
    const big = page.locator('main .reel-big'), key = page.locator('main .reel-play'); await ((await big.isVisible()) ? big : key).click(); await page.waitForTimeout(9000); if (!touch) await page.mouse.move(5, 5); await shot('2-during');
    await key.click(); await page.waitForTimeout(900); await shot('3-paused');
    await page.locator('main .reel-seek').focus(); await page.keyboard.press('End'); await page.waitForTimeout(700); if (!(await page.locator('main .reel.is-playing').count()) && !(await page.locator('main .reel.end-shown').count())) await key.click();
    for (let n = 0; n < 25 && !(await page.locator('main .reel.end-shown').count()); n++) await page.waitForTimeout(1000);
    await page.waitForTimeout(2500); await shot('4-after');
  } catch (err) { notes.broke = String(err).slice(0, 400); }
  await context.close();
}));
writeFileSync(`${out}/keys.json`, JSON.stringify(said, null, 1)); await browser.close();
for (const [name, notes] of Object.entries(said)) console.log(name, notes.broke ?? 'fine', (notes.errors ?? []).join(' | '));
