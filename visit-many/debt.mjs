import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const head = { origin: site, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const ASKED = { debt: 'How does a small debt grow so big?', olddebt: 'How does a small debt grow so big, as it was said before?', bank: 'How do banks make money from savings?', cloud: 'What actually is the cloud?', insurance: 'How does insurance make any money?', charge: 'How does a phone charge with no wire?' }, ids = {}, lasts = {};
for (const [name, q] of Object.entries(ASKED)) {
  const answer = await fetch(`${site}/try`, { method: 'POST', headers: head, body: JSON.stringify({ notes: [q] }) }), made = await answer.json(); ids[name] = made.id; let play = {};
  for (let i = 0; i < 150; i++) { play = await (await fetch(`${site}/r/${made.id}/play.json`)).json(); if (/ready|failed/.test(play.state)) break; await wait(200); }
  const scenes = play.reel?.scenes ?? [], last = scenes.at(-1); lasts[name] = scenes.length; console.log(name, answer.status, play.state, 'scenes', scenes.length, scenes.map((s) => s.picture?.type).join(','), '| LAST:', last?.say, '| CAPTION:', last?.caption, '| clips', JSON.stringify(play.clips ?? {}).length, 'moment', play.moment ?? null);
}
if (Object.values(lasts).some((n) => !n)) { console.log('NOT EVERY REEL WAS MADE'); process.exit(0); }
for (const [shape, width, height] of [['phone', 390, 844], ['small', 320, 568], ['side', 844, 390], ['laptop', 1366, 768]]) {
  const mobile = shape !== 'laptop', context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); const page = await context.newPage(), errors = []; page.setDefaultTimeout(8000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 140)));
  for (const name of shape === 'phone' || shape === 'laptop' ? Object.keys(ASKED) : ['debt', 'olddebt']) { try {
    await page.goto(`${site}/r/${ids[name]}`); await wait(1200); await page.locator('.reel button:visible', { hasText: /^\W*Play/ }).first().click(); await wait(1500);
    for (let i = 0; i < 12; i++) { const next = page.locator('.reel button:visible', { hasText: /^\W*Next/ }).first(); if (!await next.isEnabled().catch(() => false)) break; await next.click(); await wait(350); if (await page.evaluate((n) => new RegExp('^\\W*' + n + '\\.').test(document.querySelector('.reel-words, .reel-cap')?.innerText ?? ''), lasts[name])) break; }
    await wait(/debt/.test(name) ? 3500 : 1500); await page.screenshot({ path: `${out}/${shape}-${name}.jpg`, type: 'jpeg', quality: 60 });
    console.log(shape, name, JSON.stringify(await page.evaluate(() => { const r = document.querySelector('.reel'), w = document.querySelector('.reel-words, .reel-cap'); const b = w?.getBoundingClientRect(); return { said: w?.innerText.replace(/\s+/g, ' ').slice(0, 190), box: b && [b.top, b.bottom].map(Math.round), cut: w ? w.scrollHeight - w.clientHeight : null, reel: r?.className, wide: document.documentElement.scrollWidth - innerWidth }; })), JSON.stringify(errors.splice(0)));
  } catch (err) { console.log(shape, name, 'FELL', err.message.split('\n')[0]); } }
  await context.close();
}
await browser.close();
