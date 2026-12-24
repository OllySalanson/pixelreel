// The address a Share gives, put at the end of somebody's reels, before and after. A visit, never merged.
import { chromium } from 'playwright';
const [out] = process.argv.slice(2), wait = (ms) => new Promise((done) => { setTimeout(done, ms); }), browser = await chromium.launch();
const LOOKS = { 320: [320, 640], 390: [390, 844], '390-big': [390, 844, '3'], 820: [820, 1180], 1280: [1280, 800], 1366: [1366, 650], 1920: [1920, 1080] };
const GIVEN = ['https://www.tiktok.com/@yourshop?_t=ZN-8yQ2mBvK&_r=1', 'https://www.instagram.com/yourshop?igsh=MWx3ZmR5cDVvbTZlaQ%3D%3D&utm_source=qr&utm_content=profile', 'https://www.facebook.com/profile.php?id=100012345678901&mibextid=ZbWKwL', 'yourshop.example/bikes#new', 'yourshop'];
const one = async (side, port, look, all) => {
  const [width, height, size] = LOOKS[look], site = `http://localhost:${port}`, context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, size);
  const page = await context.newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (err) => console.log(`THREW ${side} ${look}: ${err.message.slice(0, 160)}`));
  await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `shop-${look}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in');
  await page.locator('[data-plan=big] [data-choose]').click(); await page.locator('#till-go').click(); await page.locator('#pays').click(); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  await page.goto(`${site}/you`); await page.locator('#own-end-key').waitFor(); await wait(1200); await page.locator('#own-end-key').click(); await page.locator('#own-end-web').waitFor(); await page.locator('#own-end-name').fill('Your Shop');
  for (const [i, given] of (all ? GIVEN : GIVEN.slice(0, 1)).entries()) {
    await page.locator('#own-end-web').fill(''); await page.locator('#own-end-web').evaluate((box, text) => { box.focus(); document.execCommand('insertText', false, text); }, given); await wait(150);
    await page.screenshot({ path: `${out}/${side}-${look}-${i}-typed.png` }); await page.locator('#own-end-save').click(); await wait(900);
    const says = await page.locator('#own-end-says').innerText().catch(() => ''); await page.screenshot({ path: `${out}/${side}-${look}-${i}.png` });
    await page.goto(`${site}/you`); await page.locator('#own-end-key').waitFor(); await wait(900); await page.locator('#own-end-key').click(); await page.locator('#own-end-web').waitFor(); await wait(300);
    console.log(`${side} ${look} | ${given.slice(0, 60)} | "${says}" | kept: ${await page.locator('#own-end-web').inputValue()} | ${await page.evaluate(() => (document.documentElement.scrollWidth > innerWidth ? 'WIDER' : 'fits'))}`);
    await page.screenshot({ path: `${out}/${side}-${look}-${i}-kept.png` });
  }
  await context.close();
};
const said = (look) => (err) => console.log(`STUCK ${look}: ${err.message.split('\n').slice(0, 2).join(' ').slice(0, 240)}`);
await Promise.all([one('old', 8790, '390', true).catch(said('old 390')), one('old', 8790, '1366', false).catch(said('old 1366')), one('new', 8800, '390', true).catch(said('new 390')), one('new', 8800, '1366', false).catch(said('new 1366'))]);
for (const some of [['320', '390-big', '820'], ['1280', '1920']]) await Promise.all(some.map((look) => one('new', 8800, look, false).catch(said(`new ${look}`))));
await browser.close();
