import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2], QUESTION = 'What does this want from me?';
/** Pages of a made-up letter, drawn here and kept as photos. */
async function letters(browser, many) {
  const page = await browser.newPage(), all = [];
  for (let n = 1; n <= many; n += 1) {
    const url = await page.evaluate((n) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1100, height: 1500 }), g = canvas.getContext('2d');
      g.fillStyle = '#fdfdf8'; g.fillRect(0, 0, 1100, 1500); g.fillStyle = '#111'; g.font = '34px sans-serif';
      ['Millbrook Council', '', `Page ${n}`, 'About your bin collection', '', 'We are changing the day your bins are', 'collected. From 3 February it is Tuesday.', 'Please put them out by 7am.', '', 'You do not need to do anything else.'].forEach((line, i) => g.fillText(line, 90, 140 + i * 74));
      return canvas.toDataURL('image/jpeg', 0.9);
    }, n);
    all.push({ name: `page ${n}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(url.split(',')[1], 'base64') });
  }
  await page.close();
  return all;
}
const box = (page) => page.evaluate(() => ({ at: location.pathname, box: document.getElementById('mynotes-box')?.value ?? null, chip: document.querySelector('#mynotes-list li')?.innerText.replace(/\s+/g, ' ').slice(0, 60) ?? null, says: document.getElementById('mynotes-says')?.innerText ?? null, gold: document.getElementById('mynotes-make')?.getAttribute('aria-disabled') }));
const browser = await launch(), pages = await letters(browser, 6);
for (const [port, who] of [[8791, 'branch']]) for (const size of [390, 320, 1280]) {
  const { context, page } = await open(browser, size), shot = (name) => page.screenshot({ path: `${out}/${who}-${size}-${name}.png` });
  try {
    // a photo and a question about it, then Stop
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.setInputFiles('#mynotes-files', [pages[0]]);
    await page.waitForFunction(() => /added/.test(document.getElementById('mynotes-says').innerText), null, { timeout: 60000 });
    await page.fill('#mynotes-box', QUESTION);
    await wait(600);
    await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//, { timeout: 60000 });
    await page.waitForSelector('.reel-stop:not([hidden])', { timeout: 30000 });
    await page.click('.reel-stop');
    await page.waitForFunction(() => location.pathname === '/' && document.getElementById('mynotes-box')?.value, null, { timeout: 30000 });
    await wait(1200);
    console.log(who, size, 'stopped', JSON.stringify(await box(page)));
    await shot('stopped');
    await page.click('#mynotes-make', { force: true });
    await wait(3000);
    console.log(who, size, 'and a second press', await (async () => { const was = JSON.stringify(await box(page)); await page.click('#mynotes-make', { force: true }); await wait(4000); return `${was} then ${(await box(page)).at.slice(0, 3)}`; })());
    console.log(who, size, 'pressed again', JSON.stringify(await box(page)));
    await shot('stopped-pressed');
    // six photos, and Make it at once
    await page.evaluate(() => sessionStorage.clear());
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.setInputFiles('#mynotes-files', pages);
    await page.evaluate(() => document.getElementById('mynotes-make').click());
    await wait(9000);
    console.log(who, size, 'six', JSON.stringify(await box(page)));
    await shot('six');
    // no words, only a photo: Stop is there for it too
    await page.evaluate(() => sessionStorage.clear());
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.setInputFiles('#mynotes-files', [pages[1]]);
    await page.waitForFunction(() => /added/.test(document.getElementById('mynotes-says').innerText), null, { timeout: 60000 });
    await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//, { timeout: 60000 });
    await wait(900);
    console.log(who, size, 'only a photo, stop there:', await page.evaluate(() => { const stop = document.querySelector('.reel-stop'); return Boolean(stop && !stop.hidden && stop.getClientRects().length); }));
    await shot('photo-wait');
  } catch (err) { console.log(who, size, 'FAILED', err.message.split('\n')[0], JSON.stringify(await box(page).catch(() => null))); await shot('failed').catch(() => {}); }
  await context.close();
}
await browser.close();
