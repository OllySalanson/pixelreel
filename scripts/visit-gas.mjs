// A visit (scripts/visit.mjs, --page=): how soon what stands over the box follows the words typed, from a fire to gas and back, on a phone. Nothing is sent.
import { chromium } from 'playwright';
const [address] = process.argv.slice(2), browser = await chromium.launch(), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const how of ['put in at once', 'typed key by key']) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.route(/google-analytics|googletagmanager/, (x) => x.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await context.route((u) => u.pathname === '/try', (x) => x.abort());
  const page = await context.newPage(); await page.goto(address); await sleep(2500);
  for (const [words, want] of [['i can smell gas', /0800\s111\s999/], ['my kitchen is on fire', /Get out, stay out and call\s999/], ['i can smell gas', /0800\s111\s999/], ['my kitchen is on fire', /Get out, stay out and call\s999/], ['i can smell gas', /0800\s111\s999/]]) {
    if (how === 'put in at once') await page.locator('#mynotes-box').fill(words); else { await page.locator('#mynotes-box').fill(''); await page.locator('#mynotes-box').pressSequentially(words, { delay: 60 }); }
    const from = Date.now(), seen = []; let at = null; while (Date.now() - from < 6000) { const over = await page.evaluate(() => [...document.querySelectorAll('.urgent, [id$="-urgent"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' ')); if (seen.at(-1)?.over !== over) seen.push({ over, ms: Date.now() - from }); if (want.test(over)) { at ??= Date.now() - from; if (Date.now() - from > at + 600) break; } await sleep(50); }
    console.log(`GAS ${at !== null && at < 2000 ? 'right' : 'WRONG'} ${how}, "${words}": right after ${at ?? 'NEVER'} ms; ${seen.map((s) => `${s.ms} ms "${s.over.slice(0, 60)}"`).join(' > ')}`);
  }
  await context.close();
}
await browser.close();
