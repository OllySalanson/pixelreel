// A finger that starts on the line under a reel. 8791 and 8792 as it is on main, 8801 and 8802 as it is on this branch: the website, and the player in one page, in a frame as a chat has it
import { chromium } from 'playwright';
const out = process.argv[2], wait = (ms) => new Promise((done) => setTimeout(done, ms));
const drag = async (cdp, from, to, steps = 12) => {
  const at = (k) => ({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let n = 1; n <= steps; n++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(n / steps)] }); await wait(16); }
  await wait(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(500);
};
const browser = await chromium.launch(), said = [];
const story = async (which, name, width, height, big, open) => {
  const id = `${which}-${name}-${width}${big ? '-big' : ''}`, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'en-GB' });
  await context.addInitScript((b) => { try { localStorage.setItem('pixelreel-count', 'off'); if (b) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', font: 'opendyslexic', space: '3' })); } catch { /* a frame */ } }, big);
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(id, 'FAULT', e.message)); const cdp = await context.newCDPSession(page);
  try {
    const { bar, value } = await open(page), y = async () => Math.round((await Promise.all(page.frames().map((f) => f.evaluate(() => scrollY).catch(() => 0)))).reduce((a, b) => a + b, 0)), rect = async () => { const b = await bar.boundingBox(); return { x: b.x + b.width * 0.5, y: b.y + b.height / 2, left: b.x, w: b.width }; };
    await bar.scrollIntoViewIfNeeded(); await wait(700);
    const row = [];
    for (const [what, dx, dy] of [['up', 4, -130], ['down', -4, 130], ['along', 90, 6], ['tap', 1, 1]]) {
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; }); const b = await rect(), was = [await y(), await value()];
      if (b.y < 30 || b.y > height - 20) { await page.evaluate((to) => scrollBy(0, to), b.y - height / 2); await wait(300); Object.assign(b, await rect()); was[0] = await y(); }
      const from = what === 'tap' ? { x: b.left + b.w * 0.8, y: b.y } : { x: b.x, y: b.y };
      await drag(cdp, from, { x: from.x + dx, y: from.y + dy }, what === 'tap' ? 1 : 12);
      row.push(`${what}: page ${(await y()) - was[0]}, reel ${was[1]}s to ${await value()}s`);
    }
    console.log(id, '|', row.join(' | '));
  } catch (err) { console.log(id, 'STOPPED', err.message.split('\n')[0]); }
  await page.screenshot({ path: `${out}/${id}.png` }).catch(() => {}); await context.close();
};
const seconds = (bar) => async () => Number(await bar.getAttribute('aria-valuenow'));
for (const [which, port, plain] of [['before', 8791, 8792], ['now', 8801, 8802]]) for (const [width, height, big] of [[320, 568, false], [360, 640, false], [390, 664, false], [390, 664, true]]) {
  await story(which, 'watch', width, height, big, async (page) => { await page.goto(`http://localhost:${port}/watch/pension-letter`, { waitUntil: 'load' }); await wait(1500); await page.locator('.reel button:visible', { hasText: /^\s*Play/ }).first().tap(); await wait(1500); await page.keyboard.press('k'); await wait(300); const bar = page.locator('.reel-seek').first(); return { bar, value: seconds(bar) }; });
  if (width === 390 && !big) await story(which, 'in-a-chat', width, height, big, async (page) => {
    await page.goto(`http://localhost:${plain}/docs/`, { waitUntil: 'load' }).catch(() => {});
    await page.evaluate((src) => { document.body.innerHTML = `<div style="height:900px">before</div><iframe allow="autoplay" src="${src}" style="width:100%;height:520px;border:0"></iframe><div style="height:1500px">after</div>`; const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1'; document.head.append(m); }, `http://localhost:${plain}/index.html?reel=showreel`); await wait(4000);
    const frame = page.frameLocator('iframe'), bar = frame.locator('#seek'); await frame.locator('#bigplay').tap().catch(() => {}); await wait(1500); await frame.locator('#play').tap(); await wait(300); return { bar, value: seconds(bar) };
  });
}
// a mouse holds it at once, as before
for (const [which, port] of [['before', 8791], ['now', 8801]]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); await page.goto(`http://localhost:${port}/watch/pension-letter`, { waitUntil: 'load' }); await wait(1500); await page.locator('.reel button:visible', { hasText: /^\s*Play/ }).first().click(); await wait(1500);
  const bar = page.locator('.reel-seek').first(), b = await bar.boundingBox(), v = seconds(bar), was = await v();
  await page.mouse.move(b.x + b.width * 0.3, b.y + 8); await page.mouse.down(); const down = await v(); await page.mouse.move(b.x + b.width * 0.7, b.y + 40, { steps: 6 }); const moved = await v(); await page.mouse.up(); await wait(1500);
  console.log(`${which}-mouse | ${was}s, pressed ${down}s, drawn ${moved}s, and plays on: ${await v()}s`); await page.close();
}
await browser.close();
