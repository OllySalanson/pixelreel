// What moves on a reel's own page as it opens, frame by frame, in ordinary letters and the biggest.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const WATCH = ['.top', '.watch-urgent', '#watch-title', '.watch-pair', '.reel', '.reel canvas', '.reel-words', '.reel-keys', '.mynotes', '.mynotes-title', '.mynotes-add', '.watch-foot', '.watch-foot .row', '.watch-foot + *', '#own', '.site-foot', 'footer'];
const comfort = { biggest: { size: '3', space: '3', font: 'opendyslexic' }, size3: { size: '3' } };
const { context, page } = await open(browser, 390, { more: { serviceWorkers: 'block' } });
await page.goto('http://localhost:8790/', { waitUntil: 'load' }); await wait(1200);
await page.locator('#make textarea').first().fill('Why do cats purr?'); await wait(1500); await page.locator('#mynotes-make').click();
await page.waitForURL(/\/r\//, { timeout: 40000 }); const at = page.url().split('#')[0]; await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 120000 }); await wait(9000);
await context.addInitScript((names) => {
  const seen = window.__moved = [], last = {}; const from = performance.now();
  const look = () => { for (const name of names) { const e = document.querySelector(name); if (!e) continue; const b = e.getBoundingClientRect(); if (!b.width) continue; const now = [Math.round(b.top + scrollY), Math.round(b.height)]; const was = last[name]; if (!was || was[0] !== now[0] || was[1] !== now[1]) { seen.push([Math.round(performance.now()), name, ...now, was ? now[0] - was[0] : null, was ? now[1] - was[1] : null]); last[name] = now; } } requestAnimationFrame(look); };
  requestAnimationFrame(look);
  window.__shifts = []; new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__shifts.push([Math.round(e.startTime), +e.value.toFixed(4), e.sources?.map((s) => (s.node?.id ? '#' + s.node.id : s.node?.className || s.node?.nodeName) + ' ' + Math.round(s.currentRect.top - s.previousRect.top)).slice(0, 4)]); }).observe({ type: 'layout-shift', buffered: true });
}, WATCH);
for (const [size, view] of [['phone', { width: 390, height: 844 }], ['narrow', { width: 320, height: 640 }], ['laptop', { width: 1366, height: 768 }], ['tablet', { width: 820, height: 1180 }]]) for (const [how, set] of Object.entries(comfort)) {
  await page.setViewportSize(view);
  await page.evaluate((set) => { if (set) localStorage.setItem('pixelreel-comfort', JSON.stringify(set)); else localStorage.removeItem('pixelreel-comfort'); }, set);
  await page.goto('about:blank'); await page.goto(at, { waitUntil: 'load' }); await wait(2500); await page.goto('about:blank'); await page.goto(at, { waitUntil: 'load' }); await wait(3000);
  console.log(`${size} ${how}: keys`, await page.evaluate(() => [document.querySelector('.reel-keys').className, localStorage.getItem('pixelreel-keys')].join(' | ')));
  const { moved, shifts } = await page.evaluate(() => ({ moved: window.__moved, shifts: window.__shifts }));
  console.log(`${size} ${how}: moved`, moved.filter((m) => m[4] !== null && ['.reel', '.reel-keys', '.reel-words', '.reel canvas'].includes(m[1]) && (Math.abs(m[4]) > 1 || Math.abs(m[5]) > 1)).map((m) => `${m[0]}ms ${m[1]} y${m[4]} h${m[5]}`).join('; '));
  console.log(`${size} ${how}: shifts`, JSON.stringify(shifts));
  await page.screenshot({ path: `${out}/${size}-${how}.jpg`, type: 'jpeg', quality: 60 });
}
await browser.close();
