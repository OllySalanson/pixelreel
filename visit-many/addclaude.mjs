// Add to Claude as joined: ten sizes by six ways to read. What is off the side, cut in its box, or lying over another's words; by keyboard each key in sight; the standard checker
import { chromium, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((done) => setTimeout(done, ms)), axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const sizes = [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const ways = [['plain', {}], ['night', { paper: 'night' }], ['contrast', {}], ['biggest', { size: '3' }], ['widest', { font: 'opendyslexic', size: '3', space: '3' }]];
const LOOK = () => {
  const wide = document.documentElement.clientWidth, off = [], cut = [], boxes = [], main = document.querySelector('main');
  for (const el of main.querySelectorAll('*')) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest('.sr-only, svg')) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()), r = el.getBoundingClientRect(), style = getComputedStyle(el); if (r.width < 3) continue;
    const say = `${el.tagName.toLowerCase()}.${el.classList[0] ?? ''} "${(el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
    if (own && !el.closest('.long') && (r.right > wide + 1 || r.left < -1)) off.push(`${say} ${Math.round(r.left)} to ${Math.round(r.right)}`);
    if (own && ['hidden', 'clip'].includes(style.overflowX) && el.scrollWidth > el.clientWidth + 1) cut.push(`${say} ${el.scrollWidth} in ${el.clientWidth}`);
    if (own) { const range = document.createRange(); for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { range.selectNodeContents(n); for (const b of range.getClientRects()) if (b.width > 3) { const cutBy = Math.max(2, b.height * 0.2); boxes.push({ el, say, l: b.left, r: b.right, t: b.top + cutBy, b: b.bottom - cutBy }); } } }
  }
  const over = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue; if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 3) over.push(`${a.say} on ${b.say}`); }
  return { scroll: document.documentElement.scrollWidth - wide, off: off.slice(0, 3), cut: cut.slice(0, 3), over: [...new Set(over)].slice(0, 3), screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1) };
};
let looks = 0, bad = 0; const faults = new Map();
for (const [engine, type] of [['chromium', chromium], ['webkit', webkit]]) { const browser = await type.launch();
  for (const [way, kept] of ways) { const shots = [];
    for (const [width, height] of sizes) {
      const phone = width < 700, context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, locale: 'en-GB', serviceWorkers: 'block', reducedMotion: 'reduce', ...(way === 'contrast' ? { forcedColors: 'active' } : {}), ...(phone ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' } : {}) }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
      await context.addInitScript((value) => localStorage.setItem('pixelreel-comfort', JSON.stringify(value)), kept);
      const page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 90))); page.setDefaultTimeout(20000); await page.goto(site + '/claude'); await page.evaluate(() => document.fonts.ready); await wait(700); looks++;
      const said = await page.evaluate(LOOK); const wrong = said.scroll > 0 || said.off.length || said.cut.length || said.over.length || errors.length; if (wrong) { bad++; console.log('BAD', engine, way, `${width}x${height}`, JSON.stringify({ ...said, errors }).slice(0, 700)); } else if (engine === 'chromium') console.log('ok', way, `${width}x${height}`, said.screens, 'screens');
      if (engine === 'chromium') {
        shots.push([`${way} ${width}`, (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'), width]);
        if ([390, 1280].includes(width)) { await page.evaluate(axe); const ruled = await page.evaluate(() => axe.run(document, { resultTypes: ['violations'], runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })); for (const rule of ruled.violations) for (const node of rule.nodes) { const key = `${rule.id} ${String(node.target).slice(0, 80)} ${(node.any[0]?.message ?? '').slice(0, 120)}`; faults.set(key, [...(faults.get(key) ?? []), `${way}-${width}`]); } }
        if (way === 'plain' || way === 'widest') { const lost = []; await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur(); }); for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const at = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(), x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = r.top + Math.min(r.height / 2, 12), hit = document.elementFromPoint(x, y); return { say: (a.getAttribute('aria-label') ?? a.textContent).trim().replace(/\s+/g, ' ').slice(0, 40), seen: r.top >= -1 && r.top < innerHeight - 4, over: Boolean(hit) && !a.contains(hit) && !hit.contains(a) }; }); if (!at) break; if (!at.seen || at.over) lost.push(at.say); } if (lost.length) console.log('KEYS LOST', way, width, JSON.stringify(lost).slice(0, 300)); }
      } await context.close();
    }
    if (engine === 'chromium') { const board = await (await browser.newContext({ viewport: { width: 1840, height: 900 } })).newPage(); await board.setContent(`<body style="margin:0;background:#888;font:700 13px sans-serif;display:flex;flex-wrap:wrap;gap:8px">${shots.map(([says, data, width]) => `<div style="width:${width < 700 ? 220 : width < 900 ? 300 : 440}px">${says}<img style="width:100%;display:block" src="data:image/jpeg;base64,${data}"></div>`).join('')}`); await wait(300); await board.screenshot({ path: `${out}/${way}.jpg`, type: 'jpeg', quality: 60, fullPage: true }); await board.close(); }
  } await browser.close(); }
console.log(looks, 'looks,', bad, 'bad,', faults.size, 'faults'); for (const [key, at] of faults) console.log('FAULT', key, at.length, at.slice(0, 4).join(' '));
