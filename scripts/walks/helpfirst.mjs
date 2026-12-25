// The service's own line ("Ring your midwife now") beside a gentle card: which stands first, on a phone and a laptop, as the reel is made and on a visit back.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const here = await stand(9640, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '50/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100' }), root = here.url.replace(/\/$/, ''), browser = await browserOf();
const SIZES = [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['laptop', { viewport: { width: 1280, height: 800 } }]];
// [question, what must be over the reel in order]: line = the service's own, card = who to ring about their trouble, danger = 999
const Q = [['my baby hasnt kicked today', 'midwife'], ['my son is missing', 'police'], ['the bailiffs are coming tomorrow', 'debt'], ['he hit my mum', 'card'], ['someone hit my nan', 'card'], ['my house is on fire and my dog is trapped inside', '999'], ['my mum got hit by a car', '999'], ['why is the sky blue', 'none'], ['im so lonely at christmas', 'card'], ['we have no food until friday', 'card']];
const look = (page) => page.evaluate(() => { const one = (id) => { const e = document.getElementById(id); if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return b.height > 0 ? { id: id.replace('watch-', ''), y: Math.round(b.top + scrollY), says: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 110), rings: [...e.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href').slice(4)) } : null; };
  return { seen: ['watch-urgent', 'watch-help', 'watch-maybe'].map(one).filter(Boolean).sort((a, b) => a.y - b.y), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; }).catch(() => ({ seen: [], wide: 0 }));
const say = (ok, what) => console.log(`FIRST ${ok ? 'right' : 'WRONG'} ${what}`);
const judge = (want, { seen, wide }) => { const at = seen.findIndex((s) => s.id === 'help'), card = seen.findIndex((s) => s.id === 'urgent'), all = seen.map((s) => s.says).join(' ');
  const twice = seen.flatMap((s) => s.rings).some((r, i, a) => a.indexOf(r) !== i);
  return wide <= 0 && !twice && ({ midwife: at === 0 && /midwife/i.test(seen[0].says), police: at === 0 && /police/i.test(seen[0].says), debt: seen.length > 0 && /Debtline|debt/i.test(all) && (at <= 0 || card < 0), card: card === 0 && !/hazard/i.test(all), 999: card === 0 && /999/.test(seen[0].says), none: seen.length === 0 })[want]; };
await Promise.all(SIZES.map(async ([name, size]) => { for (let k = 0; k < Q.length; k += 2) await Promise.all(Q.slice(k, k + 2).map(async ([words, want], j) => { try {
  const context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(20000); await page.goto(root); await sleep(1800);
  await page.locator('#mynotes-box').fill(words); await sleep(900); await page.locator('#mynotes-make').click(); await sleep(800);
  if (!/\/r\//.test(page.url())) { for (let i = 0; i < 12 && !/\/r\//.test(page.url()); i++) { await sleep(300); if (i === 5) { const on = page.locator('button:visible, a:visible').filter({ hasText: /make (it|the reel) anyway|carry on|make it/i }).first(); if (await on.count()) await on.click().catch(() => {}); } } }
  for (let i = 0; i < 40 && !/\/r\//.test(page.url()); i++) await sleep(300);
  if (!/\/r\//.test(page.url())) { say(false, `${name}, "${words}": no reel begun: ${(await page.locator('#make').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)}`); await page.screenshot({ path: `${out}/${name}-${k + j}.png` }); await context.close(); return; }
  await sleep(9000); const now = await look(page); await page.screenshot({ path: `${out}/${name}-${k + j}.png` }); say(judge(want, now), `${name}, "${words}", as it is made (${want}): ${JSON.stringify(now)}`);
  await page.reload(); await sleep(4000); const back = await look(page); say(judge(want, back), `${name}, "${words}", come back to: ${JSON.stringify(back.seen.map((s) => [s.id, s.says.slice(0, 60)]))}`); await context.close();
} catch (err) { say(false, `stopped ${name}, "${words}": ${err.message.slice(0, 160)}`); } })); }));
await closeAll(); await here.stop(); process.exit(0);
