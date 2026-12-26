// The first screen at each size, whole pictures side by side: <group>.png, and what stands where.
import { chromium, webkit } from 'playwright'; import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const { createCanvas, loadImage } = createRequire(`${process.cwd()}/package.json`)('@napi-rs/canvas');
const [, out] = process.argv.slice(2), site = 'http://localhost:8820', stand = spawn('node', ['scripts/flow-stand.mjs', '8820'], { env: { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_FLOW_READY: '1' }, stdio: 'ignore' });
for (let i = 0; i < 90; i++) { if (await fetch(site).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
const P = [390, 844], L = [1440, 789], b = await chromium.launch(), w = await webkit.launch();
const GROUPS = { phone: [[P, 400], [P, 3000], [P, 12000], [[390, 664], 3000], [[375, 553], 3000], [[320, 568], 3000]], laptop1: [[L, 600]], laptop2: [[[1440, 900], 14500]], wide: [[[1280, 720], 3000], [[844, 390], 3000]],
  ways: [[P, 3000, { paper: 'night' }], [P, 3000, { size: '3' }], [P, 3000, { motion: 'off' }], [P, 3000, null, { by: w }], [P, 1500, null, { javaScriptEnabled: false }]], tab: [[[820, 1180], 3000], [[1024, 768], 3000]] };
await Promise.all(Object.entries(GROUPS).map(async ([name, looks]) => {
  const shots = await Promise.all(looks.map(async ([[width, height], ms, set = null, { by = b, ...how } = {}]) => {
    const c = await by.newContext({ viewport: { width, height }, ...(width < 900 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, ...how });
    await c.addInitScript((s) => { localStorage.setItem('pixelreel-count', 'off'); if (s) localStorage.setItem('pixelreel-comfort', JSON.stringify(s)); }, set);
    const p = await c.newPage(); p.on('pageerror', (e) => console.log(name, width, 'FAULT', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/turnstile|cloudflare/i.test(m.text())) console.log(name, width, 'says', m.text().slice(0, 160)); });
    await p.goto('/', { waitUntil: 'load' }); await p.waitForTimeout(ms);
    if (how.javaScriptEnabled !== false) console.log(name, width, height, JSON.stringify(set), await p.evaluate(() => ['.ff-set', '.ff-note', '.ff-foot', '.ff-key', '.ff-perch', '#mynotes-box', '#mynotes-make'].map((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return `${q} ${r ? [r.left, r.top, r.right, r.bottom].map(Math.round).join(' ') : '-'}`; }).join(' | ') + ` | wide ${document.documentElement.scrollWidth}`));
    const im = await loadImage(await p.screenshot()); await c.close(); return im;
  }));
  const s = createCanvas(shots.reduce((x, i) => x + i.width + 12, 12), Math.max(...shots.map((i) => i.height)) + 24), g = s.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, s.width, s.height);
  let x = 12; for (const i of shots) { g.drawImage(i, x, 12); x += i.width + 12; } writeFileSync(`${out}/${name}.png`, s.toBuffer('image/png'));
}));
await b.close(); await w.close(); stand.kill();
