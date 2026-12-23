// A visit that only looks: a sent reel's end that carries on what whoever is watching was sent, live, changed in the browser only.
/* global document */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const same = () => {
  const end = document.querySelector('#watch .reel-end');
  end.querySelector('p').textContent = 'What does YOUR cat do?';
  end.querySelector('.reel-end-do').innerHTML = `<span style="display:flex;width:100%;gap:.5rem;align-items:stretch"><span style="flex:1;background:#fffdf0;color:#141b2d;font:500 1.0625rem/1.3 Lexend,sans-serif;padding:.7rem .8rem;box-shadow:0 0 0 3px #1f4fa3;text-align:left">Why does my cat <span style="border-left:2px solid #1f4fa3"></span></span><a class="btn btn-gold" style="margin:0">Make it</a></span><a class="btn btn-paper" style="width:100%;margin-top:.8rem">Or watch: Why cats land on their feet</a>`;
  end.querySelector('.reel-end-do').insertAdjacentHTML('afterend', '<span style="display:block;font:600 1rem/1.35 Lexend,sans-serif;color:#fdf6e3">Free. No sign-up. Half a minute.</span>');
};
for (const [name, engine, look] of [['iphone', webkit, devices['iPhone 13']], ['android', chromium, devices['Pixel 7']], ['laptop', chromium, { viewport: { width: 1366, height: 657 } }]]) {
  const browser = await engine.launch();
  const context = await browser.newContext({ ...look, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto(`${site}/r/G8a0ZQ94uCg6uGhiqAwxiw`);
  await page.waitForTimeout(2500);
  await page.evaluate(same);
  await page.locator('#watch .reel-big').click();
  for (let i = 0; i < 12 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.waitForTimeout(700); await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); }
  await page.waitForTimeout(1500);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${out}/${name}-4-end-same.png` });
  await browser.close();
}
