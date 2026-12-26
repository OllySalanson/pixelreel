// Where the box's key ends on a phone's first screen, at every reading setting.
import { chromium } from 'playwright';
const [url] = process.argv.slice(2), b = await chromium.launch(), queue = [];
for (const [w, h] of [[360, 640], [375, 553], [390, 664], [412, 732], [430, 739]]) for (const font of [null, 'atkinson', 'opendyslexic']) for (const size of [null, '2', '3']) for (const space of [null, '2', '3']) queue.push([w, h, font, size, space]);
const off = [], fine = []; let film = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) { const [w, h, font, size, space] = queue.shift(), c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  await c.route(/google|analytics|cloudflare/, (r) => r.abort());
  await c.addInitScript((s) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify(s)); }, Object.fromEntries(Object.entries({ font, size, space }).filter(([, v]) => v)));
  const p = await c.newPage(); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const [key, shown, base] = await p.evaluate(() => { const k = () => Math.round(document.querySelector('.mynotes-make').getBoundingClientRect().bottom), f = document.getElementById('first-film'), a = [k(), f.offsetHeight]; f.style.display = 'none'; return [...a, k()]; });
  if (shown) film++; (key > h ? off : fine).push(`${w}x${h} ${font ?? 'lexend'} size ${size ?? 1} space ${space ?? 1}: key ends ${key}, over by ${key - h}, without the film ${base}${shown ? '' : ' (no film)'}`); await c.close(); } }));
for (const l of off.sort()) console.log('OFF', l); console.log('KEYS off', off.length, 'on', fine.length, 'with the film', film); await b.close();
