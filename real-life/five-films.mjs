// Miss Hughes puts five films on her class's page, by Put it on my website, one under the other. A child presses the first, and then,
// before it has ended, the third. Does anybody hear both? And how hard does the page work a slow school laptop as they stand there?
// sheet: 420 wide, 6 of them, /./
process.env.KIT_BRAKE_MS = '240000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const { chromium, firefox, webkit, sleep, stand } = await import('./kit.mjs');
const { embedCode } = await import(new URL('../site/js/website.js', import.meta.url).href);
const out = process.argv[3];
mkdirSync(out, { recursive: true });
const say = (w) => console.log(`[five] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const FILMS = ['pension-letter', 'offside-rule', 'cup-of-tea', 'volcano', 'time-slows-down'];
const code = FILMS.map((f) => `<h2>${f.replace(/-/g, ' ')}</h2>${embedCode(here.url, f, f, `/watch/${f}`)}`).join('\n');
const host = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(`<!doctype html><meta name="viewport" content="width=device-width"><title>Year 4</title><body style="font-family:sans-serif;max-width:720px;margin:auto"><h1>Year 4, before Monday</h1>${code}<p>Then do page 12.</p>`); });
await new Promise((go) => host.listen(8900, go));
const time = (f) => f.evaluate(() => { const r = document.querySelector('.reel'); return { on: r.classList.contains('is-playing'), at: r.querySelector('.reel-time')?.innerText ?? '', key: r.querySelector('.reel-keys .btn-play, .reel-keys [data-act="play"], .reel-play')?.innerText ?? '' }; }).catch((e) => ({ on: `? ${e.message.slice(0, 40)}` }));
await Promise.all([['Chrome', chromium], ['Firefox', firefox], ['Safari', webkit]].map(async ([name, e]) => {
  const b = await e.launch(name === 'Firefox' ? { firefoxUserPrefs: { 'media.autoplay.default': 0 } } : {});
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await c.newPage();
  await c.addInitScript(() => { globalThis.playing = new Set(); const was = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (...a) { globalThis.playing.add(this); return was.apply(this, a); }; });
  try {
    await p.goto('http://127.0.0.1:8900/', { waitUntil: 'load' });
    await sleep(2500);
    const frames = () => FILMS.map((f) => p.frames().find((x) => x.url().includes(`/watch/${f}/embed`)));
    const press = async (i) => { const f = p.frameLocator('iframe').nth(i); await p.locator('iframe').nth(i).scrollIntoViewIfNeeded(); await sleep(900); await f.locator('.reel-big').first().click({ timeout: 6000 }); };
    const all = async () => (await Promise.all(frames().map(async (f, i) => { if (!f) return `${FILMS[i]}: not come yet`; const t = await time(f); const talk = await f.evaluate(() => [...globalThis.playing].filter((a) => !a.paused && !a.ended).length).catch(() => '?'); return `${FILMS[i]}: ${t.on === true ? 'PLAYS' : 'still'} ${t.at}, ${talk} voice`; }))).join(' | ');
    await press(0); await sleep(3500);
    say(`${name}, the first pressed: ${await all()}`);
    await press(2); await sleep(3500);
    const one = await all();
    await sleep(2500);
    const two = await all();
    const n = (two.match(/PLAYS/g) ?? []).length;
    say(`${name}, then the third: ${one}`);
    say(`${name}, and 2.5 seconds on: ${two}`);
    await p.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 75 });
    say(`== ${name}: ${n} film(s) play at once`);
  } catch (x) { say(`?? ${name}: ${x.message.split('\n')[0]}`); }
  await b.close();
}));
host.close();
await here.stop();
process.exit(0);
