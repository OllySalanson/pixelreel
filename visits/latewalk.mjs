// A reel made while its page is out of sight, Your reels while one is made, and a line changed after its video was sent: main, then the branch.
import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2], browser = await launch();
const look = (page) => page.evaluate(() => {
  const root = document.querySelector('.reel'), player = root?.pixelreel, seen = (el) => Boolean(el && !el.hidden && el.getClientRects().length);
  return { playing: Boolean(player?.player?.playing), scene: player?.player?.index ?? null, play: seen(document.querySelector('.reel-big')), says: document.getElementById('watch-says')?.innerText, tab: document.title };
});
const hide = (page, hidden) => page.evaluate((hidden) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
const QUESTIONS = [['trouble', 'why does my chest go tight when he comes home', 'worry'], ['ordinary', 'How do bees make honey?', 'ordinary']];
for (const [port, who] of [[8790, 'main'], [8791, 'branch']]) for (const size of [390, 1280]) {
  for (const [kind, words, moment] of QUESTIONS) {
    const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } }), shot = (name) => page.screenshot({ path: `${out}/${who}-${size}-${kind}-${name}.png` });
    const say = async (name) => { console.log(who, size, kind, name, JSON.stringify(await look(page))); await shot(name); };
    try {
      await page.route(/play\.json/, async (route) => { const res = await route.fetch(), play = await res.json(); await route.fulfill({ response: res, json: { ...play, given: '', moment } }); });
      await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
      await wait(800);
      await page.fill('#mynotes-box', words);
      await wait(400);
      await page.click('#mynotes-make');
      await wait(1500);
      if (!/\/r\//.test(page.url())) await page.click('#mynotes-make').catch(() => {});   // who to ring first, then on
      await page.waitForURL(/\/r\//, { timeout: 60000 });
      await wait(1200);
      // the phone is locked: the page is out of sight, and then nothing in it runs at all
      const cdp = await context.newCDPSession(page), made = page.url().split('/r/')[1].split(/[#?]/)[0];
      await hide(page, true);
      await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
      let state = '';
      for (let s = 0; s < 240 && state !== 'ready'; s += 3) { await wait(3000); state = (await (await fetch(`http://localhost:${port}/r/${made}/play.json`)).json()).state; }
      console.log(who, size, kind, 'locked, and by now it is', state);
      await cdp.send('Page.setWebLifecycleState', { state: 'active' });
      await hide(page, false);
      await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player, null, { timeout: 60000 });
      await wait(4000);
      await say('back');
      if (kind === 'ordinary') {
        const id = page.url().split('/r/')[1].split(/[#?]/)[0];
        await page.waitForFunction(() => !document.querySelector('[data-send-it]')?.hidden, null, { timeout: 60000 }).catch(() => {});
        // its video was sent, as a phone sends it
        await page.evaluate((id) => { const all = JSON.parse(localStorage['pixelreel-mine']); for (const one of all) if (one.id === id) one.filmed = true; localStorage['pixelreel-mine'] = JSON.stringify(all); }, id);
        await page.reload({ waitUntil: 'load' });
        await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.show, null, { timeout: 60000 });
        await wait(1500);
        await page.click('.reel-big');
        await wait(2500);
        await page.keyboard.press('Space');
        await wait(500);
        await page.click('.reel-change', { timeout: 8000 });
        await page.fill('.line-box', 'A bee goes from one flower to the next.');
        await page.press('.line-box', 'Enter');
        await page.waitForFunction(() => !document.querySelector('.line-box'), null, { timeout: 90000 });
        await wait(600);
        console.log(who, size, 'a line changed:', await page.evaluate(() => { const says = document.querySelector('.reel-change-says'), box = says?.getBoundingClientRect(), row = says?.closest('.reel-change-row')?.getBoundingClientRect(); return `${says?.innerText} | ${Math.round(box?.width)}x${Math.round(box?.height)} in ${Math.round(row?.width)}x${Math.round(row?.height)}, page ${document.documentElement.scrollWidth}/${innerWidth}`; }));
        await shot('line');
        // and another is made, with Your reels open from before it is ready
        await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
        await wait(800);
        await page.fill('#mynotes-box', 'Why do cats purr?');
        await wait(400);
        await page.click('#mynotes-make');
        await page.waitForURL(/\/r\//, { timeout: 60000 });
        await page.goto(`http://localhost:${port}/yours`, { waitUntil: 'load' });
        for (let s = 0; s <= 150; s += 15) { console.log(who, size, `Your reels, ${s} s`, await page.evaluate(() => document.querySelector('#mine a.poster')?.getAttribute('aria-label'))); if (!s) await shot('yours at first'); await wait(15000); }
        await shot('yours a minute on');
      }
    } catch (err) { console.log(who, size, kind, 'FAILED', err.message.split('\n')[0]); await shot('failed').catch(() => {}); }
    await context.close();
  }
}
await browser.close();
