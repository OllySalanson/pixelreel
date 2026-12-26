import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { lookFor } from './overlap.js';
const [site, out] = process.argv.slice(2), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), said = [];
const LOOKS = { usual: {}, big: { size: '3', space: '3', font: 'opendyslexic' }, mint: { size: '2', paper: 'mint' } };
const ASKS = { steve: 'Who is Steve Carell, and how did he get from Second City to The Office?', long: 'Tell me about Hubert Blaine Wolfeschlegelsteinhausenbergerdorff and Srinivasa Ramanujan-Bartholomew Featherstonehaugh the Third, and everything they are famous for' };
const SCREENS = [[1440, 900, 1], [1440, 900, 1.25], [1440, 900, 1.5], [1920, 1080, 1], [1920, 1080, 1.25], [1920, 1080, 1.5], [2560, 1300, 1], [1366, 650, 1]];
const jobs = [];
for (const s of SCREENS) for (const [look, ask] of [['usual', 'steve'], ['usual', 'long'], ['big', 'steve'], ['mint', 'steve']]) jobs.push([s, look, ask]);
const one = async ([[w, h, z], look, ask]) => {
  const name = `${w}-${z * 100}-${look}-${ask}`, viewport = { width: Math.round(w / z), height: Math.round((h - 0) / z) };
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript((comfort) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(comfort).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(comfort)); }, LOOKS[look]);
  const page = await context.newPage(), log = []; let last = '', shots = 0;
  page.on('pageerror', (err) => log.push(`ERROR ${String(err).slice(0, 200)}`));
  try {
    await page.goto(site, { waitUntil: 'load' }); await page.locator('#mynotes-box').fill(ASKS[ask]); await page.locator('#mynotes-make').click();
    const from = Date.now(); let ready = 0;
    while (Date.now() - from < 75000 && (!ready || Date.now() - ready < 9000)) {
      let got; try { got = await page.evaluate(lookFor); } catch { await page.waitForTimeout(150); continue; }
      const reel = await page.evaluate(() => document.querySelector('.reel')?.className ?? '').catch(() => ''), key = `${got.state} ${reel} ${got.over.join(' | ')}`;
      if (key !== last) { last = key; log.push(`${((Date.now() - from) / 1000).toFixed(1)}s ${new URL(page.url()).pathname.slice(0, 8)} [${got.state}]${got.short ? ' short' : ''} ${reel}${got.sideways > 0 ? ` SIDEWAYS ${got.sideways}` : ''}${got.over.map((o) => `\n     OVER ${o}`).join('')}`); if ((got.over.length || /steve/.test(ask)) && shots < 9) await page.screenshot({ path: `${out}/${name}-${shots++}${got.over.length ? '-OVER' : ''}.png` }); }
      if (got.state === 'ready') ready ||= Date.now();
      await page.waitForTimeout(250);
    }
  } catch (err) { log.push(`BROKE ${String(err).slice(0, 300)}`); }
  await context.close(); said.push(`== ${name} ${viewport.width}x${viewport.height}\n${log.map((l) => `   ${l}`).join('\n')}`);
};
for (let n = 0; n < jobs.length; n += 4) await Promise.all(jobs.slice(n, n + 4).map(one));
writeFileSync(`${out}/said.txt`, said.join('\n')); await browser.close(); console.log(said.filter((s) => /OVER/.test(s)).length, 'of', said.length, 'with text on text');
