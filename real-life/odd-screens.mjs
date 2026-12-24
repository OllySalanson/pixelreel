// Odd screens, looked at by eye: a very wide desk monitor, a 4K television with a computer behind it, an old small netbook, a tall monitor turned on its side.
// sheet: 640 wide, 20 of them, /./
process.env.KIT_BRAKE_MS = '240000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const { chromium, sleep, stand } = await import('./kit.mjs');
const out = process.argv[3];
mkdirSync(out, { recursive: true });
const say = (w) => console.log(`[odd] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const SCREENS = [['wide', 3440, 1300], ['4k', 3840, 2000], ['netbook', 1024, 500], ['tall', 1080, 1800]];
const PAGES = [['front', '/'], ['how', '/how'], ['film', '/watch/pension-letter'], ['plans', '/plans'], ['bank', '/bank']];
const b = await chromium.launch();
const jobs = SCREENS.flatMap((s) => PAGES.map((p) => [s, p]));
let next = 0;
await Promise.all([0, 1, 2, 3].map(async () => {
  while (next < jobs.length) {
    const [[name, w, h], [what, path]] = jobs[next++];
    const p = await b.newPage({ viewport: { width: w, height: h } });
    try {
      await p.goto(here.url + path, { waitUntil: 'load' });
      await sleep(2200);
      if (what === 'film') { await p.locator('.reel-big').first().click({ timeout: 5000 }).catch(() => {}); await sleep(3500); }
      const m = await p.evaluate(() => { const r = (s) => { const x = [...document.querySelectorAll(s)].find((e) => e.checkVisibility()); if (!x) return '-'; const q = x.getBoundingClientRect(); return `${Math.round(q.left)}..${Math.round(q.right)} at ${Math.round(q.top)}, ${Math.round(q.width)}x${Math.round(q.height)}`; }; return `letters ${getComputedStyle(document.body).fontSize}; the bar ${r('header')}; the film ${r('.reel canvas')}; the box ${r('.mynotes-add')}; slides ${document.documentElement.scrollWidth - innerWidth}`; });
      say(`${name} ${what}: ${m}`);
      await p.screenshot({ path: join(out, `${name}-${what}.jpg`), type: 'jpeg', quality: 70 });
    } catch (e) { say(`?? ${name} ${what}: ${e.message.split('\n')[0]}`); }
    await p.close();
  }
}));
say('== done');
await b.close();
await here.stop();
process.exit(0);
