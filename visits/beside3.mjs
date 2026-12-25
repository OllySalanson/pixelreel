// What stands beside a first visitor's finished reel on a computer, three ways: as it is, the ordinary box, and one key; as it is ready, at its end, and as the key is pressed.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const { page } = await open(browser, 1280, { more: { serviceWorkers: 'block' } });
const shot = (name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 72 });
await page.goto('http://localhost:8790/', { waitUntil: 'load' }); await wait(1200);
await page.locator('#make textarea').first().fill('Why do cats purr?'); await wait(1500);
const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await wait(1200); await key.click();
await page.waitForURL(/\/r\//, { timeout: 40000 });
await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 120000 }); await wait(1500);
const as = async (way) => {
  await page.evaluate((w) => {
    const root = document.documentElement, ask = document.getElementById('mynotes-ask');
    window.wasAsk ??= ask.innerHTML;
    root.dataset.last = 'yes';
    ask.innerHTML = window.wasAsk;
    if (w === 'box') delete root.dataset.last;
    if (w === 'key') ask.querySelector('.account-companies').innerHTML = '<button class="btn btn-gold" type="button" data-open="account" aria-haspopup="dialog">Sign in</button>';
  }, way);
  await wait(500);
};
await page.evaluate(() => scrollTo(0, 0));
for (const way of ['now', 'box', 'key']) { await as(way); await shot(`${way}-1-ready`); }
await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(900);
for (const way of ['now', 'box', 'key']) { await as(way); await shot(`${way}-2-plays`); }
await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.seekTo(r.show.line.total - 1200); });
await page.waitForFunction(() => document.querySelector('.reel').pixelreel.player.ended, null, { timeout: 60000 }); await wait(5000);
for (const way of ['now', 'box', 'key']) { await as(way); await shot(`${way}-3-end`); }
await as('box');
const box = page.locator('.mynotes textarea').first(); await box.fill('Do lions purr too?'); await wait(1500);
await shot('box-4-typed');
console.log('keys beside it', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.mynotes button, .mynotes a')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()))));
await page.locator('.mynotes').getByRole('button', { name: /Make/ }).last().click({ timeout: 8000 }).catch((e) => console.log('no key:', e.message.split('\n')[0])); await wait(3500);
await shot('box-5-pressed'); console.log('now at', new URL(page.url()).pathname.slice(0, 3), 'says', await page.evaluate(() => document.querySelector('dialog[open]')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 300) ?? document.querySelector('.mynotes-says')?.textContent));
await browser.close();
