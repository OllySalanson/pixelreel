// Letters set to twice their size in the browser itself, as a phone's settings do, from the front page to paying (Firefox, which
// can be told so); and the reel's words with the sound off, against how long each is left up.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ask, AS_LIVE, firefox, madeReel, sleep, stand } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const cut = () => {   // words cut off, words over words, and anything wider than the screen
  const seen = (e) => { const c = getComputedStyle(e); return e.getClientRects().length && c.visibility !== 'hidden' && Number(c.opacity) > 0.05; }, wide = [], short = [];
  for (const e of document.querySelectorAll('body *')) {
    if (!seen(e) || !e.innerText?.trim() || e.closest('svg, canvas, .sr, .visually-hidden')) continue;
    const b = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (b.width < 3 || b.height < 3 || c.clipPath !== 'none') continue;
    if (b.right > innerWidth + 2 && ![...e.children].some((k) => k.getBoundingClientRect().right > innerWidth + 2)) wide.push(`${e.tagName}.${String(e.className).split(' ')[0]} "${e.innerText.trim().slice(0, 30)}" ${Math.round(b.right - innerWidth)} over`);
    if (/hidden|clip/.test(c.overflowX + c.overflowY) && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4)) short.push(`${e.tagName}.${String(e.className).split(' ')[0]} "${e.innerText.trim().slice(0, 30)}" ${e.scrollWidth - e.clientWidth},${e.scrollHeight - e.clientHeight}`);
  }
  return { sideways: document.documentElement.scrollWidth - innerWidth, wide: wide.slice(0, 5), short: short.slice(0, 5), root: getComputedStyle(document.documentElement).fontSize };
};
const walk = async (name, size, viewport) => {
  const folder = join(out, name); mkdirSync(folder, { recursive: true });
  const browser = await firefox.launch({ firefoxUserPrefs: { 'font.size.variable.x-western': size, 'font.size.monospace.x-western': size, 'media.autoplay.default': 0 } });
  const page = await (await browser.newContext({ viewport, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage(); page.setDefaultTimeout(9000); let n = 0;
  const step = async (what, fn) => { let bad = ''; try { await fn(); } catch (e) { bad = `!! ${e.message.split('\n')[0]}`; } await page.screenshot({ path: join(folder, `${String(++n).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 72 }).catch(() => {}); console.log(`[${name}] ${what} ${bad}-> ${JSON.stringify(await page.evaluate(cut).catch((e) => e.message))}`); };
  await step('front page', async () => { await page.goto(here.url); await sleep(1500); });
  await step('the box', async () => { await page.locator('.mynotes textarea').first().scrollIntoViewIfNeeded(); await sleep(400); });
  await step('sign in panel', async () => { await page.locator('.top-account:visible').first().click(); await sleep(900); });
  await step('back, and asks', async () => { await page.keyboard.press('Escape'); await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(1500); });
  await step('ready', async () => { await page.waitForFunction(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, { timeout: 40000 }); });
  await step('a reel somebody sent, playing', async () => { await page.goto(made.url); await sleep(900); await page.locator('#watch .reel-big').click(); await sleep(2500); });
  await step('prices', async () => { await page.goto(`${here.url}/plans`); await sleep(1200); });
  await step('chooses one', async () => { await page.locator('button:has-text("Choose"):visible').first().click(); await sleep(1500); });
  await step('your account', async () => { await page.goto(`${here.url}/you`); await sleep(1200); });
  await step('how it works', async () => { await page.goto(`${here.url}/how`); await sleep(1200); });
  await browser.close();
};
await Promise.all([walk('twice-phone', 32, { width: 390, height: 750 }), walk('twice-small-phone', 32, { width: 320, height: 640 }), walk('twice-laptop', 32, { width: 1366, height: 650 }), walk('usual-phone', 16, { width: 390, height: 750 })]);
const kept = await (await fetch(`${made.url}/play.json`)).json().catch(() => null);
writeFileSync(join(out, 'play.json'), JSON.stringify(kept)); await here.stop(); process.exit(0);
