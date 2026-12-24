// A visit (scripts/visit.mjs): a page whose scripts or styles were lost for a second as it opened. Does it put itself right, and does it ever
// say Paid, or signed in, to somebody it is not so of?
/* global document, getComputedStyle */
import { chromium } from 'playwright';

const [address, out] = process.argv.slice(2), base = new URL(address).origin, browser = await chromium.launch();
for (const what of ['main.js', 'site.css']) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  let since = 0;
  // from the moment the page asks for it, everything is refused for one second
  await page.route('**/*', (route) => {
    if (!since && route.request().url().includes(what)) since = Date.now();
    return since && Date.now() - since < 1000 ? route.abort() : route.continue();
  });
  await page.goto(`${base}/`, { waitUntil: 'commit', timeout: 45_000 });
  await page.waitForTimeout(600);
  const said = () => page.evaluate(() => (document.body?.innerText.match(/Paid\. Thank you|signed in|Page not working\? Load it again/gi) ?? []).join(', ') || 'nothing').catch(() => 'the page was going');
  const early = await said();
  await page.screenshot({ path: `${out}/${what}-early.png` }).catch(() => {});
  await page.waitForTimeout(9000);
  const late = await said(), styled = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.screenshot({ path: `${out}/${what}-later.png` });
  console.log(`LOST ${what}: refused ${since ? 'yes' : 'NO'} | at 0.6 s it says: ${early} | at 9.6 s: ${late} | page colour ${styled}`);
  await context.close();
}
await browser.close();
