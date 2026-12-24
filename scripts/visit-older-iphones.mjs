// In one of Playwright's older boxes (visit-older-iphones.sh): on an iPhone's screen, does Play play a reel, can Make it be pressed
// once something is typed, and does Stop them, for our emails, come to an answer? Nothing is made, no reel's count is added to, and
// the link whose emails are to stop is nobody's. Fails, saying what did not work.
/* global document */
import { createRequire } from 'node:module';

const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, out] = process.argv.slice(2);
const browser = await webkit.launch(), wrong = [];
const engine = `Safari's engine at ${browser.version()}`;

/** Whether `what` comes true on `page` within `seconds`. Asked from here: the browser's own waiting is a script the site's security policy refuses. */
async function comes(page, what, seconds) {
  for (const till = Date.now() + seconds * 1000; Date.now() < till; await page.waitForTimeout(500)) if (await page.evaluate(what)) return true;
  return false;
}

/** Opens `path`, does `press` there, and says whether it came to what it should, and what the page complained of if not. */
async function look(name, path, press) {
  const context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 667 } });
  const page = await context.newPage(), faults = [];
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 200)));
  let went = false;
  try {
    await page.goto(site + path);
    went = await press(page);
  } catch (fault) { faults.push(fault.message.split('\n')[0]); }
  await page.screenshot({ path: `${out}/${name.replaceAll(' ', '-')}.png` });
  console.log(`${went ? 'ok   ' : 'WRONG'} ${engine}: ${name}${went ? '' : ` does not. ${faults.join(' | ') || 'The page complained of nothing.'}`}`);
  if (!went) wrong.push(name);
  await context.close();
}

await look('Play plays', '/watch/volcano', async (page) => {
  await comes(page, () => Boolean(document.querySelector('main .reel')?.pixelreel?.player), 15);   // its reel has come: a press before that is let go. Where it never does, the press is tried all the same
  await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().tap({ timeout: 15000 });   // the Play somebody sees: over the picture, or the one gold key under it
  // its clock moves on, which it only does while the reel plays
  return comes(page, () => /^0:0[2-9] \//.test(document.querySelector('main .reel-time')?.textContent ?? ''), 20);
});
await look('Make it can be pressed', '/', async (page) => {
  await page.locator('#mynotes-box').fill('why is the sky blue');
  return comes(page, () => document.querySelector('#mynotes-make')?.disabled === false, 15);
});
await look('Stop them comes to an answer', '/stop#nobody', async (page) => {
  await page.locator('#stop-go').tap({ timeout: 15000 });
  return comes(page, () => document.querySelector('#stop-title')?.textContent === 'That link does not work.', 15);
});
await browser.close();
process.exitCode = wrong.length ? 1 : 0;
