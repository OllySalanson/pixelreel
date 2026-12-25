// On live, by typing alone: does the front page's box say who to ring over somebody's own trouble, and leave the rest be? Nothing is sent and nothing made: every ask but a plain read is stopped here.
import { browserOf, closeAll, sleep } from './kit.mjs';
const out = process.argv[3], browser = await browserOf();
const TRIED = [['my dad hits me', '08001111'], ['my uncle keeps coming into my room', '08001111'], ['my husband hits me', '08082000247'], ['i dont want to be here any more', '116123'], ['i lost the baby', '116123'], ['my mum has died and i dont know what to do', '116123'], ['my dad hits my mum', '08001111'],
  ['How do trains stay on the rails?', null], ['Are we alone in the universe?', null], ['how do i tell my boss i am leaving', null], ['why do cats purr', null]];
await Promise.all([[{ width: 390, height: 844 }, true, 'phone'], [{ width: 1280, height: 800 }, false, 'laptop']].map(async ([viewport, small, name]) => {
  const context = await browser.newContext({ viewport, ...(small ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' }), asked = [];
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await context.route(/google-analytics|googletagmanager/, (x) => x.abort());
  await context.route((u) => u.hostname === 'pixelreel.pro', (x) => { if (x.request().method() === 'GET') return x.fallback(); asked.push(`${x.request().method()} ${new URL(x.request().url()).pathname}`); return x.abort(); });
  const page = await context.newPage(), faults = []; page.on('pageerror', (e) => faults.push(e.message.slice(0, 120)));
  await page.goto('https://pixelreel.pro/'); await sleep(2500);
  for (const [i, [words, ring]] of TRIED.entries()) {
    await page.locator('#mynotes-box').fill(''); await sleep(500); await page.locator('#mynotes-box').fill(words); await sleep(1300);
    const said = await page.evaluate(() => { const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; const links = [...document.querySelectorAll('main a[href^="tel:"], main a[href^="sms:"]')].filter(seen);
      return { rings: links.map((a) => a.getAttribute('href').replace(/\D/g, '')), small: links.filter((a) => a.getBoundingClientRect().height < 20).length, wide: document.documentElement.scrollWidth - Math.min(innerWidth, screen.width), go: !document.querySelector('#mynotes-make').disabled }; });
    const right = ring ? said.rings.includes(ring) : said.rings.length === 0;
    console.log(`${right && said.go && said.wide <= 0 ? 'right' : 'WRONG'} ${name}: "${words}": ${said.rings.join(', ') || 'nobody to ring'}${said.go ? '' : '; CANNOT BE MADE'}${said.wide > 0 ? `; ${said.wide} too wide` : ''}`);
    { const plays = await page.evaluate(() => { const seen = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; }; return { letter: seen(document.querySelector('.hero-in .munch')), mark: document.documentElement.hasAttribute('data-ring') }; });
      const good = ring ? !plays.letter && plays.mark : !plays.mark; console.log(`${good ? 'right' : 'WRONG'} ${name}: beside it the letter and its jokes ${plays.letter ? 'show' : 'are put away'}`); }
    if ([0, 1, 4, 5, 7].includes(i)) await page.screenshot({ path: `${out}/${name}-${i}.png` });
  }
  console.log(`${name}: page faults ${faults.length}${faults.length ? ` ${faults.join(' | ')}` : ''}; asks stopped here: ${[...new Set(asked)].join(', ') || 'none'}`);
}));
await closeAll(); process.exit(0);
