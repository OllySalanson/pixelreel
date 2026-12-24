// Ted is 74 and does what he does with every photo: puts two fingers on the film and spreads them, to see it bigger. Then he moves about in it with one.
// And he does the same to the box, to read what he has typed. Real two-finger pinches, as a phone's glass gives them, in a phone's Chrome.
// sheet: 260 wide, 12 of them, /./
process.env.KIT_BRAKE_MS = '240000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const { chromium, sleep, stand } = await import('./kit.mjs');
const out = process.argv[3];
mkdirSync(out, { recursive: true });
const tag = process.env.PINCH_TAG ?? 'as it is';
const say = (w) => console.log(`[pinch] ${tag}: ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const b = await chromium.launch({ headless: true });
{ const { c, at, pinch } = await phone('/privacy'); await pinch(200, 400, 2.5); await sleep(600); say(`first, on plain words, to prove the fingers: ${words(await at())}`); await c.close(); }
async function phone(path) {
  const c = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  const cdp = await c.newCDPSession(p);
  await p.goto(here.url + path, { waitUntil: 'load' });
  await sleep(1800);
  const at = () => p.evaluate(() => { const v = visualViewport; return { scale: Number(v.scale.toFixed(2)), left: Math.round(v.offsetLeft), top: Math.round(v.offsetTop), page: Math.round(scrollY), title: document.querySelector('.reel-title')?.innerText ?? '' }; });
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const pinch = async (x, y, by) => {   // two fingers 30 either side, up and down, spread apart
    const a = 34, to = Math.min(a * by, 200);
    await send('touchStart', [{ x, y: y - a, id: 0 }]);
    await send('touchStart', [{ x, y: y - a, id: 0 }, { x, y: y + a, id: 1 }]);
    for (let i = 1; i <= 24; i++) { const d = a + ((to - a) * i) / 24; await send('touchMove', [{ x, y: y - d, id: 0 }, { x, y: y + d, id: 1 }]); await sleep(16); }
    await send('touchEnd', []);
  };
  const drag = async (x, y, dx, dy) => {
    await send('touchStart', [{ x, y }]);
    for (let i = 1; i <= 20; i++) { await send('touchMove', [{ x: x + (dx * i) / 20, y: y + (dy * i) / 20 }]); await sleep(16); }
    await send('touchEnd', []);
  };
  const shot = (n) => p.screenshot({ path: join(out, `${tag.replace(/\W+/g, '-')}-${n}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
  return { c, p, at, pinch, drag, shot };
}
function words(x) { return `${x.scale} times, at ${x.left},${x.top}, the page at ${x.page}${x.title ? `, "${x.title}"` : ''}`; }
try {
  for (const path of ['/watch/pension-letter', '/how']) {
    const { c, p, at, pinch, drag, shot } = await phone(path);
    const canvas = p.locator('.reel canvas').first();
    await canvas.scrollIntoViewIfNeeded();
    await sleep(900);
    let r = await canvas.boundingBox();
    const x = r.x + r.width / 2, y = Math.max(120, r.y + r.height / 2);
    await pinch(x, y, 2.5);
    await sleep(700);
    const film = await at();
    say(`${path}, two fingers on the film: ${words(film)}`);
    await shot(`film${path.length > 6 ? '' : '-how'}`);
    if (film.scale < 1.2) {   // it did nothing: he tries on the words beside it
      const w = p.locator('main h1, main h2, main p').first();
      const q = await w.boundingBox();
      await pinch(Math.min(300, Math.max(60, (q?.x ?? 100) + 60)), q && q.y > 90 && q.y < 700 ? q.y + 8 : Math.min(740, r.y + r.height + 60), 2.5);
      await sleep(700);
      say(`${path}, two fingers beside it: ${words(await at())}`);
    }
    const before = await at();
    await drag(290, 300, -200, 0);
    await sleep(700);
    const after = await at();
    say(`${path}, then one finger sideways over what he sees: ${words(before)} -> ${words(after)}`);
    await drag(195, 420, 0, -200);
    await sleep(500);
    say(`${path}, and up: ${words(await at())}`);
    await shot(`moved${path.length > 6 ? '' : '-how'}`);
    await c.close();
  }
  for (const text of ['Why does my cat purr when I stroke her?', 'my husband hits me']) {
    const { c, p, at, pinch, shot } = await phone('/');
    await p.locator('#mynotes-box').tap();
    await p.keyboard.type(text, { delay: 15 });
    await sleep(1300);
    const q = await p.locator('#mynotes-box').boundingBox();
    const seen = [];
    const t = setInterval(async () => { seen.push(await p.evaluate(() => Math.round(scrollY)).catch(() => 'x')); }, 60);
    const before = await at();
    await pinch(150, q.y + 14, 2.2);
    await sleep(1600);
    clearInterval(t);
    const after = await at();
    const line = await p.evaluate(() => { const v = visualViewport, r = document.querySelector('#mynotes-box').getBoundingClientRect(), u = [...document.querySelectorAll('a[href^="tel:"]')].find((a) => a.checkVisibility())?.getBoundingClientRect(); const inSight = (z) => z && z.bottom > v.offsetTop && z.top < v.offsetTop + v.height; return `the line he typed ${inSight(r) ? 'in sight' : 'OUT OF SIGHT'} (${Math.round(r.top - v.offsetTop)} of ${Math.round(v.height)}); a number to ring ${u ? (inSight(u) ? 'in sight' : 'out of sight') : 'none'}`; });
    say(`"${text}", two fingers on it: ${words(before)} -> ${words(after)}; ${line}; the page went ${[...new Set(seen)].join(' ')}`);
    await shot(`box-${text.slice(0, 6).trim()}`);
    await p.keyboard.type(' And', { delay: 30 });
    await sleep(900);
    say(`  and types on: ${words(await at())}`);
    await c.close();
  }
  {
    const { c, p, at, pinch, shot } = await phone('/');
    await pinch(150, 500, 2);
    await sleep(500);
    const big = await at();
    await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.checkVisibility() && /^\s*Read by/.test(x.innerText))?.click());
    await sleep(1200);
    say(`zoomed in (${words(big)}), and the voice panel opened: ${await p.evaluate(() => { const v = visualViewport, d = document.querySelector('dialog[open]')?.getBoundingClientRect(); return d ? `${Math.round(d.left)}..${Math.round(d.right)}, ${Math.round(d.top)}..${Math.round(d.bottom)}; he sees ${Math.round(v.offsetLeft)}..${Math.round(v.offsetLeft + v.width)}, ${Math.round(v.offsetTop)}..${Math.round(v.offsetTop + v.height)}` : 'no panel'; })}`);
    await shot('panel');
    await c.close();
  }
} catch (e) { say(`?? ${e.message.split('\n')[0]}`); }
say('== done');
await b.close();
await here.stop();
if (!process.env.PINCH_GO_ON) process.exit(0);
