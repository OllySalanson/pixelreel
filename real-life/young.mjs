// Six years old, and a birthday that comes once in four years; a voice that is slow; and what a class would print on paper.
import { ask, AS_LIVE, clockAt, finish, LAPTOP, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const TABLET = { viewport: { width: 820, height: 1106 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: PHONE.userAgent };
const now = (s) => s.page.evaluate(() => `${document.querySelector('#watch .reel-time')?.innerText ?? ''} "${(document.querySelector('#watch .reel-words')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 90)}"`);
await together(
  () => story('six-years-old', { who: 'Ivy, six, reads with her finger at 60 words a minute, and spells as it sounds', out, url: here.url, device: TABLET }, async (s) => {
    await s.step('Opens the site, and asks as she spells', async () => { await s.page.goto(here.url); await sleep(1500); await ask(s.page, 'wy do cats pur'); await s.page.waitForURL(/\/r\//, { timeout: 15000 }); await sleep(6000); return s.look(); });
    await s.step('Is there a slower voice, or bigger words: opens Aa', async () => { await s.page.goto(made.url); await sleep(1500); const aa = s.page.locator('button:visible, a:visible').filter({ hasText: /Easier reading|^Aa/ }).first(); if (!(await aa.count())) return 'no Easier reading on a sent reel'; await aa.click(); await sleep(900); return s.page.evaluate(() => (document.querySelector('dialog[open]') ?? document.querySelector('[data-comfort], .comfort:not([hidden])'))?.innerText.replace(/\s+/g, ' ').slice(0, 700)); });
    await s.step('Chooses the slowest', async () => { const slow = s.page.locator('label:visible, button:visible').filter({ hasText: /^(Slower|Slowest|Slow|Wait for me)/ }); const said = await slow.allInnerTexts(); if (said.length) await slow.last().click(); await sleep(500); return `${JSON.stringify(said)} ${await s.page.evaluate(() => JSON.stringify(document.documentElement.dataset))}`.slice(0, 500); });
    await s.step('Watches: a line each three seconds', async () => { await s.page.keyboard.press('Escape'); await sleep(500); await s.page.locator('#watch .reel-big').click(); const rows = []; for (let i = 0; i < 11; i++) { await sleep(3000); rows.push(await now(s)); } return rows.join(' | '); });
    s.end('look', 'how long she has for each line');
  }),
  () => story('leap-day', { who: 'Leah, born on 29 February, on her birthday in 2028; and what her month is then', out, url: here.url, device: PHONE, offset: 0, setup: clockAt(Date.UTC(2028, 1, 29, 12, 0, 0)), film: false }, async (s) => {
    await s.step('Signs in, and looks at her account', async () => { await signIn(s, 'leah@example.org'); await s.page.goto(`${here.url}/you`); await sleep(2000); return s.page.evaluate(() => `${new Date().toDateString()} | ${document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 500)}`); });
    await s.step('Buys a month', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1200); await s.page.locator('button:has-text("Choose Small")').click(); await sleep(1200); return s.page.evaluate(() => (document.querySelector('dialog[open]')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 500)); });
    s.end('look', 'the days it names');
  }),
  () => story('on-paper', { who: 'Miss Okoro prints things for a child with no tablet', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    for (const [name, path] of [['front', '/'], ['reel', new URL(made.url).pathname], ['prices', '/plans'], ['how', '/how'], ['terms', '/terms'], ['privacy', '/privacy']]) await s.step(`Prints ${name}`, async () => {
      await s.page.goto(`${here.url}${path}`); await sleep(1500); const { writeFileSync } = await import('node:fs'); const pdf = await s.page.pdf({ format: 'A4' }); writeFileSync(join(out, `paper-${name}.pdf`), pdf);
      await s.page.emulateMedia({ media: 'print' }); const shows = await s.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 260)); await s.page.emulateMedia({ media: null });
      return `${(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length} pages: ${shows}`;
    });
    s.end('look', 'what comes out of the printer');
  })
);
await finish(out); await here.stop(); process.exit(0);
