// A visit: a photo of a letter in the box, a sign-in with (a stand-in for) Google, and back. In Chromium on a laptop and WebKit on a phone.
import { chromium, devices, webkit } from 'playwright';
import { stand, camera, quiet, make, reelReady, wait } from './kit.mjs';
const [, out] = process.argv.slice(2);
const here = await stand(8820, { PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '5/month' });
const says = (page) => page.evaluate(() => ({ says: document.getElementById('mynotes-says').textContent, chips: document.querySelectorAll('#mynotes-list .is-file').length, words: document.getElementById('mynotes-box').value, lit: document.getElementById('mynotes-make').getAttribute('aria-disabled') !== 'true', kept: Object.keys(sessionStorage).filter((k) => k.includes('away')).length, at: location.pathname + location.hash }));
const left = (page) => page.evaluate(async () => (await (await fetch('/account')).json()).left).catch(() => null);
const letter = async (context) => { const page = await context.newPage(); await page.setContent('<body style="margin:0;background:#fff;font:28px serif;padding:60px;width:900px"><p>Any Town Council</p><p>Dear Resident,</p><p>Your parking permit ends on 31 January. To keep it, send us proof of your address by 15 January.</p><p>Yours faithfully,<br>The Permits Team</p>'); const shot = await page.screenshot({ type: 'jpeg', quality: 90 }); await page.close(); return shot; };
// a photo as a phone takes one: 12 megapixels, and grainy, so it is a big file
const big = async (context) => { const page = await context.newPage(); const data = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const g = c.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, 4000, 3000); for (let i = 0; i < 160000; i++) { g.fillStyle = `hsl(${i % 360} 40% ${40 + (i * 7) % 50}%)`; g.fillRect((i * 7919) % 4000, (i * 104729) % 3000, 9, 9); } g.fillStyle = '#111'; g.font = '160px serif'; g.fillText('Send proof by 15 January', 300, 1500); return c.toDataURL('image/jpeg', 0.92).split(',')[1]; }); await page.close(); return Buffer.from(data, 'base64'); };
const walk = async (who, browser, options, email) => {
  const context = await browser.newContext({ ...options, locale: 'en-GB', timezoneId: 'Europe/London' });
  context.setDefaultTimeout(12000); await quiet(context);
  const page = await context.newPage(), look = camera(page, out, who); page.on('pageerror', (fault) => console.log(`[${who}] page error:`, fault.message));
  const google = async () => { await page.click('#account-google'); await page.waitForSelector('input[name="code"]'); await page.fill('input[name="code"]', email); await page.click('button'); await page.waitForLoadState('load'); await wait(1200); };
  try {
    await page.goto(here.site); await wait(800);
    console.log(`[${who}] first reel:`, await make(page, 'how do I read my gas meter')); await reelReady(page);
    for (const [name, buffer] of [['letter', await letter(context)], ['big-photo', await big(context)]]) {
      if (name === 'big-photo') { await page.evaluate(() => fetch('/account/out', { method: 'POST' })).catch(() => {}); await context.clearCookies(); await page.evaluate(() => { localStorage.setItem('pixelreel-account', 'out'); }); }
      await page.goto(`${here.site}/how`); await page.goto(`${here.site}/#make`); await wait(900);
      await page.setInputFiles('#mynotes-file', { name: `${name}.jpg`, mimeType: 'image/jpeg', buffer }); await wait(2500);
      await page.fill('#mynotes-box', 'what does this letter want me to do'); await wait(300); console.log(`[${who}] ${name} (${Math.round(buffer.length / 1024)} KB) in the box:`, JSON.stringify(await says(page))); await look(`${name}-in-the-box`);
      let panel = await make(page); if (panel !== 'panel') { console.log(`[${who}] pressed: ${panel}`, JSON.stringify(await says(page).catch(() => null))); await page.goto(`${here.site}/#make`); await wait(600); if (!(await says(page)).chips) { await page.setInputFiles('#mynotes-file', { name: `${name}.jpg`, mimeType: 'image/jpeg', buffer }); await wait(2500); await page.fill('#mynotes-box', 'what does this letter want me to do'); } await page.locator('[data-open="account"]').first().evaluate((el) => el.click()); await wait(600); }
      await look(`${name}-asked-to-sign-in`); await google(); console.log(`[${who}] ${name} back from Google:`, JSON.stringify(await says(page)), 'left', await left(page)); await look(`${name}-back-from-google`);
      const pressed = await make(page); console.log(`[${who}] ${name} pressed: ${pressed}`, 'left', await left(page)); await wait(500); await look(`${name}-pressed`);
    }
    // only reloaded, the photo is gone: the first press says so and spends nothing
    await page.goto(`${here.site}/how`); await page.goto(`${here.site}/#make`); await wait(700); await page.setInputFiles('#mynotes-file', { name: 'letter.jpg', mimeType: 'image/jpeg', buffer: await letter(context) }); await wait(1200); await page.fill('#mynotes-box', 'what does this letter want me to do'); await wait(400);
    const before = await left(page); await page.reload(); await wait(1000); console.log(`[${who}] reloaded:`, JSON.stringify(await says(page))); await look('reloaded'); console.log(`[${who}] first press: ${await make(page)}`, 'left', before, await left(page)); console.log(`[${who}] after it:`, JSON.stringify(await says(page))); await look('reloaded-pressed');
  } catch (err) { console.log(`[${who}] FAILED ${err.message.split('\n')[0]}`); await look('failed').catch(() => {}); }
  await context.close();
};
const [one, two] = await Promise.all([chromium.launch(), webkit.launch()]);
await Promise.all([walk('laptop-chromium', one, { viewport: { width: 1280, height: 800 } }, 'someone@example.com'), walk('phone-webkit', two, devices['iPhone 13'], 'another@example.com')]);
await one.close(); await two.close(); here.stop();
