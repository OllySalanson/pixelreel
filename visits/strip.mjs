import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), NAMES = { 8791: 'before', 8792: 'now' };
const asks = ['Why do volcanoes erupt?', 'why has my gas bill gone up', 'how do vaccines work'];
const seen = async (port, size, n) => {
  const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } });
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(700);
    await page.locator('#make textarea').first().fill(asks[n]);
    await page.getByRole('button', { name: /^Make it/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    const t0 = Date.now();
    for (const at of [500, 3000, 6000, 9000, 13000]) { await wait(Math.max(0, at - (Date.now() - t0))); await page.screenshot({ path: `${out}/${NAMES[port]}-${size}-q${n}-${String(at / 100).padStart(3, '0')}.png` }); }
    console.log(NAMES[port], size, n, 'late by', Date.now() - t0 - 13000);
  } catch (err) { console.log('STOPPED', NAMES[port], size, n, err.message.split('\n')[0]); }
  await context.close();
};
for (const n of [0, 1, 2]) await Promise.all([8791, 8792].map((port) => seen(port, 390, n)));
await browser.close();
