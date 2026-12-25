// the rule about paying, in its pieces, at every width
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`PAY ${what}: ${JSON.stringify(o).slice(0, 700)}`);
for (const [w, h, big, font] of [[320, 640, true, 'opendyslexic'], [320, 640], [390, 844], [820, 1180], [1100, 800, true], [1280, 800], [1366, 650], [1920, 1080]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); p.on('pageerror', (e) => say('PAGE ERROR', e.message));
  await p.goto('/terms', { waitUntil: 'load' }); await p.evaluate(() => document.querySelector('#who')?.nextElementSibling?.remove());
  if (big) await p.evaluate((one) => { const d = document.documentElement.dataset; d.size = '3'; d.space = '3'; if (one) d.font = one; }, font); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  say(`${w}${big ? ' biggest' : ''}`, await p.evaluate(() => { const li = [...document.querySelectorAll('.rules-strip > li')].find((one) => one.querySelector('h2')?.textContent === 'If you pay.'), box = li.getBoundingClientRect(), all = [...li.querySelectorAll('p')];
    return { off: document.documentElement.scrollWidth - innerWidth, square: [Math.round(box.width), Math.round(box.height)], pieces: all.map((q) => [Math.round(q.getBoundingClientRect().height), Math.round(q.getBoundingClientRect().right - box.right) <= 0 && q.scrollWidth <= q.clientWidth + 1]), empty: Math.round(box.bottom - all.at(-1).getBoundingClientRect().bottom), row: [...document.querySelectorAll('.rules-strip > li')].map((one) => Math.round(one.getBoundingClientRect().height)) }; }));
  await p.locator('.rules-strip').screenshot({ path: `${out}/pay-${w}${big ? '-big' : ''}.jpg`, type: 'jpeg', quality: 55 });
  await x.close();
}
await c.close(); process.exit(0);
