// The five drawn questions pressed on the front page: each has its drawings, says its new lines, and is watched to its end.
import { writeFileSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
import { MENDS } from '../service/mends.mjs';
const [site, out] = process.argv.slice(2), rows = [], was = new Set(MENDS.filter((m) => m.say).map((m) => m.was)), now = new Set(MENDS.map((m) => m.say ?? m.was));
const LAPTOP = ['laptop', chromium, { viewport: { width: 1280, height: 800 } }], IPHONE = ['iphone', webkit, { ...devices['iPhone 13'] }], SMALL = ['small', chromium, { ...devices['Pixel 7'], viewport: { width: 360, height: 640 }, screen: { width: 360, height: 640 } }];
const ASKS = [
  [LAPTOP, 'banks', 'How do banks make money from savings?', [1, 3, 5]], [IPHONE, 'cloud', 'What actually is the cloud?', [2, 4, 6]], [SMALL, 'debt', 'How does a small debt grow so big?', [2, 5, 7]],
  [IPHONE, 'insurance', 'How does insurance make any money?', [3, 5, 6]], [LAPTOP, 'charging', 'How does a phone charge with no wire?', [1, 3, 5]]
];
let turn = Promise.resolve();   // each is pressed, and read, when the one before has been: the stand reads one at a time
const visit = async ([[look, engine, how], name, ask, looks]) => {
  let mine; const before = turn; turn = new Promise((ok) => { mine = ok; }); await before;
  const browser = await engine.launch(), all = { ...how, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }; let page;
  const fresh = async () => { const c = await browser.newContext(all); await c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); const p = await c.newPage(); p.on('pageerror', (f) => console.log(`${name}: page error: ${f.message}`)); return p; };
  const press = async () => {
    page = await fresh(); await page.goto('/', { waitUntil: 'load' }); await page.fill('#mynotes-box', ask);
    await page.waitForFunction(() => document.querySelector('#mynotes-make')?.disabled === false, null, { timeout: 20_000 }); const from = Date.now(); await page.locator('#mynotes-make').click();
    await page.waitForURL(/\/r\//, { timeout: 30_000 });
    // asked from here: a waitForFunction given an async function takes its promise for a yes, and waits for nothing
    const told = () => page.evaluate(async () => (await fetch(`${location.pathname}/play.json`)).json()), since = () => ((Date.now() - from) / 1000).toFixed(1);
    let play = await told(), plays = null; const until = Date.now() + 120_000;
    while (play.state !== 'ready') { if (play.playable) plays ??= since(); if (play.state === 'failed' || Date.now() > until) throw new Error(`never ready: ${play.state}`); await page.waitForTimeout(400); play = await told(); }
    return { plays: plays ?? since(), took: since(), url: page.url(), scenes: play.reel.scenes, clips: play.clips };
  };
  try {
    const first = await press(); await page.waitForTimeout(3000); await page.close(); const next = await press(), says = next.scenes.map((s) => s.say);
    const heard = (r) => r.scenes.filter((x) => !r.clips.some((c) => c.text === x.say)).length, row = { name, look, firstOld: first.scenes.filter((x) => was.has(x.say)).length, firstUnheard: heard(first), first: `plays ${first.plays} whole ${first.took}`, next: `plays ${next.plays} whole ${next.took}`, old: says.filter((s) => was.has(s)).length, fresh: says.map((s, i) => (now.has(s) ? i + 1 : 0)).filter(Boolean), unheard: says.filter((s) => !next.clips.some((c) => c.text === s)).length, drawn: next.scenes.every((s) => s.picture?.type === 'drawn') };
    mine(); await page.close(); page = await fresh(); await page.goto(next.url, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    await page.locator('.reel-play:visible, .reel-big:visible').first().click();
    row.titles = row.fresh.map((n) => next.scenes[n - 1].title);
    // what the player itself says it is at: its heading ("3. Getting close") and its clock ("0:24 / 0:56"), asked from here
    const at = () => page.evaluate(() => { const has = (n) => document.querySelector(`#${n}, .${n}, [data-at="${n}"]`)?.innerText ?? ''; return { scene: Number(has('reel-title').match(/^\s*(\d+)\. /)?.[1] ?? 0), clock: has('reel-time').match(/(\d+:\d\d)\s*\/\s*(\d+:\d\d)/)?.slice(1) ?? null }; });
    const secs = (c) => c.split(':').reduce((a, b) => a * 60 + Number(b), 0), seen = [], left = [...looks]; let since = null, scene = 0; const until = Date.now() + 110_000;
    for (;;) {
      const now = await at(); if (now.scene !== scene) { scene = now.scene; since = Date.now(); if (scene) seen.push(scene); }
      if (left[0] === scene && Date.now() - since > 5500) { await page.screenshot({ path: `${out}/${name}-${scene}-${look}.png` }); left.shift(); }
      if (now.clock && secs(now.clock[1]) - secs(now.clock[0]) <= 0) { row.end = now.clock.join(' / '); break; }
      if (Date.now() > until) { row.end = `not reached: ${JSON.stringify(now)}`; break; }
      await page.waitForTimeout(250);
    }
    row.seen = seen.join(' '); row.missed = left; await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-end-${look}.png` });
    row.wide = (await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth])).join('/'); rows.push(row); console.log(JSON.stringify(row));
  } catch (err) { console.log(name, 'STOPPED', err.message.slice(0, 300)); await page?.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  mine(); await browser.close();
};
const left = [...ASKS]; await Promise.all([1, 2, 3].map(async () => { for (let a; (a = left.shift());) await visit(a); }));
writeFileSync(`${out}/ran.json`, JSON.stringify(rows, null, 1)); console.log(rows.length, 'of', ASKS.length);
