// A visit that only looks: the end of a sent reel as it is, and with one thing changed at a time in the browser, live. Nothing is made.
/* global document */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const WORDS = 'Free. No sign-up. Ready in about a minute.';
const small = `<span data-try style="display:block;font:600 1rem/1.35 Lexend,sans-serif;color:#fdf6e3;max-width:19em">`;
const CHANGES = {
  now: () => {},
  words: ([small, WORDS]) => document.querySelector('#watch .reel-end-do').insertAdjacentHTML('afterend', `${small}${WORDS}</span>`),
  turn: ([small]) => {
    const end = document.querySelector('#watch .reel-end');
    end.querySelector('p').textContent = 'Your turn.';
    end.querySelector('.reel-end-do').innerHTML = `<a class="btn btn-paper" style="width:100%">Why do cats always land on their feet?</a><a class="btn btn-paper" style="width:100%">How do you spot a fake email?</a><a class="btn btn-gold">Ask my own</a>`;
    end.querySelector('.reel-end-do').insertAdjacentHTML('afterend', `${small}Free. No sign-up.</span>`);
  }
};
for (const [name, engine, look] of [['iphone', webkit, devices['iPhone 13']], ['android', chromium, devices['Pixel 7']], ['laptop', chromium, { viewport: { width: 1366, height: 657 } }]]) {
  const browser = await engine.launch();
  for (const [change, make] of Object.entries(CHANGES)) {
    const context = await browser.newContext({ ...look, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    await page.goto(`${site}/r/G8a0ZQ94uCg6uGhiqAwxiw`);
    await page.waitForTimeout(2500);
    await page.evaluate(make, [small, WORDS]);
    await page.locator('#watch .reel-big').click();
    for (let i = 0; i < 12 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.waitForTimeout(700); await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); }
    await page.waitForTimeout(1500);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${out}/${name}-4-end-${change}.png` });
    if (change === 'now') { await page.locator('#watch .reel-end [data-own]').click(); await page.waitForTimeout(1800); await page.screenshot({ path: `${out}/${name}-5-own.png` }); }
    await context.close();
  }
  await browser.close();
}
