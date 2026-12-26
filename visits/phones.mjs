// The home page's first screen as somebody arrives, as many ways as people have it: <look>-<screen>.png, and what stands where.
import { chromium, firefox, webkit } from 'playwright';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const { createCanvas, loadImage } = createRequire(`${process.cwd()}/package.json`)('@napi-rs/canvas');
const [, out] = process.argv.slice(2), site = 'http://localhost:8820', stand = spawn('node', ['scripts/flow-stand.mjs', '8820'], { env: { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_FLOW_READY: '1' }, stdio: 'ignore' });
for (let i = 0; i < 90; i++) { if (await fetch(site).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
const ALL = { a360: [360, 640], a412: [412, 732], p430: [430, 739], phone: [390, 844], real: [390, 664], se: [375, 553], small: [320, 568], tablet: [820, 1180], laptop: [1440, 800], short: [1366, 650], lap1280: [1280, 720], wide: [1920, 1080], side: [844, 390], ipad: [1180, 820], land: [1024, 768] };
const LOOKS = process.env.CI && [
  ['f', ['real', 'a360', 'a412', 'laptop'], {}], ['safari', ['real', 'phone'], { by: webkit }]
] || [
  ['f', Object.keys(ALL), {}], ['night', ['laptop', 'phone'], { set: { paper: 'night' } }], ['big', ['laptop', 'phone', 'wide', 'small'], { set: { size: '3' } }], ['dys', ['laptop', 'phone'], { set: { font: 'opendyslexic', space: '3' } }],
  ['still', ['laptop', 'phone'], { reducedMotion: 'reduce' }], ['off', ['phone'], { set: { motion: 'off' } }], ['plain', ['laptop', 'phone'], { javaScriptEnabled: false }], ['safari', ['laptop', 'phone', 'ipad'], { by: webkit }], ['fox', ['laptop', 'phone'], { by: firefox }]
];
const AT = [500, 3000, 5000, 9500], browsers = new Map();
for (const by of [chromium, webkit, firefox]) browsers.set(by, await by.launch());
const visit = async ([look, sizes, { by = chromium, set = null, ...how }]) => { for (const n of sizes) {
  const [width, height] = ALL[n], touch = width < 900 && by !== firefox;
  const c = await browsers.get(by).newContext({ viewport: { width, height }, ...(touch ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, ...how });
  await c.addInitScript((s) => { localStorage.setItem('pixelreel-count', 'off'); if (s) localStorage.setItem('pixelreel-comfort', JSON.stringify(s)); }, set);
  const p = await c.newPage(); p.on('pageerror', (e) => console.log(look, n, 'FAULT', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/turnstile|cloudflare/i.test(m.text())) console.log(look, n, 'says', m.text().slice(0, 160)); });
  await p.goto('/', { waitUntil: 'load' });
  const from = Date.now(), shots = [], many = look === 'f' || look === 'f' && ['phone', 'laptop'].includes(n);
  for (const ms of many ? AT : ['safari', 'fox', 'plain'].includes(look) ? [1700, 10500] : [4500]) { await p.waitForTimeout(Math.max(0, ms - (Date.now() - from))); shots.push(await loadImage(await p.screenshot())); console.log('BOX', look, n, height, ms, await p.evaluate(() => ['.hero-lead', '.ff', '.ff-says', '.mynotes-add', '.mynotes-make'].map((q) => { const b = document.querySelector(q).getBoundingClientRect(); return `${q} ${Math.round(b.top)}-${Math.round(b.bottom)}`; }).join('  '))); }
  const k = n === 'laptop' ? 0.62 : 1, w = Math.round(width * k), h = Math.round(height * k), cols = n === 'laptop' ? 2 : shots.length, s = createCanvas(cols * (w + 12), Math.ceil(shots.length / cols) * (h + 12)), g = s.getContext('2d');
  g.fillStyle = '#444'; g.fillRect(0, 0, s.width, s.height); shots.forEach((im, i) => g.drawImage(im, (i % cols) * (w + 12) + 6, Math.floor(i / cols) * (h + 12) + 6, w, h));
  writeFileSync(`${out}/${look}-${n}.png`, s.toBuffer('image/png'));
  if (how.javaScriptEnabled !== false) console.log(look, n, height, await p.evaluate(() => { const r = (q) => { const b = document.querySelector(q)?.getBoundingClientRect(); return b && b.height ? `${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}` : '-'; }; const f = document.getElementById('first-film'); return `film ${r('.ff-frame')} foot ${r('.ff-foot')} box ${r('#mynotes-add')} key ${r('#mynotes-make')} promises ${r('#mynotes .promises')} tries ${r('#mynotes-try')} over ${document.documentElement.scrollWidth - innerWidth} p ${f.dataset.p} on ${'on' in f.dataset}`; }));
  await c.close();
} };
const queue = [...LOOKS]; await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await visit(queue.shift()).catch((e) => console.log('FAILED', e.message.slice(0, 300))); }));
for (const b of browsers.values()) await b.close(); stand.kill();
