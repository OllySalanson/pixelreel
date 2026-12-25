// What stands beside a first visitor's finished reel, at every size, and what a press of it does.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const { page } = await open(browser, 1280, { more: { serviceWorkers: 'block' } });
const shot = (name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 72 });
await page.goto('http://localhost:8790/', { waitUntil: 'load' }); await wait(1200);
await page.locator('#make textarea').first().fill('Why do cats purr?'); await wait(1500);
const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await wait(1200); await key.click();
await page.waitForURL(/\/r\//, { timeout: 40000 });
await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 120000 }); await wait(1500);
await page.evaluate(() => scrollTo(0, 0));
await wait(2500); await shot('now-1-ready');
console.log('Make it beside a reel still being recorded:', JSON.stringify(await page.evaluate(() => { const m = document.querySelector('#mynotes-make'); return [getComputedStyle(m).visibility, m.disabled, m.getAttribute('aria-disabled')]; })));
await page.locator('.mynotes textarea').first().fill('Do lions purr too?'); await page.locator('#mynotes-make').click({ timeout: 5000 }).catch((e) => console.log(e.message.split('\n')[0])); await wait(500);
console.log('pressed early, it says:', await page.evaluate(() => document.querySelector('#mynotes-says').innerText), await page.evaluate(() => document.querySelector('dialog[open]')?.id ?? 'no panel'));
await shot('now-1-early'); await page.keyboard.press('Escape'); await page.locator('.mynotes textarea').first().fill(''); await wait(300);
console.log('under the box:', await page.evaluate(() => [...document.querySelectorAll('.mynotes-ask')].map((e) => [e.getClientRects().length, e.innerText])));
await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(900);
await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.seekTo(r.show.line.total - 1200); });
await page.waitForFunction(() => document.querySelector('.reel').pixelreel.player.ended, null, { timeout: 60000 }); await wait(5000);
await shot('now-2-end');
const box = page.locator('.mynotes textarea').first(); await box.fill('Do lions purr too?'); await wait(1500);
await page.locator('.mynotes').getByRole('button', { name: /Make it/ }).last().click({ timeout: 8000 }); await wait(3500);
await shot('now-3-pressed');
await page.keyboard.press('Escape'); await wait(800);
console.log('after Esc:', await page.evaluate(() => [document.querySelector('.mynotes textarea').value, document.querySelector('#mynotes-says').innerText, document.querySelector('.mynotes-ask').getClientRects().length, document.activeElement?.id || document.activeElement?.className]));
await shot('now-4-closed');
await box.fill(''); await wait(400); await page.locator('.mynotes-ask button').click({ timeout: 4000 }).catch(() => console.log('the line is away while the box says it itself')); await wait(800);
for (const [name, size] of [['phone', { width: 390, height: 664 }], ['narrow', { width: 320, height: 568 }], ['1366', { width: 1366, height: 650 }], ['1920', { width: 1920, height: 1080 }], ['tablet', { width: 820, height: 1180 }]]) {
  await page.setViewportSize(size); await page.reload({ waitUntil: 'load' }); await wait(2500);
  await page.locator('.mynotes').scrollIntoViewIfNeeded(); await wait(500);
  const seen = await page.evaluate(() => { const a = document.querySelector('.mynotes-ask'), b = a.getBoundingClientRect(), p = document.querySelector('.mynotes').getBoundingClientRect(), k = a.querySelector('button').getBoundingClientRect(); return { wide: document.documentElement.scrollWidth - innerWidth, line: [Math.round(b.width), Math.round(b.height)], inside: b.right <= p.right && b.bottom <= p.bottom + 1, key: [Math.round(k.width), Math.round(k.height)] }; });
  console.log(name, JSON.stringify(seen)); await page.locator('.mynotes').screenshot({ path: `${out}/${name}-box.jpg`, type: 'jpeg', quality: 70 });
}
await browser.close();
