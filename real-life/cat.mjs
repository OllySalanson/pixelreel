// A cat on the keyboard, and a two-year-old on the tablet, for thirty seconds, while a reel plays.
import { AS_LIVE, finish, LAPTOP, madeReel, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '50/day', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_FLOW_DOOR: '0', PIXELREEL_FLOW_TILL: '0' });
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (a) => a[Math.floor(rnd() * a.length)];
const own = async (s) => { const made = await madeReel(here.url); await s.page.goto(here.url); await s.page.evaluate((r) => localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: r.id, title: r.title, key: r.key, made: Date.now() }])), made); await s.page.goto(made.url); await s.until(() => document.querySelector('.reel-big') && !document.querySelector('.reel-big').hidden); await sleep(800); await s.page.locator('#watch .reel-big').click(); await sleep(2500); return made; };
const watchFlips = (s) => s.page.evaluate(() => { const reel = document.querySelector('.reel'); const f = window.__flips = { full: 0, playing: 0, sound: 0 }; let was = ['is-full', 'is-playing'].map((c) => reel.classList.contains(c)); new MutationObserver(() => { const now = ['is-full', 'is-playing'].map((c) => reel.classList.contains(c)); if (now[0] !== was[0]) f.full++; if (now[1] !== was[1]) f.playing++; was = now; }).observe(reel, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(() => { f.sound++; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-sound'] }); });
await together(
  async () => story('cat-walks', { who: 'Biscuit, a cat, walking over a laptop as a reel plays', out, url: here.url, device: LAPTOP }, async (s) => {
    const made = await s.step('Their own reel plays', () => own(s));
    await watchFlips(s);
    const all = [...'qwertyuiopasdfghjklzxcvbnm1234567890-=[];\'#,./\\ '].concat(['Space', 'Enter', 'Tab', 'Tab', 'Backspace', 'Delete', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageDown', 'PageUp', 'Shift', 'CapsLock']);
    const pressed = [];
    const posts = []; s.page.on('request', (r) => { if (r.method() !== 'GET') posts.push(`${r.method()} ${new URL(r.url()).pathname.replace(made.id, '<id>')}`); });
    await s.step('Thirty seconds of paws', async () => {
      const until = Date.now() + 30000;
      while (Date.now() < until) { const paw = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => pick(all)); for (const k of paw) { pressed.push(k); await s.page.keyboard.press(k === ' ' ? 'Space' : k).catch(() => {}); } await sleep(40 + rnd() * 160); }
      return { keys: pressed.length, flips: await s.page.evaluate(() => window.__flips ?? 'the page was left') };
    });
    const left = await s.step('What is left on the screen', () => s.look());
    await s.step('What was sent', async () => posts.join(', ') || 'nothing');
    const still = await (await fetch(`${here.url}${made.watch}/play.json`)).json();
    await s.step('One key to get it back: presses Escape, then Space', async () => { await s.page.keyboard.press('Escape'); await s.page.keyboard.press('Escape'); await sleep(500); return s.look(); });
    s.end(still.state === 'ready' && left.path === '/r/<id>' ? 'fine' : still.state === 'ready' ? 'annoying' : 'lost', `the reel is ${still.state}, and the page is ${left.path}`);
  }),
  async () => story('cat-sits', { who: 'Biscuit, sitting on F, then on M, then on the space bar, for three seconds each', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('A reel plays', () => own(s));
    const got = {};
    for (const key of ['f', 'm', ' ', 'ArrowRight']) {
      await watchFlips(s);
      got[key] = await s.step(`Sits on ${key === ' ' ? 'the space bar' : key} for three seconds`, async () => {
        const cdp = await s.context.newCDPSession(s.page), code = { f: 70, m: 77, ' ': 32, ArrowRight: 39 }[key], until = Date.now() + 3000;
        let first = true;
        while (Date.now() < until) { await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key === ' ' ? 'Space' : key.length > 1 ? key : `Key${key.toUpperCase()}`, windowsVirtualKeyCode: code, autoRepeat: !first, ...(key.length === 1 ? { text: key } : {}) }); await sleep(first ? 500 : 33); first = false; }
        await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key.length > 1 ? key : `Key${key.toUpperCase()}`, windowsVirtualKeyCode: code });
        await sleep(600);
        return s.page.evaluate(() => window.__flips);
      });
    }
    s.end(got.f?.full > 6 ? 'annoying' : 'fine', `held F: the whole screen changed ${got.f?.full} times in 3 seconds; held M: ${got.m?.sound}; held Space: ${got[' ']?.playing}`);
  }),
  async () => story('toddler-taps', { who: 'Ada, two, both hands on a tablet, her brother\'s reel on it', out, url: here.url, device: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } }, async (s) => {
    const made = await s.step('The reel plays', () => own(s));
    const posts = []; s.page.on('request', (r) => { if (r.method() !== 'GET') posts.push(`${r.method()} ${new URL(r.url()).pathname.replace(made.id, '<id>')}`); });
    const went = []; s.page.on('framenavigated', (f) => { if (f === s.page.mainFrame()) went.push(new URL(f.url()).pathname.replace(made.id, '<id>')); });
    await s.step('Thirty seconds of small hands', async () => { const until = Date.now() + 30000; let n = 0; while (Date.now() < until) { await s.page.touchscreen.tap(20 + rnd() * 780, 20 + rnd() * 1140).catch(() => {}); n++; await sleep(60 + rnd() * 200); } return `${n} taps`; });
    const left = await s.step('What is left on the screen', () => s.look());
    await s.step('Where it went, and what was sent', async () => `${went.join(' > ') || 'nowhere'} | ${posts.join(', ') || 'nothing sent'}`);
    const still = await (await fetch(`${here.url}${made.watch}/play.json`)).json();
    s.end(still.state === 'ready' ? (left.path === '/r/<id>' ? 'fine' : 'annoying') : 'lost', `the reel is ${still.state}, the page is ${left.path}, a panel is ${left.panel ? 'open' : 'not open'}`);
  })
);
await finish(out);
await here.stop();
process.exit(0);
