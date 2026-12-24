// A visit (scripts/visit.mjs): somebody types http://www. in a Firefox that has been nowhere yet, five times over. Where do they land?
import { firefox } from 'playwright';

for (let i = 1; i <= 5; i++) {
  const browser = await firefox.launch(), context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto('http://www.pixelreel.pro/', { waitUntil: 'load', timeout: 45_000 }).catch((err) => console.log('firefox', i, 'FAULT', err.message.slice(0, 120)));
  console.log('firefox', i, '->', page.url(), '|', await page.title());
  await browser.close();
}
