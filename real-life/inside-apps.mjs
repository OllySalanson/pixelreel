// Somebody taps a friend's post, and the site opens inside Facebook's, Instagram's or TikTok's own browser, not Safari or Chrome. They press Sign in, then each company.
// Goes only as far as the company's first page: nobody signs in, nothing is typed, nothing is made.
import { chromium, webkit, devices } from 'playwright';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [site, out] = process.argv.slice(2), sleep = (ms) => new Promise((done) => setTimeout(done, ms)), rows = [];
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', android = 'Mozilla/5.0 (Linux; Android 16; Pixel 9 Build/BP4A.251205.006; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.34 Mobile Safari/537.36';
const apps = {
  'safari, to compare': [webkit, `${iphone} Version/26.2 Mobile/15E148 Safari/604.1`],
  'chrome, to compare': [chromium, 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'],
  'facebook on iphone': [webkit, `${iphone} Mobile/23C55 [FBAN/FBIOS;FBAV/542.0.0.38.72;FBBV/847215466;FBDV/iPhone17,3;FBMD/iPhone;FBSN/iOS;FBSV/26.2;FBSS/3;FBID/phone;FBLC/en_GB;FBOP/5]`],
  'instagram on iphone': [webkit, `${iphone} Mobile/23C55 Instagram 410.0.0.28.92 (iPhone17,3; iOS 26_2; en_GB; en; scale=3.00; 1206x2622; 843556890)`],
  'facebook on android': [chromium, `${android} [FB_IAB/FB4A;FBAV/542.0.0.46.151;IABMV/1;]`],
  'instagram on android': [chromium, `${android} Instagram 410.0.0.53.71 Android (36/16; 420dpi; 1080x2424; Google/google; Pixel 9; tokay; tokay; en_GB; 843556890)`],
  'tiktok on iphone': [webkit, `${iphone} Mobile/23C55 musical_ly_42.8.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/GB BytedanceWebview/d8a21c6`]
};
const runs = {}; for (const type of [chromium, webkit]) runs[type.name()] = await type.launch();
await Promise.all(Object.entries(apps).map(async ([name, [type, userAgent]]) => {
  const context = await runs[type.name()].newContext({ ...devices[type === webkit ? 'iPhone 15' : 'Pixel 7'], userAgent, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* */ } });
  for (const way of ['google', 'facebook', 'microsoft']) {
    const page = await context.newPage(); let saw;
    try {
      await page.goto(site); await sleep(1500);
      const menu = page.locator('.top-account:visible').first();
      await menu.click(); await sleep(900);
      const key = page.locator(`dialog[open] a[data-way=${way}]`), there = await key.count();
      if (!there) saw = 'no such button';
      else { await key.click(); await page.waitForURL((u) => u.origin !== new URL(site).origin, { timeout: 15000 }); await sleep(3500); saw = `${new URL(page.url()).host}${new URL(page.url()).pathname.slice(0, 40)} | ${(await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 330)}`; }
      await page.screenshot({ path: join(out, `${name.replace(/\W+/g, '-')}-${way}.jpg`), type: 'jpeg', quality: 70 });
    } catch (e) { saw = `stopped: ${e.message.split('\n')[0]} at ${page.url().slice(0, 60)}`; }
    rows.push({ name, way, saw }); console.log(`[apps] ${name}, ${way}: ${saw}`); await page.close();
  }
}));
writeFileSync(join(out, 'apps.json'), JSON.stringify(rows, null, 1)); for (const b of Object.values(runs)) await b.close(); process.exit(0);
