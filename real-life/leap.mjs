// 29 February 2028, a birthday that comes once in four years: Leah joins and pays on it. And Sam, who pays on 31 January, the
// month before a leap February. The service's clock and the page's are both set to the day. What every page and email says.
import { AS_LIVE, clockAt, finish, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], later = new URL('./later.mjs', import.meta.url).href;
const pays = async (name, who, port, day, stop) => {
  const st = await stand(port, { ...AS_LIVE, LATER_AT: day, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }, { preload: later });
  await story(name, { who, out, url: st.url, device: PHONE, setup: clockAt(day) }, async (s) => {
    const dates = (words) => [...new Set(words.match(/[^.!?|]*\b\d{1,2}[ \u00a0](?:January|February|March|April)\b[^.!?|]*/g) ?? [])].map((w) => w.trim()).join(' | ') || `no day named: ${words.slice(0, 200)}`;
    const says = () => s.page.evaluate(() => `${(document.querySelector('dialog[open]')?.innerText ?? '')} | ${document.querySelector('main')?.innerText ?? document.body.innerText}`.replace(/\s+/g, ' '));
    const mail = (from) => st.log.slice(from).join('\n').replace(/\s+/g, ' ');
    await s.step('Joins', async () => { await signIn(s, `${name}@example.org`); await sleep(1500); return s.page.evaluate(() => new Date().toDateString()); });
    await s.step('Before paying', async () => { await s.page.goto(`${st.url}/plans`); await sleep(1500); await s.page.locator('button:has-text("Choose Small")').click(); await sleep(1500); return dates(await says()); });
    const from = st.log.length;
    await s.step('Pays', async () => { await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 12000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.port === String(port), { timeout: 12000 }); await sleep(3500); return dates(await says()); });
    await s.step('Account', async () => { await s.page.goto(`${st.url}/you`); await sleep(2000); return dates(await says()); });
    await s.step('The email', async () => dates(mail(from)));
    await s.step('Stops paying', async () => { const n = st.log.length; await s.page.locator('button:visible').filter({ hasText: /Stop paying/ }).first().click(); await sleep(1200); const sure = dates(await says()); const yes = s.page.locator('dialog[open] button:visible').filter({ hasText: /Stop/ }); if (await yes.count()) await yes.first().click(); await sleep(2500); return `asked: ${sure} || after: ${dates(await says())} || email: ${dates(mail(n))}`; });
    s.end('look', 'the days it names');
  });
  await st.stop();
};
await together(
  () => pays('leap-day', 'Leah, born on 29 February, joins and pays on their birthday', 8800, '2028-02-29T11:00:00Z'),
  () => pays('the-31st', 'Sam pays on 31 January, before a leap February', 8810, '2028-01-31T11:00:00Z')
);
await finish(out); process.exit(0);
