// The two places big letters ran off a phone's side: the join panel beside a finished reel, and the foot. Seen close, at three sizes.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ask, AS_LIVE, firefox, sleep, stand } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
await Promise.all([[20, 390], [24, 390], [28, 390], [32, 390], [24, 360], [24, 320]].map(async ([size, width]) => {
  const name = `letters-${size}-on-${width}`, folder = join(out, name); mkdirSync(folder, { recursive: true });
  const browser = await firefox.launch({ firefoxUserPrefs: { 'font.size.variable.x-western': size, 'font.size.monospace.x-western': size, 'media.autoplay.default': 0 } });
  const page = await (await browser.newContext({ viewport: { width, height: 750 }, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage(); page.setDefaultTimeout(9000);
  const over = (q) => page.evaluate((q) => { const e = document.querySelector(q); if (!e?.getClientRects().length) return 'not shown'; const most = Math.max(...[e, ...e.querySelectorAll('*')].filter((x) => x.getClientRects().length && getComputedStyle(x).position !== 'absolute').map((x) => x.getBoundingClientRect().right)); return `${Math.round(most - innerWidth)} px past the edge; the page scrolls sideways ${document.documentElement.scrollWidth - innerWidth}`; }, q);
  try {
    await page.goto(here.url); await sleep(1000); await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 25000 });
    await page.waitForFunction(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, { timeout: 40000 }); await sleep(1000);
    for (const [what, q] of [['panel', '.mynotes-ask'], ['foot', '.foot-in']]) { await page.evaluate((q) => document.querySelector(q)?.scrollIntoView({ block: 'start', behavior: 'instant' }), q); await page.evaluate(() => scrollBy({ top: -90, behavior: 'instant' })); await sleep(500); await page.screenshot({ path: join(folder, `0${what === 'panel' ? 1 : 2}.jpg`), type: 'jpeg', quality: 75 }); console.log(`[${name}] ${what}: ${await over(q)}`); }
  } catch (e) { console.log(`[${name}] !! ${e.message.split('\n')[0]}`); }
  await browser.close();
}));
await here.stop(); process.exit(0);
