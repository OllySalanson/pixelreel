// What the finds' scripts are run with: a browser on the site, and pictures.
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(`${process.env.GITHUB_WORKSPACE}/`)('playwright');
export const site = 'http://localhost:9400', shots = process.env.SHOTS;
let browser = null;
export async function open({ like = '', width = 1280, height = 800 } = {}) {
  browser ??= await chromium.launch();
  const context = await browser.newContext({ ...(like === 'android' ? devices['Pixel 7'] : {}), viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', extraHTTPHeaders: { 'x-reel-place': 'GB' } });
  return { context, page: await context.newPage(), browser };
}
export const shut = async () => { await browser?.close(); };
