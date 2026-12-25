// In one of Playwright's older boxes (visit-older-iphones.sh): on an iPhone's screen, does Play play a reel, and can Make it
// be pressed once something is typed? Is the name in the bar clear of what stands beside it, and do words break only where they must? Do
// the keys that wait for an answer hear it, with what no such iPhone had taken away from it? Nothing is made, nobody's emails are stopped
// or plan changed, and no reel's count is added to. Fails, saying what did not work.
/* global document, window, location */
import { createRequire } from 'node:module';
import { iphoneLacks, takeAway } from './iphone-lacks.mjs';
import { quietBrowser } from './left-out.mjs';
import { keeps } from './once.mjs';

const need = createRequire('/work/visit.mjs'), { webkit, devices } = need('playwright');
const [site, out] = process.argv.slice(2);
const browser = keeps(await quietBrowser(webkit).launch()), wrong = [];
const engine = `Safari's engine at ${browser.version()}`, gone = iphoneLacks(need('@mdn/browser-compat-data'), browser.version());
{
  const page = await browser.newPage(), taken = await page.evaluate(takeAway, gone);
  console.log(`${taken ? 'ok   ' : 'WRONG'} ${engine}: ${taken} things it knows that no iPhone of its version had are taken away`);
  if (!taken) wrong.push('What no iPhone had is taken away');
  await page.close();
}

/** Whether `what` comes true on `page` within `seconds`. Asked from here: the browser's own waiting is a script the site's security policy refuses. */
async function comes(page, what, seconds) {
  for (const till = Date.now() + seconds * 1000; Date.now() < till; await page.waitForTimeout(500)) if (await page.evaluate(what)) return true;
  return false;
}

/** Opens `path`, does `press` there, and says whether it came to what it should, and what the page complained of if not. `answers` is what the page is told, by address, in place of asking the site. */
async function look(name, path, press, answers = {}) {
  const context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 667 } });
  const page = await context.newPage(), faults = [];
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await context.addInitScript(takeAway, gone);
  await context.addInitScript((told) => {
    const ask = window.fetch.bind(window);
    window.fetch = async (what, how) => {
      const said = told[new URL(what?.url ?? what, location.href).pathname];
      return said ? new Response(JSON.stringify(said), { headers: { 'content-type': 'application/json' } }) : ask(what, how);
    };
  }, answers);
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
// "Pixel Reel" was printed over "Examples" in Safari 16.4 to 18.1 on most pages, and on the front one in 15.4 too (24 Dec 2026)
for (const [where, path] of [['on the front page', '/'], ['on How it works', '/how']]) {
  await look(`The name in the bar keeps clear of the rest ${where}`, path, async (page) => {
    await page.waitForTimeout(2000);
    return page.evaluate(() => {
      const name = document.querySelector('.top .logo span').getBoundingClientRect(), next = [...document.querySelectorAll('.top-nav a')].find((link) => link.offsetWidth > 0);
      return !next || name.right <= next.getBoundingClientRect().left;
    });
  });
}
// both of these waited for ever on an iPhone 6s, 7 or first SE, saying nothing, while this check passed (24 Dec 2026)
await look('Stop them stops the emails', '/stop#nobody', async (page) => {
  await page.locator('#stop-go').tap({ timeout: 15000 });
  return comes(page, () => document.querySelector('#stop-title').textContent === 'Emails stopped.', 15);
}, { '/account/stop': { ok: true } });
await look('The box can be ticked on the way to a dearer plan', '/plans', async (page) => {
  await comes(page, () => document.querySelector('#plans-you')?.hidden === false, 15);   // it knows what they pay now, and the plans have moved to where they stay
  await page.locator('[data-plan=big] [data-choose]').tap({ timeout: 15000 });
  if (!await comes(page, () => document.querySelector('#till-move').hidden === false && !document.querySelector('#till-sure').disabled, 15)) return false;
  await page.locator('#till-move').tap({ timeout: 5000 });
  return comes(page, () => document.querySelector('#till-go').getAttribute('aria-disabled') === 'false', 5);
}, {
  '/account/plans': {
    signedIn: true, seller: { name: 'Pixel Reel', email: 'hello@example.com' }, plans: [{ id: 'big', name: 'Big', reels: 20, amount: 900, currency: 'gbp', price: '£9' }],
    pay: { state: 'on', plan: 'small', name: 'Small', reels: 10, price: '£5', until: Date.now() + 20 * 86_400_000, zone: 'Europe/London' }
  },
  '/account/plan/sum': { today: '£7', at: Math.floor(Date.now() / 1000), card: '4242' }
});
// Safari 17.5 to 18.6 shared lines out for words wider than they are: "Watch the / answer", with room for all of it (24 Dec 2026)
await look('Watch the answer keeps to one line', '/', async (page) => {
  await page.waitForTimeout(2000);
  return page.evaluate(() => {
    // the words themselves: a box they stand in, as they do where the front door is on, begins higher than they do, and is no line of theirs
    const words = document.createRange(), texts = document.createTreeWalker(document.querySelector('#mynotes-make'), 4), lines = new Set();
    while (texts.nextNode()) {
      words.selectNodeContents(texts.currentNode);
      for (const line of words.getClientRects()) if (line.width > 0) lines.add(Math.round(line.top));
    }
    return lines.size === 1;
  });
});
await browser.close();
process.exitCode = wrong.length ? 1 : 0;
