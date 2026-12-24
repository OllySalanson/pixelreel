import { chromium, firefox, webkit } from 'playwright';
export const SIZES = {
  320: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  820: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  1280: { viewport: { width: 1280, height: 800 } },
  1366: { viewport: { width: 1366, height: 650 } },
  1920: { viewport: { width: 1920, height: 1080 } }
};
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function open(browser, size, { comfort = null, init = null, more = {} } = {}) {
  const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London', ...more });
  await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } });
  if (comfort) await context.addInitScript((set) => { try { localStorage.setItem('pixelreel-comfort', JSON.stringify(set)); } catch { /* none */ } }, comfort);
  if (init) await context.addInitScript(init.fn, init.arg);
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`${size} FAULT ${fault.message}`));
  page.on('console', (said) => said.type() === 'error' && console.log(`${size} console: ${said.text().slice(0, 200)}`));
  return { context, page };
}
export const launch = (what = chromium, strict = process.env.STRICT !== '0') => what.launch(what === chromium && strict ? { args: ['--autoplay-policy=user-gesture-required'] } : {});
export { chromium, firefox, webkit };
