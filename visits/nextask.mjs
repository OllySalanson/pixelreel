// Sent a reel: the one ask for what to watch next (and what the cast says) never answers, as on a line that dies half way. Watched, waited 23 s, watched again.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const toEnd = async (page) => {
  await page.evaluate(() => { const r = document.querySelector('#watch .reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(900);
  for (let i = 0; i < 30 && !(await page.evaluate(() => { const e = document.querySelector('#watch .reel-end'); return e && !e.hidden && e.getClientRects().length > 0; })); i++) { await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); await wait(350); }
  await wait(3500);
  return page.evaluate(() => { const n = document.querySelector('#watch-next'); return { end: Boolean(document.querySelector('#watch .reel-end')?.getClientRects().length), questions: n && !n.hidden ? [...n.querySelectorAll('button, a')].map((b) => b.textContent.trim().slice(0, 60)) : [] }; });
};
for (const port of [8791, 8792]) for (const size of [390, 1280]) for (const how of ['hung', 'usual']) {
  const name = `${port === 8791 ? 'was' : 'now'}-${size}-${how}`;
  try {
    const maker = await open(browser, 1280, { more: { serviceWorkers: 'block' } });
    await maker.page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(500);
    await maker.page.locator('#make textarea').first().fill('why does swiss cheese have holes');
    await maker.page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await maker.page.waitForURL(/\/r\//, { timeout: 40000 }); const at = new URL(maker.page.url()).pathname;
    await maker.page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player && !document.querySelector('#watch .reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await maker.context.close();
    const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } }), asked = { next: 0, cast: 0 };
    for (const what of ['next', 'cast']) await page.route(`**/r/*/${what}.json*`, async (route) => { asked[what] += 1; if (how === 'hung' && asked[what] === 1) return; await route.continue(); });   // the first never answers
    await page.goto(`http://localhost:${port}${at}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player, null, { timeout: 40000 }); await wait(900);
    const guess = page.locator('#watch .guess button').first(); if (await guess.isVisible().catch(() => false)) { await guess.click(); await wait(2500); }
    const first = await toEnd(page), after = { ...asked }; await page.screenshot({ path: `${out}/${name}-1.png` });
    await wait(23000);
    const again = await toEnd(page); await page.screenshot({ path: `${out}/${name}-2.png` });
    console.log(name, '| first time', JSON.stringify(first), 'asked', JSON.stringify(after), '| again', JSON.stringify(again), 'asked', JSON.stringify(asked));
    await context.close();
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
}
await browser.close();
