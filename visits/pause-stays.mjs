import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
for (const type of [chromium, webkit]) for (const [width, height] of [[390, 664], [360, 640], [375, 553], [320, 568], [844, 390], [1280, 640]]) {
  const browser = await type.launch(type === chromium ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}), touch = width < 900;
  const context = await browser.newContext({ viewport: { width, height }, ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), page = await context.newPage();
  try {
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    await page.goto(`${site}/watch/tangled-cables`, { waitUntil: 'load' }).catch(() => {}); if (!(await page.locator('.reel-big').count())) await page.goto(`${site}/watch/offside-rule`, { waitUntil: 'load' });
    await page.waitForTimeout(1500); await page.locator('.reel-big').first().click(); const seen = [];
    for (let i = 0; i < 12; i++) { await page.waitForTimeout(500); seen.push(await page.evaluate(() => { const b = document.querySelector('.reel-play').getBoundingClientRect(), c = document.querySelector('.reel canvas').getBoundingClientRect(); return `${Math.round(b.bottom)}${[...document.querySelectorAll('.reel-words > p.on')].map((p) => p.textContent.length)}${c.top < 0 ? ' PICTURE OFF' : ''}`; })); }
    console.log(type.name(), `${width}x${height}`, 'foot of Pause, letters in the line:', seen.join(' | ')); await page.screenshot({ path: `${out}/${type.name()}-${width}.png` });
  } catch (err) { console.log(type.name(), width, 'BROKE', String(err).slice(0, 200)); }
  await browser.close();
}
