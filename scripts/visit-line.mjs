// The wait for a voice with others before it, as a phone and a laptop show it: only how many, and how long too.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2);
const made = await (await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'gb', origin: new URL(site).origin }, body: JSON.stringify({ notes: ['How does a kettle know when to stop?'] }) })).json();
if (!made.id) { console.log(`WRONG no reel: ${JSON.stringify(made)}`); process.exit(1); }
const browser = await chromium.launch();
for (const [name, width, height] of [['phone320', 320, 700], ['phone390', 390, 844], ['laptop', 1366, 650]]) {
  const tops = [];
  for (const [state, more] of [['before', {}], ['after', { readyIn: 1810 }]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    await page.route('**/play.json*', (route) => route.fulfill({ json: { id: made.id, state: 'queued', title: 'How a kettle knows when to stop', ahead: 47, ...more } }));
    await page.goto(`${site}/r/${made.id}`);
    await page.getByText(/47\s*reels/).first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    const said = await page.evaluate(() => [...document.querySelectorAll('.whole')].filter((one) => one.offsetParent).map((one) => { const { top, height } = one.getBoundingClientRect(); return `${one.textContent} (top ${Math.round(top)}, ${Math.round(height)} high)`; }));
    tops.push(await page.evaluate(() => [...document.querySelectorAll('.steps, .reel-steps, .mynotes, #mynotes-box')].map((one) => Math.round(one.getBoundingClientRect().top)).join(',')));
    console.log(name, state, JSON.stringify(said));
    await page.screenshot({ path: `${out}/${name}-${state}.png` });
    await context.close();
  }
  console.log(name, tops[0] === tops[1] ? 'nothing moved' : `MOVED ${tops.join(' to ')}`);
}
await browser.close();
