// A visit that only looks: a sent reel's end that says what Pixel Reel could do for whoever is watching, live, changed in the browser only.
/* global document */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const doors = () => {
  const end = document.querySelector('#watch .reel-end');
  end.querySelector('p').textContent = 'What can it do for you?';
  end.querySelector('.reel-end-do').innerHTML = ['Got a letter? Take a photo', 'Got a test? Type the topic', 'Explain it to a customer'].map((words) => `<a class="btn btn-paper" style="width:100%">${words}</a>`).join('');
  end.querySelector('.reel-end-do').insertAdjacentHTML('afterend', '<span style="display:block;font:600 1rem/1.35 Lexend,sans-serif;color:#fdf6e3">Free. No sign-up.</span>');
};
const BOXES = { test: ['Which topic?', 'Such as: how the heart pumps blood'], work: ['What do you keep explaining?', 'Such as: why a boiler loses pressure'] };
for (const [name, engine, look] of [['iphone', webkit, devices['iPhone 13']], ['android', chromium, devices['Pixel 7']], ['laptop', chromium, { viewport: { width: 1366, height: 657 } }]]) {
  const browser = await engine.launch();
  const context = await browser.newContext({ ...look, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto(`${site}/r/G8a0ZQ94uCg6uGhiqAwxiw`);
  await page.waitForTimeout(2500);
  await page.evaluate(doors);
  await page.locator('#watch .reel-big').click();
  for (let i = 0; i < 12 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.waitForTimeout(700); await page.locator('#watch .reel-next').click({ timeout: 2000 }).catch(() => {}); }
  await page.waitForTimeout(1500);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${out}/${name}-4-end-doors.png` });
  for (const [door, [asks, such]] of Object.entries(BOXES)) {
    await page.evaluate(([asks, such]) => {
      document.querySelector('#mynotes-title .mynotes-own').textContent = asks;
      const box = document.querySelector('#mynotes-box');
      box.placeholder = such;
      box.focus({ preventScroll: true });
      document.querySelector('#mynotes').scrollIntoView({ block: 'center', behavior: 'instant' });
    }, [asks, such]);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${name}-5-own-${door}.png` });
  }
  await browser.close();
}
