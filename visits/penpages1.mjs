// A letter of three photos, the first held sideways: no name can be read on it, so the pen opens over the second. Every press of its gold key, until it closes; and by a phone's Back
import { SIZES, launch, open, wait } from './lib8.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch();
for (const [port, name] of [[8791, 'before'], [8792, 'now']]) for (const size of ['phone', '320', 'laptop']) for (const way of ['key', 'back']) {
  if (way === 'back' && size !== 'phone') continue;
  const { context, page } = await open(browser, /^\d+$/.test(size) ? Number(size) : size);
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(1500);
    const chooses = page.waitForEvent('filechooser', { timeout: 15000 }); await page.locator('#mynotes-file').click(); await (await chooses).setFiles(['sideways', 'bank', 'back'].map((one) => `visits/pen-${one}.jpg`));
    await page.locator('.pen-says').waitFor({ timeout: 40000 }); await wait(4000);
    const at = () => page.evaluate(() => { const pen = document.querySelector('dialog.pen'); if (!pen) return null; const gold = [...pen.querySelectorAll('button')].find((b) => /^(Done|Next page)$/.test(b.textContent)); return { at: [...pen.querySelectorAll('span')].map((s) => s.textContent).find((t) => /^\d of \d$/.test(t)), key: gold.textContent, waits: gold.disabled, says: pen.querySelector('.pen-says').textContent }; });
    const seen = [];
    for (let i = 0; i < 12; i++) {
      const now = await at();
      if (!now) break;
      if (now.waits) { await wait(1000); continue; }
      seen.push(`${now.at} ${now.key}`);
      await page.screenshot({ path: `${out}/${name}-${size}-${way}-${seen.length}.png` });
      if (way === 'back') await page.keyboard.press('Escape'); else await page.locator('dialog.pen button', { hasText: /^(Done|Next page)$/ }).click();
      await wait(1200);
    }
    console.log(name, size, way, seen.join(' > '), '> closed;', JSON.stringify(await page.locator('#mynotes-says').textContent()));
    await page.screenshot({ path: `${out}/${name}-${size}-${way}-after.png` });
  } catch (e) { console.log('STOPPED', name, size, way, e.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-${size}-${way}-stopped.png` }).catch(() => {}); }
  await context.close();
}
await browser.close();
