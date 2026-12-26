import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { lookFor } from './overlap.js';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = [];
const SCREENS = { a1440: [1440, 780], b1152: [1152, 640], c1280: [1280, 593], d1536: [1536, 730], e1920: [1920, 950], f2560: [2560, 1300], g960: [960, 560], h390: [390, 664, 1] };
const one = async (screen, who, looks = {}) => {
  const [width, height, touch] = SCREENS[screen], name = `${screen}-${who}${looks.size ?? ''}`, log = []; let last = '', shots = 0;
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  await context.addInitScript(({ looks, who }) => { localStorage.setItem('pixelreel-count', 'off'); if (looks.size) localStorage.setItem('pixelreel-comfort', JSON.stringify(looks)); window.keptYou = who; }, { looks, who });
  const page = await context.newPage(); page.on('pageerror', (err) => log.push(`ERROR ${String(err).slice(0, 200)}`));
  const shot = async (tag) => { if (shots < 9) await page.screenshot({ path: `${out}/${name}-${shots++}${tag}.png` }); };
  try {
    if (who === 'in') { await page.goto(`${site}/account/google?back=/`); await page.locator('input[type=email], input[name=email]').first().fill('sam@example.org'); const ok = page.locator('input[name=checked]'); if (await ok.count() && !(await ok.isChecked())) await ok.check(); await page.locator('form button').first().click(); await page.waitForTimeout(1500); }
    await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    const asked = await page.locator('.mynotes-try-one').first().innerText(); await page.locator('#mynotes-box').fill(asked.trim()); await page.locator('#mynotes-make').click();
    const from = Date.now(); let ready = 0, pressed = 0;
    while (Date.now() - from < 60000 && (!ready || Date.now() - ready < 6000)) {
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
const jobs = Object.keys(SCREENS).flatMap((s) => [[s, 'press'], [s, 'in']]); jobs.push(['a1440', 'wait'], ['c1280', 'wait'], ['a1440', 'press', { size: '3', space: '3', font: 'opendyslexic' }], ['d1536', 'press', { size: '2', paper: 'mint' }], ['e1920', 'press', { size: '3' }]);
for (let n = 0; n < jobs.length; n += 5) await Promise.all(jobs.slice(n, n + 5).map((j) => one(...j)));
writeFileSync(`${out}/said.txt`, said.join('\n')); await browser.close(); console.log(said.filter((s) => /OVER/.test(s)).length, 'of', said.length, 'with text on text');
