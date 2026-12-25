import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2];
const browser = await launch();
for (const [port, who] of [[8790, 'main'], [8791, 'branch']]) for (const size of [390, 1280]) {
  const { context, page } = await open(browser, size), shot = (on, name) => on.screenshot({ path: `${out}/${who}-${size}-${name}.png` });
  try {
    await page.goto(`http://localhost:${port}/watch/popcorn-pops`, { waitUntil: 'load' }).catch(() => {});
    if (!(await page.$('.reel'))) await page.goto(`http://localhost:${port}/how`, { waitUntil: 'load' });
    const other = await context.newPage();
    await other.goto(page.url(), { waitUntil: 'load' });
    await wait(1500);
    const key = (on) => on.evaluate(() => { const k = document.querySelector('.reel-sound'); return { at: location.pathname, says: [...k.children].filter((s) => getComputedStyle(s).visibility !== 'hidden' && getComputedStyle(s).display !== 'none').map((s) => s.innerText).join('|'), page: document.documentElement.dataset.sound ?? 'on', name: k.getAttribute('aria-label') }; });
    await other.evaluate(() => document.querySelector('.reel-sound').click());
    await wait(800);
    console.log(who, size, 'sound switched off in the other tab: there', JSON.stringify(await key(other)), 'here', JSON.stringify(await key(page)));
    await page.bringToFront();
    await page.evaluate(() => document.querySelector('.reel').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(400);
    await shot(page, 'sound');
    // full screen, by its key
    await page.evaluate(() => document.querySelector('.reel-full')?.click());
    await wait(900);
    console.log(who, size, 'full screen key', await page.evaluate(() => { const k = document.querySelector('.reel-full'); return `${k.getAttribute('aria-label')}, pressed: ${k.getAttribute('aria-pressed')}`; }));
    await page.evaluate(() => document.querySelector('.reel-full')?.click());
    await other.close();
    // a reel still being recorded: on to a line that is not there yet, paused after six seconds, the line comes, played again
    await page.evaluate(() => { localStorage.removeItem('pixelreel-sound'); sessionStorage.clear(); });
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.fill('#mynotes-box', 'Why do cats purr?');
    await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//, { timeout: 60000 });
    const href = page.url().replace(/#.*/, '');
    await page.waitForFunction(async (href) => (await (await fetch(`${href}/play.json`)).json()).state === 'ready', href, { timeout: 150000, polling: 2000 }).catch(() => console.log(who, size, 'not ready in time'));
    let some = true;
    const friend = await browser.newContext({ viewport: page.viewportSize(), serviceWorkers: 'block' }), there = await friend.newPage();
    await there.route(/play\.json/, async (route) => {
      const res = await route.fetch(), play = await res.json();
      console.log(who, size, 'asked', play.state, Object.keys(play).join(), play.clips?.length);
      if (!play.clips) { await route.fulfill({ response: res, json: play }); return; }
      await route.fulfill({ response: res, json: some ? { ...play, state: 'recording', playable: true, lines: play.clips.length, recorded: 2, clips: play.clips.slice(0, 2), guesses: [], playful: false, guess: undefined } : { ...play, playful: false, guess: undefined } });
    });
    there.on('pageerror', (e) => console.log(who, size, 'page error', e.message.slice(0, 200)));
    there.on('response', (r) => { if (r.status() >= 400) console.log(who, size, r.status(), r.url().slice(0, 140)); });
    await there.goto(href, { waitUntil: 'load' });
    await there.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player, null, { timeout: 20000 }).catch(async () => { console.log(who, size, 'NO PLAYER', (await there.evaluate(() => document.querySelector('main').innerText)).slice(0, 400)); await there.screenshot({ path: `${out}/${who}-${size}-none.png` }); });
    await wait(1000);
    const at = () => there.evaluate(() => { const p = document.querySelector('.reel').pixelreel; return { scene: p.player.index + 1, playing: p.player.playing, file: p.audio.src.split('/').pop().slice(0, 12), into: Number(p.audio.currentTime.toFixed(1)) }; });
    await there.evaluate(() => document.querySelector('.reel').pixelreel.start());
    await wait(700);
    await there.evaluate(() => document.querySelector('.reel').pixelreel.onward());
    await wait(500);
    await there.evaluate(() => document.querySelector('.reel').pixelreel.onward());
    await wait(6000);
    await there.evaluate(() => document.querySelector('.reel').pixelreel.toggle());
    console.log(who, size, 'paused while the third line is recorded', JSON.stringify(await at()));
    await there.screenshot({ path: `${out}/${who}-${size}-paused.png` });
    some = false;
    await wait(6000);
    await there.evaluate(() => document.querySelector('.reel').pixelreel.toggle());
    await wait(1000);
    console.log(who, size, 'played a second ago', JSON.stringify(await at()));
    await there.screenshot({ path: `${out}/${who}-${size}-played.png` });
    await friend.close();
  } catch (err) { console.log(who, size, 'FAILED', err.message.split('\n')[0]); await shot(page, 'failed').catch(() => {}); }
  await context.close();
}
await browser.close();
