// Today's guess under the box on a phone, as it is built: where it stands, a press on one of the three, the arrow round, and what is under it all the while
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`FIRSTGUESS ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 900)}`), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SHOTS = [[390, 664, {}, 'phone'], [412, 780, {}, 'phone'], [360, 640, {}, 'phone'], [320, 568, {}, 'phone'], [540, 900, {}, 'phone'], [600, 900, {}, 'phone'], [820, 1100, {}, 'tablet'], [1280, 800, {}, 'laptop'],
  [390, 780, { size: '3' }, 'big'], [390, 780, { font: 'opendyslexic', size: '3', space: '3' }, 'dyslexic'], [390, 780, { paper: 'night' }, 'night'], [320, 568, { font: 'opendyslexic', size: '3', space: '3' }, 'dyslexic']];
let pressed = -1;
for (const engine of [chromium, webkit]) {
  const c = await engine.launch(), name = engine.name();
  for (const [w, h, look, called] of SHOTS) {
    if (engine === webkit && ![390, 320].includes(w)) continue;
    const phone = w < 700, context = await c.newContext({ viewport: { width: w, height: h }, hasTouch: phone, ...(phone ? { isMobile: true, deviceScaleFactor: 2 } : {}), locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' });
    await context.route(/google|doubleclick/, (r) => r.abort());
    await context.addInitScript((look) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(look).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(look)); }, look);
    const page = await context.newPage(), at = `${name} ${called} ${w}x${h}`, file = `${out}/${name}-${called}-${w}x${h}`; page.on('pageerror', (e) => say(`${at} page error`, e.message));
    await page.goto('/', { waitUntil: 'load' }); await wait(1500);
    const told = () => page.evaluate(() => {
      const seen = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', box = (e) => { if (!seen(e)) return 'none'; const b = e.getBoundingClientRect(); return `${Math.round(b.top + scrollY)}-${Math.round(b.bottom + scrollY)}`; }, g = document.querySelector('.first-guess'), out = [];
      for (const e of g?.querySelectorAll('.first-when, .first-told > p > span, .first-asks, .first-who > span, .first-who > svg, .first-why') ?? []) if (seen(e)) { const b = e.getBoundingClientRect(), p = (e.closest('.first-who') ?? e.closest('.first-told') ?? g).getBoundingClientRect(); if (b.left < p.left - 1 || b.right > p.right + 1 || b.bottom > g.getBoundingClientRect().bottom + 1 || e.scrollWidth > e.clientWidth + 1 && e.matches('.first-why')) out.push(`${e.className.baseVal ?? e.className ?? ''} ${e.textContent.slice(0, 14)} ${Math.round(b.left - p.left)}..${Math.round(b.right - p.right)}`); }
      return `letter ${box(document.querySelector('.munch-ask'))} | guess ${box(g)} "${seen(g) ? g.querySelector('#first-says').textContent : ''}" | list ${box([...document.querySelectorAll('.mynotes-try-list > li')].find(seen))} | why ${box(g?.querySelector('.first-why'))} | wall's ${box(document.querySelector('.asked-cut > .today'))} | names ${[...g?.querySelectorAll('.first-who > span') ?? []].map((e) => getComputedStyle(e).fontSize).join(' ')} | examples ${box(document.querySelector('#examples .asked-head'))} | page ${document.documentElement.scrollHeight} | sideways ${document.documentElement.scrollWidth - innerWidth} | out ${out.join('; ') || 'none'}`; });
    say(`${at} opens`, await told());
    await page.screenshot({ path: `${file}-1.jpg`, type: 'jpeg', quality: 66, scale: 'css' });
    const key = page.locator('.first-who').nth((pressed += 1) % 3);
    if (await key.isVisible().catch(() => false)) {
      await key.scrollIntoViewIfNeeded(); await wait(400); await page.screenshot({ path: `${file}-2.jpg`, type: 'jpeg', quality: 66, scale: 'css' });
      await key.click({ timeout: 5000 }).catch((e) => say(`${at} NOT PRESSED`, e.message)); await wait(700); if (called === 'phone' && w === 390) await page.screenshot({ path: `${file}-3.jpg`, type: 'jpeg', quality: 66, scale: 'css' }); await wait(1700);
      say(`${at} guessed`, await told()); await page.screenshot({ path: `${file}-4.jpg`, type: 'jpeg', quality: 66, scale: 'css' });
      if (called === 'phone' && w === 390) {
        await page.reload({ waitUntil: 'load' }); await wait(1500); say(`${at} again`, await told());
        await page.locator('.first-why').click(); await wait(3500); say(`${at} why`, `${new URL(page.url()).pathname} ${await page.title()}`); await page.goBack({ waitUntil: 'load' }); await wait(1500);
      }
      await page.locator('#mynotes-turn').click(); await wait(900); say(`${at} arrow`, await told()); await page.screenshot({ path: `${file}-5.jpg`, type: 'jpeg', quality: 66, scale: 'css' });
      await page.locator('#mynotes-turn').click(); await wait(900); say(`${at} arrow twice`, await page.evaluate(() => [...document.querySelectorAll('.mynotes-try-list > li')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent.trim()).join(' / ')));
    }
    if (w === 390 && called === 'phone') {   // by keyboard: which one has it after a guess, and what it is read with
      const p2 = await context.newPage(); await p2.goto('/', { waitUntil: 'load' }); await wait(1200); await p2.evaluate(() => sessionStorage.clear()); await p2.reload({ waitUntil: 'load' }); await wait(1200);
      await p2.locator('.first-who').nth(2).focus(); await p2.keyboard.press('Enter'); await wait(2400);
      say(`${at} by keyboard`, await p2.evaluate(() => { const a = document.activeElement; return `${a.className} "${a.textContent}" with "${document.getElementById(a.getAttribute('aria-describedby'))?.textContent}" | the wall's: ${document.querySelector('#today-says')?.textContent}`; })); await p2.screenshot({ path: `${file}-6.jpg`, type: 'jpeg', quality: 66, scale: 'css' });
    }
    await context.close();
  }
  await c.close();
}
process.exit(0);
