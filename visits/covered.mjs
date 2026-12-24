import { launch, open, wait } from './lib.mjs'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const FIND = readFileSync(new URL('./find.txt', import.meta.url), 'utf8');
const out = process.argv[2], browser = await launch(), at = 'http://localhost:8792';
const BIG = { font: 'opendyslexic', size: '3', space: '3' };
const PLACES = {
  theatre: [`${at}/`, () => { const b = document.createElement('button'); b.dataset.reel = 'dracula-letter'; document.body.append(b); b.click(); b.remove(); }, '.theatre .reel'],
  watch: [`${at}/watch/dracula-letter`, () => document.querySelector('.watch .reel').pixelreel.start(), '.watch .reel'],
  first: [`${at}/`, () => { const r = document.querySelector('.first-reel .reel'); r.scrollIntoView({ block: 'center' }); r.pixelreel.start(); }, '.first-reel .reel'],
};
const state = (page, sel) => page.evaluate((sel) => {
  const r = document.querySelector(sel), box = (e) => { const b = e?.getBoundingClientRect(); return b && b.height && getComputedStyle(e).visibility !== 'hidden' ? [b.left, b.top, b.width, b.height].map(Math.round).join(' ') : '-'; };
  const pic = r.querySelector('canvas').getBoundingClientRect();
  const over = [...r.querySelectorAll('button, a, .reel-end')].filter((e) => { const b = e.getBoundingClientRect(); return b.height && getComputedStyle(e).visibility !== 'hidden' && b.left < pic.right - 2 && b.right > pic.left + 2 && b.top < pic.bottom - 2 && b.bottom > pic.top + 2; }).map((e) => e.className || e.textContent.trim());
  const foot = r.closest('.theatre-in, .watch-in, .wrap')?.querySelector('.theatre-foot, .watch-foot') ?? null;
  return { reel: box(r), screen: box(r.querySelector('.reel-screen')), cap: box(r.querySelector('.reel-cap')), keys: box(r.querySelector('.reel-keys')), turn: box(r.querySelector('.reel-turn')), parts: [...r.querySelectorAll('.reel-turn > *')].map((e) => `${e.textContent.trim()} ${box(e)}`).join(' / '), foot: box(foot),
    words: r.querySelector('.reel-words > .on')?.textContent ?? '', title: r.querySelector('.reel-title').textContent, over: over.join(', ') || 'nothing', wide: document.documentElement.scrollWidth - innerWidth, cut: [...r.querySelectorAll('.reel-turn > *')].filter((e) => e.scrollWidth > e.clientWidth + 1).length, cls: r.className };
}, sel);
const seen = async (size, place, how = '') => {
  const name = `${typeof size === 'number' ? size : size.join('x')}-${place}${how && `-${how}`}`, big = how.includes('big'), [url, begin, sel] = PLACES[place];
  const { context, page } = await open(browser, typeof size === 'number' ? size : 390, { ...(big ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', ...(typeof size === 'number' ? {} : { viewport: { width: size[0], height: size[1] } }) } });
  try {
    await page.goto(url, { waitUntil: 'load' }); await wait(1200);
    if (place === 'theatre') { await page.evaluate(() => { const b = document.createElement('button'); b.dataset.reel = 'dracula-letter'; b.id = 'visit-open'; b.textContent = 'x'; for (const [k, v] of Object.entries({ position: 'fixed', top: '0', left: '0', width: '20px', height: '20px', zIndex: 999 })) b.style[k] = v; document.body.append(b); }); await page.mouse.click(8, 8); await page.evaluate(() => document.getElementById('visit-open').remove()); }
    else await page.evaluate(begin);
    await page.waitForFunction((sel) => document.querySelector(sel).pixelreel.player?.playing, sel, { timeout: 30000 }); await wait(800);
    if (how.includes('full')) { await page.evaluate((sel) => document.querySelector(sel).querySelector('.reel-full')?.click(), sel); await wait(700); }
    if (how.includes('keys')) await page.evaluate((sel) => document.querySelector(sel).querySelector('.reel-play').focus(), sel);
    const before = await state(page, sel);
    await page.evaluate((sel) => document.querySelector(sel).pixelreel.player.seek?.(1e9), sel);
    await page.waitForFunction((sel) => document.querySelector(sel).pixelreel.player.state.ended, sel, { timeout: 60000 }); await wait(1500);
    const focus = () => page.evaluate(() => { const e = document.activeElement; return (e.textContent.trim() || e.className || e.tagName).replace(/\s+/g, ' ').slice(0, 40); });
    const after = await state(page, sel); await page.mouse.move(2, 2); await page.screenshot({ path: `${out}/${name}.png` });
    if (['390-theatre-quiet', '1280-theatre-quiet', '320-theatre', '390-watch'].includes(name)) { mkdirSync(`${out}/job-${name}`, { recursive: true }); await page.screenshot({ path: `${out}/job-${name}/page.png` }); writeFileSync(`${out}/job-${name}/page.json`, JSON.stringify({ ...(await page.evaluate(FIND)), scale: await page.evaluate(() => devicePixelRatio), from: name }, null, 1)); }
    const moved = ['reel', 'screen', 'cap', 'foot'].filter((k) => before[k] !== after[k]).map((k) => `${k} ${before[k]} > ${after[k]}`);
    console.log(name, '| over the picture:', after.over, '| words:', after.words.slice(0, 60), '| row', after.turn, '|', after.parts, '| cut', after.cut, '| wide', after.wide, '| moved', moved.join('; ') || 'nothing');
    if (how.includes('keys')) { const walk = [await focus()]; for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); walk.push(await focus()); } for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab'); walk.push(`back: ${await focus()}`); await page.keyboard.press('Enter'); await wait(800); walk.push(`pressed: ${await focus()}, playing ${await page.evaluate((sel) => document.querySelector(sel).pixelreel.player.playing, sel)}`); console.log(name, 'WALK', walk.join(' > ')); }
    if (how.includes('own')) { await page.locator(`${sel} .reel-turn .btn, ${sel} .reel-then`).locator('visible=true').first().click(); await wait(1500); await page.screenshot({ path: `${out}/${name}-pressed.png` }); console.log(name, 'PRESSED', page.url(), await focus(), await page.evaluate(() => [document.fullscreenElement?.className, document.querySelector('#theatre').open].join(' '))); }
    if (how.includes('quiet')) { await page.evaluate((sel) => { const r = document.querySelector(sel); r.classList.remove('has-turn', 'end-shown'); r.querySelector('.reel-turn')?.remove(); }, sel); await wait(300); await page.screenshot({ path: `${out}/${name}-b.png` }); }
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
};
const jobs = []; for (const size of (process.env.SIZES ?? '320,390,820,1280,1366,1920').split(',').map(Number)) for (const place of ['theatre', 'watch', 'first']) jobs.push([size, place, place === 'theatre' && [390, 1280].includes(size) ? 'quiet' : '']);
for (const size of [320, 390, 1280]) for (const place of ['theatre', 'watch', 'first']) jobs.push([size, place, 'big']);
if (process.env.SHORT) { jobs.length = 0; for (const [size, how] of [[[1280, 720], ''], [[1280, 720], 'big'], [[1280, 800], 'big'], [[1366, 650], 'big'], [[1366, 650], ''], [[1024, 600], 'big'], [[320, 568], '']]) for (const place of ['watch', 'theatre']) jobs.push([size, place, how]); }
else jobs.push([390, 'theatre', 'full'], [390, 'theatre', 'full-big'], [[844, 390], 'theatre', 'full'], [[667, 375], 'watch', 'full'], [[844, 390], 'theatre', 'full-big'], [1280, 'theatre', 'full'], [1280, 'theatre', 'keys'], [390, 'first', 'own'], [390, 'theatre', 'full-own'], [1280, 'theatre', 'own']);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await seen(...jobs.shift()); }));
await browser.close();
