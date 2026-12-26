// The keys under a cartoon, pressed as somebody would. Works in any Playwright: node keys.mjs <site> <out> <engine> <looks,...>
import { createRequire } from 'node:module';
const [site, out, engine = 'chromium', which] = process.argv.slice(2);
let play; try { play = await import('playwright'); } catch { play = createRequire('/work/visit.mjs')('playwright'); }
const browser = await (play[engine] ?? play.default[engine]).launch(), tag = process.env.TAG ?? engine, rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
const t = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const LOOKS = { p390: { viewport: { width: 390, height: 664 }, ...t }, p360: { viewport: { width: 360, height: 640 }, ...t }, p375: { viewport: { width: 375, height: 553 }, ...t }, big320: { viewport: { width: 320, height: 568 }, ...t, set: { size: '3', font: 'opendyslexic', space: '3' } }, side: { viewport: { width: 844, height: 390 }, ...t }, laptop: { viewport: { width: 1280, height: 720 } }, window: { viewport: { width: 1366, height: 600 } }, still: { viewport: { width: 390, height: 844 }, ...t, reducedMotion: 'reduce' } };
const one = async (name) => {
  const { set, ...look } = LOOKS[name], context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), faults = [], say = (...a) => console.log(tag, name, ...a);
  try {
    await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } }); page.on('pageerror', (e) => faults.push(e.message.slice(0, 160)));
    await page.goto(`${site}/watch/why-do-cables-tangle-themselves`); if (set) await page.evaluate((set) => Object.assign(document.documentElement.dataset, set), set); await rest(2500);
    const shot = (n) => page.screenshot({ path: `${out}/${tag}-${name}-${n}.png` });
    const see = () => page.evaluate(() => { const r = (q) => { const el = document.querySelector(q); if (!el) return 'none'; const b = el.getBoundingClientRect(), s = getComputedStyle(el), mid = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return [Math.round(b.left), Math.round(b.top + scrollY), Math.round(b.width), Math.round(b.height)].join(',') + (s.visibility === 'hidden' || !b.width ? ' hidden' : b.bottom > innerHeight ? ' BELOW' : mid && el.contains(mid) ? '' : ' COVERED'); }; const p = document.querySelector('.reel-play'); return { play: r('.reel-play'), says: p.innerText.replace(/\s+/g, ' ').trim(), back: r('.reel-back'), next: r('.reel-next'), big: r('.reel-big'), sound: r('.reel-sound'), full: r('.reel-full'), at: document.querySelector('.reel')?.innerText.match(/\d:\d\d \/ \d:\d\d/)?.[0], scene: document.querySelector('.reel')?.innerText.match(/\n(\d+)\. /)?.[1], side: document.documentElement.scrollWidth - innerWidth }; });
    const press = (q) => look.hasTouch ? page.locator(q).first().tap({ timeout: 4000 }) : page.locator(q).first().click({ timeout: 4000 });
    say('before', JSON.stringify(await see())); await shot('1-before');
    await press(await page.evaluate(() => document.querySelector('.reel-big')?.offsetWidth ? '.reel-big' : '.reel-play')); await rest(2600); const a = await see(); say('playing', JSON.stringify(a)); await shot('2-playing');
    await press('.reel-play'); await rest(700); const b = await see(); say('paused', b.says, b.play === a.play ? 'Play did not move' : `PLAY MOVED ${a.play} to ${b.play}`); await shot('3-paused');
    await press('.reel-play'); await rest(400); await press('.reel-next'); await rest(700); const c = await see(); await press('.reel-next'); await rest(700); const d = await see(); await press('.reel-back'); await rest(700); const e = await see(); say('next, next, back: scenes', b.scene, c.scene, d.scene, e.scene, d.play === a.play ? 'Play did not move' : `PLAY MOVED to ${d.play}`);
    const names = () => page.evaluate(() => ['.reel-back', '.reel-play', '.reel-next', '.reel-sound', '.reel-full'].map((q) => { const el = document.querySelector(q); return el.getAttribute('aria-label') || [...el.querySelectorAll('span')].filter((s) => getComputedStyle(s).visibility !== 'hidden').map((s) => s.textContent.trim()).join(' ') || el.title; }).join(' | '));
    const n1 = await names(); await press('.reel-sound'); await rest(400); say('names:', n1, '|| after the sound key:', await names());
    if (!look.hasTouch) { const now = () => page.evaluate(() => [...document.querySelectorAll('.reel-play > span')].findIndex((s) => getComputedStyle(s).visibility !== 'hidden')); await page.mouse.click(5, 300); const k = [await now()]; for (const key of [' ', ' ']) { await page.keyboard.press(key === ' ' ? 'Space' : key); await rest(500); k.push(await now()); } const s1 = (await see()).scene; await page.keyboard.press('ArrowRight'); await rest(600); const s2 = (await see()).scene; await page.keyboard.press('ArrowLeft'); await rest(600); say('Space, Space gives', k.join(' '), '(0 Play, 1 Pause) arrows: scenes', s1, s2, (await see()).scene); }
    await press('.reel-full'); await rest(1400); say('full screen', JSON.stringify(await see())); await shot('4-full'); await rest(3500); await shot('5-full-rested');
    if (look.hasTouch) await page.touchscreen.tap(look.viewport.width / 2, look.viewport.height / 3); else await page.mouse.move(400, 200, { steps: 4 }); await rest(700); await press('.reel-full').catch((x) => say('CANNOT LEAVE full screen by its key', x.message.split('\n')[0])); await rest(900); say('left it', await page.evaluate(() => !document.querySelector('.reel.is-full'))); 
    for (let i = 0; i < 12; i++) { const off = await page.evaluate(() => { const n = document.querySelector('.reel-next'); return n.disabled || n.getAttribute('aria-disabled') === 'true'; }); if (off) break; await press('.reel-next').catch(() => {}); await rest(250); }
    if ((await page.evaluate(() => [...document.querySelectorAll('.reel-play > span')].findIndex((s) => getComputedStyle(s).visibility !== 'hidden'))) === 0) await press('.reel-play').catch(() => {});
    for (let i = 0; i < 25 && !(await page.evaluate(() => document.querySelector('.reel.is-over, .reel.end-shown'))); i++) await rest(1000);
    await rest(900); say('at the end', JSON.stringify(await see())); await shot('6-end');
  } catch (e) { say('STOPPED:', e.message.split('\n')[0]); await page.screenshot({ path: `${out}/${tag}-${name}-9-stopped.png` }).catch(() => {}); }
  say('faults:', faults.join(' | ') || 'none'); await context.close();
};
for (const name of which.split(',')) await one(name);
await browser.close();
