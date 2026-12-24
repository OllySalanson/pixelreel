// Two fingers, spread to twice as far apart: how much bigger, on the film and on plain words beside it, five times each, with the mend in.
// sheet: 260 wide, 6 of them, /./
import { execSync } from 'node:child_process';
process.env.KIT_BRAKE_MS = '240000'; process.env.STAND_FILE = 'real-life/stand-now.mjs';
execSync('git apply real-life/f85.patch');
const { chromium, sleep, stand } = await import('./kit.mjs');
const say = (w) => console.log(`[five] ${w}`), here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1' }), b = await chromium.launch({ headless: true });
const go = async (path, where, both) => {
  const c = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(), cdp = await c.newCDPSession(p);
  await p.goto(here.url + path, { waitUntil: 'load' }); await sleep(1500);
  const r = await p.locator(where).first().boundingBox(), x = r.x + r.width / 2, y = Math.max(200, r.y + r.height / 2), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  if (!both) await send('touchStart', [{ x, y: y - 40, id: 0 }]);
  await send('touchStart', [{ x, y: y - 40, id: 0 }, { x, y: y + 40, id: 1 }]);
  for (let i = 1; i <= 30; i++) { const d = 40 + (40 * i) / 30; await send('touchMove', [{ x, y: y - d, id: 0 }, { x, y: y + d, id: 1 }]); await sleep(16); }
  await send('touchEnd', []); await sleep(500);
  const s = await p.evaluate(() => ({ s: Number(visualViewport.scale.toFixed(2)), time: document.querySelector('.reel-time')?.innerText, near: document.documentElement.hasAttribute('data-near') }));
  await c.close(); return `${s.s}${s.near ? '' : ' NOT MARKED'}`;
};
for (const [path, where] of [['/watch/pension-letter', '.reel canvas'], ['/watch/pension-letter', '.reel-words'], ['/how', '.reel canvas'], ['/privacy', 'main p']]) { const got = []; for (let i = 0; i < 5; i++) got.push(await go(path, where, i % 2)); say(`${path} ${where}: ${got.join(', ')}`); }
say('== done'); await b.close(); await here.stop(); process.exit(0);
