// A visit: the account panel's email button and the screen after it, on a small phone, a phone and a laptop.
import { chromium, devices, webkit } from 'playwright';
import { stand, camera, quiet, wait } from './kit.mjs';
const [, out] = process.argv.slice(2);
const here = await stand(8820, { PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '5/month' });
const walk = async (who, browser, options, email) => {
  const context = await browser.newContext({ ...options, locale: 'en-GB', timezoneId: 'Europe/London' }); context.setDefaultTimeout(12000); await quiet(context);
  const page = await context.newPage(), look = camera(page, out, who);
  try {
    await page.goto(here.site); await wait(900); await page.locator('[data-open="account"]').first().evaluate((el) => el.click()); await wait(700); await look('panel');
    console.log(who, JSON.stringify(await page.evaluate(() => { const b = document.querySelector('#account-email button'), r = b.getBoundingClientRect(), d = document.getElementById('account').getBoundingClientRect(); return { words: b.textContent, wide: Math.round(r.width), high: Math.round(r.height), inside: r.left >= d.left && r.right <= d.right, lines: getComputedStyle(b).whiteSpace, over: b.scrollWidth > b.clientWidth }; })));
    await page.fill('#account-address', email); await page.click('#account-email button'); await wait(2500); await look('next');
  } catch (err) { console.log(who, 'FAILED', err.message.split('\n')[0]); await look('failed').catch(() => {}); }
  await context.close();
};
const [one, two] = await Promise.all([chromium.launch(), webkit.launch()]);
await walk('laptop', one, { viewport: { width: 1280, height: 800 } }, 'someone@example.com'); await walk('iphone', two, devices['iPhone 13'], 'another@example.com'); await walk('small', one, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 }, 'third@example.com');
await one.close(); await two.close(); here.stop();
