// Is it my pretend finger, or the tick box? The same tick: a finger on a laptop with a touch screen, a mouse on a phone's page, and a phone's page by keyboard (as a voice or a switch presses it).
import { ask, AS_LIVE, finish, LAPTOP, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_FLOW_DOOR_KEY: 'asks', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const box = async (page) => { let best = null; for (const f of page.frames().filter((x) => x.url().includes('challenges.cloudflare.com'))) { const b = await (await f.frameElement().catch(() => null))?.boundingBox(); if (b && b.height > 30) best = b; } return best; };
const at = (page) => page.evaluate(() => `${location.pathname.slice(0, 3)} "${document.querySelector('#mynotes-says')?.innerText ?? ''}"`);
const tale = (name, device, how) => () => story(name, { who: name, out, url: here.url, device, film: false }, async (s) => {
  await s.step('Presses Make it', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await sleep(7000); const b = await box(s.page); await s.page.evaluate((y) => scrollBy(0, y), Math.max(0, (b?.y ?? 0) - 300)); await sleep(500); return `${await at(s.page)} ${JSON.stringify(await box(s.page))}`; });
  await s.step('Ticks it', async () => { const b = await box(s.page); if (!b) return 'no box'; await how(s, b); await s.page.waitForURL(/\/r\//, { timeout: 9000 }).catch(() => {}); return at(s.page); });
  s.end('look', 'whether it goes on');
});
const places = [[26, 32], [26, 12], [18, 20]], each = (press) => async (s, b) => { for (const [x, y] of places) { await press(s, b.x + x, b.y + y); await sleep(2500); if (/\/r\//.test(s.page.url())) return; } };
const keys = async (s) => { await s.page.locator('#mynotes-make, .mynotes textarea').first().focus(); for (let i = 0; i < 8; i++) { await s.page.keyboard.press('Tab'); if (await s.page.evaluate(() => document.activeElement?.localName === 'iframe' || /turnstile|robot/i.test(document.activeElement?.id + document.activeElement?.className))) break; } await s.page.keyboard.press('Space'); };
await together(
  tale('finger-on-a-laptop', { ...LAPTOP, hasTouch: true }, each((s, x, y) => s.page.touchscreen.tap(x, y))), tale('mouse-on-a-laptop', LAPTOP, each((s, x, y) => s.page.mouse.click(x, y))),
  tale('mouse-on-a-phone', { ...PHONE, hasTouch: false }, each((s, x, y) => s.page.mouse.click(x, y))), tale('narrow-window-no-phone', { viewport: { width: 390, height: 844 } }, each((s, x, y) => s.page.mouse.click(x, y))), tale('keys-on-a-phone', PHONE, keys)
);
await finish(out); await here.stop(); process.exit(0);
