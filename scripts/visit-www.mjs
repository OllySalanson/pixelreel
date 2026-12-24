// A visit (scripts/visit.mjs): somebody types www. before the address, in each kind of browser. Where do they land, and does the site then take what they ask?
// Asks with nothing in them, so no reel is made and no email sent.
import { chromium, firefox, webkit } from 'playwright';

const out = process.argv[3];
for (const [name, kind] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await kind.launch(), context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  for (const from of ['https://www.pixelreel.pro/', 'https://www.pixelreel.pro/plans?from=paper', 'http://www.pixelreel.pro/', 'https://pixelreel.pro./']) {
    await page.goto(from, { waitUntil: 'load', timeout: 45_000 }).catch((err) => console.log(name, from, 'FAULT', err.message.slice(0, 120)));
    console.log(name, from, '->', page.url());
  }
  await page.goto('https://www.pixelreel.pro/', { waitUntil: 'load', timeout: 45_000 });
  const said = await page.evaluate(async () => { const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); return `${res.status} ${await res.text()}`; });
  console.log(name, 'Make it with nothing in the box says', said);
  await page.screenshot({ path: `${out}/${name}.png` });
  await browser.close();
}
