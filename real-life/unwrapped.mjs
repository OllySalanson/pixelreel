// What was under the tree: seven new things with a browser in them, each opened for the first time by somebody who wants to ask it something. What is on the first screen, what is left of it above the keys on the glass, and whether the reel fits.
import { ask, AS_LIVE, finish, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const silk = 'Mozilla/5.0 (Linux; Android 11; KFQUWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/126.3.1 like Chrome/126.0.6478.186 Safari/537.36';
const dev = (width, height, deviceScaleFactor, userAgent, hasTouch = true) => ({ viewport: { width, height }, deviceScaleFactor, userAgent, hasTouch, isMobile: hasTouch && /Android/.test(userAgent) });
const chrome = (os) => `Mozilla/5.0 (${os}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36`;
const things = [
  ['child-tablet', 'Kit, 8, a child\'s tablet held upright', dev(600, 960, 1, silk), 340], ['child-tablet-side', 'The same tablet on its side, in its rubber case', dev(1024, 536, 1, silk), 300],
  ['tablet-ten', 'Nan\'s new ten-inch tablet on its stand', dev(1280, 736, 1.5, silk), 380], ['big-phone-side', 'A folding phone, open, two hands', dev(884, 960, 2.4, chrome('Linux; Android 16; SM-F966B')), 380],
  ['headset', 'Dev, a headset, pointing with his hand', dev(1024, 576, 1, 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/38.0 Chrome/136.0 VR Safari/537.36'), 0],
  ['games-console', 'The console, on the family television, a thumb-stick for a mouse', dev(1920, 970, 1, chrome('Windows NT 10.0; Win64; x64; Xbox; Xbox Series X').replace(/$/, ' Edg/138.0.0.0'), false), 430], ['hand-console', 'A games machine in the hands', dev(1280, 716, 1, chrome('X11; Linux x86_64')), 340],
  ['watch', 'A watch, because somebody will', dev(225, 225, 2, chrome('Linux; Android 14; SM-R960')), 0]
];
// what can be seen without moving the page: the box, its gold key, the player's picture and keys; and anything wider than the glass
const seen = (p, wants) => p.evaluate((wants) => { const h = innerHeight, w = innerWidth, part = (r) => Math.round(100 * Math.max(0, Math.min(r.bottom, h) - Math.max(r.top, 0)) / Math.max(1, r.height)); return `${w}x${h}; sideways ${document.documentElement.scrollWidth - w}; ` + Object.entries(wants).map(([n, q]) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (!e) return `${n}: none`; const r = e.getBoundingClientRect(); return `${n}: ${part(r)}% (${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.top)})`; }).join('; '); }, wants);
await together(...things.map(([name, who, device, keys]) => () => story(name, { who, out, url: here.url, device, browser: 'chromium', film: false }, async (s) => {
  const p = s.page, box = 'textarea', gold = 'main form button[type="submit"], main .btn-gold';
  await s.step('Opens it', async () => { await p.goto(here.url); await sleep(1500); return seen(p, { box, gold }); });
  await s.step('Taps the box, and the keys come up', async () => { await p.locator('textarea:visible').first().click(); if (keys) await p.setViewportSize({ width: device.viewport.width, height: device.viewport.height - keys }); await p.keyboard.type('why do cats purr', { delay: 20 }); await sleep(900); return seen(p, { box, gold }); });
  await s.step('Asks', async () => { await p.setViewportSize(device.viewport); await ask(p, 'why do cats purr'); await p.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(6000); return seen(p, { picture: '#watch canvas, #watch .reel', play: '#watch .reel-big' }); });
  await s.step('Plays it', async () => { await p.locator('#watch .reel-big').click({ timeout: 15000 }); await sleep(5000); return seen(p, { picture: '#watch canvas', words: '#watch .reel-words', next: '#watch .reel-next, #watch [aria-label^="Next"]' }); });
  s.end('look', 'does it fit');
})));
await finish(out); await here.stop(); process.exit(0);
