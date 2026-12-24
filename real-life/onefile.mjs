// The signal flickers for a second as the page opens, and one file of its hundred-odd never comes. For every script the page asks
// for, one at a time: does the page still work, and if not, does it say so?
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AS_LIVE, chromium, madeReel, PHONE, sleep, stand } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '900/month', PIXELREEL_REELS_PER_CONNECTION: '900', PIXELREEL_TRIES_PER_HOUR: '900' });
const made = await madeReel(here.url), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), rows = [];
const open = async (url, lose = null) => {
  const context = await browser.newContext({ ...PHONE, serviceWorkers: 'block' }), page = await context.newPage(), asked = [], errors = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.origin === here.url) asked.push([r.resourceType(), u.pathname]); });
  page.on('pageerror', (e) => errors.push(e.message));
  if (lose) { let once = false; await page.route((u) => u.pathname === lose, (route) => { if (once) return route.continue(); once = true; return route.abort('connectionreset'); }); }
  await page.goto(url, { waitUntil: 'load' }).catch(() => {}); await sleep(700);
  return { context, page, asked, errors };
};
const kinds = {
  front: { url: here.url, works: async (page) => { const sent = page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/try', { timeout: 6000 }); sent.catch(() => {}); await page.locator('.mynotes textarea').first().fill('My first morning at the cafe', { timeout: 3000 }); await page.locator('.mynotes button[type=submit]').first().click({ timeout: 3000 }); await sent; } },
  reel: { url: made.url, works: async (page) => { await page.locator('#watch .reel-big, #watch .reel-play').first().click({ timeout: 3000 }); await sleep(700); if (!(await page.evaluate(() => document.querySelector('#watch .reel').classList.contains('is-playing')))) throw new Error('does not play'); } }
};
await Promise.all(Object.entries(kinds).map(async ([kind, { url, works }]) => {
  const whole = await open(url), scripts = [...new Set(whole.asked.filter(([type]) => type === 'script').map(([, path]) => path))], other = [...new Set(whole.asked.filter(([type]) => /stylesheet|font/.test(type)).map(([, path]) => path))];
  let usual = 'works'; try { await works(whole.page); } catch (e) { usual = e.message.split('\n')[0]; } await whole.context.close();
  console.log(`[one-file] ${kind}: ${whole.asked.length} files asked for, ${scripts.length} of them scripts; with all of them it ${usual}`);
  const queue = [...scripts, ...other];
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const lose = queue.shift(), { context, page, errors } = await open(url, lose);
      let ok = true, why = ''; try { await works(page); } catch (e) { ok = false; why = e.message.split('\n')[0]; }
      const said = ok ? '' : await page.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert],.reel-words .on')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).join(' / ')).catch(() => '');
      if (!ok && !rows.some((r) => r.kind === kind && !r.ok)) await page.screenshot({ path: join(out, `${kind}-dead.jpg`), type: 'jpeg', quality: 75 });
      rows.push({ kind, lose, ok, why, said, errors: errors.slice(0, 2) }); if (!ok) console.log(`[one-file] ${kind} DEAD without ${lose}: ${why.slice(0, 80)}; it says "${said.slice(0, 120)}"`); await context.close();
    }
  }));
  const mine = rows.filter((r) => r.kind === kind), dead = mine.filter((r) => !r.ok);
  console.log(`[one-file] ${kind}: without one file, ${dead.length} of ${mine.length} leave it not working`);
}));
writeFileSync(join(out, 'one-file.json'), JSON.stringify(rows, null, 1)); await browser.close(); await here.stop(); process.exit(0);
