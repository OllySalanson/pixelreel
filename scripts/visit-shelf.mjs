import { chromium, devices } from 'playwright';
const [site, out] = process.argv.slice(2);
const browser = await chromium.launch();
const kinds = { phone: { ...devices['Pixel 7'] }, desk: { viewport: { width: 1280, height: 900 } } };
await Promise.all(Object.entries(kinds).map(async ([kind, how]) => {
  const ctx = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London' });
  await ctx.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  for (const name of ['electric-wire', 'time-slows-down']) {
    const page = await ctx.newPage(), faults = [];
    page.on('pageerror', (e) => faults.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') faults.push(m.text()); });
    await page.goto(new URL(`/watch/${name}`, site).href, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${name}-${kind}-first.png` });
    const play = page.getByRole('button', { name: /play/i }).first();
    await play.click(); await page.waitForTimeout(kind === 'phone' ? 26000 : 30000);
    await page.screenshot({ path: `${out}/${name}-${kind}-playing.png` });
    const time = await page.evaluate(() => document.querySelector('.reel-time, [class*="time"]')?.textContent);
    if (name === 'electric-wire') {
      const posters = page.locator('ul.posters'); await posters.scrollIntoViewIfNeeded(); await page.waitForTimeout(2500);
      await posters.screenshot({ path: `${out}/posters-${kind}.png` });
      console.log(`${kind}: ${await page.locator('ul.posters a.poster').count()} posters; ${await page.locator('ul.posters a.poster[href="/watch/time-slows-down"]').getAttribute('aria-label')}`);
    }
    console.log(`${kind} ${name}: "${await page.title()}" at ${time} | over the side by ${await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)} | faults ${faults.length ? faults.join('; ').slice(0, 300) : 'none'}`);
    await page.close();
  }
  const home = await ctx.newPage(); await home.goto(site, { waitUntil: 'load' }); await home.waitForTimeout(1500);
  console.log(`${kind} front page: ${await home.locator('[data-reel="electric-wire"], [data-reel="time-slows-down"]').count()} of the two on it`);
}));
await browser.close();
