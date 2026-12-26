import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { lookFor } from './overlap.js';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = [];
const SCREENS = { a1440: [1440, 780], b1152: [1152, 640], c1280: [1280, 593], d1536: [1536, 730], e1920: [1920, 950], f2560: [2560, 1300], g960: [960, 560], h390: [390, 664, 1] };
const one = async (screen, who, looks = {}) => {
  const how = looks.how ?? '', words = looks.words ?? 'Who is Steve Carell, and how did he get from Second City to The Office?';
  const [width, height, touch] = SCREENS[screen], name = `${screen}-${who}${looks.size ?? ''}${how}${looks.words ? '-ours' : ''}`, log = []; let last = '', shots = 0;
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}), ...(how ? { serviceWorkers: 'block' } : {}) });
  await context.addInitScript(({ looks, who }) => { localStorage.setItem('pixelreel-count', 'off'); if (looks.size) localStorage.setItem('pixelreel-comfort', JSON.stringify(looks)); window.keptYou = who; }, { looks, who });
  const page = await context.newPage(); let swapped = false; const had = new Set();
  if (how) await page.route(/\/v\/[\w-]{12}\//, async (route) => { const path = new URL(route.request().url()).pathname.replace(/^\/v\/[^/]+/, ''); if (swapped && !had.has(path) && path !== '/site/js/boot.js') { log.push(`not found ${path}`); await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' }); return; } had.add(path); await route.continue(); }); page.on('pageerror', (err) => log.push(`ERROR ${String(err).slice(0, 200)}`));
  const shot = async (tag) => { if (shots < 9) await page.screenshot({ path: `${out}/${name}-${shots++}${tag}.png` }); };
  try {
    if (who === 'in') { await page.goto(`${site}/account/google?back=/`); await page.locator('input[type=email], input[name=email]').first().fill('sam@example.org'); const ok = page.locator('input[name=checked]'); if (await ok.count() && !(await ok.isChecked())) await ok.check(); await page.locator('form button').first().click(); await page.waitForTimeout(1500); }
    await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    await page.locator('#mynotes-box').fill(words); await page.waitForTimeout(400); swapped = true; await page.locator('#mynotes-make').click();
    const from = Date.now(); let ready = 0, pressed = 0;
    while (Date.now() - from < 85000 && (!ready || Date.now() - ready < 34000)) {
      let got; try { got = await page.evaluate(lookFor); } catch { await page.waitForTimeout(150); continue; }
      const more = await page.evaluate(() => { const w = document.querySelector('.which'), m = document.querySelector('.mynotes-wait'), o = document.querySelector('.watch-pair > .mynotes'); return { reel: document.querySelector('.reel')?.className ?? '', which: w ? (w.querySelector('.which-board') ? 'board' : w.querySelector('.which-you') ? 'you' : '') + (w.dataset.done !== undefined ? ' dropping' : '') : '-', scrolls: [m, o].map((e) => (e && e.clientHeight ? `${e.scrollHeight}/${e.clientHeight}` : '')).join(' ') }; }).catch(() => ({}));
      const key = `${got.state} ${more.reel} ${more.which} ${got.over.join(' | ')}`;
      if (key !== last) { last = key; log.push(`${((Date.now() - from) / 1000).toFixed(1)}s ${new URL(page.url()).pathname.slice(0, 8)} [${got.state}]${got.short ? ' short' : ''} ${more.reel} which:${more.which} scroll ${more.scrolls}${got.sideways > 0 ? ` SIDEWAYS ${got.sideways}` : ''}${got.over.map((o) => `\n     OVER ${o}`).join('')}`); await shot(got.over.length ? '-OVER' : ''); }
      if (more.which === 'board' && who !== 'wait' && Date.now() - from > 5000 && !pressed) { pressed = 1; await page.locator('.which-one').nth(8).click().catch(() => {}); }
      if (!/is-waiting/.test(more.reel) && got.state && !/(^| )OVER/.test(key)) ready ||= Date.now();
      await page.waitForTimeout(200);
    }
  } catch (err) { log.push(`BROKE ${String(err).slice(0, 300)}`); await shot('-broke').catch(() => {}); }
  await context.close(); said.push(`== ${name} ${width}x${height}\n${log.map((l) => `   ${l}`).join('\n')}`);
};
const ours = { words: 'How do supermarkets get you to buy more?' };
const jobs = [['a1440', 'in'], ['c1280', 'in'], ['e1920', 'in'], ['h390', 'in'], ['a1440', 'in', { size: '2', paper: 'mint' }], ['a1440', 'press', ours], ['c1280', 'press', ours], ['h390', 'press', ours], ['a1440', 'press', { ...ours, how: '-swap' }], ['c1280', 'wait', { ...ours, how: '-swap' }], ['e1920', 'press', { ...ours, how: '-swap' }], ['h390', 'press', { ...ours, how: '-swap' }]];
for (let n = 0; n < jobs.length; n += 4) await Promise.all(jobs.slice(n, n + 4).map((j) => one(...j)));
writeFileSync(`${out}/said.txt`, said.join('\n')); await browser.close(); console.log(said.filter((s) => /OVER/.test(s)).length, 'of', said.length, 'with text on text');
