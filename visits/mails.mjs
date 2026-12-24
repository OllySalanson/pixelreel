// Each email about money as a phone shows it, opened; and two of them with a line more, for whoever takes it for a trick. A visit, never merged.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { createLetters } from '../../new/service/letters.mjs';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, day = 86_400_000, now = Date.now();
const letters = createLetters({ baseUrl: site, free: { most: 5, period: 'month' }, seller: { name: 'The Flow Stand', email: 'hello@pixelreel.pro' }, who: true });
const all = {
  signin: letters.signIn({ number: '482913', link: `${site}/you#in` }), paid: letters.paid({ plan: 'Small', taken: '£2', price: '£2', count: 20, next: now + 31 * day, refund: now + 14 * day, zone: 'Europe/London' }),
  failed: letters.failed({ plan: 'Small', price: '£2', left: 3, holds: now + 7 * day, count: 20, zone: 'Europe/London' }), asks: letters.failed({ plan: 'Small', price: '£2', left: 3, holds: now + 7 * day, count: 20, asks: true, zone: 'Europe/London' }),
  stopped: letters.stopped({ until: now + 31 * day, refund: now + 14 * day, zone: 'Europe/London' }), ended: letters.ended({ plan: 'Small', price: '£2' })
};
const P = (words) => `<p style="margin:0 0 14px;font-family:Verdana,Arial,sans-serif;font-size:16px;line-height:1.5;color:#454f68;">${words}</p>`, end = /(<\/td><\/tr><\/table>)(\s*<p style="margin:0 0 14px;)/;
const site_ = 'Or go to pixelreel.pro yourself, and open Your account.', card = (html) => html.replace('We could not take £2 for Small.', 'We could not take £2 for Small from your card ending 4242.').replace('It has not let us take £2 for Small yet.', 'It has not let us take £2 for Small from your card ending 4242 yet.');
const more = { today: (html) => html, yourself: (html) => html.replace(end, `$1${P(site_)}$2`), card, both: (html) => card(html).replace(end, `$1${P(site_)}$2`) };
// the bank's question again, with whose money it is first: two wordings
const said = (title, line) => (html) => more.both(html).replace(/Your bank wants to check it is you\.(?=<\/h1>)/, title).replace('It has not let us take £2 for Small from your card ending 4242 yet.', line);
const asks = { named: ['Pixel Reel: your bank wants a yes for £2', said('Your bank wants a yes for £2.', 'It has not let us take £2 for Small from your card ending 4242 yet.')], ours: ['Your £2 for Pixel Reel has not gone through', said('Your £2 has not gone through.', 'Your bank wants to check it is you before we take £2 for Small from your card ending 4242.')] };
const browser = await chromium.launch(), escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
for (const [name, mail] of Object.entries(all)) for (const way of name === 'asks' ? ['today', 'both', 'named', 'ours'] : name === 'failed' ? Object.keys(more) : ['today']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), dir = `${out}/${way}-${name}`; mkdirSync(dir, { recursive: true });
  const html = (more[way] ?? asks[way][1])(mail.html).replaceAll('localhost:8900', 'pixelreel.pro').replaceAll('http://pixelreel.pro/site', `${site}/site`).replaceAll('https://pixelreel.pro/site', `${site}/site`);
  if (asks[way]) { mail.subject = asks[way][0]; if (!html.includes(/ours/.test(way) ? 'has not gone through.<' : 'a yes for £2.<')) throw new Error(`${way}: title`); }
  if (way !== 'today' && html === mail.html) throw new Error(`${way} ${name}: nothing added`);
  await page.goto(`${site}/health`); await page.setContent(`<body style="margin:0;background:#fff;font-family:Roboto,Arial,sans-serif;color:#202124"><h2 style="margin:0;padding:18px 16px 10px;font-size:22px;font-weight:400;line-height:1.3">${mail.subject}</h2><div style="display:flex;gap:12px;align-items:center;padding:6px 16px 14px"><span style="display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#5f6368;color:#fff;font-size:20px">P</span><span><b style="font-size:16px">Pixel Reel</b><br><span style="font-size:13px;color:#5f6368">hello@pixelreel.pro to me</span></span></div><iframe style="display:block;width:100%;height:1100px;border:0" srcdoc="${escape(html)}"></iframe></body>`);
  await page.waitForTimeout(900); await page.screenshot({ path: `${dir}/page.png`, fullPage: true, clip: { x: 0, y: 0, width: 390, height: 1100 } });
  writeFileSync(`${dir}/page.json`, JSON.stringify({ scale: 2, words: [] })); console.log(`${way} ${name}: "${mail.subject}"`); await page.close();
}
await browser.close();
