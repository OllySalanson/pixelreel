// A printed reel with who to ring on it: how many sheets of paper, and how it looks
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`RINGPAPER ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 900)}`), c = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const page$ = 'The official page: Paracetamol for adults, NHS. https://www.nhs.uk/medicines/paracetamol-for-adults/', unread = 'Nobody has checked this reel yet.';
const CASES = { medicine: [['sheet-unchecked', unread], ['sheet-ring', 'Ask a pharmacist. 111 for advice. 999 in danger.'], ['sheet-page', page$]],
  gas: [['sheet-unchecked', unread], ['sheet-ring', 'Go outside. Then ring, free. 0800 111 999.'], ['sheet-page', 'The official page: Gas and carbon monoxide emergencies, HSE. https://www.hse.gov.uk/gas/domestic/emergencies.htm']],
  home: [['sheet-ring', 'In danger now? Call 999. National Domestic Abuse Helpline: 0808 2000 247. Childline: 0800 1111. Samaritans: 116 123.']],
  homegb: [['sheet-ring', 'In danger now? Call 999. National Domestic Abuse Helpline: 0808 2000 247. Not in England? Wales: 0808 80 10 800. Scotland: 0800 027 1234. Northern Ireland: 0808 802 1414. Childline: 0800 1111. Samaritans: 116 123.']] };
for (const name of ['blue-sky', 'cup-of-tea', 'electric-wire', 'bigger-infinities']) for (const font of ['lexend', 'opendyslexic']) {
  const context = await c.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', bypassCSP: true }); await context.route(/google|doubleclick/, (r) => r.abort());
  await context.addInitScript((look) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify(look)); }, { font });
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); const res = await page.goto(`/watch/${name}`, { waitUntil: 'load' }); if (!res.ok()) { say(name, res.status()); await context.close(); continue; }
  await page.locator('#sheet:not([hidden]) .step').first().waitFor({ timeout: 30000 }).catch(() => {}); await wait(1200);
  const sheets = async () => { const all = []; for (const format of ['Letter', 'A4']) { const pdf = await page.pdf({ format, margin: { top: '0.4in', bottom: '0.4in', left: '0.4in', right: '0.4in' } }); all.push(`${format} ${(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length}`); } return all.join(', '); };
  const put = (lines) => page.evaluate((lines) => { const at = document.querySelector('.sheet-made'), box = document.getElementById('sheet-official') ?? at.appendChild(Object.assign(document.createElement('span'), { className: 'sheet-official', id: 'sheet-official' })); box.replaceChildren(...lines.map(([className, textContent]) => Object.assign(document.createElement('span'), { className, textContent }))); }, lines);
  await put([]); const told = [`as it was ${await sheets()}`];
  for (const [what, lines] of Object.entries(CASES)) { await put(lines); told.push(`${what} ${await sheets()}`);
    if (name === 'cup-of-tea') { await page.emulateMedia({ media: 'print' }); await page.setViewportSize({ width: 718, height: 1000 }); await wait(300); const top = await page.locator('#sheet').evaluate((el) => { el.scrollIntoView(); return true; }); await page.screenshot({ path: `${out}/${font}-${what}.jpg`, type: 'jpeg', quality: 60 }); await page.emulateMedia({ media: null }); await page.setViewportSize({ width: 1280, height: 900 }); } }
  say(`${name}, ${await page.locator('#sheet-list .step').count()} scenes, ${font}`, told.join(' | ')); await context.close(); }
await c.close(); process.exit(0);
