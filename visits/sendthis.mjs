// The foot and the end of a reel made of a letter somebody pasted in: what its key says it sends, at every size.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
const { page } = await open(browser, 390, { more: { serviceWorkers: 'block' } });
await page.goto('http://localhost:8790/', { waitUntil: 'load' }); await wait(1200);
await page.locator('#make textarea').first().fill('Anytown Council\nCouncil Tax bill\nDear resident,\nYour Council Tax for the year is £1,009.20. You pay it in twelve parts. The next is £84.10, and it is due by 14 January. If you cannot pay, write to us before that day and we will talk about other ways. Yours, the council tax team.'); await wait(1500);
await page.screenshot({ path: `${out}/typed.jpg`, type: 'jpeg', quality: 60 }); console.log('the key says', await page.evaluate(() => [document.querySelector('#mynotes-make')?.innerText, document.querySelector('#mynotes-make')?.disabled, document.querySelector('dialog[open]')?.id])); const key = page.locator('#mynotes-make'); await key.scrollIntoViewIfNeeded(); await wait(1200); await key.click();
await page.waitForURL(/\/r\//, { timeout: 40000 });
await page.waitForFunction(() => document.querySelector('#watch').dataset.state && !document.querySelector('.watch-foot [data-send-it]').hidden, null, { timeout: 120000 }); await wait(4000);
const read = () => page.evaluate(() => { const row = document.querySelector('.watch-foot .row'); return { wide: document.documentElement.scrollWidth - innerWidth, foot: [...row.children].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return [e.innerText.split('\n')[0], Math.round(b.x), Math.round(b.y - row.getBoundingClientRect().y), Math.round(b.width), Math.round(b.height)]; }) }; });
for (const [name, size, easier] of [['narrow', { width: 320, height: 640 }], ['phone', { width: 390, height: 844 }], ['biggest', { width: 390, height: 844 }, true], ['tablet', { width: 820, height: 1180 }], ['laptop', { width: 1366, height: 768 }]]) {
  if (easier) await page.evaluate(() => { localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' })); }); else await page.evaluate(() => localStorage.removeItem('pixelreel-comfort'));
  await page.setViewportSize(size); await page.reload({ waitUntil: 'load' }); await wait(2500);
  await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.setMuted?.(true); if (!r.player.playing) r.start(); }); await wait(900);
  await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.seekTo(r.show.line.total - 1200); });
  await page.waitForFunction(() => document.querySelector('.reel').pixelreel.player.ended, null, { timeout: 60000 }).catch(() => console.log(name, 'did not end')); await wait(3500);
  console.log(name, JSON.stringify(await read()), 'end:', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.reel-end-do > *')].filter((e) => e.getClientRects().length).map((e) => e.innerText))));
  await page.locator('#watch').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 70 });
}
await browser.close();
