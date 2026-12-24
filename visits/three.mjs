import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const NAMES = { 8791: 'today', 8792: 'sky', 8793: 'board' };
const asks = (process.env.ASKS ?? 'Why do volcanoes erupt?|why has my gas bill gone up').split('|');
const seen = async (port, size, ask, n) => {
  const { context, page } = await open(browser, size);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await wait(800); await page.locator('#make textarea').first().fill(ask);
  await page.getByRole('button', { name: /^Make it/ }).first().click();
  await page.waitForURL(/\/r\//, { timeout: 30000 });
  const t0 = Date.now();
  for (const at of [500, 3000, 6000, 9000, 13000]) {
    await wait(Math.max(0, at - (Date.now() - t0)));
    await page.screenshot({ path: `${out}/${NAMES[port]}-${size}-q${n}-${String(at / 100).padStart(3, '0')}.png` });
  }
  console.log(NAMES[port], size, n, Date.now() - t0, await page.locator('.reel-title').first().textContent());
  await context.close();
};
for (const size of [390, 1280]) await Promise.all(asks.flatMap((ask, n) => Object.keys(NAMES).map((port) => seen(port, size, ask, n).catch((err) => console.log('FAILED', port, size, n, err.message.split('\n')[0])))));
await browser.close();
