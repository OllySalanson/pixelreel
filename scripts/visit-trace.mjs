// A visit: "Ask your own" pressed in Safari's engine, one page at a time, with every scroll the page asks for written down, and where the page is every tenth of a second.
import { webkit } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await webkit.launch();
const run = async (n, name, way) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript((now) => {
    localStorage.setItem('pixelreel-count', 'off'); window.asked = []; window.zero = 0;
    for (const [on, call] of [[Element.prototype, 'scrollIntoView'], [window, 'scrollTo'], [window, 'scrollBy'], [HTMLElement.prototype, 'focus']]) { const was = on[call]; on[call] = function (...a) { if (window.zero) window.asked.push(`${Math.round(performance.now() - window.zero)}ms ${call} ${this.id || this.className || ''} ${JSON.stringify(a)}`.slice(0, 110)); if (now && call === 'scrollIntoView' && a[0]?.behavior === 'smooth') a = [{ ...a[0], behavior: 'instant' }]; return was.apply(this, a); }; }
  }, way === 'instant');
  const page = await context.newPage(); page.setDefaultTimeout(15000); await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(1500);
  const key = way === 'strip' ? page.locator('.strip-yours a[href="#mynotes-box"]:visible, .strip a[href="#mynotes-box"]:visible').first() : page.locator('.answer-own a');
  if (way === 'strip' && !(await key.count())) { console.log('TRACE no key in the strip'); await context.close(); return; }
  await page.evaluate(() => { document.addEventListener('click', () => { window.zero = performance.now(); window.at = []; const t = setInterval(() => window.at.push(`${Math.round(scrollY)}/${document.documentElement.scrollHeight}/${document.documentElement.dataset.make}`), 100); setTimeout(() => clearInterval(t), 3000); }, { capture: true, once: true }); });
  await key.tap(); await page.waitForTimeout(3300);
  const { at, asked, top } = await page.evaluate(() => ({ at: window.at, asked: window.asked, top: Math.round(document.getElementById('mynotes-box').getBoundingClientRect().top) }));
  console.log(`TRACE ${n} ${way} ${name.slice(0, 8)}: ${top > 0 && top < 620 ? 'IN SIGHT' : 'LOST'} box ${top}; ${at.filter((x, i) => x !== at[i - 1]).join(' ')} | ${asked.join(' ; ')}`); await context.close();
};
const VEND = 'how-do-vending-machines-know-a-coin', DWP = 'why-does-dwp-say-i-owe-money';
let n = 0; for (const [name, way] of [[VEND, 'row'], [DWP, 'row'], ['blue-sky', 'row'], [VEND, 'row'], [DWP, 'row'], ['blue-sky', 'row'], [VEND, 'instant'], [DWP, 'instant'], ['blue-sky', 'instant'], [VEND, 'instant'], [DWP, 'strip'], [VEND, 'row']]) try { await run(++n, name, way); } catch (f) { console.log(`TRACE WRONG ${n} ${way}: ${f.message.split('\n')[0]}`); }
await browser.close(); process.exit(0);
