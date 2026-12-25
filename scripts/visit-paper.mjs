// what a reel prints, upright and on its side, on one of our own reels and an answer's page; and what a letter says under its scenes, on dark paper
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch();
const say = (what, o) => console.log(`PAPER ${what}: ${(typeof o === 'string' ? o : JSON.stringify(o)).slice(0, 1200)}`);
const jobs = [];
for (const [name, path] of [['volcano', '/watch/volcano'], ['gas', '/watch/gas-meter'], ['time', '/watch/time-slows-down'], ['popcorn', '/watch/why-does-popcorn-pop'], ['terms', '/terms']]) for (const [turn, w, h] of [['up', 718, 1040], ['side', 1047, 720]]) jobs.push(async () => {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage();
  await p.goto(path, { waitUntil: 'load' }); await p.waitForTimeout(2500); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(500);
  say(`${name} ${turn}`, await p.evaluate(() => [...document.querySelectorAll('#sheet-list > li, .strip > li')].map((li) => { const b = li.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.top + scrollY)} ${Math.round(b.width)}x${Math.round(b.height)}`; }).join(' | ')));
  await p.screenshot({ path: `${out}/${name}-${turn}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
  const pdf = await p.pdf({ format: 'A4', landscape: turn === 'side' }); say(`${name} ${turn} sheets`, String((pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length));
  await x.close();
});
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await job().catch((e) => say('STOPPED', e.message.slice(0, 260))); }));
await c.close(); process.exit(0);
