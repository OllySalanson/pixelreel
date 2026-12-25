// How long a finished reel's picture takes to come in Your reels, alone and while another is being made: main, then the branch, and round again.
import { launch, open, wait } from './lib8.mjs';
const out = process.argv[2], browser = await launch();
const make = async (page, port, words) => {
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
  await wait(800);
  await page.fill('#mynotes-box', words);
  await wait(400);
  await page.click('#mynotes-make');
  await page.waitForURL(/\/r\//, { timeout: 60000 });
  return page.url().split('/r/')[1].split(/[#?]/)[0];
};
const kept = {};
for (const [port, who] of [[8790, 'main'], [8791, 'branch'], [8790, 'main again'], [8791, 'branch again']]) {
  try {
    kept[port] ??= await open(browser, 390, { more: { serviceWorkers: 'block' } });
    const { page } = kept[port];
    if (!kept[port].id) {
      kept[port].id = await make(page, port, 'How do bees make honey?');
      await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.show && !document.querySelector('[data-send-it]')?.hidden, null, { timeout: 180000 }).catch(() => {});
    }
    const { id } = kept[port], drawn = async (name) => {
      const took = [];
      for (let i = 0; i < 6; i++) {
        await page.goto(`http://localhost:${port}/yours`, { waitUntil: 'load' });
        const since = Date.now();
        await page.waitForFunction((id) => document.querySelector(`#mine canvas[data-reel="${id}"]`), id, { timeout: 20000, polling: 20 }).catch(() => {});
        took.push(Date.now() - since);
        if (!i) await page.screenshot({ path: `${out}/${who.replace(' ', '-')}-${name}.png` });
      }
      console.log(who, name, 'ms until its picture is drawn:', took.join(' '));
    };
    await drawn('alone');
    await make(page, port, who.includes('again') ? 'Why is the sea salty?' : 'Why do cats purr?');
    await drawn('while another is made');
  } catch (err) { console.log(who, 'FAILED', err.message.split('\n')[0]); }
}
await browser.close();
