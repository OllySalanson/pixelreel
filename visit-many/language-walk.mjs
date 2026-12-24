// a reel whose writer names the language it was asked for in: what its real page says, to whoever asked and to somebody sent it. language-walk.mjs <site> <out>
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ASKED = { none: 'why does a kettle go furry inside? she only reads Polish', ours: 'why does a kettle go furry inside? my delivery driver only speaks French', plain: 'why does a kettle go furry inside', about: 'why do people in Poland drink tea with lemon' };
const seen = (page) => page.evaluate(() => { const line = document.getElementById('watch-logo'), r = line?.getBoundingClientRect(); return { line: line && !line.hidden && r.height > 0 ? line.innerText.replace(/\s+/g, ' ') : null, inWidth: r ? r.left >= 0 && r.right <= innerWidth : null, sideways: document.documentElement.scrollWidth - innerWidth }; });
for (const [width, height] of [[360, 640], [1366, 768]]) for (const [name, words] of Object.entries(ASKED)) {
  const mobile = width < 600, how = { viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', serviceWorkers: 'block' };
  try {
    const context = await browser.newContext(how); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
    const page = await context.newPage(); page.setDefaultTimeout(25000); await page.goto(`${site}/`); await page.fill('#mynotes-box', words); await wait(400); await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//); let cannot = null; page.on('response', async (res) => { if (/play\.json/.test(res.url())) try { cannot = (await res.json()).cannot ?? cannot; } catch { /* gone */ } });
    await page.waitForFunction(() => document.getElementById('watch-kept')?.hidden === false, null, { timeout: 60000 }); await wait(800);
    const own = await seen(page); await page.locator('#watch-logo').scrollIntoViewIfNeeded().catch(() => {}); await page.screenshot({ path: `${out}/language-${name}-${width}.png` });
    const other = await (await browser.newContext(how)).newPage(); await other.goto(page.url().split(/[?#]/)[0]); await wait(2500); const theirs = await seen(other); await other.context().close();
    console.log(`${name} ${width}: ${JSON.stringify({ words, cannot, own, sentToSomebody: theirs.line })}`); await context.close();
  } catch (err) { console.log(`${name} ${width} did not get there: ${err.message.split('\n')[0]}`); }
}
await browser.close();
