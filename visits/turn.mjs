// The end of a reel somebody was sent, with two questions to tap, as built
import { launch, open, wait } from './lib.mjs'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const FIND = readFileSync(new URL('./find.txt', import.meta.url), 'utf8');
const out = process.argv[2], browser = await launch();
const ready = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8')), REAL = [[0, 'Your phone feels which way gravity pulls.'], [2, 'Tiny germs blow gas bubbles in the cheese.'], [11, 'It is too dry for germs to live in.']];
const real = (page, n) => page.route('**/r/*/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(), [at, taught] = REAL[n], reel = ready[at]; return route.fulfill({ json: play.state === 'ready' ? { ...play, playful: true, title: reel.title, reel, clips: [], taught, from: { what: 'question' }, checked: undefined } : play }); });
const BIG = { font: 'opendyslexic', size: '3', space: '3' }, asks = ['how does my phone know which way is up', 'why does swiss cheese have holes', 'why does honey last so long'], links = [];
for (const [n, ask] of asks.entries()) { const { context, page } = await open(browser, 1280, { more: { serviceWorkers: 'block' } }); await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(400); await page.locator('#make textarea').first().fill(ask); await page.locator('#mynotes-make').click(); await page.waitForURL(/\/r\//, { timeout: 30000 }); links[n] = page.url().split('#')[0]; await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 60000 }); await context.close(); }
const QS = [['Why do traffic jams come from nowhere?', 'Why does popcorn pop?'], ['Why is the sky blue?', 'Why do songs get stuck in your head?'], ["Why can't a country just print more money?", 'Why does toothpaste ruin orange juice?']];
const state = (page) => page.evaluate(() => { const r = document.querySelector('.reel'), box = (e) => { const b = e?.getBoundingClientRect(); return b && b.height ? [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10) / 10).join(',') : '-'; }; return { cls: r.className, reel: box(r), screen: box(r.querySelector('.reel-screen')), seek: box(r.querySelector('.reel-seek')), cap: box(r.querySelector('.reel-cap')), keys: box(r.querySelector('.reel-keys')), turn: box(r.querySelector('.reel-turn')), foot: box(document.querySelector('.watch-foot')), list: [...document.querySelectorAll('#watch-next .btn')].map(box).join(' '), own: box([...document.querySelectorAll('[data-own]')].find((e) => e.getClientRects().length)), wide: document.documentElement.scrollWidth - innerWidth, turnOver: (() => { const t = r.querySelector('.reel-turn'); return t ? t.scrollWidth - t.clientWidth : 0; })() }; });
const seen = async (size, n, how = '') => {
  const name = `${typeof size === 'number' ? size : size.join('x')}-q${n}${how && `-${how}`}`, big = how.includes('big'), full = how.includes('full');
  const { context, page } = await open(browser, typeof size === 'number' ? size : 390, { ...(big ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', ...(typeof size === 'number' ? {} : { viewport: { width: size[0], height: size[1] } }), ...(how.includes('still') ? { reducedMotion: 'reduce' } : {}) } });
  try {
    if (how.includes('quietly')) await context.addInitScript(() => { try { localStorage.setItem('pixelreel-sound', 'off'); } catch { /* none */ } });
    await real(page, n); await page.route('**/next.json', (r) => (how.includes('none') ? r.fulfill({ json: { next: [] } }) : r.fulfill({ json: { next: QS[n].slice(0, how.includes('one') ? 1 : 2).map((q, i) => ({ on: i ? 'other' : 'same', questions: [q] })) } })));
    if (how.includes('refused')) await page.route('**/try', (r) => r.fulfill({ status: 503, json: { error: 'Pixel Reel is busy. Try again in a minute.' } }));
    await page.goto(links[n]);
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 40000 }); await wait(400);
    if (full) { await page.evaluate(() => document.querySelector('.reel-full')?.click()); await wait(500); }
    if (how.includes('keys')) { await page.evaluate(() => document.querySelector('.reel .reel-play').focus()); await page.keyboard.press('Enter'); } else await page.evaluate(() => document.querySelector('.reel').pixelreel.start());
    await wait(2500);
    const before = await state(page), at = () => page.evaluate(() => { const e = document.activeElement; return `${e.tagName.toLowerCase()}${e.className ? `.${String(e.className).split(' ')[0]}` : ''} "${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40)}"`; });
    const from = how.includes('keys') ? await at() : '';
    await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
    await page.waitForFunction(() => document.querySelector('.reel').classList.contains('end-shown'), null, { timeout: 45000 });
    await wait(2600); await page.screenshot({ path: `${out}/${name}.png`, fullPage: big && !full });
    if (how.includes('job')) { mkdirSync(`${out}/${name}`, { recursive: true }); await page.screenshot({ path: `${out}/${name}/page.png` }); writeFileSync(`${out}/${name}/page.json`, JSON.stringify({ ...(await page.evaluate(FIND)), scale: await page.evaluate(() => devicePixelRatio), from: name }, null, 1)); }
    const after = await state(page), moved = ['reel', 'screen', 'seek', 'cap', 'keys', 'foot'].filter((k) => before[k] !== after[k]).map((k) => `${k} ${before[k]} > ${after[k]}`);
    console.log(name, '|', after.cls, '| turn', after.turn, '| list', after.list, '| own', after.own, '| wide', after.wide, after.turnOver, '| moved', moved.join('; ') || 'nothing');
    if (how.includes('keys')) {
      const walk = [from, `at the end: ${await at()}`]; for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); walk.push(await at()); if (i === 0) await page.screenshot({ path: `${out}/${name}-tab.png` }); }
      for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+Tab');
      walk.push(`back: ${await at()}`); await page.keyboard.press('Enter'); await wait(700);
      walk.push(`Again pressed: ${await at()}, ${await page.evaluate(() => document.querySelector('.reel').className)}`); console.log(name, 'WALK', walk.join(' > '));
    }
    if (how.includes('refused')) { const y = (await state(page)).reel; await page.locator('#watch-next .btn').first().click(); await wait(1500); await page.screenshot({ path: `${out}/${name}-said.png` }); console.log(name, 'SAID', await page.locator('#watch-next-says').innerText(), y, (await state(page)).reel); }
    if (how.includes('press')) { await page.locator('#watch-next .btn').first().click(); await page.waitForURL((u) => String(u).split('#')[0] !== links[n], { timeout: 15000 }); await wait(2500); await page.screenshot({ path: `${out}/${name}-next.png` }); console.log(name, 'WENT', await page.locator('h1').first().innerText(), await page.evaluate(() => document.querySelector('.reel').className)); }
    if (how.includes('own')) { await page.locator('.reel-end [data-own], .reel-turn [data-own]').locator('visible=true').first().click(); await wait(900); await page.screenshot({ path: `${out}/${name}-box.png` }); console.log(name, 'OWN', await at()); }
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
};
const jobs = process.env.JOBS ? JSON.parse(process.env.JOBS) : [[390, 0, 'quietly'], [1280, 0, 'quietly'], [320, 1], [320, 2], [390, 0], [390, 2], [820, 0], [1280, 0], [1366, 1], [1920, 2], [320, 0, 'big'], [390, 0, 'big'], [820, 1, 'big'], [1280, 0, 'big'], [1366, 1, 'big'], [390, 1, 'full'], [390, 0, 'full-big'], [1280, 0, 'full'], [[844, 390], 0, 'full'], [[667, 375], 1, 'full'], [[844, 390], 0], [[390, 420], 0, 'full'], [390, 0, 'none'], [390, 0, 'one'], [1280, 1, 'keys'], [390, 0, 'keys'], [390, 0, 'refused'], [390, 0, 'press'], [390, 0, 'own'], [320, 0, 'big-own'], [390, 0, 'still']];
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await seen(...jobs.shift()); }));
await browser.close();
