// the front page's day question: for whoever has reels here or is signed in, and not for whoever is new; nothing moves, no question twice, and the next day's comes without the page being loaded again
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`ALONE ${what}: ${JSON.stringify(o).slice(0, 800)}`), now = Date.now(), its = JSON.parse(readFileSync(new URL('../reels/volcano/reel.json', import.meta.url), 'utf8'));
const mine = Array.from({ length: 3 }, (_, i) => ({ id: `reel0${i}aaaaaaaaaaaaaaaa`, title: 'Why do cats purr?', key: 'k'.repeat(24), made: now - (i + 1) * 3_600_000 }));
const open = async (w, h, { list = null, state, big, font } = {}) => {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', ...(state ? { storageState: state } : {}) }), p = await x.newPage(), asked = []; p.on('pageerror', (e) => say('PAGE ERROR', e.message)); p.on('request', (r) => asked.push(new URL(r.url()).pathname));
  await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await x.route(/\/r\/reel0\d\w+\/play\.json/, (r) => r.fulfill({ json: { state: 'ready', title: its.title, reel: its, clips: [], playful: true } }));   // or the page forgets reels the service does not know
  await x.addInitScript(({ list, big, font }) => { if (list) localStorage.setItem('pixelreel-mine', JSON.stringify(list)); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3', ...(font ? { font } : {}) }));
    globalThis.moves = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) moves.push([e.value.toFixed(4), ...e.sources.map((s) => `${s.node?.className ?? s.node?.nodeName}`.slice(0, 30))]); }).observe({ type: 'layout-shift', buffered: true }); }, { list, big, font });
  await p.goto('/', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500); return { x, p, asked };
};
const look = (p) => p.evaluate(() => { const t = document.querySelector('.asked-cut > .today'), cut = document.querySelector('.asked-cut > .asked-wall:not(.today)'), b = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(Math.round); };
  if (!t.checkVisibility()) return { today: 'out of sight', off: document.documentElement.scrollWidth - innerWidth };
  const cutOff = [...t.querySelectorAll('h2, p, .today-who > span, .asked-one > span')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)).map((e) => e.textContent.trim().slice(0, 30));
  const asked = [...document.querySelectorAll('.asked-cut [data-asked]')].map((e) => e.dataset.asked), last = [...cut.children].map((e) => e.getBoundingClientRect().bottom);
  return { off: document.documentElement.scrollWidth - innerWidth, today: b(t), board: b(t.querySelector('.today-board')), three: b(t.querySelector('.today-three')), h2: getComputedStyle(t.querySelector('h2')).fontSize, lines: Math.round(t.querySelector('h2').getBoundingClientRect().height / parseFloat(getComputedStyle(t.querySelector('h2')).fontSize) / 0.95), many: t.children.length, cut: b(cut), gap: Math.round(cut.getBoundingClientRect().top - t.getBoundingClientRect().bottom), cutOff, twice: asked.length - new Set(asked).size, moves }; });
{ const { x, p, asked } = await open(1280, 800); say('somebody new', { ...(await look(p)), script: asked.filter((a) => /today\.js/.test(a)).length, first: await p.locator('#first-title').isVisible() }); await x.close(); }
for (const [w, h, big, font] of [[320, 640], [320, 640, true, 'opendyslexic'], [390, 844], [1024, 768], [1280, 800], [1366, 650], [1920, 1080]]) {
  const { x, p } = await open(w, h, { big, font }); say(`new at ${w}${big ? ' biggest' : ''}`, await look(p)); const name = `${w}${big ? '-big' : ''}`;
  for (let y = 0; y < 5000; y += 500) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(100); }
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/whole-${name}.jpg`, type: 'jpeg', quality: w === 390 || w === 1280 ? 82 : 55, fullPage: true }); await x.close();
}
await c.close(); process.exit(0);
