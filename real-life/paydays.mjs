// The next payment's day, after it was mended to be one day everywhere: evenings in America, the night the clocks change, New Year's Eve in New York, and
// somebody who buys in one country and opens it in another. The service's clock and the page's are both set to the day. What every page and email says.
import { AS_LIVE, clockAt, finish, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], later = new URL('./later.mjs', import.meta.url).href;
const pays = async (name, who, port, day, zone, locale = 'en-US', abroad = null) => {
  const st = await stand(port, { ...AS_LIVE, LATER_AT: day, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }, { preload: later });
  await story(name, { who, out, url: st.url, device: PHONE, context: { timezoneId: zone, locale }, film: false, setup: clockAt(day) }, async (s) => {
    const dates = (words) => [...new Set(words.match(/[^.!?|]*\b\d{1,2}[ \u00a0](?:January|February|March|April|May)\b[^.!?|]*|[^.!?|]*\b(?:January|February|March|April|May) \d{1,2}\b[^.!?|]*/g) ?? [])].map((w) => w.trim()).join(' | ') || `no day named: ${words.slice(0, 200)}`;
    const says = () => s.page.evaluate(() => `${(document.querySelector('dialog[open]')?.innerText ?? '')} | ${document.querySelector('main')?.innerText ?? document.body.innerText}`.replace(/\s+/g, ' '));
    const mail = (from) => st.log.slice(from).join('\n').replace(/\s+/g, ' ');
    await s.step('Joins', async () => { await signIn(s, `${name}@example.org`); await sleep(1500); return s.page.evaluate(() => new Date().toDateString()); });
    await s.step('Before paying', async () => { await s.page.goto(`${st.url}/plans`); await sleep(1500); await s.page.locator('button:has-text("Choose Small")').click(); await sleep(1500); return dates(await says()); });
    const from = st.log.length;
    await s.step('Pays', async () => { await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 12000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.port === String(port), { timeout: 12000 }); await sleep(3500); return dates(await says()); });
    await s.step('Account', async () => { await s.page.goto(`${st.url}/you`); await sleep(2000); return dates(await says()); });
    await s.step('The email', async () => dates(mail(from)));
    if (abroad) await s.step(`Lands in ${abroad}, and opens the account on a laptop there`, async () => { const c = await s.page.context().browser().newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: abroad }); await clockAt(day)(c); await c.addCookies(await s.page.context().cookies()); const p = await c.newPage(); await p.goto(`${st.url}/you`); await sleep(2200); const you = dates(await p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' '))); await p.goto(`${st.url}/plans`); await sleep(1500); await p.locator('button:has-text("Choose Big")').click(); await sleep(1200); const big = dates(await p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' '))); const n = st.log.length; await p.locator('#till-go').click(); await sleep(4500); const after = dates(await p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' '))); await c.close(); return `account: ${you} || choosing Big: ${big} || after: ${after} || email: ${dates(mail(n))}`; });
    if (abroad) await s.step('Back on the phone', async () => { await s.page.goto(`${st.url}/you`); await sleep(1800); return dates(await says()); });
    await s.step('Stops paying', async () => { const n = st.log.length; await s.page.locator('button:visible').filter({ hasText: /Stop paying/ }).first().click(); await sleep(1200); const sure = dates(await says()); const yes = s.page.locator('dialog[open] button:visible').filter({ hasText: /Stop/ }); if (await yes.count()) await yes.first().click(); await sleep(2500); return `asked: ${sure} || after: ${dates(await says())} || email: ${dates(mail(n))}`; });
    s.end('look', 'the days it names');
  });
  await st.stop();
};
await together(
  () => pays('denise', 'Denise, Los Angeles, half past five on 30 January', 8800, '2027-01-31T01:30:00Z', 'America/Los_Angeles', 'en-US', 'Europe/London'),
  () => pays('ruth', 'Ruth, Leeds, ten to midnight the night the clocks change', 8810, '2027-03-27T23:50:00Z', 'Europe/London', 'en-GB'),
  () => pays('honolulu', 'Kai, Honolulu, eight in the evening on 31 January', 8820, '2027-02-01T06:00:00Z', 'Pacific/Honolulu'),
  () => pays('new-york', 'Tasha, New York, eight on New Year\'s Eve', 8830, '2027-01-01T01:00:00Z', 'America/New_York', 'en-US', 'Europe/London')
);
await finish(out); process.exit(0);
