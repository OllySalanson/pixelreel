// Examples, then one of them, before, during, stopped and after, on four screens: pictures, and every key's place, size and words
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = {};
const SCREENS = { laptop: [1440, 900], small: [1280, 640], phone: [390, 844, 1], little: [360, 640, 1] };
const keysOf = (page) => page.evaluate(() => [...document.querySelectorAll('main .reel button, main .reel [role="slider"], main .reel ~ * button, main .reel ~ * a, main .reel a')].filter((el) => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })).slice(0, 24).map((el) => { const b = el.getBoundingClientRect(), s = getComputedStyle(el); return { is: el.className || el.tagName, words: (el.getAttribute('aria-label') || el.innerText).trim().replace(/\s+/g, ' ').slice(0, 60), x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height), size: s.fontSize, off: el.disabled || el.getAttribute('aria-disabled') === 'true' }; }));
await Promise.all(Object.entries(SCREENS).map(async ([name, [width, height, touch]]) => {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), notes = said[name] = {}, shot = async (when) => { await page.screenshot({ path: `${out}/${name}-${when}.png` }); notes[when] = await keysOf(page); };
  try {
    await page.goto(`${site}/examples`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-0-examples.png` });
    const link = page.locator('main a[href*="/watch/"]').first(); notes.pressed = await link.getAttribute('href');
    await link.click(); await page.waitForURL(/watch/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(6000);
    await shot('1-pressed'); notes.at = page.url();
    // the same page as somebody comes to it who was sent the link: nothing plays yet
    const fresh = await context.newPage(); await fresh.goto(page.url().split('#')[0], { waitUntil: 'load' }); await fresh.waitForTimeout(2000);
    await fresh.screenshot({ path: `${out}/${name}-2-before.png` }); notes['2-before'] = await keysOf(fresh);
    await fresh.screenshot({ path: `${out}/${name}-2-whole.png`, fullPage: true });
    const big = fresh.locator('main .reel-big'), key = fresh.locator('main .reel-play'); await ((await big.isVisible()) ? big : key).click(); await fresh.waitForTimeout(5000);
    await fresh.screenshot({ path: `${out}/${name}-3-during.png` }); notes['3-during'] = await keysOf(fresh);
    await key.click(); await fresh.waitForTimeout(800); await fresh.screenshot({ path: `${out}/${name}-4-paused.png` }); notes['4-paused'] = await keysOf(fresh);
    await fresh.locator('main .reel-seek').focus(); await fresh.keyboard.press('End'); await fresh.waitForTimeout(700); if (await key.isVisible() && /Play/.test(await key.innerText())) await key.click();
    for (let n = 0; n < 30 && !(await fresh.locator('main .reel.end-shown, main .reel.has-ended').count()); n++) await fresh.waitForTimeout(1000);
    await fresh.waitForTimeout(2500); await fresh.screenshot({ path: `${out}/${name}-5-after.png` }); notes['5-after'] = await keysOf(fresh); notes.classes = await fresh.locator('main .reel').first().getAttribute('class');
  } catch (err) { notes.broke = String(err).slice(0, 400); }
  await context.close();
}));
writeFileSync(`${out}/keys.json`, JSON.stringify(said, null, 1)); await browser.close();
for (const [name, notes] of Object.entries(said)) { console.log(`\n${name} ${notes.pressed} ${notes.classes ?? ''} ${notes.broke ?? ''}`); for (const when of ['2-before', '3-during', '5-after']) console.log(when, (notes[when] ?? []).map((k) => `${k.words}[${k.x},${k.y} ${k.w}x${k.h} ${k.size}${k.off ? ' off' : ''}]`).join(' ')); }
