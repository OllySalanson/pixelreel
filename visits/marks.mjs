// marks.mjs <site> <out>: Arabic and Hebrew in the player: which end of a line its full stop and question mark stand at
import { mkdirSync, readFileSync } from 'node:fs'; import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), root = site.replace(/\/$/, ''), ALL = JSON.parse(readFileSync(new URL('./rtl.json', import.meta.url), 'utf8')); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const SIZES = { laptop: { viewport: { width: 1280, height: 800 } }, tablet: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
for (const size of ['laptop', 'phone']) for (const where of [root, 'https://pixelreel.pro']) for (const n of [0, 1]) { const name = where === root ? 'after' : 'before';
  try { const context = await browser.newContext({ ...SIZES[size], serviceWorkers: 'block', locale: 'en-GB' }); await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } });
    await context.route((url) => url.pathname === '/try', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
    const page = await context.newPage(); await page.route('**/reels/blue-sky/reel.json*', (route) => route.fulfill({ json: ALL[n].reel })); await page.route('**/blue-sky/**/manifest.json*', (route) => route.fulfill({ json: { clips: [] } }));
    await page.goto(`${where}/watch/blue-sky`, { waitUntil: 'load' }); const player = page.locator('section.watch .reel'), big = page.locator('section.watch .reel-big'); await big.waitFor({ timeout: 30_000 }); await page.waitForTimeout(800); await player.scrollIntoViewIfNeeded();
    const seen = (what) => player.screenshot({ path: `${out}/${size}-${ALL[n].q}-${what}-${name}.png` }); await seen('0'); await big.click(); if (n === 0) { await page.locator('section.watch .reel-keys button', { hasText: 'Next' }).click(); await page.waitForTimeout(5200); await seen('1'); } else { await page.waitForTimeout(3900); await seen('1'); await page.waitForTimeout(5000); await seen('2'); }
    console.log(`rows ${size} ${name} ${ALL[n].q} done`); await context.close(); } catch (e) { console.log(`rows ${size} ${name} ! ${String(e.message).split('\n')[0].slice(0, 220)}`); } }
await browser.close();
