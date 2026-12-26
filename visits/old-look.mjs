import { webkit } from 'playwright';
const [url, out] = process.argv.slice(2), b = await webkit.launch(); console.log('OLD', b.version());
for (const [width, height] of [[375, 553], [375, 667], [320, 454], [414, 622]]) { const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London' }), p = await c.newPage(); p.on('pageerror', (e) => console.log('FAULT', e.message)); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(5000);
  console.log('OLD', width, height, await p.evaluate(() => ['#hero-title', '.hero-lead', '.ff', '.mynotes-add', '.mynotes-make'].map((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return `${q} ${r && r.height ? `${Math.round(r.top)}-${Math.round(r.bottom)}` : 'not there'}`; }).join('  '))); await p.screenshot({ path: `${out}/old-${width}x${height}.png` }); await c.close(); }
await b.close();
