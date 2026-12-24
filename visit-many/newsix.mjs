import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const SIX = ['how-do-you-spot-a-fake-email', 'what-actually-is-inflation', 'why-do-you-jolt-awake-as-you-fall-asleep', 'why-do-you-walk-in-and-forget-why', 'why-does-time-speed-up-as-you-get-older', 'why-is-space-dark-if-the-sun-is-so-bright'];
for (const [shape, width, height, mobile, comfort] of [['phone', 390, 844, true, null], ['laptop', 1366, 768, false, null], ['big', 390, 844, true, { font: 'opendyslexic', size: '3', space: '3' }]]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  if (comfort) await context.addInitScript((kept) => localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)), comfort);
  const page = await context.newPage(), errors = []; page.setDefaultTimeout(15000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 140)));
  for (const [i, name] of SIX.entries()) try {
    await page.goto(`${site}/watch/${name}`); await wait(900); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: `${out}/${shape}-${i}-page.jpg`, type: 'jpeg', quality: 45 });
    const t = Date.now(); await page.locator('.reel').getByRole('button', { name: /^Play/ }).filter({ visible: true }).first().click(); let clock = null, spoke = null;
    for (let k = 0; k < 100 && spoke === null; k++) { await wait(100); const now = await page.evaluate(() => { const p = document.querySelector('.reel')?.pixelreel ?? document.querySelector('.reel')?.parentElement?.pixelreel; return p ? { playing: Boolean(p.player?.playing), scene: p.player?.index ?? p.index ?? null, words: document.querySelector('.reel')?.innerText.replace(/\s+/g, ' ').slice(0, 90) } : { words: document.querySelector('.reel')?.innerText.replace(/\s+/g, ' ').slice(0, 90) ?? null }; }); if (clock === null) clock = now; if (now.playing) spoke = Date.now() - t; }
    await wait(7000); const at = await page.evaluate(() => ({ at: location.pathname + location.hash, reel: document.querySelector('.reel')?.className, words: document.querySelector('.reel')?.innerText.replace(/\s+/g, ' ').slice(0, 120) }));
    console.log(shape, name, 'wide', wide, 'plays after', spoke, 'ms', JSON.stringify(at), JSON.stringify(errors.splice(0))); await page.screenshot({ path: `${out}/${shape}-${i}-play.jpg`, type: 'jpeg', quality: 45 });
  } catch (err) { console.log(shape, name, 'FELL', err.message.split('\n')[0], JSON.stringify(errors.splice(0))); }
  await page.goto(`${site}/examples`); await wait(1200); console.log(shape, 'wall', await page.evaluate(() => document.querySelectorAll('a.asked-one').length), 'pictures broken', await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } await new Promise((ok) => setTimeout(ok, 800)); return [...document.images].filter((i) => i.complete && !i.naturalWidth).length; }), 'wide', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await context.close(); }
await browser.close();
