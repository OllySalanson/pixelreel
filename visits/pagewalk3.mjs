import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2], QUESTION = 'What does this want from me?';
/** Pages of a made-up letter, drawn here and kept as photos. */
async function letters(browser, many) {
  const page = await browser.newPage(), all = [];
  for (let n = 1; n <= many; n += 1) {
    const url = await page.evaluate((n) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1100, height: 1500 }), g = canvas.getContext('2d');
      g.fillStyle = '#fdfdf8'; g.fillRect(0, 0, 1100, 1500); g.fillStyle = '#111'; g.font = '34px sans-serif';
      ['Millbrook Homes', '', `Page ${n}`, 'About your tenancy', '', 'We are asking you to leave the flat by', '3 March. This is the first letter.', 'You can ask us to look at it again.', '', 'Please ring us if you want to talk.'].forEach((line, i) => g.fillText(line, 90, 140 + i * 74));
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
    await page.route(/play\.json/, async (route) => {
      if (answer === 'about it') { const res = await route.fetch(), play = await res.json(); await route.fulfill({ response: res, json: { ...play, given: 'picture', moment: 'street' } }); return; }   // what Claude says of the letter in the photo, once it has read it
      await (answer === null ? route.continue() : answer === 'lost' ? route.abort('internetdisconnected') : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) }));
    });
    // a photo of a letter and a question about it; one ask lost while it is written
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(800);
    await page.setInputFiles('#mynotes-files', [pages[0]]);
    await page.waitForFunction(() => /added/.test(document.getElementById('mynotes-says').innerText), null, { timeout: 60000 });
    await page.fill('#mynotes-box', QUESTION);
    await wait(600);
    await page.click('#mynotes-make');
    answer = 'about it';
    await page.waitForURL(/\/r\//, { timeout: 60000 });
    await wait(5000);
    await say('waiting');
    answer = 'lost';
    await wait(9000);
    await say('one ask lost');
    answer = 'about it';
    await wait(9000);
    await say('and back');
  } catch (err) { console.log(who, size, 'FAILED', err.message.split('\n')[0], JSON.stringify(await look(page).catch(() => null))); await shot('failed-walk').catch(() => {}); }
  await context.close();
}
await browser.close();
