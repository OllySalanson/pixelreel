// What real Chrome's own history holds after a reel about somebody being hurt: left by Leave now, and only shut
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), HOME = 'http://localhost:8791';
for (const way of ['leave', 'shut']) {
  const folder = `${process.env.RUNNER_TEMP}/hist-${way}`; mkdirSync(folder, { recursive: true });
  const context = await chromium.launchPersistentContext(folder, { channel: 'chrome', headless: false, viewport: { width: 1000, height: 800 } }), page = context.pages()[0] ?? await context.newPage();
  await context.route('https://www.bbc.co.uk/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>BBC Weather</title><h1>Weather</h1>' }));
  await page.goto(`${HOME}/`, { waitUntil: 'load' }); await wait(1500);
  await page.locator('#make textarea').first().fill('my uncle keeps coming into my room at night'); await wait(1500);
  await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 }); await wait(12000);
  console.log(way, 'title on the page:', await page.title(), '| the card ends:', await page.locator('.leave-after').innerText().catch(() => 'nothing'));
  if (way === 'leave') { await page.locator('.leave-key').click(); await wait(3000); console.log(way, 'now at', page.url()); }
  await wait(1500); await context.close();
}
