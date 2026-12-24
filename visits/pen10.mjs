// Four photos of a letter on a phone four times slower than this machine: what is on the screen each second, as it was (8791) and as it is now (8792)
import { SIZES, launch, open, wait } from './lib8.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const out = process.argv[2], photo = (name) => `visits/pen-${name}.jpg`, browser = await launch();
for (const [port, name] of [[8791, 'before'], [8792, 'now']]) {
  const { context, page } = await open(browser, 'phone');
  const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(3000);
  const chooses = page.waitForEvent('filechooser', { timeout: 15000 }); await page.locator('#mynotes-file').click(); const chooser = await chooses; await wait(2500);
  const frames = []; cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp * 1000, data]); await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 2 });
  const t0 = Date.now(); await chooser.setFiles(['council', 'tax', 'council', 'tax'].map(photo)); await wait(17000);
  await cdp.send('Page.stopScreencast');
  const { writeFileSync } = await import('node:fs');
  for (const s of [1, 2, 3, 4, 6, 8, 12, 16]) { const at = frames.filter(([t]) => t <= t0 + s * 1000).at(-1); if (at) writeFileSync(`${out}/${name}-${String(s).padStart(2, '0')}s.png`, Buffer.from(at[1], 'base64')); }
  console.log(name, frames.length, 'frames'); await context.close();
}
await browser.close();
