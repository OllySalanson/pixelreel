// The end of a reel as whoever made it, and whoever was sent it, sees it, on main (8791) and on this branch (8792): a picture and what is in it
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), FIND = readFileSync(new URL('./find.txt', import.meta.url), 'utf8');
const ready = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8'));
const real = (page) => page.route('**/r/*/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(), reel = ready[2]; return route.fulfill({ json: play.state === 'ready' ? { ...play, title: reel.title, reel, clips: [], taught: 'Tiny germs blow gas bubbles in the cheese.', from: { what: 'question' }, checked: undefined } : play }); });
const ended = async (p, name) => {
  await p.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 40000 });
  await wait(400); await p.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); });
  await wait(600); await p.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
  await p.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 45000 });
  await wait(5200); mkdirSync(`${out}/${name}`, { recursive: true });
  await p.screenshot({ path: `${out}/${name}/page.png` });
  const found = await p.evaluate(FIND), scale = await p.evaluate(() => devicePixelRatio);
  writeFileSync(`${out}/${name}/page.json`, JSON.stringify({ ...found, scale, from: name }, null, 1));
  console.log(name, found.things.filter((t) => t.kind === 'press').map((t) => t.text).join(' | '));
};
await Promise.all([[8791, 'today', 390], [8792, 'now', 390], [8791, 'today', 1280], [8792, 'now', 1280]].map(async ([port, which, size]) => {
  const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } });
  try {
    await real(page); await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(500);
    await page.locator('#make textarea').first().fill('why does swiss cheese have holes');
    await page.getByRole('button', { name: /^Make it/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 30000 });
    await ended(page, `${which}-${size}-made`);
    const sent = await open(browser, size, { more: { serviceWorkers: 'block' } });
    await real(sent.page); await sent.page.goto(page.url().split('#')[0]); await ended(sent.page, `${which}-${size}-sent`); await sent.context.close();
  } catch (err) { console.log('STOPPED', which, size, err.message.split('\n')[0]); }
  await context.close();
}));
await browser.close();
