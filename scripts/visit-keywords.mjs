// The first screen with two of its keys in other words, painted on the still: what each says of itself
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), c = await chromium.launch();
for (const [w, h] of [[412, 780], [390, 664], [1366, 650], [360, 640]]) for (const way of ['a', 'b']) {
  const phone = w < 700, context = await c.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', bypassCSP: true });
  await context.route(/google|doubleclick/, (r) => r.abort());
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto(site, { waitUntil: 'load' }); await wait(1500);
  console.log(`KEYWORDS ${way} ${w}x${h}: ${await page.evaluate((way) => {
    const voice = document.querySelector('#mynotes-voice'), turn = document.querySelector('#mynotes-turn');
    if (way !== 'a') {
for (const said of document.querySelectorAll('.mynotes-voice > .sr-only')) said.textContent = 'Voice: ';
      const more = document.createElement('span'); more.textContent = way === 'b' ? 'More' : 'Swap';
      Object.assign(turn.style, { display: 'inline-flex', alignItems: 'center', width: 'auto', paddingInlineEnd: '0.5rem', font: 'inherit', color: 'inherit' });
      turn.append(more);
    }
    const line = turn.parentElement.getBoundingClientRect();
    return `${document.querySelector('.mynotes-voice.in-row')?.innerText} | ${turn.parentElement.innerText.replace(/\n/g, ' / ')} | row ${Math.round(line.height)} high`;
  }, way)}`);
  await wait(200); await page.screenshot({ path: `${out}/${way}-${w}x${h}.jpg`, type: 'jpeg', quality: 72, scale: 'css' });
  await context.close();
}
process.exit(0);
