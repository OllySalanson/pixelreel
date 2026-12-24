import { launch, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), NAMES = { 8793: 'before', 8803: 'now' };
const open = async (width, height, address) => { const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 700 ? 2 : 1, isMobile: width < 700, hasTouch: width < 700, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', extraHTTPHeaders: { 'x-forwarded-for': address } }); await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } }); return { context, page: await context.newPage() }; };
const box = (page) => page.locator('#make textarea').first();
const ask = async (page, port, words) => { await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(1200); await box(page).fill(words); await wait(500); };
const line = (page) => page.evaluate(() => { const s = document.getElementById('mynotes-says'); return s ? s.textContent.trim() : null; });
let n = 10;
for (const port of [8793, 8803]) {
  const name = NAMES[port], maker = await open(1280, 800, `203.0.113.${n++}`);
  await ask(maker.page, port, 'why has my gas bill gone up'); await box(maker.page).press('Enter'); await maker.page.waitForURL(/\/r\//, { timeout: 40000 });
  const reel = new URL(maker.page.url()).pathname, link = `localhost:${port}${reel}`; await wait(9000); await maker.context.close();
  await Promise.all([['as it came', `http://${link}`, 390, 844], ['no http', link, 1280, 800], ['with www.', `www.${link}`, 390, 844], ['Look at this', `Look at this http://${link}`, 1366, 650]].map(async ([how, words, w, h], i) => {
    const { context, page } = await open(w, h, `198.51.100.${n * 10 + i}`), posts = [];
    page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/try')) posts.push(1); }); page.on('pageerror', (e) => console.log(name, how, 'FAULT', e.message));
    try {
      await ask(page, port, words); const said = await line(page); await page.screenshot({ path: `${out}/${name}-${i}-box.png` });
      await box(page).press('Enter'); await page.waitForURL(/\/r\//, { timeout: 40000 }).catch(() => {}); await wait(1500);
      const at = new URL(page.url()).pathname; await page.screenshot({ path: `${out}/${name}-${i}-after.png` });
      const list = await page.evaluate(() => JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]').length).catch(() => null);
      console.log(name, `"${how}"`, `the box said "${said}"`, at === reel ? 'OPENED THAT REEL' : `went to another: ${at}`, `asked for ${posts.length} reels`, `in Your reels: ${list}`);
      await ask(page, port, 'how do bees make honey'); const left = await box(page).inputValue(); await box(page).press('Enter'); await wait(4000);
      console.log(name, `"${how}"`, 'then a question of their own:', page.url().includes('/r/') ? 'made' : `NOT made: ${await line(page)} ${await page.evaluate(() => document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 90) ?? '')}`, left); await page.screenshot({ path: `${out}/${name}-${i}-own.png` });
    } catch (err) { console.log(name, how, 'STOPPED', err.message.split('\n')[0]); }
    await context.close();
  }));
}
await browser.close();
