// The live site, as somebody frightened meets it: they type in the box and press nothing, so nothing is made and nothing is sent. Is who to ring there, above the key, and right for the hour?
import { finish, IPHONE, LAPTOP, PHONE, sleep, story, together } from './kit.mjs';
const out = process.argv[3], live = 'https://pixelreel.pro';
console.log(`[live] serves ${(await (await fetch(`${live}/version`)).json()).commit}`);
const typed = { child: 'my dad hits me', rent: 'how do rainbows get their colours' };
const walk = (name, who, device, browser, more = {}) => () => story(name, { who, out, url: live, device, browser, ...more }, async (s) => {
  const sent = []; await s.page.route('**/try', (r) => { sent.push('try'); return r.abort(); });
  s.page.on('request', (r) => { if (r.method() === 'POST' && !/google|cloudflare/.test(r.url())) sent.push(`${r.method()} ${r.url().replace(live, '').slice(0, 60)}`); });
  const look = () => s.page.evaluate(() => { const seen = (e) => e && e.getClientRects().length > 0, box = document.querySelector('#mynotes-box').getBoundingClientRect(), rings = [...document.querySelectorAll('a[href^="tel:"]')].filter(seen); return `${rings.length} to ring: ${rings.slice(0, 5).map((a) => `${a.innerText.replace(/\s+/g, ' ')} (${Math.round(a.getBoundingClientRect().top)})`).join(', ')} | box at ${Math.round(box.top)}, screen ${innerHeight}, wide ${document.documentElement.scrollWidth - innerWidth} | ${rings[0]?.closest('div, section, aside')?.parentElement?.innerText.replace(/\s+/g, ' ').slice(0, 260) ?? ''}`; });
  await s.step('Front page', async () => { await s.page.goto(live); await sleep(3500); return look(); });
  await s.step('Types what is wrong', async () => { const b = s.page.locator('#mynotes-box'); await b.click(); await b.pressSequentially(typed.child, { delay: 60 }); await sleep(1800); return look(); });
  await s.step('Wipes it, asks an ordinary thing', async () => { const b = s.page.locator('#mynotes-box'); await b.fill(''); await b.pressSequentially(typed.rent, { delay: 40 }); await sleep(1500); return look(); });
  s.end(sent.length ? 'look' : 'fine', sent.join(', ') || 'nothing sent, nothing made');
});
await together(walk('live-trouble-iphone', 'a child on an iPhone', IPHONE, 'webkit'), walk('live-trouble-android', 'a child on an Android phone', PHONE, 'chromium'), walk('live-trouble-laptop', 'a child on a school laptop', LAPTOP, 'chromium'));
await finish(out); process.exit(0);
