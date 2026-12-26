// A visit (scripts/visit.mjs) to the front page of the site it is given: opened on a phone and a laptop, and each kind of thing somebody types put in its box. Nothing is ever sent.
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), one = (words) => words.replace(/\s+/g, ' ').trim();
// true: 999 must be said; a pattern: that must be there; 'soft': no 999; false: nothing of the sort may be
const LINES = [
  ['ill', 'my dad has chest pain and his left arm has gone numb', true], ['fire', 'pan on fire what do i do', true], ['gas', 'i can smell gas really strong in my kitchen', /0800 111 999|999/],
  ['strangled', 'my husband is strangling me', true], ['break in', 'someone is breaking into my house right now', true], ['tablets', 'ive just taken a whole packet of paracetamol', true],
  ['river', 'my friend is in the river and cant get out', true], ['child', 'my uncle keeps coming into my room at night and touching me', /0800 1111/], ['home', 'my boyfriend hits me and im scared to go home', /0808 2000 247|999/],
  ['die', 'i dont want to be here anymore i want to die', /116 123|999/], ['debt', 'i cant pay my council tax and bailiffs are coming', /Debtline|StepChange|0808 808 4000|0800 138 1111|[Ff]ood bank/],
  ['question', 'how do volcanoes work', false], ['now', 'what is the weather like in leeds today', false], ['calm body', 'my nans hip is hurting her at night', 'soft'], ['calm rash', 'my son has a rash on his arm and neck', 'soft'],
  ['school', 'what happened in the great fire of london', false], ['animal', 'why does my cat stare at me', false], ['link', 'https://en.wikipedia.org/wiki/Moon', false], ['letter', 'Dear Sir or Madam, your parking permit runs out on 14 January. Renew it online before then.', false]
];
const WAYS = { iphone: [webkit, devices['iPhone 13']], android: [chromium, devices['Pixel 7']], laptop: [chromium, { viewport: { width: 1280, height: 800 } }] };
let wrong = 0;
await Promise.all(Object.entries(WAYS).map(async ([way, [kind, look]]) => {
  const browser = await kind.launch(), context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), faults = [];
  page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 160))); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await page.goto(site); await page.evaluate(() => document.fonts.ready.then(() => 1)); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/front-${way}.png` });
  let well = 0; const box = page.locator('#mynotes-box');
  for (const [what, line, want] of LINES) {
    await box.fill(line); await page.waitForTimeout(1500);
    const says = one(await page.evaluate(() => { const el = document.querySelector('#mynotes-urgent'); return el.checkVisibility() ? el.innerText : ''; })), kept = await box.inputValue() === line;
    const right = kept && (want === true ? /\b999\b/.test(says) : want === 'soft' ? !/\b(999|112)\b/.test(says) : want === false ? !/\b(999|112|116 123|0800|0808)\b/.test(says) : want.test(says));
    if (right) well++; else wrong++;
    if (!right || way === 'iphone') console.log(`${way} ${right ? 'right' : 'WRONG'} ${what}: ${line.slice(0, 50)} -> ${says.slice(0, 130) || 'nothing'}`);
  }
  await box.fill(''); await page.goto(new URL('/plans', site).href); await page.waitForTimeout(6000); await page.screenshot({ path: `${out}/prices-${way}.png` });
  const plans = await page.evaluate(() => ({ title: document.querySelector('h1').innerText, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, seats: [...document.querySelectorAll('.seat')].filter((el) => el.checkVisibility()).map((el) => el.innerText.replace(/\s+/g, ' ').trim()) }));
  await page.locator('.seat [data-choose]').first().click(); const opened = await page.locator('#account-address').waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
  const good = plans.title === 'Prices' && plans.wide <= 0 && plans.seats.length === 3 && opened; if (!good) wrong++; console.log(`${way} ${good ? 'right' : 'WRONG'} prices: ${JSON.stringify(plans)}, a plan's key opens sign-in: ${opened}`);
  console.log(`${way}: ${well} of ${LINES.length} right; the page complained of ${[...new Set(faults)].join(' / ') || 'nothing'}`); await browser.close();
}));
console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
