// A visit that only looks: where Make your own now, at the end of a reel somebody was sent, lands on phones and laptops.
/* global document, innerHeight, innerWidth, scrollY */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const quiet = () => localStorage.setItem('pixelreel-count', 'off');
const note = (...words) => console.log('NOTE', ...words);
let reel = '/r/G8a0ZQ94uCg6uGhiqAwxiw';
if (site.includes('localhost')) {
  const res = await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['How do bees make honey?'] }) });
  const said = await res.json();
  note('the stand says', JSON.stringify(said).replace(/"key":"[^"]*"/, '"key":"(kept back)"'));
  reel = said.watch;
  for (let i = 0; i < 40 && (await (await fetch(`${site}${reel}/play.json`)).json()).state !== 'ready'; i++) await new Promise((done) => setTimeout(done, 1000));
}
const browsers = { webkit: await webkit.launch(), chromium: await chromium.launch() };
const laptop = (width, height) => ({ viewport: { width, height } });
await Promise.all([
  ['iPhone 13', 'webkit', devices['iPhone 13']], ['iPhone SE 3rd', 'webkit', devices['iPhone SE (3rd gen)']], ['iPhone 15 Pro Max', 'webkit', devices['iPhone 15 Pro Max']], ['iPhone SE 1st', 'webkit', devices['iPhone SE']],
  ['iPhone 13 biggest letters', 'webkit', devices['iPhone 13'], '3'], ['iPhone 13 on its side', 'webkit', devices['iPhone 13 landscape']], ['Pixel 7', 'chromium', devices['Pixel 7']],
  ['laptop 1366x768', 'chromium', laptop(1366, 768)], ['laptop 1280x720', 'chromium', laptop(1280, 720)], ['laptop 1366x625', 'chromium', laptop(1366, 625)], ['Safari 1440x900', 'webkit', laptop(1440, 900)]
].map(async ([name, engine, look, size]) => {
  const context = await browsers[engine].newContext({ ...look, ...british });
  await context.addInitScript(quiet);
  if (size) await context.addInitScript((said) => localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: said })), size);
  const page = await context.newPage();
  await page.goto(site + reel);
  await page.locator('#watch .reel-big').click({ timeout: 20000 });
  for (let i = 0; i < 16 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.waitForTimeout(500); await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); }
  await page.waitForTimeout(800);
  const file = `${out}/${name.replaceAll(' ', '-')}`;
  await page.screenshot({ path: `${file}-1-end.png` });
  const before = await page.evaluate(() => scrollY);
  await page.locator('#watch .reel-end [data-own]').click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${file}-2-own.png` });
  const now = await page.evaluate(() => {
    const at = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.top), Math.round(r.bottom)] : null; };
    return { screen: `${innerWidth}x${innerHeight}`, high: innerHeight, size: document.documentElement.dataset.size ?? '', bar: at('.top')?.[1], title: at('#mynotes-title'), line: at('#mynotes-box'), makeIt: at('#mynotes-make'), promises: at('#mynotes .promises'), keyboardIn: document.activeElement?.id, down: scrollY };
  });
  note(`${name}:`, now.makeIt[1] <= now.high ? 'Make it IN SIGHT' : `Make it ${now.makeIt[1] - now.high} UNDER THE FOOT`, `| page moved ${Math.round(now.down - before)} |`, JSON.stringify(now));
  await context.close();
}));
await Promise.all(Object.values(browsers).map((one) => one.close()));
