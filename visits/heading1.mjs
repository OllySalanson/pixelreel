import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2];
const LETTER = ['IMPORTANT INFORMATION ABOUT THE FARM VISIT \u2013 YEAR 4', 'Dear parent or carer,', 'Year 4 will visit the farm on Friday 12 June. The trip costs £9. No pupil will be left out if their parents cannot pay. Please send a packed lunch and boots.', 'Thank you for your support.'].join('\n\n');
const LIMIT = 30000;
const within = (doing, ms) => Promise.race([doing, wait(ms).then(() => 'STILL STUCK')]);
for (const [port, who] of [[8791, 'branch'], [8790, 'main']]) for (const size of [390, 1280]) {
  const browser = await launch();
  const { page } = await open(browser, size);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await wait(800);
  await page.evaluate((words) => { const box = document.getElementById('mynotes-box'); box.focus(); box.value = words; box.dispatchEvent(new Event('input', { bubbles: true })); }, LETTER);
  await wait(600);   // past the moment the line waits before it looks
  const from = Date.now(), says = await within(page.evaluate(() => document.getElementById('mynotes-make').getAttribute('aria-disabled')), LIMIT);
  console.log(who, size, 'the page answers after', Date.now() - from, 'ms:', says);
  if (says !== 'STILL STUCK') {
    await page.screenshot({ path: `${out}/${who}-${size}.png` });
    const at = Date.now();
    await page.click('#mynotes-make');
    const went = await within(page.waitForURL(/\/r\//, { timeout: LIMIT }).then(() => 'its reel is being made', (err) => err.message.split('\n')[0]), LIMIT);
    console.log(who, size, 'Make it:', went, Date.now() - at, 'ms');
    await wait(1500);
    await page.screenshot({ path: `${out}/${who}-${size}-made.png` });
  }
  await within(browser.close(), 4000);
}
process.exit(0);
