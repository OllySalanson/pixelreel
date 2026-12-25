// A line with figures in it put right by hand, by whoever made the reel: the picture shows the figure that was changed, and leaves the others as they were. The reel is made through the stand's own /mcp, as a chat makes one, and opened with its key.
import { AS_LIVE, browserOf, closeAll, IPHONE, LAPTOP, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs'; import { callTool } from '../live-check.mjs';
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const here = await stand(9690, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '50/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100' }), root = here.url.replace(/\/$/, ''), browser = await browserOf();
const say = (ok, what) => console.log(`DOSE ${ok ? 'right' : 'WRONG'} ${what}`);
const CASES = [
  ['Take 2 tablets 2 times a day.', 'Take 2 tablets 3 times a day.', ['2 tablets', '2 times a day'], ['2 tablets', '3 times a day']],
  ['Give 10 ml 10 minutes before food.', 'Give 10 ml 30 minutes before food.', ['10 ml', '10 minutes'], ['10 ml', '30 minutes']],
  ['Take 10mg for 10 days, then stop.', 'Take 10mg for 14 days, then stop.', ['10 mg', '10 days'], ['10 mg', '14 days']],
  ['Give 5ml 4 times a day for 5 days.', 'Give 5ml 4 times a day for 7 days.', ['5 ml', '5 days'], ['5 ml', '7 days']],
  ['You pay £50 on 5 May, not before.', 'You pay £60 on 5 May, not before.', ['£50', '5 May'], ['£60', '5 May']],
  ['Ring 0300 123 1234 by 5pm on Friday.', 'Ring 0300 123 1235 by 5pm on Friday.', ['0300 123 1234', 'By 5pm'], ['0300 123 1235', 'By 5pm']],
  ['It is 10 units before breakfast, 10 units before tea.', 'It is 10 units before breakfast, 14 units before tea.', ['10 units before breakfast', '10 units before tea'], ['10 units before breakfast', '14 units before tea']],
  ['Take 2 tablets in the morning and 2 tablets at night.', 'Take 3 tablets in the morning and 2 tablets at night.', ['2 tablets in the morning', '2 tablets at night'], ['3 tablets in the morning', '2 tablets at night']],
  ['Take two tablets at 8am and two tablets at 8pm.', 'Take two tablets at 8am and one tablet at 8pm.', ['Two tablets at 8am', 'Two tablets at 8pm'], ['Two tablets at 8am', 'One tablet at 8pm']],
  ['Take half a tablet a day for a week, then half a tablet a day after that.', 'Take one tablet a day for a week, then half a tablet a day after that.', ['Half a tablet a day for a week', 'Half a tablet a day after that'], ['One tablet a day for a week', 'Half a tablet a day after that']]
];
const REEL = { title: 'How to take your tablets', topic: 'health', scenes: CASES.map(([line, , [a, b]], i) => ({ title: `Part ${i + 1}`, caption: line, say: line, picture: { type: 'icons', heading: `PART ${i + 1}`, items: [{ icon: 'calendar', label: a }, { icon: 'phone', label: b }] } })) };
const shown = async (id) => (await (await fetch(`${root}/r/${id}/play.json`)).json()).reel.scenes.map((s) => (s.picture?.items ?? []).map((item) => item.label));
const walk = async ([size, look]) => { try {
  const made = (await callTool(root, 'make_reel', REEL)).structuredContent; if (!made?.key) throw new Error('no reel made');
  for (let i = 0; i < 80; i++) { const now = (await callTool(root, 'get_reel', { id: made.id })).structuredContent; if (now?.state === 'ready') break; if (now?.state === 'failed') throw new Error('the reel failed'); await sleep(1500); }
  const context = await browser.newContext({ ...look, locale: 'en-GB' }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.goto(`${root}/r/${made.id}#key=${made.key}`); await sleep(4000);
  const before = await shown(made.id);
  for (const [i, [was, now, , want]] of CASES.entries()) { try {
    await page.locator('.sheet-line').nth(i).evaluate((b) => b.click()); await page.locator('.line-box').fill(now); await sleep(900); await page.screenshot({ path: `${out}/${size}-${i + 1}-typed.png` }); await page.locator('.line-go').click();
    for (let k = 0; k < 80 && await page.locator('.line-box').count(); k++) await sleep(300); if (await page.locator('.line-box').count()) throw new Error(`not changed: ${await page.locator('.line-says').innerText()}`); await sleep(1000);
    const labels = (await shown(made.id))[i]; say(JSON.stringify(labels) === JSON.stringify(want), `${size}, "${was}" put right to "${now}": the picture had ${JSON.stringify(before[i])} and shows ${JSON.stringify(labels)}`);
  } catch (err) { say(false, `${size}, "${now}": ${err.message.slice(0, 300)}`); } }
  await page.reload(); await sleep(4000); await page.screenshot({ path: `${out}/${size}-after.png`, fullPage: true });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)); say(wide <= 0 && !errors.length, `${size}, the page after: ${wide} too wide, threw ${JSON.stringify(errors)}`); await context.close();
} catch (err) { say(false, `${size} STOPPED: ${err.stack.slice(0, 400)}`); } };
await Promise.all([['phone', IPHONE], ['laptop', LAPTOP]].map(walk)); await closeAll(); await here.stop();
