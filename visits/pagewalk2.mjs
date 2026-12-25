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
const look = (page) => page.evaluate(() => {
  const seen = (el) => Boolean(el && !el.hidden && el.getClientRects().length), id = (name) => document.getElementById(name);
  const canvas = document.querySelector('.reel canvas'), dots = canvas?.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let painted = 0; for (let i = 0; dots && i < dots.length; i += 4000) if (dots[i + 3] && dots[i] + dots[i + 1] + dots[i + 2] > 90) painted++;
  return { over: seen(id('watch-urgent')) ? id('watch-urgent').innerText.slice(0, 50).replace(/\n/g, ' ') : null, away: seen(id('watch-away')), awayKeys: [...(id('watch-away')?.querySelectorAll('button') ?? [])].filter(seen).map((b) => b.innerText).join(', '), under: seen(document.querySelector('.watch-worry')) , sends: [...document.querySelectorAll('.watch-foot [data-send-it], .watch-foot [data-website]')].filter(seen).map((b) => b.innerText).join(', '),
    listed: JSON.parse(localStorage['pixelreel-mine'] ?? '[]').length, asked: Object.keys(sessionStorage).filter((k) => k.startsWith('pixelreel-asked')).length, line: document.querySelector('.reel-line.on, .reel-words .on')?.innerText?.slice(0, 80) ?? document.querySelector('.reel [aria-live]')?.innerText?.slice(0, 80), kept: seen(id('watch-kept')) ? id('watch-kept').innerText : null, painted, wide: document.documentElement.scrollWidth - innerWidth };
});
const browser = await launch(), pages = await letters(browser, 1);
for (const [port, who] of [[8790, 'main'], [8791, 'branch']]) for (const size of [390, 1280]) {
  const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } }), shot = (name) => page.screenshot({ path: `${out}/${who}-${size}-${name}.png` }), say = async (name) => { console.log(who, size, name, JSON.stringify(await look(page))); await shot(name); };
  try {
    let answer = null;   // what an ask of the reel's page is given in the service's place
    await page.route(/play\.json/, (route) => (answer === null ? route.continue() : answer === 'lost' ? route.abort('internetdisconnected') : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) })));
    // a photo of a letter and a question about it; one ask lost while it is written
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.setInputFiles('#mynotes-files', [pages[0]]);
    await page.waitForFunction(() => /added/.test(document.getElementById('mynotes-says').innerText), null, { timeout: 60000 });
    await page.fill('#mynotes-box', QUESTION);
    await wait(600);
    await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//, { timeout: 60000 });
    await wait(5000);
    await say('waiting');
    answer = 'lost';
    await wait(9000);
    await say('one ask lost');
    answer = null;
    await wait(9000);
    await say('and back');
    // its reel fails, and the phone is turned
    answer = { state: 'failed', title: 'Your reel', error: 'It did not work.' };
    await wait(9000);
    await say('failed');
    const was = page.viewportSize();
    await page.setViewportSize({ width: 844, height: 390 });
    await wait(1500);
    await say('failed and turned');
    await page.setViewportSize(was);
    // a reel made, for whoever made it; then opened by a friend, and deleted as they watch
    answer = null;
    await page.evaluate(() => sessionStorage.clear());
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.fill('#mynotes-box', 'Why do cats purr?');
    await page.click('#mynotes-make');
    await page.waitForURL(/\/r\//, { timeout: 60000 });
    await page.waitForFunction(() => { const kept = document.getElementById('watch-kept'); return kept && !kept.hidden && [...document.querySelectorAll('.watch-foot [data-send-it]')].some((b) => !b.hidden); }, null, { timeout: 170000 });
    await wait(1500);
    await say('made');
    const href = page.url().replace(/#.*/, ''), friend = await context.browser().newContext({ viewport: was, serviceWorkers: 'block' }), there = await friend.newPage();
    let gone = false;
    await there.route(/play\.json/, (route) => (gone ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'gone' }) }) : route.continue()));
    await there.route(/\/audio\//, (route) => (gone ? route.fulfill({ status: 404, body: '' }) : route.continue()));
    await there.goto(href, { waitUntil: 'load' });
    await wait(1500);
    await there.click('.reel-big, .reel canvas');
    await wait(2500);
    gone = true;
    await wait(16000);
    console.log(who, size, 'deleted as a friend watched', JSON.stringify(await look(there)));
    await there.screenshot({ path: `${out}/${who}-${size}-deleted.png` });
    await friend.close();
  } catch (err) { console.log(who, size, 'FAILED', err.message.split('\n')[0], JSON.stringify(await look(page).catch(() => null))); await shot('failed-walk').catch(() => {}); }
  await context.close();
}
await browser.close();
