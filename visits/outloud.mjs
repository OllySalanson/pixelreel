// Somebody plays a reel as it is made; scene 2 is put right once they have heard it. What they see and hear next, on each screen.
import { launch, open, SIZES, wait } from './lib8.mjs';
const out = process.argv[2], browser = await launch(), at = 'http://localhost:8793';
SIZES[320] ??= { ...SIZES[390], viewport: { width: 320, height: 568 } };
const BIG = { font: 'opendyslexic', size: '3', space: '3' };
const NEW = 'It is twenty eight days, and not fourteen.', TOLD = `One thing I told you was wrong. ${NEW}`;
const see = async (size, big) => {
  const name = `${big ? 'big-' : ''}${size}`, { context, page } = await open(browser, size, { ...(big ? { comfort: BIG } : {}), more: { serviceWorkers: 'block' } });
  const faults = []; page.on('pageerror', (err) => faults.push(err.message));
  let fixed = false;
  try {
    await context.route(/\/play\.json/, async (route) => {
      const res = await route.fetch(), play = await res.json().catch(() => null);
      if (!play?.reel || !['ready', 'recording'].includes(play.state) || (play.clips ?? []).length < play.reel.scenes.length) return route.fulfill({ response: res });
      if (!fixed) return route.fulfill({ response: res, json: { ...play, state: 'recording', playable: true, lines: play.reel.scenes.length, recorded: play.clips.length, guesses: [] } });
      const scenes = play.reel.scenes.map((scene, i) => (i === 1 ? { ...scene, say: NEW, caption: 'It is 28 days.' } : scene)), first = play.clips[0];
      return route.fulfill({ response: res, json: { ...play, reel: { ...play.reel, scenes }, clips: [...play.clips, { ...first, text: NEW }, { ...first, text: TOLD }] } });
    });
    await page.goto(`${at}/`, { waitUntil: 'load' }); await wait(1500);
    await page.locator('#make textarea').first().fill('How do I read my gas meter?'); await wait(1500);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await key.click();
    await page.waitForURL(/\/r\//, { timeout: 40000 });
    await page.waitForFunction(() => document.querySelector('#watch .reel')?.pixelreel?.player, null, { timeout: 90000 }); await wait(500);
    const play = page.locator('#watch .reel-play'); await play.scrollIntoViewIfNeeded(); await play.click();
    await page.waitForFunction(() => document.querySelector('#watch .reel').pixelreel.player.index === 2, null, { timeout: 60000 });
    const where = () => page.evaluate(() => { const r = document.querySelector('#watch .reel'), p = r.pixelreel, mark = r.querySelector('.reel-right'), box = (e) => { if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((n) => Math.round(n * 10) / 10); }; return { scene: p.player.index + 1, playing: p.player.playing, ended: p.player.ended, mark: box(mark), screen: box(r.querySelector('.reel-screen')), keys: box(r.querySelector('.reel-keys')), title: r.querySelector('.reel-title').textContent, words: r.querySelector('.reel-words .on')?.textContent, live: r.querySelector('.reel-live').textContent, wide: document.documentElement.scrollWidth - innerWidth }; });
    fixed = true; const before = await where();
    await page.waitForFunction(() => document.querySelector('#watch .reel').pixelreel.player.index === 1, null, { timeout: 60000 }); await wait(1200);
    const now = await where(); await page.screenshot({ path: `${out}/${name}-told.png` });
    await page.waitForFunction(() => document.querySelector('#watch .reel').pixelreel.player.index === 3, null, { timeout: 60000 }); await wait(400);
    const after = await where(); await page.screenshot({ path: `${out}/${name}-on.png` });
    console.log(name, 'TOLD', JSON.stringify(now), 'keys moved', Math.round((now.keys[1] - before.keys[1]) * 10) / 10, Math.round((after.keys[1] - before.keys[1]) * 10) / 10, 'then', after.scene, 'mark', JSON.stringify(after.mark), 'faults', JSON.stringify(faults));
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0], JSON.stringify(faults)); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const jobs = [320, 390, 820, 1280].map((size) => () => see(size, false)).concat([390, 1280].map((size) => () => see(size, true)));
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
