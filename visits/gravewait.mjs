// The wait and the end of a grave film, a calm one, an everyday one and somebody's own trouble, on a phone with the sound off
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch();
const see = async (name, ask, at) => {
  const { context, page } = await open(browser, 'phone');
  try {
    await page.goto(`http://localhost:${at}/`, { waitUntil: 'load' }); await wait(400);
    await page.locator('#make textarea').first().fill(ask); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    const from = Date.now(); let i = 0;
    for (const when of [300, 900, 1600, 2600, 4500, 7000, 9000, 11500, 14000]) { await wait(Math.max(0, when - (Date.now() - from))); await page.screenshot({ path: `${out}/${name}-${String(++i).padStart(2, '0')}.png`, clip: { x: 0, y: 60, width: 390, height: 420 } }); }
    await page.waitForFunction(() => { const r = document.querySelector('.reel'); return r?.pixelreel?.player && !r.classList.contains('is-waiting'); }, null, { timeout: 90000 }); await wait(800);
    await page.evaluate(() => { const p = document.querySelector('.reel').pixelreel; p.start?.(); }); await wait(600);
    const sound = page.getByRole('button', { name: /Turn sound off/ }).first(); if (await sound.count()) await sound.click().catch(() => {});
    await wait(2500); await page.screenshot({ path: `${out}/${name}-10-film.png`, clip: { x: 0, y: 60, width: 390, height: 420 } });
    await page.waitForFunction(() => ['ready'].includes(document.querySelector('#watch')?.dataset.state), null, { timeout: 90000 }).catch(() => {});
    await page.evaluate(() => { scrollTo(0, 0); document.querySelector('.reel').pixelreel.player.goTo(99); }); await wait(4500); await page.screenshot({ path: `${out}/${name}-11-end.png`, clip: { x: 0, y: 60, width: 390, height: 420 } });
    console.log(name, JSON.stringify(await page.evaluate(() => ({ title: document.title, state: document.querySelector('#watch')?.dataset.state, above: (document.querySelector('.urgent:not([hidden])')?.innerText ?? '').slice(0, 80), wide: document.documentElement.scrollWidth - innerWidth }))));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
for (const [name, ask] of [['grave', 'What was the Holocaust?'], ['calm', 'Who was Henry VIII?'], ['sky', 'Why is the sky blue?'], ['own', 'my dad died last night']]) await Promise.all([see(`${name}-was`, ask, 8791), see(`${name}-now`, ask, 8792)]);
await browser.close();
