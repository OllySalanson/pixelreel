// Words that are there, and that nobody can see: every word of every page looked at by its dots, in both of Windows' strong contrasts,
// on every paper Easier reading has, at night, and as printed. A word whose own patch is all one colour is told.
// sheet: 420 wide, 16 of them, /x-/
process.env.KIT_BRAKE_MS = '520000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
const { chromium, sleep, stand } = await import('./kit.mjs');
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const out = process.argv[3];
mkdirSync(out, { recursive: true });
const say = (w) => console.log(`[unseen] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const PAGES = ['/', '/how', '/watch/pension-letter', '/plans', '/bank', '/app', '/claude', '/privacy', '/terms', '/press', '/you', '/yours', '/credits', '/nowhere'];
const LOOKS = [
  { name: 'strong dark', forcedColors: 'active', colorScheme: 'dark' }, { name: 'strong light', forcedColors: 'active', colorScheme: 'light' },
  { name: 'cream', paper: 'cream' }, { name: 'blue', paper: 'blue' }, { name: 'peach', paper: 'peach' }, { name: 'mint', paper: 'mint' }, { name: 'rose', paper: 'rose' }, { name: 'lilac', paper: 'lilac' }, { name: 'dark', paper: 'night' },
  { name: 'dark by the clock', colorScheme: 'dark' }, { name: 'printed', media: 'print' }, { name: 'printed from dark', media: 'print', paper: 'night' }, { name: 'phone', w: 390 }, { name: 'phone, dark', w: 390, paper: 'night' }
];
const WORDS = () => {
  const got = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode, e = t.parentElement;
    if (!t.data.trim() || e.closest('.sr-only, script, style, noscript, template, [inert], canvas, [aria-hidden="true"], .munch')) continue;
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let o = 1;
    for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity);
    if (o < 0.35) continue;
    const r = document.createRange();
    r.selectNodeContents(t);
    for (const b of r.getClientRects()) if (b.width > 6 && b.height > 7) { got.push({ x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height, words: t.data.trim().replace(/\s+/g, ' ').slice(0, 40), who: `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}`, color: getComputedStyle(e).color }); break; }
  }
  return got;
};
const bright = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
const jobs = [];
for (const look of LOOKS) for (const path of PAGES) jobs.push({ look, path });
let next = 0, bad = 0, looked = 0;
const b = await chromium.launch();
const one = async ({ look, path }) => {
  const c = await b.newContext({ viewport: { width: look.w ?? 1280, height: 900 }, colorScheme: look.colorScheme ?? 'light', forcedColors: look.forcedColors ?? 'none', reducedMotion: 'reduce', serviceWorkers: 'block' });
  const p = await c.newPage();
  p.setDefaultTimeout(9000);
  try {
    await p.goto(here.url + path, { waitUntil: 'load' });
    if (look.paper) { await p.evaluate((x) => { document.documentElement.dataset.paper = x; }, look.paper); }
    if (look.media) await p.emulateMedia({ media: look.media });
    await sleep(900);
    const tall = Math.min(9000, await p.evaluate(() => document.documentElement.scrollHeight));
    for (let y = 0; y < tall; y += 800) { await p.evaluate((at) => scrollTo(0, at), y); await sleep(40); }
    await p.evaluate(() => scrollTo(0, 0));
    await sleep(350);
    const shot = await p.screenshot({ fullPage: true, animations: 'disabled' });
    const words = (await p.evaluate(WORDS)).filter((w) => w.y > 0 && w.x >= 0);
    const im = await loadImage(shot);
    const cv = createCanvas(im.width, im.height), g = cv.getContext('2d');
    g.drawImage(im, 0, 0);
    const faults = [];
    for (const w of words) {
      if (w.y + w.h > im.height || w.x + w.w > im.width) continue;
      looked++;
      const d = g.getImageData(Math.floor(w.x), Math.floor(w.y), Math.max(1, Math.round(w.w)), Math.max(1, Math.round(w.h))).data;
      const all = [];
      for (let i = 0; i < d.length; i += 4) all.push(bright(d, i));
      all.sort((m, n) => m - n);
      const gap = all[Math.floor(all.length * 0.985)] - all[Math.floor(all.length * 0.015)];
      if (gap < 42) faults.push({ ...w, gap });
    }
    if (faults.length) {
      bad++;
      const f = faults[0], h = 260, wide = Math.min(im.width, 840), cut = createCanvas(wide, h), k = cut.getContext('2d');
      k.drawImage(im, Math.max(0, Math.min(im.width - wide, f.x - 60)), Math.max(0, f.y - 110), wide, h, 0, 0, wide, h);
      writeFileSync(join(out, `x-${look.name}${path}`.replace(/[^\w-]+/g, '-').replace(/^/, '') + '.png').replace(`${out}/`, `${out}/`), cut.toBuffer('image/png'));
    }
    say(`${faults.length ? '!!' : 'ok'} ${look.name} ${path}: ${words.length} words; ${faults.slice(0, 7).map((f) => `"${f.words}" ${f.who} ${f.color}, ${Math.round(f.gap)} apart at ${Math.round(f.y)}`).join(' | ') || 'every one seen'}${faults.length > 7 ? ` ... and ${faults.length - 7} more` : ''}`);
  } catch (e) { say(`?? ${look.name} ${path}: ${e.message.split('\n')[0].slice(0, 140)}`); }
  await c.close();
};
await Promise.all([0, 1, 2, 3].map(async () => { while (next < jobs.length) await one(jobs[next++]); }));
say(`== ${looked} words looked at; ${bad} pages of ${jobs.length} have one nobody can see`);
await b.close();
await here.stop();
process.exit(0);
