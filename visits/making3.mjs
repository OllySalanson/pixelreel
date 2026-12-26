// The site changes version between the page a reel is asked on and the reel's own: what the first had already is still there, and anything new at the old address is not found.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { lookFor } from './overlap.js';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = [];
const SCREENS = { a1440: [1440, 780], c1280: [1280, 593], e1920: [1920, 950], h390: [390, 664, 1] };
const one = async (screen, how) => {
  const [width, height, touch] = SCREENS[screen], name = `${screen}-${how}`, log = [], missing = new Set(), had = new Set(); let last = '', shots = 0, swapped = false;
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (err) => log.push(`ERROR ${String(err).slice(0, 200)}`));
  await page.route(/\/v\/[\w-]{12}\//, async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/v\/[^/]+/, '');
    const lost = swapped && !had.has(path) && path !== '/site/js/boot.js' && (how === 'all' || path.endsWith(how));
    if (lost) { missing.add(path); await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' }); return; }
    had.add(path); await route.continue();
  });
  const shot = async (tag) => { if (shots < 6) await page.screenshot({ path: `${out}/${name}-${shots++}${tag}.png` }); };
  try {
    await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(3000);
    const asked = await page.locator('.mynotes-try-one').first().innerText(); await page.locator('#mynotes-box').fill(asked.trim()); await page.waitForTimeout(500); swapped = true; await page.locator('#mynotes-make').click();
    const from = Date.now(); let pressed = 0;
    while (Date.now() - from < 45000) {
      let got; try { got = await page.evaluate(lookFor); } catch { await page.waitForTimeout(150); continue; }
      const reel = await page.evaluate(() => `${document.querySelector('.reel')?.className ?? ''} which:${document.querySelector('.which')?.children.length ?? '-'}`).catch(() => '');
      const key = `${got.state} ${reel} ${got.over.join(' | ')}`;
      if (key !== last) { last = key; log.push(`${((Date.now() - from) / 1000).toFixed(1)}s ${new URL(page.url()).pathname.slice(0, 8)} [${got.state}] ${reel}${got.sideways > 0 ? ` SIDEWAYS ${got.sideways}` : ''}${got.over.map((o) => `\n     OVER ${o}`).join('')}`); await shot(got.over.length ? '-OVER' : ''); }
      if (!pressed && Date.now() - from > 9000) { pressed = 1; await page.locator('.which-one').nth(8).click({ timeout: 1500 }).catch(() => {}); }
      await page.waitForTimeout(250);
    }
  } catch (err) { log.push(`BROKE ${String(err).slice(0, 300)}`); await shot('-broke').catch(() => {}); }
  await context.close(); said.push(`== ${name} ${width}x${height}\n   not found: ${[...missing].join(' ')}\n${log.map((l) => `   ${l}`).join('\n')}`);
};
const jobs = Object.keys(SCREENS).flatMap((s) => ['all', 'which.css', '.css'].map((how) => [s, how]));
for (let n = 0; n < jobs.length; n += 4) await Promise.all(jobs.slice(n, n + 4).map((j) => one(...j)));
writeFileSync(`${out}/said.txt`, said.join('\n')); await browser.close(); console.log(said.filter((s) => /OVER/.test(s)).length, 'of', said.length, 'with text on text');
