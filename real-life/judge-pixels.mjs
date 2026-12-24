// Pixel art is only as good as its pixels are square. On each kind of screen, how many real dots wide is one pixel of the picture, and are they all the same?
process.env.KIT_BRAKE_MS = '300000';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium, sleep } = await import('./kit.mjs'); const { createCanvas, loadImage } = await import('@napi-rs/canvas'); void createCanvas;
const site = 'https://pixelreel.pro', out = `${process.argv[3]}/pixels`, say = (w) => console.log(`[pixels] ${w}`); mkdirSync(out, { recursive: true });
const SCREENS = [['a laptop', 1366, 700, 1], ['Windows at 125%', 1536, 730, 1.25], ['Windows at 150%', 1280, 640, 1.5], ['a Mac', 1440, 800, 2], ['an iPhone', 393, 700, 3], ['a small iPhone', 375, 600, 2], ['a Pixel', 412, 780, 2.625], ['a Samsung', 360, 700, 3], ['a cheap Android', 360, 640, 2], ['a Samsung, bigger letters', 384, 740, 2.8125], ['a laptop at 110%', 1242, 636, 1.1]];
const b = await chromium.launch({ channel: 'chromium', headless: true });
/** The widths, in real dots, of the runs of one colour across a row of the picture: in even pixel art each is a whole number of the picture's own pixels. */
const runs = (ctx, w, h) => { const seen = new Map(); for (let y = 2; y < h; y += Math.max(1, Math.floor(h / 40))) { const d = ctx.getImageData(0, y, w, 1).data; let from = 0; for (let x = 1; x <= w; x++) { const i = x * 4, j = i - 4; if (x < w && d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2]) continue; if (from > 0 && x < w) seen.set(x - from, (seen.get(x - from) ?? 0) + 1); from = x; } } return seen; };
for (const [name, width, height, dpr] of SCREENS) {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: width < 500, hasTouch: width < 500, reducedMotion: 'reduce' }); await c.route(/google-analytics|googletagmanager/, (r) => r.abort()); await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
  for (const path of ['/watch/offside-rule', '/']) {
    const p = await c.newPage(); await p.goto(site + path, { waitUntil: 'load' }); await sleep(2200);
    const all = await p.evaluate(() => [...document.querySelectorAll('canvas, img, svg')].filter((e) => e.checkVisibility()).map((e, i) => { e.dataset.labPic = i; const r = e.getBoundingClientRect(), own = e.width?.baseVal ? (e.viewBox?.baseVal?.width || 0) : e.localName === 'img' ? e.naturalWidth : e.width; return { i, tag: e.localName, cls: String(e.className?.baseVal ?? e.className ?? '').slice(0, 24) || String(e.parentElement?.className?.baseVal ?? e.parentElement?.className ?? '').slice(0, 24), w: r.width, h: r.height, x: r.x, y: r.y + scrollY, own, how: getComputedStyle(e).imageRendering }; }).filter((e) => e.w > 60 && e.own));
    const bad = all.map((e) => ({ ...e, each: e.w * dpr / e.own })).filter((e) => Math.abs(e.each - Math.round(e.each)) > 0.02 * e.each || e.each < 1);
    const show = (e) => `${e.tag}.${e.cls} ${e.own} across ${Math.round(e.w)} (${e.each.toFixed(3)} dots each, begins at dot ${(e.x * dpr).toFixed(2)}, ${e.how})`;
    say(`${name} (${width} at ${dpr}) ${path}: ${all.length} pictures, ${bad.length} not a whole number of dots${bad.length ? `: ${bad.slice(0, 5).map(show).join(' ; ')}` : ''}`);
    if (path !== '/') { const one = all.find((e) => e.tag === 'canvas' && e.w > 200); if (one) { const png = await p.locator(`[data-lab-pic="${one.i}"]`).first().screenshot({ animations: 'disabled' }).catch(() => null); if (png) { writeFileSync(`${out}/${name.replace(/\W+/g, '-')}.png`, png); const im = await loadImage(png), k = createCanvas(im.width, im.height), x = k.getContext('2d'); x.drawImage(im, 0, 0); const s = [...runs(x, im.width, im.height)].filter(([n]) => n < 14).sort((m, n) => m[0] - n[0]).map(([n, v]) => `${n}:${v}`); say(`   the film's picture, ${one.own} by its own, ${(one.w * dpr).toFixed(1)} dots wide (${(one.w * dpr / one.own).toFixed(3)} each): runs of one colour, in dots: ${s.join(' ')}`); } } }
    await p.close();
  }
  await c.close();
}
await b.close(); process.exit(0);
