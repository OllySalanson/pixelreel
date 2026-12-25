// Bigger letters, wider room or other letters chosen half way down a page: is what was being read still under the bar?
import { chromium, firefox, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`PLACE ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 700)}`), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const PICKS = { biggest: [['size', '3']], roomy: [['space', '3']], dyslexic: [['font', 'opendyslexic']], all: [['font', 'opendyslexic'], ['size', '3'], ['space', '3']] };
for (const [name, kind] of Object.entries({ webkit, chromium, firefox })) {
  const c = await kind.launch();
  for (const [w, h] of [[390, 664], [1280, 800]]) for (const path of ['/privacy', '/how']) {
    const context = await c.newContext({ viewport: { width: w, height: h }, ...(w < 500 && name !== 'firefox' ? { hasTouch: true, isMobile: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' });
    await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    for (const [pick, choices] of Object.entries(PICKS)) {
      const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message));
      try {
        await page.goto(path, { waitUntil: 'load' }); await wait(900);
        // a paragraph more than half way down, brought under the bar as a finger would leave it
        const was = await page.evaluate(() => { const all = [...document.querySelectorAll('main p, main li')].filter((e) => e.offsetHeight > 20 && e.innerText.trim().length > 40), one = all[Math.floor(all.length * 0.6)]; one.dataset.mark = '1'; const bar = document.querySelector('.top').getBoundingClientRect(); scrollBy({ top: one.getBoundingClientRect().top - Math.max(0, bar.bottom) - 6, behavior: 'instant' }); return `${'onscrollend' in window ? 'says scrollend' : 'no scrollend'}, reading "${one.innerText.trim().slice(0, 50)}"`; });
        await wait(700);
        const at = () => page.evaluate(() => { const one = document.querySelector('[data-mark]').getBoundingClientRect(), bar = Math.max(0, document.querySelector('.top').getBoundingClientRect().bottom); return Math.round(one.top - bar); });
        const before = await at();
        await page.evaluate(() => { [...document.querySelectorAll('[data-open="comfort"]')].find((e) => e.offsetWidth)?.click(); }); await wait(500);
        const open = await page.evaluate(() => Boolean(document.querySelector('dialog#comfort[open]')));
        for (const [what, value] of choices) { await page.evaluate(([what, value]) => { document.querySelector(`#comfort input[name="${what}"][value="${value}"]`).click(); }, [what, value]); await wait(250); }
        await wait(900); await page.evaluate(() => document.querySelector('#comfort [data-close], #comfort .panel-close, #comfort button[value]')?.click()); await page.keyboard.press('Escape'); await wait(500);
        const after = await at();
        say(`${name} ${w} ${path} ${pick}`, `${Math.abs(after - before) > 60 ? 'LOST' : 'kept'}: ${before} under the bar before, ${after} after (panel ${open ? 'opened' : 'NOT OPENED'}; ${was})`);
        if (pick === 'biggest' && name === 'webkit' && path === '/privacy') await page.screenshot({ path: `${out}/${name}-${w}.jpg`, type: 'jpeg', quality: 60, scale: 'css' });
      } catch (e) { say(`${name} ${w} ${path} ${pick}`, `could not: ${e.message.split('\n')[0]}`); }
      await page.close();
    }
    await context.close();
  }
  await c.close();
}
process.exit(0);
