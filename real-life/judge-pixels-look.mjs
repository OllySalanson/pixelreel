// The film's picture and the small pictures of films, as they are and with the browser's own softening as it shrinks them, cut out of the glass and magnified, for the eye.
process.env.KIT_BRAKE_MS = '240000';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium, webkit, sleep } = await import('./kit.mjs'); const { createCanvas, loadImage } = await import('@napi-rs/canvas');
const site = 'https://pixelreel.pro', out = `${process.argv[3]}/look`, say = (w) => console.log(`[look] ${w}`); mkdirSync(out, { recursive: true });
const SCREENS = [['laptop', 1366, 700, 1, chromium], ['windows125', 1536, 730, 1.25, chromium], ['mac', 1440, 800, 2, chromium], ['iphone', 393, 700, 3, webkit], ['pixel', 412, 780, 2.625, chromium], ['cheap', 360, 640, 2, chromium]];
await Promise.all([chromium, webkit].map(async (kind) => { const b = await kind.launch({ headless: true });
  for (const [name, width, height, dpr] of SCREENS.filter((x) => x[4] === kind)) {
    const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: width < 500, hasTouch: width < 500, reducedMotion: 'reduce', bypassCSP: true }); await c.route(/google-analytics|googletagmanager/, (r) => r.abort()); await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
    const p = await c.newPage();
    for (const [what, path, q] of [['film', '/watch/pension-letter', 'main .reel canvas'], ['small', '/', 'canvas.shot']]) {
      await p.goto(site + path, { waitUntil: 'load' }); await sleep(2000); const one = p.locator(q).first(); await one.scrollIntoViewIfNeeded(); await sleep(1800); const cut = [];
      for (const how of ['pixelated', 'auto']) { await p.evaluate(([sel, h]) => document.querySelectorAll(sel).forEach((e) => { e.style.imageRendering = h; }), [q, how]); await sleep(500); cut.push(await loadImage(await one.screenshot({ animations: 'disabled' }))); }
      const w = Math.min(230, cut[0].width), h = Math.min(170, cut[0].height), z = 4, x0 = Math.max(0, Math.round((cut[0].width - w) / 2)), y0 = Math.max(0, Math.round(cut[0].height * 0.2)), k = createCanvas(w * z * 2 + 20, h * z), g = k.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height); cut.forEach((m, i) => g.drawImage(m, x0, y0, w, h, i * (w * z + 20), 0, w * z, h * z));
      writeFileSync(`${out}/${name}-${what}.png`, k.toBuffer('image/png')); const whole = createCanvas(cut[0].width * 2 + 20, cut[0].height), v = whole.getContext('2d'); cut.forEach((m, i) => v.drawImage(m, i * (m.width + 20), 0)); writeFileSync(`${out}/${name}-${what}-true.png`, whole.toBuffer('image/png')); say(`${name} ${what}: ${cut[0].width} by ${cut[0].height} dots`);
    }
    await c.close();
  }
  await b.close(); }));
process.exit(0);
