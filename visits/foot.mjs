// The keys under a reel somebody made, while its lines are read and after, as main has them (8791) and as they are now (8792)
import { SIZES, launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
for (const w of [540, 560, 600, 640, 680, 720]) SIZES[w] = { viewport: { width: w, height: 960 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const keys = (page) => page.evaluate(() => { const row = document.querySelector('.watch-foot > .row'), one = (b) => { const r = b.getBoundingClientRect(); return `${b.innerText.replace(/\n/g, ' ').slice(0, 12)}@${Math.round(r.left)},${Math.round(r.top + scrollY)} ${Math.round(r.width)}x${Math.round(r.height)}`; }; return { row: Math.round(row.getBoundingClientRect().width), high: Math.round(row.getBoundingClientRect().height), keys: [...row.querySelectorAll('button')].filter((b) => b.checkVisibility?.({ visibilityProperty: true })).map(one), wide: document.documentElement.scrollWidth - innerWidth }; });
const see = async (page, name) => { await page.evaluate(() => { const r = document.querySelector('.watch-foot').getBoundingClientRect(); scrollTo(0, r.top + scrollY - innerHeight * 0.55); }); await wait(300); console.log(name, JSON.stringify(await keys(page))); await page.screenshot({ path: `${out}/${name}.png` }); };
const one = async (size, kind, ask, what, big) => {
  const name = `${kind}-${size}${what}${big ? '-big' : ''}`, { context, page } = await open(browser, size, big ? { comfort: { font: 'opendyslexic', size: '3', space: '3' } } : {});
  try {
    await page.goto(`http://localhost:${kind === 'was' ? 8791 : 8792}/`, { waitUntil: 'load' }); await wait(400);
    await page.locator('#make textarea').first().fill(ask); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    if (!what) { await page.waitForFunction(() => !document.querySelector('.watch-foot [data-send-it]').hidden, null, { timeout: 60000, polling: 50 }); if (await page.evaluate(() => 'coming' in document.getElementById('watch-keep').dataset)) await see(page, `${name}-reading`); else console.log(name, 'was ready before it was looked at'); }
    await page.waitForFunction(() => { const b = document.getElementById('watch-keep'); return !b.hidden && !('coming' in b.dataset); }, null, { timeout: 90000 }); await wait(500); await see(page, name);
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const jobs = [];
for (const size of [320, 390, 540, 560, 600, 640, 680, 720, 820, 1280]) for (const kind of ['was', 'now']) jobs.push([size, kind, 'why do cats purr', '']);
for (const size of [390, 680, 1280]) for (const kind of ['was', 'now']) jobs.push([size, kind, 'my uncle keeps coming into my room', '-away']);
for (const size of [390, 680, 1280]) for (const kind of ['was', 'now']) jobs.push([size, kind, 'why do cats purr', '', true]);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await one(...jobs.shift()); }));
await browser.close();
