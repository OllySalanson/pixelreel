// While a reel is made, one answer that never comes (a line that dies half way): how often the page asks after it, and whether the reel ever plays
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const one = async (port, size, how) => {
  const name = `${port === 8791 ? 'was' : 'now'}-${size}-${how}`, { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } });
  let asked = 0, hung = 0, since = 0; const after = [];
  try {
    await page.route('**/r/*/play.json*', async (route) => { asked += 1; if (asked === (how === 'first' ? 1 : 3)) { hung = Date.now(); since = asked; return; } if (hung) after.push(((Date.now() - hung) / 1000).toFixed(1)); await route.continue(); });   // never answered, never refused
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(500);
    await page.locator('#make textarea').first().fill('why does swiss cheese have holes');
    await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    const id = /\/r\/([^#?/]+)/.exec(page.url())[1]; let ready = null, plays = null;
    for (const from = Date.now(); Date.now() - from < 75000 && !plays;) {
      if (!ready) { const said = await (await fetch(`http://localhost:${port}/r/${id}/play.json`)).json(); if (said.state === 'ready') ready = Date.now(); }
      if (await page.evaluate(() => Boolean(document.querySelector('.reel')?.pixelreel?.player) && !document.querySelector('.reel').classList.contains('is-waiting'))) plays = Date.now();
      await wait(500);
    }
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name, '| asks before it hung', since, '| after, at seconds', after.slice(0, 5).join(' '), `(${after.length})`, '| the reel was ready', ready && hung ? ((ready - hung) / 1000).toFixed(1) : '-', '| it can be played', plays ? ((plays - hung) / 1000).toFixed(1) : 'NEVER in 75 s', '| says', await page.evaluate(() => document.querySelector('.reel-words p.on, .reel-words p')?.textContent.trim().slice(0, 90)));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
};
const jobs = []; for (const port of [8791, 8792]) for (const size of [390, 1280]) for (const how of ['first', 'third']) jobs.push([port, size, how]);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await one(...jobs.shift()); }));
await browser.close();
