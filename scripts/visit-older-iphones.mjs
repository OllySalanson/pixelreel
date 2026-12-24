// In one of Playwright's older boxes (visit-older-iphones.sh): on an iPhone's screen, does Play play a reel, and can Make it
// be pressed once something is typed? Is the name in the bar clear of what stands beside it, and do words
// break only where they must? Nothing is made and no reel's count is added to. Fails, saying what did not work.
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
// "Pixel Reel" was printed over "Examples" in Safari 16.4 to 18.1, on every page but the front one (24 Dec 2026)
await look('The name in the bar keeps clear of the rest', '/how', async (page) => {
  await page.waitForTimeout(2000);
  return page.evaluate(() => {
    const name = document.querySelector('.top .logo span').getBoundingClientRect(), next = [...document.querySelectorAll('.top-nav a')].find((link) => link.offsetWidth > 0);
    return !next || name.right <= next.getBoundingClientRect().left;
  });
});
// Safari 17.5 to 18.6 shared lines out for words wider than they are: "Watch the / answer", with room for all of it (24 Dec 2026)
await look('Watch the answer keeps to one line', '/', async (page) => {
  await page.waitForTimeout(2000);
  return page.evaluate(() => {
    const words = document.createRange();
    words.selectNodeContents(document.querySelector('#mynotes-make'));
    return new Set([...words.getClientRects()].filter((line) => line.width > 0).map((line) => Math.round(line.top))).size === 1;
  });
});
await browser.close();
process.exitCode = wrong.length ? 1 : 0;
