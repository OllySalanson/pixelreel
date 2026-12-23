// A visit: a shop asks for its logo in the reel. What its page says, to whoever made it and to whoever is sent it, on a laptop and a phone.
import { chromium, devices, webkit } from 'playwright';
import { stand, camera, quiet, wait } from './kit.mjs';
const [, out] = process.argv.slice(2), here = await stand(8822, {});
const said = (page) => page.evaluate(() => { const p = document.getElementById('watch-logo'), r = p.getBoundingClientRect(); return { shown: !p.hidden && r.height > 0, words: p.innerText, top: Math.round(r.top + scrollY), state: document.getElementById('watch')?.dataset.state }; });
const walk = async (who, browser, options, note) => {
  const context = await browser.newContext({ ...options, locale: 'en-GB', timezoneId: 'Europe/London' }); context.setDefaultTimeout(15000); await quiet(context);
  const page = await context.newPage(), look = camera(page, out, who);
  try {
    await page.goto(here.site); await wait(900); await page.fill('#mynotes-box', note); await page.click('#mynotes-make'); await page.waitForURL('**/r/**'); await wait(3500); await look('waiting'); console.log(who, 'waiting', JSON.stringify(await said(page)));
    await page.waitForFunction(() => document.getElementById('watch')?.dataset.state === 'ready', null, { timeout: 90000 }); await wait(1500); await page.locator('.watch-foot').scrollIntoViewIfNeeded(); await wait(600); await look('ready'); console.log(who, 'ready', JSON.stringify(await said(page)));
    const friend = await browser.newContext(options); await quiet(friend); const theirs = await friend.newPage(); await theirs.goto(page.url()); await wait(2500); console.log(who, 'sent it', JSON.stringify(await said(theirs))); await friend.close();
  } catch (err) { console.log(who, 'FAILED', err.message.split('\n')[0]); await look('failed').catch(() => {}); }
  await context.close();
};
const [one, two] = await Promise.all([chromium.launch(), webkit.launch()]);
await walk('laptop', one, { viewport: { width: 1280, height: 800 } }, 'How to oil a bike chain. Use my logo and put our name at the end');
await walk('iphone', two, devices['iPhone 13'], 'How to oil a bike chain. Use my logo');
await walk('none', one, { viewport: { width: 1280, height: 800 } }, 'How to oil a bike chain');
await one.close(); await two.close(); here.stop();
