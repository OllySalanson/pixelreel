// The speed key on the site as it is served (scripts/visit.mjs), in Chromium and Safari's engine: one of the site's own reels, and nothing is made.
/* global document, getComputedStyle, location */
import { chromium, devices, webkit } from 'playwright';
import { keeps } from './once.mjs';

const [site, out] = process.argv.slice(2), WATCH = new URL('/watch/why-does-popcorn-pop', site).href;
const says = (page) => page.evaluate(() => [...document.querySelectorAll('.reel-speed [data-pace]')].find((one) => getComputedStyle(one).visibility === 'visible')?.textContent ?? 'no key');
const wrong = [];

/** How fast the pictures and the voice go, over `ms`, in the line being read. */
const beat = async (ms) => {
  const page = document.querySelector('.reel').pixelreel, from = page.player.elapsedMs, voice = page.audio.currentTime, line = page.player.index, t = performance.now();
  await new Promise((done) => setTimeout(done, ms));
  const s = (performance.now() - t) / 1000, key = document.querySelector('.reel-speed').getBoundingClientRect(), bar = document.querySelector('.reel-seek').getBoundingClientRect();
  return { rate: page.audio.playbackRate, by: page.narrator.lastSource, pictures: page.player.index === line ? +((page.player.elapsedMs - from) / 1000 / s).toFixed(2) : null, voice: page.player.index === line && !page.audio.ended ? +((page.audio.currentTime - voice) / s).toFixed(2) : null, line, apart: Math.round(page.player.elapsedMs - page.audio.currentTime * 1000), deep: page.audio.preservesPitch, key: Math.round(key.width), bar: Math.round(bar.width) };
};

for (const [name, kind, phone] of [['chromium', chromium, 'Pixel 7'], ['webkit', webkit, 'iPhone 13']]) {
  const browser = keeps(await kind.launch(name === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}));
  const check = (what, ok, seen = '') => { console.log(`${name} ${ok ? 'ok   ' : 'WRONG'} ${what} ${seen}`); if (!ok) wrong.push(`${name}: ${what}`); };
  const open = async (look, at) => {
    const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage(), faults = [];
    page.setDefaultTimeout(20_000);
    page.on('pageerror', (fault) => faults.push(fault.message));
    await page.goto(at, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    return { page, faults };
  };
  for (const [size, look] of [['laptop', { viewport: { width: 1366, height: 768 } }], ['phone', devices[phone]]]) {
    try {
      const { page, faults } = await open(look, WATCH), press = (what) => (size === 'phone' ? page.locator(what).first().tap() : page.locator(what).first().click());
      check(`${size}: the key says 1x`, await says(page) === '1x', await says(page));
      await press('main .reel :is(.reel-big, .reel-play):visible');   // the Play somebody sees
      await page.waitForTimeout(3000);
      const sizes = new Set();
      let line = 0;
      for (const [label, rate] of [['1x', 1], ['1.25x', 1.25], ['1.5x', 1.5], ['2x', 2], ['0.8x', 0.8], ['1x', 1]]) {
        const said = await says(page), now = await page.evaluate(beat, 700);
        sizes.add(`${now.key}/${now.bar}`); line = Math.max(line, now.line);
        check(`${size}: ${label}`, said === label && now.rate === rate && (now.pictures === null || Math.abs(now.pictures - rate) < 0.2) && (now.voice === null || Math.abs(now.voice - rate) < 0.25) && now.deep !== false, `${said} ${JSON.stringify(now)}`);
        await press('main .reel-speed');
        await page.waitForTimeout(1500);
      }
      check(`${size}: nothing moves as it is pressed`, sizes.size === 1, [...sizes].join(' '));
      await page.waitForFunction((from) => { const { player, audio } = document.querySelector('.reel').pixelreel; return player.index > from && !audio.paused && audio.currentTime > 0.1; }, line).catch(() => {});
      const next = await page.evaluate(beat, 500);
      check(`${size}: the next line starts at the speed chosen`, next.rate === 1.25 && next.line > line, JSON.stringify(next));
      await page.screenshot({ path: `${out}/${name}-${size}.png` });
      await page.reload(); await page.waitForTimeout(1500);
      check(`${size}: kept after a reload, and Easier reading has it ticked`, await says(page) === '1.25x' && await page.evaluate(() => { document.querySelector('[data-open="comfort"]').click(); return document.querySelector('#comfort[open] input[value="quick"]')?.checked === true; }), await says(page));
      check(`${size}: no fault on the page`, !faults.length, faults.join(' | '));
      await page.goto(site, { waitUntil: 'load' }); await page.waitForTimeout(1500);
      check(`${size}: the front page opens with no fault`, !faults.length && await page.evaluate(() => Boolean(document.getElementById('mynotes-box')) && location.pathname === '/'), faults.join(' | '));
      await page.context().close();
    } catch (err) { check(`${size}: walked to its end`, false, err.message.slice(0, 300)); }
  }
  await browser.close();
}
console.log(wrong.length ? `speed WRONG: ${wrong.join('; ')}` : 'speed all well');
process.exit(wrong.length ? 1 : 0);
