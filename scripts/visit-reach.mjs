// A visit: whether a phone can reach the voices from the home page: the key as it arrives, and once something is typed.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch();
await Promise.all([[390, 664, {}], [360, 640, {}], [667, 375, {}], [667, 375, { size: '3', space: '3', font: 'opendyslexic' }], [390, 664, { size: '3', space: '3', font: 'opendyslexic' }]].map(async ([width, height, comfort], n) => {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort);
  const page = await context.newPage(), keys = () => page.evaluate(() => [...document.querySelectorAll('[data-open="voicing"]')].map((k) => { const at = k.getBoundingClientRect(); return `${k.className}: ${k.checkVisibility({ visibilityProperty: true }) ? `seen at ${Math.round(at.x)},${Math.round(at.y)} ${Math.round(at.width)}x${Math.round(at.height)}` : 'hidden'}`; }));
  await page.goto(site); await page.waitForTimeout(1000); const first = await keys(); await page.locator('#make textarea').first().fill('why is the sea salty'); await page.waitForTimeout(700);
  console.log(`REACH ${width}x${height} ${comfort.size ? 'biggest' : 'usual'} arrives ${JSON.stringify(first)} typed ${JSON.stringify(await keys())}`);
  await page.screenshot({ path: `${out}/reach-${n}.jpg`, type: 'jpeg', quality: 55 }); await context.close();
}));
await browser.close(); process.exit(0);
