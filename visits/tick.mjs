import { launch, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), NAMES = { 8793: 'before', 8803: 'now' };
const SIZES = [[320, 568], [375, 553], [360, 640], [390, 664], [412, 732], [820, 1180], [1280, 580], [1366, 650], [1920, 1080], [390, 664, 'big'], [1280, 800, 'big'], [844, 390]];
const BIG = '3';
const look = (page) => page.evaluate(() => {
  const part = (el) => { if (!el || el.hidden) return 'none'; const b = el.getBoundingClientRect(); if (!b.height) return 'none'; return Math.round(100 * Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0)) / b.height); };
  const says = document.getElementById('mynotes-says'), check = document.getElementById('mynotes-check'), b = check.getBoundingClientRect();
  return { tick: part(check), words: part(says), said: says.textContent.trim(), at: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], over: document.documentElement.scrollWidth - innerWidth };
});
let n = 10;
const jobs = [];
for (const port of [8793, 8803]) for (const [w, h, big] of SIZES) jobs.push(async () => {
  const name = `${NAMES[port]}-${w}x${h}${big ? '-big' : ''}`, phone = w < 900 && h < 800;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, extraHTTPHeaders: { 'x-forwarded-for': `203.0.113.${n++}` } });
  await context.addInitScript((size) => { localStorage.setItem('pixelreel-count', 'off'); if (size) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size, space: size, font: 'opendyslexic' })); }, big ? BIG : null);
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(1500);
    const box = page.locator('#make textarea').first();
    await (phone ? box.tap() : box.click()); await page.keyboard.type('why do boats float', { delay: 40 });
    await wait(200); const typed = await page.evaluate(() => scrollY);
    await wait(5000); const waited = await page.evaluate(() => scrollY);
    const make = page.locator('#mynotes-make'); await (phone ? make.tap() : make.click());
    await wait(1500); const seen = await look(page); await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name, `the tick box ${seen.tick}% on the screen, the words ${seen.words}%: "${seen.said}"`, `moved while typing: ${waited - typed}`, `past the edge: ${seen.over}`);
    // ticked, as a person would: a press on its square
    if (seen.tick !== 'none' && seen.tick > 50) {
      await page.mouse.click(seen.at[0] + 30, seen.at[1] + Math.min(33, seen.at[3] / 2));
      await page.waitForURL(/\/r\//, { timeout: 25000 }).catch(() => {});
      console.log(name, 'ticked:', page.url().includes('/r/') ? 'its reel is being made' : `still there: "${(await look(page)).said}"`);
    }
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
});
const line = [...jobs]; await Promise.all(Array.from({ length: 4 }, async () => { while (line.length) await line.shift()(); }));
await browser.close();
