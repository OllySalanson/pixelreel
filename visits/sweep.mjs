// Every width a window can have, at every stage of a reel being made: any two pieces of text that lie on each other, and any that something else covers.
import { writeFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';
import { lookFor } from './overlap.js';
const [site, out] = process.argv.slice(2), said = [], LONG = 'Who is Steve Carell, and how did he get from Second City in Chicago to The Daily Show, The Office, The 40-Year-Old Virgin, Despicable Me and Foxcatcher, and why did he leave The Office when it was still so popular with everybody?';
const covered = () => {
  const got = [];
  for (const el of document.querySelectorAll('.watch-in :is(p, li, h1, h2, h3, button, a, span)')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.closest('.sr-only') || getComputedStyle(el).pointerEvents === 'none') continue;
    const range = document.createRange(); range.selectNodeContents(el);
    for (const r of range.getClientRects()) {
      const x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width < 8 || y < 0 || y > innerHeight || x < 0 || x > innerWidth) continue;
      const top = document.elementFromPoint(x, y); if (!top || top === el || el.contains(top) || top.contains(el) || top.closest('.top') || top.closest('button') === el.closest('button') && el.closest('button')) continue;
      const clip = [...(function* up(e) { while ((e = e.parentElement)) yield e; })(el)].find((e) => getComputedStyle(e).overflowY !== 'visible' && (y > e.getBoundingClientRect().bottom || y < e.getBoundingClientRect().top)); if (clip) continue;
      got.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}" UNDER ${top.tagName.toLowerCase()}.${String(top.className.baseVal ?? top.className)}`);
    }
  }
  for (const b of document.querySelectorAll('.watch-in button, .watch-in a.btn')) if (b.checkVisibility({ visibilityProperty: true }) && b.clientWidth && (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 6)) got.push(`WORDS OUT of ${b.className} "${b.textContent.trim().slice(0, 30)}" ${b.scrollWidth}x${b.scrollHeight} in ${b.clientWidth}x${b.clientHeight}`);
  return [...new Set(got)];
};
const WIDTHS = [760, 900, 985, 1000, 1040, 1080, 1120, 1180, 1240, 1300, 1400, 1600], HEIGHTS = [520, 700, 1000];
const one = async (type, kind, words, looks, way) => {
  const browser = await type.launch(type === chromium ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}), name = `${type.name()}-${kind}`, log = []; let pics = 0;
  const context = await browser.newContext({ viewport: { width: 1440, height: 800 }, locale: 'en-GB' });
  await context.addInitScript((looks) => { localStorage.setItem('pixelreel-count', 'off'); if (looks) localStorage.setItem('pixelreel-comfort', JSON.stringify(looks)); }, looks);
  const page = await context.newPage(), at = Date.now(); page.on('pageerror', (e) => log.push(`ERROR ${String(e).slice(0, 160)}`));
  const sweep = async (stage) => {
    const faults = new Map(); let looked = 0;
    for (const height of HEIGHTS) for (const width of WIDTHS) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(70);
      const got = await page.evaluate(lookFor), under = await page.evaluate(covered), all = [...got.over, ...under, ...(got.sideways > 0 ? [`SIDEWAYS ${got.sideways}`] : [])]; looked += 1;
      for (const one of all) { if (!faults.has(one)) faults.set(one, []); faults.get(one).push(`${width}x${height}`); }
      if (all.length && pics < 8) await page.screenshot({ path: `${out}/${name}-${pics++}-${stage}-${width}x${height}.png` });
    }
    log.push(`${((Date.now() - at) / 1000).toFixed(0)}s ${stage}: ${looked} sizes, ${await page.evaluate(() => document.querySelector('.reel')?.className)}, ${faults.size ? '' : 'nothing on anything'}${[...faults].map(([f, w]) => `\n      ${f} @ ${w.length}: ${w.slice(0, 6).join(' ')}`).join('')}`);
    await page.setViewportSize({ width: 1440, height: 800 });
  };
  try {
    if (way) { await page.goto(`${site}/account/google?back=/`); await page.locator('input[name=email]').fill('sam@example.org'); await page.locator('form button').first().click(); await page.waitForTimeout(1000); }
    await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(900);
    await page.locator('#mynotes-box').fill(words); await page.waitForTimeout(300); await page.locator('#mynotes-make').click();
    await page.waitForURL(/\/r\//, { timeout: 30000 }); await page.waitForSelector('.reel.is-waiting', { timeout: 10000 }); await page.waitForTimeout(700);
    // does it see one, if there is one?
    if (kind === 'long') { await page.evaluate(() => { const p = Object.assign(document.createElement('p'), { textContent: 'planted here to be found', id: 'planted' }); const r = document.querySelector('.mynotes-wait-asked').getBoundingClientRect(); p.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;z-index:99;margin:0`; document.body.append(p); }); const found = (await page.evaluate(lookFor)).over; log.push(`planted: ${found.some((f) => /planted/.test(f)) ? 'FOUND' : 'MISSED'}`); await page.evaluate(() => document.getElementById('planted').remove()); }
    await sweep('waiting');
    if (await page.locator('.which-one').count()) { await page.locator('.which-one').nth(8).click(); await page.waitForTimeout(1900); if (await page.locator('.reel.is-waiting').count()) await sweep('chosen'); }
    await page.waitForSelector('.reel:not(.is-waiting).is-playing, .reel:not(.is-waiting).big-shown', { timeout: 60000 }); await sweep('playing');
    await page.waitForSelector('.reel.can-change, .reel.end-shown', { timeout: 40000 }).catch(() => log.push('never can-change')); await page.waitForTimeout(500); await sweep('whole');
  } catch (err) { log.push(`BROKE ${String(err).slice(0, 260)}`); await page.screenshot({ path: `${out}/${name}-broke.png` }).catch(() => {}); }
  await browser.close(); said.push(`== ${name}\n${log.map((l) => `   ${l}`).join('\n')}`);
};
const OURS = 'How do supermarkets get you to buy more?', STEVE = 'Steve Carell';
const jobs = [[chromium, 'steve', STEVE, null, true], [chromium, 'long', LONG, null, false], [chromium, 'ours', OURS, null, true], [chromium, 'biggest', LONG, { size: '3', space: '3', font: 'opendyslexic' }, true], [chromium, 'mint', LONG, { size: '1', space: '1', paper: 'mint' }, true], [chromium, 'night', OURS, { size: '2', paper: 'night' }, false], [firefox, 'long', LONG, null, true], [webkit, 'long', LONG, null, true]];
for (let n = 0; n < jobs.length; n += 4) await Promise.all(jobs.slice(n, n + 4).map((j) => one(...j)));
writeFileSync(`${out}/said.txt`, said.join('\n')); console.log(said.length, 'walked');
