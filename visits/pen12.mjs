// A letter with somebody's numbers on it, in the pen as it opens: as it was (8791) and now (8792), on a phone and a laptop; and Undo, which takes the numbers back first
import { SIZES, launch, open, wait } from './lib8.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch();
for (const [port, name] of [[8791, 'before'], [8792, 'now']]) for (const size of ['phone', 'laptop']) for (const letter of ['hospital', 'table', 'bank']) {
  const { context, page } = await open(browser, size);
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(1500);
    const chooses = page.waitForEvent('filechooser', { timeout: 15000 }); await page.locator('#mynotes-file').click(); await (await chooses).setFiles(`visits/pen-${letter}.jpg`);
    await page.locator('.pen-says').waitFor({ timeout: 20000 }); await wait(5000);
    await page.screenshot({ path: `${out}/${size}-${letter}-${name}.png` });
    if (name === 'now' && size === 'phone') { await page.getByRole('button', { name: /undo/i }).click(); await wait(500); await page.screenshot({ path: `${out}/${size}-${letter}-undone.png` }); }
    console.log(name, size, letter, await page.locator('.pen-says').textContent());
  } catch (e) { console.log('STOPPED', name, size, letter, e.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
