// The first screen watched for a whole round of its film with nothing touched: what stands under it must not move.
import { chromium, webkit } from 'playwright';
const [url] = process.argv.slice(2), SIZES = [[360, 640], [390, 664], [412, 732], [375, 553], [820, 1180], [844, 390], [1024, 768], [1280, 720], [1366, 600], [1366, 768], [1440, 800], [1920, 1080]];
const LOOKS = [['plain', null], ['size2', { size: '2' }], ['size3', { size: '3' }], ['dys', { font: 'opendyslexic', space: '3' }]];
const queue = [...LOOKS.flatMap(([look, set]) => SIZES.map((size) => [chromium, 'chromium', look, set, size])), ...[[390, 664], [1440, 800]].map((size) => [webkit, 'webkit', 'plain', null, size])];
const open = new Map([[chromium, await chromium.launch()], [webkit, await webkit.launch()]]);
let bad = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (queue.length) {
  const [by, name, look, set, [width, height]] = queue.shift(), c = await open.get(by).newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(width < 900 ? { isMobile: true, hasTouch: true } : {}) });
  await c.route(/google|analytics|cloudflare/, (r) => r.abort());
  await c.addInitScript((s) => { localStorage.setItem('pixelreel-count', 'off'); if (s) localStorage.setItem('pixelreel-comfort', JSON.stringify(s)); }, set);
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('FAULT', name, look, width, e.message)); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const seen = new Map(), from = Date.now(); let lines = new Set();
  while (Date.now() - from < 36000) { const [k, l] = await p.evaluate(() => { const t = (q) => Math.round((document.querySelector(q)?.getBoundingClientRect().top ?? 0) + scrollY), f = document.querySelector('.ff-foot'); return [`film ${t('.ff')} box ${t('.mynotes-add')} key ${Math.round(document.querySelector('.mynotes-make').getBoundingClientRect().bottom + scrollY)} try ${t('.mynotes-try')} strip ${Math.round(f?.offsetHeight ?? 0)}`, document.querySelector('.ff-says')?.textContent]; }); seen.set(k, l); lines.add(l); await p.waitForTimeout(400); }
  if (seen.size > 1) bad++;
  console.log(seen.size > 1 ? 'MOVES' : 'STILL', name, look, `${width}x${height}`, `${lines.size} lines`, [...seen.keys()].join(' | ')); await c.close();
} }));
for (const b of open.values()) await b.close(); console.log('ROUNDS moving:', bad);
