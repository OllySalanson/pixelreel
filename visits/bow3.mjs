// The end of an ordinary typed question, on main (8791) and with the bow (8792): whoever made it, and a friend they send it to; and of one in the dark, which must have none
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch(), links = {};
const said = (page) => page.evaluate(() => { const r = document.querySelector('#watch .reel'), k = r.querySelector('.reel-end'); return { after: r.dataset.after, cast: !(document.getElementById('cast')?.hidden ?? true), has: r.classList.contains('has-after'), end: (k?.innerText ?? '').replace(/\n+/g, ' | ').slice(0, 200), face: Boolean(document.querySelector('.which [role="radio"], .which button')), wide: document.documentElement.scrollWidth - innerWidth }; });
const end = async (page, name) => {
  await page.waitForFunction(() => { const r = document.querySelector('#watch .reel'); return r?.pixelreel?.player && !r.classList.contains('is-waiting'); }, null, { timeout: 90000 }); await wait(700);
  await page.evaluate(() => { const p = document.querySelector('#watch .reel').pixelreel; if (!p.player.playing) p.start(); }); await wait(900);
  await page.evaluate(() => { scrollTo(0, 0); document.querySelector('#watch .reel').pixelreel.player.goTo(99); });
  for (const [i, ms] of [6500, 2500, 3500, 6000].entries()) { await wait(ms); await page.screenshot({ path: `${out}/${name}-${i + 1}.png` }); }
  console.log(name, JSON.stringify(await said(page)));
};
const make = async (size, ask, at, name) => {
  const { context, page } = await open(browser, size);
  try {
    await page.goto(`http://localhost:${at}/`, { waitUntil: 'load' }); await wait(500);
    await page.locator('#make textarea').first().fill(ask); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    await page.waitForFunction(() => { const b = document.getElementById('watch-keep'); return b && !b.hidden && !('coming' in b.dataset); }, null, { timeout: 90000 });
    links[name] = page.url().split('#')[0]; await end(page, name);
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const friend = async (size, name) => { const { context, page } = await open(browser, size); try { await page.goto(links[name], { waitUntil: 'load' }); await end(page, `${name}-friend`); } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); } await context.close(); };
const press = async (size, name) => {
  const { context, page } = await open(browser, size);
  try {
    await page.goto(links[name], { waitUntil: 'load' }); await end(page, `${name}-friend`);
    const has = await page.evaluate(() => { const box = document.querySelector('.reel-end'), keys = [...box.querySelectorAll('button, a')].filter((one) => one.getClientRects().length).map((one) => ({ says: one.innerText.replace(/\n+/g, ' '), at: [one.getBoundingClientRect().left, one.getBoundingClientRect().top, one.getBoundingClientRect().right, one.getBoundingClientRect().bottom].map(Math.round) })), c = document.querySelector('#watch canvas').getBoundingClientRect(); return { keys, picture: [c.left, c.top, c.right, c.bottom].map(Math.round), wide: [innerWidth, document.documentElement.scrollWidth], next: document.querySelector('.reel-next, .next-up, .up-next')?.innerText ?? null }; });
    console.log(name, JSON.stringify(has));
    const ask = has.keys.find((one) => /\?/.test(one.says));
    if (ask) { const at = Date.now(); await page.locator('.reel-end button:visible, .reel-end a:visible').filter({ hasText: ask.says.slice(-14) }).first().click(); await page.waitForURL((url) => !url.href.startsWith(links[name]), { timeout: 15000 }); await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player?.playing, null, { timeout: 15000 }); console.log(name, 'the next one plays after', Date.now() - at, 'ms'); await wait(1500); await page.screenshot({ path: `${out}/${name}-next.png` }); }
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped2.png` }).catch(() => {}); }
  await context.close();
};
for (const size of [320, 'phone', 1280]) {
  await Promise.all([['fine', 'why is the sky blue on a clear day'], ['dark', 'how deep is the blue sea at the end of the pier'], ['sad', 'why did the dinosaurs die']].map(([what, ask]) => make(size, ask, 8792, `now-${size}-${what}`)));
  for (const what of ['fine', 'sad']) if (links[`now-${size}-${what}`]) await press(size, `now-${size}-${what}`);
}
await browser.close();
