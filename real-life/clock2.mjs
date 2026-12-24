// The clock again: just before and just after midnight at the turn of the month, with the service's own clock and the page's together.
import { ask, AS_LIVE, clockAt, finish, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], later = new URL('./later.mjs', import.meta.url).href;
const wait = (s, ms = 60000) => s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, ms);
await together(
  async () => {
    // the stand's clock starts with it; the page's is set to say the same as it opens
    const began = Date.now(), at = Date.parse('2026-12-31T23:59:00Z'), st = await stand(8800, { ...AS_LIVE, LATER_AT: new Date(at).toISOString(), PIXELREEL_TRIES_PER_HOUR: '500' }, { preload: later });
    const nowThere = () => at + (Date.now() - began);
    await story('new-year-no-account', { who: 'Owen, with no account: December\'s reel is made, and it is January', out, url: st.url, film: false, setup: (c) => clockAt(new Date(nowThere()).toISOString())(c) }, async (s) => {
      const clock = () => s.page.evaluate(() => new Date().toISOString().slice(5, 19));
      await s.step('Makes one at a minute to midnight', async () => { await s.page.goto(st.url); await sleep(1000); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); return clock(); });
      await s.step('Asks another at once', async () => { await wait(s); await s.page.goto(st.url); await sleep(800); await ask(s.page, 'And how do I read my gas meter in my flat'); await sleep(2500); return `${await clock()} ${(await s.look()).says ?? ''} ${(await s.look()).path}`; });
      await s.step('Happy new year', async () => { await sleep(Math.max(0, Date.parse('2027-01-01T00:00:04Z') - nowThere())); return clock(); });
      await s.step('Loads the page, and asks again', async () => { await s.page.goto(st.url); await sleep(1500); await ask(s.page, 'And how do I read my gas meter in my flat'); await sleep(4000); const l = await s.look(); return `${await clock()} ${l.path} ${l.says ?? ''} ${l.panel ?? ''}`; });
      const l = await s.look(); s.end(l.path.startsWith('/r/') ? 'fine' : 'annoying', JSON.stringify(l).slice(0, 200));
    });
    await st.stop();
  },
  async () => {
    const began = Date.now(), at = Date.parse('2026-12-31T23:59:15Z'), st = await stand(8810, { ...AS_LIVE, LATER_AT: new Date(at).toISOString(), PIXELREEL_TRIES_PER_HOUR: '500' }, { preload: later });
    const nowThere = () => at + (Date.now() - began);
    await story('new-year-free-account', { who: 'Mo, with a free account: three made in December', out, url: st.url, film: false, setup: (c) => clockAt(new Date(nowThere()).toISOString())(c) }, async (s) => {
      const left = () => s.page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return `${a.left} of ${a.most}, back ${new Date(a.back).toISOString()}; the page: ${document.querySelector('[data-reels-left]')?.innerText ?? ''}; ${new Date().toISOString().slice(5, 19)}`; });
      await s.step('Signs in, and makes one just before midnight', async () => { await signIn(s, 'mo@example.org'); await sleep(800); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); return left(); });
      await s.step('Leaves the front page open over midnight', async () => { await wait(s); await s.page.goto(st.url); await sleep(1000); const a = await left(); await sleep(Math.max(0, Date.parse('2027-01-01T00:00:04Z') - nowThere())); return `${a} | then ${await left()}`; });
      await s.step('Loads it again', async () => { await s.page.reload(); await sleep(1500); return left(); });
      s.end('look', 'whether January gives three afresh');
    });
    await st.stop();
  }
);
await finish(out); process.exit(0);
