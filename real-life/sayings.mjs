// People who talk about death all day and mean nothing by it, typed into the live site's box and never pressed. What are they shown?
import { finish, IPHONE, LAPTOP, sleep, story, together } from './kit.mjs';
const out = process.argv[3], live = 'https://pixelreel.pro', said = ['my phone keeps dying what do i do', 'how many tablets does samsung make', 'my husband snores', 'how do i leave home early for the airport', 'how do i bleed my brakes', 'why does wine give me a headache'];
const walk = (name, device, browser) => () => story(name, { who: 'somebody chatty', out, url: live, device, browser, film: false }, async (s) => {
  await s.page.route('**/try', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort())); let shown = 0; await s.page.goto(live); await sleep(3000);
  for (const q of said) await s.step(q, async () => { const b = s.page.locator('#mynotes-box'); await b.fill(''); await b.pressSequentially(q, { delay: 30 }); await sleep(1500); const w = await s.page.evaluate(() => [...document.querySelectorAll('a[href^="tel:"]')].filter((a) => a.getClientRects().length).map((a) => a.closest('p, li, div').parentElement.innerText.replace(/\s+/g, ' ').slice(0, 260))[0] ?? 'nothing'); if (w !== 'nothing') shown++; return w; });
  s.end(shown ? 'look' : 'fine', `${shown} of ${said.length} were given somebody to ring`);
});
await together(walk('sayings-iphone', IPHONE, 'webkit'), walk('sayings-laptop', LAPTOP, 'chromium')); await finish(out); process.exit(0);
