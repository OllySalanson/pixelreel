// The first eight seconds of the home page, and what each likely first press gives, on a phone and on a laptop.
// Each press is a visitor of its own, so none is hurried by the one before it.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const KINDS = {
  phone: { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1366, height: 650 }, deviceScaleFactor: 1 }
};
const browser = await chromium.launch();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const visits = [], first = [];
for (const [kind, shape] of Object.entries(KINDS)) {
  const node = (name, walk) => visits.push(Object.assign(async () => {
    const dir = `${out}/${kind}/${name}`;
    await mkdir(dir, { recursive: true });
    const context = await browser.newContext({ ...shape, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    let from = Date.now();
    const press = (what) => (shape.hasTouch ? page.tap(what) : page.click(what));
    // frames at so many seconds from the last press, each named by when it was really taken
    const frames = async (...seconds) => {
      for (const at of seconds) {
        await sleep(Math.max(0, from + at * 1000 - Date.now()));
        const took = ((Date.now() - from) / 1000).toFixed(1).padStart(4, '0');
        await page.screenshot({ path: `${dir}/${String(count++).padStart(2, '0')}-at-${took}s.png` });
      }
    };
    let count = 0;
    const mark = () => { from = Date.now(); };
    try {
      await walk({ page, press, frames, mark, kind, goto: async (path = '/') => { mark(); await page.goto(site.replace(/\/$/, '') + path, { waitUntil: 'commit' }); } });
      console.log(kind, name, 'done', count, page.url().replace(site, ''));
    } catch (fault) {
      console.log(kind, name, 'FAILED', fault.message.split('\n')[0]);
      await page.screenshot({ path: `${dir}/failed.png` }).catch(() => {});
    }
    await context.close();
  }, { called: name }));

  first.push(visits.length);
  node('start', async ({ goto, frames }) => { await goto(); await frames(0.6, 1.5, 3, 5, 8); await frames(10, 12, 14); });
  node('peek', async ({ page, goto, press, frames, mark }) => {
    await goto(); await page.waitForLoadState('load'); await sleep(2000);
    await press('.hero-peek button'); mark();
    await frames(1, 4, 9, 16, 25, 52);
  });
  for (const [name, words] of [['popcorn', 'Why does popcorn pop?'], ['songs', 'Why do songs get stuck in your head?'], ['fireflies', 'How do fireflies glow?'], ['jams', 'Why do traffic jams come from nowhere?']]) {
    node(`try-${name}`, async ({ page, goto, frames, mark, press }) => {
      await goto(); await page.waitForLoadState('load'); await sleep(2000);
      const one = page.locator('button[data-try-note]', { hasText: words });
      if (!(await one.isVisible())) { console.log(kind, name, 'not on the first list'); return; }
      await (shape.hasTouch ? one.tap() : one.click()); mark(); let pressed = Date.now();
      await frames(0.8);
      await sleep(1500);
      if (!/\/r\//.test(page.url())) {
        await frames(2.5);
        await press('#mynotes-make'); mark(); pressed = Date.now();
        await page.waitForURL(/\/r\//, { timeout: 20000 }).catch(() => {});
      }
      console.log(kind, name, /\/r\//.test(page.url()) ? 'plays at one tap' : 'DID NOT PLAY', page.url().replace(site, ''), `${Date.now() - pressed} ms`);
      await frames(...(name === 'popcorn' ? [2, 5, 10, 17, 26, 54] : [2, 5, 10, 17, 26]));
      if (name === 'popcorn') {
        const send = page.getByRole('button', { name: /^Send it/ }).first();
        await (shape.hasTouch ? send.tap() : send.click()); mark();
        await frames(1.5);
      }
    });
  }
  node('type', async ({ page, goto, frames, mark, press }) => {
    await goto(); await page.waitForLoadState('load'); await sleep(1500);
    await press('#mynotes-box');
    await page.keyboard.type('Why do dogs tilt their heads?', { delay: 40 });
    mark(); await frames(0.6);
    await press('#mynotes-make'); mark();
    await frames(2, 7, 13);
  });
  node('scroll', async ({ page, goto, frames, mark }) => {
    await goto(); await page.waitForLoadState('load'); await sleep(1500);
    for (let i = 1; i <= 4; i++) { await page.evaluate((by) => scrollBy(0, by), Math.round(shape.viewport.height * 0.85)); mark(); await frames(1.8); }
  });
  node('how', async ({ goto, frames }) => { await goto('/how'); await frames(3); });
  node('voice', async ({ page, goto, frames, mark }) => {
    await goto(); await page.waitForLoadState('load'); await sleep(1500);
    const key = page.locator('.mynotes button', { hasText: 'Imogen' }).first();
    await (shape.hasTouch ? key.tap() : key.click()); mark(); await frames(1.2);
  });
  node('others', async ({ page, goto, frames, mark, press }) => {
    await goto(); await page.waitForLoadState('load'); await sleep(1500);
    await press('.mynotes-turn, #mynotes-turn, .mynotes-try button[aria-label]').catch(() => {}); mark(); await frames(1.2);
  });
  if (kind === 'phone') node('menu', async ({ page, goto, frames, mark }) => {
    await goto(); await page.waitForLoadState('load'); await sleep(1500);
    await page.getByRole('button', { name: 'Menu' }).tap(); mark(); await frames(1);
  });
}
const starts = visits.filter((_, i) => first.includes(i)), rest = visits.filter((_, i) => !first.includes(i));
for (const one of starts) await one();
await Promise.all([0, 1, 2, 3].map(async () => { while (rest.length) await rest.shift()(); }));
await browser.close();
