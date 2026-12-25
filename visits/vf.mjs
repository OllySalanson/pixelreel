// The voices panel on the smallest phones as it opens, in every letter that is big: where the first voice's foot is
import { launch, open, wait, webkit, SIZES } from './lib8.mjs';
const out = process.argv[2];
SIZES.small = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }; SIZES.short = { viewport: { width: 360, height: 560 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const letters = { usual: null, big: { size: '3' }, dys: { font: 'opendyslexic' }, dysbig: { font: 'opendyslexic', size: '3' }, most: { font: 'opendyslexic', size: '3', space: '3' } };
for (const [who, browser] of [['chrome', await launch()], ['safari', await launch(webkit)]]) {
  for (const [port, when] of [[8791, 'before'], [8792, 'now']]) for (const size of ['small', 'short']) for (const [as, comfort] of Object.entries(letters)) {
    if (who === 'safari' && as !== 'most' && as !== 'usual') continue;
    const { context, page } = await open(browser, size, { comfort });
    try {
      await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(900);
      await page.locator('.mynotes-voice').filter({ visible: true }).first().click({ timeout: 8000 }); await wait(900);
      const at = await page.evaluate(() => { const d = document.querySelector('#voicing'), one = [...d.querySelectorAll('.voicing-one')].find((x) => x.offsetHeight), box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; return { of: innerHeight, head: box(d.querySelector('.comfort-head')), country: box(d.querySelector('.place-key')), accents: box(d.querySelector('.voicing-accents')), name: box(one.querySelector('.voicing-who')), hear: box(one.querySelector('.btn')), wide: [d.scrollWidth, d.clientWidth] }; });
      console.log(who, when, size, as, at.name[1] <= at.of ? 'whole' : `UNDER by ${at.name[1] - at.of}`, JSON.stringify(at));
      if (as === 'most' || as === 'usual') await page.screenshot({ path: `${out}/${who}-${size}-${as}-${when}.png` });
    } catch (err) { console.log('STOPPED', who, when, size, as, err.message.split('\n')[0]); }
    await context.close();
  }
  await browser.close();
}
