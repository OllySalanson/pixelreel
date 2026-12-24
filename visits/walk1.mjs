import { SIZES, wait, open, launch } from './lib.mjs';
const [site, out] = process.argv.slice(2);
const only = (process.env.ONLY ?? Object.keys(SIZES).join()).split(',');
const browser = await launch();
await Promise.all(only.map(async (size) => {
  const { context, page } = await open(browser, size);
  const shot = (name) => page.screenshot({ path: `${out}/${size}-${name}.png` }).catch((e) => console.log(size, name, e.message.slice(0, 80)));
  try {
    await page.goto(site); await wait(1200);
    await shot('a-home');
    const box = page.locator('#make textarea, #make input[type=text]').first();
    await box.fill('Why do volcanoes erupt?');
    await shot('b-typed');
    const from = Date.now();
    await page.getByRole('button', { name: /^Make it/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 20000 });
    console.log(size, 'page after', Date.now() - from);
    for (const [at, name] of [[700, '00'], [2500, '02'], [5000, '05'], [9000, '09'], [13000, '13'], [17000, '17'], [21000, '21'], [25000, '25']]) {
      const left = at - (Date.now() - from); if (left > 0) await wait(left);
      const s = await page.evaluate(() => ({ words: document.querySelector('.reel-words')?.innerText, state: document.querySelector('.reel')?.className, playing: Boolean(document.querySelector('.reel')?.pixelreel?.player?.playing), scroll: scrollY }));
      console.log(size, name, Date.now() - from, JSON.stringify(s));
      await shot(`c-wait-${name}`);
    }
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player, null, { timeout: 60000 });
    console.log(size, 'ready after', Date.now() - from);
    const playing = await page.evaluate(() => Boolean(document.querySelector('.reel').pixelreel.player.playing));
    if (!playing) { await shot('d-ready'); await page.locator('#watch .reel-big').click({ timeout: 3000 }).catch((e) => console.log(size, 'no big', e.message.slice(0, 100))); }
    await wait(3500); await shot('e-playing');
    await page.evaluate(() => document.querySelector('.reel').pixelreel.player.pause?.()); await wait(500); await shot('f-paused');
    await wait(9000);   // the rest of the lines
    await page.evaluate(() => { const p = document.querySelector('.reel').pixelreel.player; p.seek?.(1e9); });
    await wait(500); await shot('g-near-end');
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start?.(); });
    await page.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 90000 }).catch(() => console.log(size, 'no end'));
    await wait(700); await shot('h-end');
    await page.screenshot({ path: `${out}/${size}-i-whole.png`, fullPage: true }).catch(() => {});
    await page.locator('.reel-end [data-send-it]').click({ timeout: 2500 }).catch(() => page.locator('.watch-foot [data-send-it]').click({ timeout: 2500 }).catch((e) => console.log(size, 'send', e.message.slice(0, 80))));
    await wait(1000); await shot('j-send');
    await page.goto(`${site}/yours`); await wait(1500); await shot('k-yours-one');
    await page.goto(site); await wait(1500); await shot('l-home-back');
  } catch (err) { console.log(size, 'STOPPED', err.message.slice(0, 400)); await shot('z-stopped'); }
  await context.close();
}));
await browser.close();
