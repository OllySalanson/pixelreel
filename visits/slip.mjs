// Where a letter says it, under each scene: none, over the keys, or under them; three real cartoons of made-up letters
import { SIZES, launch, open, wait } from './lib.mjs'; import { readFileSync } from 'node:fs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };   // an iPhone's page with Safari's bars there
const out = process.argv[2], browser = await launch(), BIG = { font: 'opendyslexic', size: '3', space: '3' }, ready = JSON.parse(readFileSync(new URL('./slips.json', import.meta.url), 'utf8'));
const one = async (size, n, kind, how = '') => {
  const made = ready[n], name = `${kind}-${size}-l${n}${how && `-${how}`}`;
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : how === 'night' ? { comfort: { paper: 'night' } } : {}), more: { serviceWorkers: 'block' } });
  try {
    await page.route('**/r/*/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(); const { reel, clips, playable, pictures, ...rest } = play; return route.fulfill({ json: play.state === 'ready' ? { ...play, title: made.title, reel: made.reel, clips: [], taught: undefined, checked: undefined, from: { what: 'writing' }, given: 'writing', ...(kind === 'none' ? {} : { slips: made.slips }) } : rest }); });
    await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(400);
    await page.locator('#make textarea').first().fill('Dear parent or carer,\n\nYear 4 are going swimming on Tuesday 12 January 2027. Please send £3.50 by Friday 8 January.\n\nYours sincerely,\nThe school office');
    await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting') && !document.getElementById('sheet').hidden, null, { timeout: 60000 }); await wait(700);
    if (kind === 'over') await page.evaluate(() => { const s = document.querySelector('.slips'); s.dataset.at = 'words'; document.querySelector('.reel-words').after(s); });
    const look = await page.evaluate(async (at) => {
      const reel = document.querySelector('.reel'), p = reel.pixelreel, tall = [], on = [], hid = []; const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      p.start?.(); await wait(1200); p.pause(); const many = p.show.reel.scenes.length;
      for (let i = 0; i < many; i++) { p.player.goTo(i); await wait(120); tall.push(reel.offsetHeight); { const paper = document.querySelector('.slip.on')?.getBoundingClientRect(), said = document.querySelector('.reel-words > p.on'), lines = document.createRange(); lines.selectNodeContents(said); if (paper && [...lines.getClientRects()].some((r) => r.width && r.top < paper.bottom - 1 && r.bottom > paper.top + 1 && r.left < paper.right && r.right > paper.left)) hid.push(i + 1); } on.push([...document.querySelectorAll('.slip.on')].length); }
      p.player.goTo(at); await wait(300); scrollTo(0, 0); await wait(100);
      const keys = document.querySelector('.reel-keys').getBoundingClientRect(), slip = document.querySelector('.slip.on')?.getBoundingClientRect();
      return { hid: hid.join(','), tall: [...new Set(tall)].join(','), on: on.join(''), keys: Math.round(keys.bottom), see: innerHeight, slip: slip ? [slip.top, slip.bottom, slip.left, slip.right].map(Math.round).join(',') : '-', wide: document.documentElement.scrollWidth - innerWidth, pencil: (() => { const b = document.querySelector('.reel-change')?.getBoundingClientRect(), w = [...(document.querySelector('.reel-words > p.on')?.childNodes ?? [])].length && (() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.reel-words > p.on')); return [...r.getClientRects()]; })(); return b && w ? `${[b.left, b.top, b.right, b.bottom].map(Math.round)} over the words ${w.some((l) => l.right > b.left && l.bottom > b.top && l.top < b.bottom)}` : '-'; })(), frame: Math.round(reel.getBoundingClientRect().bottom), send: Math.round(document.querySelector('.watch-foot [data-send-it]').getBoundingClientRect().bottom), at: document.querySelector('.slips')?.dataset.at, box: (() => { const b = document.getElementById('mynotes'); return `${b.clientHeight}/${b.scrollHeight}`; })(), kept: Object.keys(sessionStorage).filter((k) => k.includes('slip')).length };
    }, n === 1 ? 3 : 0);
    await wait(500); await page.screenshot({ path: `${out}/${name}.png` }); if (size === 'phone') await page.screenshot({ path: `${out}/${name}-long.png`, clip: { x: 0, y: 0, width: 390, height: 1000 }, fullPage: true });
    if (kind === 'none' && size === 1280) { await page.emulateMedia({ media: 'print' }); await page.pdf({ path: `${out}/${name}.pdf`, format: 'A4' }).catch(() => {}); await page.emulateMedia({ media: 'screen' }); }
    if (kind === 'slip') { await page.evaluate(() => document.getElementById('sheet').scrollIntoView()); await wait(400); await page.screenshot({ path: `${out}/${name}-sheet.png` });
      if (size === 1280 && !how) { await page.emulateMedia({ media: 'print' }); await page.pdf({ path: `${out}/${name}.pdf`, format: 'A4' }).catch(() => {}); await page.emulateMedia({ media: 'screen' }); }
      if (size === 'phone' && !how) { await page.evaluate(() => { scrollTo(0, 0); document.querySelector('.reel').pixelreel.player.goTo(99); }); await wait(3000); await page.screenshot({ path: `${out}/${name}-end.png` }); } }
    console.log(name, JSON.stringify(look));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const jobs = [];
SIZES.small = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
for (const n of [0, 1, 2]) for (const kind of ['none', 'slip']) for (const size of ['phone', 1280]) jobs.push([size, n, kind]);
for (const size of [320, 'small', 820, 1366, 1920]) for (const kind of ['none', 'slip']) jobs.push([size, 0, kind]);
for (const [size, how] of [[390, 'big'], [320, 'big'], [1280, 'big'], [1280, 'night'], ['phone', 'night']]) jobs.push([size, 0, 'slip', how]);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await one(...jobs.shift()); }));
await browser.close();
