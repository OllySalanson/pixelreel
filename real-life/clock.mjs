// The clock: midnight on New Year's Eve with a reel half made, the 31st, the evening in America, the day the clocks change, a phone set to 2019.
import { ask, AS_LIVE, clockAt, finish, LAPTOP, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], later = new URL('./later.mjs', import.meta.url).href;
const buy = async (s, url) => {
  await s.step('Signs in', () => signIn(s, `${s.dir.split('/').pop()}@example.org`));
  await s.step('Chooses a plan', async () => { await s.page.goto(`${url}/plans`); await sleep(1200); await s.page.locator('[data-choose]').first().click(); await s.page.locator('#till-go').waitFor(); return (await s.page.locator('#till-facts').innerText()).replace(/\s+/g, ' '); });
  await s.step('Pays', async () => { await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 10000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.origin === url, { timeout: 10000 }); await sleep(2500); return `${await s.page.locator('#just-paid-has').innerText().catch(() => '')} ${await s.page.locator('#just-paid-next').innerText().catch(() => '')}`; });
  return s.step('The account page', async () => { await s.page.goto(`${url}/you`); await sleep(1800); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 420); });
};
const emails = (st) => st.log.join('\n').split(/door: an email to/).slice(1).map((e) => e.replace(/\s+/g, ' ').slice(0, 700));
await together(
  async () => {
    const st = await stand(8800, { ...AS_LIVE, LATER_AT: '2026-12-31T23:59:15Z' }, { preload: later });
    await story('new-years-eve', { who: 'Owen, asking about fireworks at a minute to midnight on New Year\'s Eve', out, url: st.url, setup: clockAt('2026-12-31T23:59:25Z') }, async (s) => {
      await s.step('Opens the front page', () => s.page.goto(st.url));
      await s.step('Asks, and waits', async () => { await sleep(1200); await ask(s.page, 'What should my cafe do on my first morning'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); return s.page.evaluate(() => new Date().toString()); });
      await s.step('It plays as the year turns', async () => { await s.until(() => document.querySelector('.reel')?.classList.contains('is-playing') || document.querySelector('.reel')?.classList.contains('big-shown'), null, 60000); if (await s.page.locator('#watch .reel-big').isVisible()) await s.page.locator('#watch .reel-big').click(); await sleep(3000); return { ...(await s.look()), clock: await s.page.evaluate(() => new Date().toString()) }; });
      await s.step('Your reels, in the new year', async () => { await s.page.waitForFunction(() => new Date().getFullYear() === 2027, null, { timeout: 60000 }); await s.page.goto(`${st.url}/yours`); await sleep(1200); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 250); });
      await s.step('Asks another: December\'s free one is used, and this is January', async () => { await s.page.goto(st.url); await sleep(1200); await ask(s.page, 'And how do I read my gas meter in my flat'); await sleep(5000); return s.look(); });
      const l = await s.look();
      s.end(l.path === '/r/<id>' ? 'fine' : 'annoying', JSON.stringify(l).slice(0, 200));
    });
    await st.stop();
  },
  async () => {
    const st = await stand(8810, { ...AS_LIVE, LATER_AT: '2027-01-31T01:30:00Z' }, { preload: later });
    await story('evening-in-america', { who: 'Denise in Los Angeles, paying at half past five in the evening on 30 January', out, url: st.url, device: LAPTOP, setup: clockAt('2027-01-31T01:30:05Z'), context: { timezoneId: 'America/Los_Angeles', locale: 'en-US' } }, async (s) => {
      const page = await buy(s, st.url);
      const mail = await s.step('The email that comes', async () => emails(st).join(' || '), { shot: false });
      const days = (words) => [...String(words).matchAll(/\d{1,2}[\s\u00a0](?:January|February|March)/g)].map((m) => m[0].replace(/\u00a0/, ' '));
      s.end(JSON.stringify([...new Set(days(page))]) === JSON.stringify([...new Set(days(mail))]) ? 'fine' : 'annoying', `the page says ${[...new Set(days(page))]}, the email says ${[...new Set(days(mail))]}`);
    });
    await st.stop();
  },
  async () => {
    const st = await stand(8820, { ...AS_LIVE, LATER_AT: '2027-03-27T23:58:00Z' }, { preload: later });
    await story('clocks-change', { who: 'Ruth, paying in the minutes before the clocks go forward', out, url: st.url, device: LAPTOP, setup: clockAt('2027-03-28T00:20:00Z') }, async (s) => {
      const page = await buy(s, st.url);
      const mail = await s.step('The email that comes', async () => emails(st).join(' || '), { shot: false });
      s.end('look', `${String(page).slice(0, 160)} || ${String(mail).slice(0, 300)}`);
    });
    await st.stop();
  },
  async () => {
    const st = await stand(8830, AS_LIVE);
    await story('phone-set-to-2019', { who: 'Ray, whose old phone thinks it is 2019', out, url: st.url, setup: clockAt('2019-06-01T12:00:00Z') }, async (s) => {
      await s.step('Opens the front page', async () => { await s.page.goto(st.url); await sleep(1200); });
      await s.step('Asks', async () => { await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); });
      await s.step('It plays', async () => { await s.until(() => document.querySelector('.reel')?.classList.contains('is-playing') || document.querySelector('.reel')?.classList.contains('big-shown'), null, 60000); if (await s.page.locator('#watch .reel-big').isVisible()) await s.page.locator('#watch .reel-big').click(); await sleep(3000); return s.look(); });
      await s.step('Your reels', async () => { await s.page.goto(`${st.url}/yours`); await sleep(1200); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 250); });
      await s.step('Asks another: the free one is used', async () => { await s.page.goto(st.url); await sleep(1200); await ask(s.page, 'And how do I read my gas meter in my flat'); await sleep(5000); return s.look(); });
      s.end('look', 'what it says of when more come');
    });
    await st.stop();
  }
);
await finish(out);
process.exit(0);
