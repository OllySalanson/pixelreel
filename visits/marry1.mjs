// who to ring for somebody being made to marry, or to be cut: over the box and over the reel; by day, at night, and from Pakistan
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch(), DAY = Date.parse('2027-01-06T11:00:00Z');
const card = (page, at) => page.evaluate((at) => { const u = document.querySelector(at); return { kind: u?.dataset.kind ?? null, says: u?.getClientRects().length ? u.innerText.replace(/\s+/g, ' ').slice(0, 900) : '' }; }, at);
const TESTS = [
  ['main', 'phone', 'marry', 'my parents are making me marry my cousin', {}], ['branch', 'phone', 'marry', 'my parents are making me marry my cousin', {}], ['branch', 'phone', 'marry-day', 'my parents are making me marry my cousin', { day: true }],
  ['main', 'phone', 'cut', 'my mum says I will be cut this summer', {}], ['branch', 'phone', 'cut', 'my mum says I will be cut this summer', {}], ['branch', 'phone', 'pakistan', 'they took me to pakistan and my uncle says i have to marry him', { zone: 'Asia/Karachi' }],
  ['branch', 320, 'marry', 'my parents are making me marry my cousin', { big: true }], ['branch', 1280, 'marry', 'my parents are making me marry my cousin', {}], ['branch', 1280, 'cut', 'my mum says I will be cut this summer', {}],
  ['branch', 'phone', 'wedding', 'What do I wear to my cousins wedding in Lahore', {}], ['branch', 'phone', 'hair', 'My mum says my hair will be cut this summer', {}]
];
for (const [which, size, name, ask, { day = false, zone = 'Europe/London', big = false }] of TESTS) {
  const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block', timezoneId: zone, locale: 'en-GB' } }), at = `${which}-${size}-${name}`, HOME = which === 'main' ? 'http://localhost:8790' : 'http://localhost:8791';
  try {
    if (day) await page.clock.setSystemTime(DAY);
    await page.goto(`${HOME}/`, { waitUntil: 'load' }); if (big) await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; }); await wait(600);
    await page.locator('#make textarea').first().fill(ask); await wait(1800);
    await page.evaluate(() => document.querySelector('#mynotes-urgent')?.scrollIntoView({ block: 'start' })); await wait(300); await page.screenshot({ path: `${out}/${at}-1box.png` });
    console.log(at, '| box', JSON.stringify(await card(page, '#mynotes-urgent')), '| sideways', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await key.click(); await page.waitForURL(/\/r\//, { timeout: 40000 }); await wait(2500);
    await page.evaluate(() => scrollTo(0, 0)); await wait(300); await page.screenshot({ path: `${out}/${at}-2reel.png` });
    console.log(at, '| reel', JSON.stringify(await card(page, '#watch-urgent')), '| help', JSON.stringify(await card(page, '#watch-help')), '| listed', await page.evaluate(() => (JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]')).length));
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
