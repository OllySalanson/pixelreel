// With a finger, not a mouse. The robot check asks for a tick. On ordinary phones, is the tick box on the screen when it does? After it is ticked, does the reel come? Never ticked, what is said, and when?
import { ask, AS_LIVE, finish, IPHONE, madeReel, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_FLOW_DOOR_KEY: 'asks' });
const made = await madeReel(here.url);
const see = async (page) => { const f = page.frames().filter((x) => x.url().includes('challenges.cloudflare.com')); let box = null; for (const x of f) { const b = await (await x.frameElement().catch(() => null))?.boundingBox(); if (b && b.height > 30) box = b; }
  const r = await page.evaluate(() => { const on = (e) => { const b = e?.getBoundingClientRect(); return b && b.height ? `${Math.round(b.top)} to ${Math.round(b.bottom)}${b.bottom > innerHeight ? ' (off the bottom)' : b.top < 0 ? ' (off the top)' : ''}` : 'nowhere'; }; const say = [...document.querySelectorAll('dialog[open] [role=status], #mynotes-says')].filter((e) => e.getClientRects().length && e.innerText.trim()).pop(); return { h: innerHeight, w: innerWidth, path: location.pathname.slice(0, 3), says: say?.innerText.trim() ?? '', at: on(say) }; });
  const seen = box ? Math.max(0, Math.min(box.y + box.height, r.h) - Math.max(box.y, 0)) / box.height : 0; return { box, line: `${r.path} the tick box: ${box ? `${Math.round(100 * seen)}% on the screen (${Math.round(box.y)} to ${Math.round(box.y + box.height)} of ${r.h}; right edge ${Math.round(box.x + box.width)} of ${r.w})` : 'not there'}; words "${r.says.slice(0, 120)}" at ${r.at}` }; };
const tick = async (s) => { const { box } = await see(s.page); if (!box) return 'none to tick'; await s.page.evaluate((y) => scrollBy(0, y), Math.max(0, box.y - 300)); await sleep(500); const b = (await see(s.page)).box; for (const [dx, dy] of [[26, 12], [26, 18], [30, 8]]) { await s.page.touchscreen.tap(b.x + dx, b.y + dy); await sleep(2500); if (!(await see(s.page)).box) break; } return (await see(s.page)).line; };
const phones = [['iphone', IPHONE], ['iphone-se', { ...IPHONE, viewport: { width: 375, height: 553 } }], ['android', { ...PHONE, viewport: { width: 412, height: 732 } }], ['small-android', { ...PHONE, viewport: { width: 360, height: 640 } }]];
await together(
  ...phones.map(([name, device]) => () => story(`tick-${name}`, { who: 'The check asks Norman for a tick', out, url: here.url, device, film: name === 'iphone' }, async (s) => {
    await s.step('Types, and presses Make it', async () => { await s.page.goto(here.url); await sleep(1500); await ask(s.page, 'My first morning at the cafe'); await sleep(6000); return (await see(s.page)).line; });
    await s.step('Looks for it, and ticks it', () => tick(s));
    s.end('look', 'whether he could have known');
  })),
  ...[['iphone', IPHONE], ['small-android', { ...PHONE, viewport: { width: 360, height: 640 } }]].map(([name, device]) => () => story(`tick-email-${name}`, { who: 'Norman asks for a number by email', out, url: here.url, device, film: false }, async (s) => {
    await s.step('Presses Email me a number', async () => { await s.page.goto(here.url); await sleep(1500); await s.page.locator('.top-account:visible').first().click(); await sleep(900); await s.page.locator('dialog[open] input[type=email]').fill('norman.made.up@fastmail.com'); await s.page.locator('dialog[open] button:has-text("Email me a number")').click(); await sleep(6000); return (await see(s.page)).line; });
    await s.step('Ticks it', () => tick(s)); s.end('look', 'whether he could have known');
  })),
  () => story('tick-under-a-reel', { who: 'Norman watches a friend\'s reel, then asks his own under it', out, url: here.url, device: IPHONE, film: false }, async (s) => {
    await s.step('Opens it, and asks', async () => { await s.page.goto(made.url); await sleep(1500); await ask(s.page, 'What should I wear on my first day'); await sleep(6000); return (await see(s.page)).line; });
    await s.step('Taps the tick box', () => tick(s)); s.end('look', 'whether he could have known');
  })
);
await finish(out); await here.stop(); process.exit(0);
