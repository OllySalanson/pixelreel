// A visit (scripts/visit.mjs): the site's other names, in each kind of browser that opens them. Where does somebody land, and does the
// site then take what they ask? Asked with nothing in it, so no reel is made.
import { chromium, firefox } from 'playwright';

for (const [name, kind] of Object.entries({ chromium, firefox })) {
  for (const from of ['https://pixelreel.pro./plans?from=paper', 'https://pixelreel.pro./', 'https://www.pixelreel.pro/', 'http://www.pixelreel.pro/']) {
    const browser = await kind.launch(), context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    await page.goto(from, { waitUntil: 'load', timeout: 45_000 }).catch((err) => console.log('NAME', name, from, 'NOTE', err.message.slice(0, 100)));
    await page.waitForURL(/^https:\/\/pixelreel\.pro\//, { timeout: 8000 }).catch(() => {});
    const said = await page.evaluate(async () => { const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); return `${res.status} ${await res.text()}`; }).catch((err) => err.message.slice(0, 100));
    console.log('NAME', name, from, '->', page.url(), '| Make it with nothing in the box says', said);
    await browser.close();
  }
}
