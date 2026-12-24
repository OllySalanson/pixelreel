// The words inside a film's picture on a plain laptop and a cheap phone: as they are, softened, and at a width that is a whole number of dots. For the eye, at their true size and magnified.
process.env.KIT_BRAKE_MS = '200000';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium, sleep } = await import('./kit.mjs'); const { createCanvas, loadImage } = await import('@napi-rs/canvas');
const site = 'https://pixelreel.pro', out = `${process.argv[3]}/words`, say = (w) => console.log(`[words] ${w}`); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ headless: true });
await Promise.all([['laptop', 1366, 700, 1], ['windows125', 1536, 730, 1.25], ['cheap', 360, 640, 2], ['big', 1920, 970, 1]].map(async ([name, width, height, dpr]) => {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: width < 500, hasTouch: width < 500, reducedMotion: 'reduce', bypassCSP: true }); await c.route(/google-analytics|googletagmanager/, (r) => r.abort()); await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
  const p = await c.newPage();
  for (const [film, scene] of [['pension-letter', 3], ['offside-rule', 1], ['gas-meter', 4]]) {
    await p.goto(`${site}/watch/${film}`, { waitUntil: 'load' }); await sleep(2200); const one = p.locator('main .reel canvas').first(); await one.scrollIntoViewIfNeeded();
    for (let i = 0; i < scene; i++) { await p.getByRole('button', { name: /^Next/ }).first().click().catch(() => {}); await sleep(500); } await sleep(1500); await p.keyboard.press('Escape'); const cut = [], how = await one.evaluate((e) => [e.width, e.getBoundingClientRect().width * devicePixelRatio]);
    for (const k of ['pixelated', 'auto']) { await one.evaluate((e, h) => { e.style.imageRendering = h; }, k); await sleep(400); cut.push(await loadImage(await one.screenshot({ animations: 'disabled' }))); }
    const n = Math.max(1, Math.floor(how[1] / 320)); await one.evaluate((e, w) => { e.style.imageRendering = 'pixelated'; e.style.width = `${w}px`; e.style.height = `${w * 9 / 16}px`; e.style.maxWidth = 'none'; }, 320 * n / dpr); await sleep(400); cut.push(await loadImage(await one.screenshot({ animations: 'disabled' })));
    const w = Math.max(...cut.map((m) => m.width)), h = Math.max(...cut.map((m) => m.height)), t = createCanvas(w * 3 + 24, h), g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.width, t.height); cut.forEach((m, i) => g.drawImage(m, i * (w + 12), 0)); writeFileSync(`${out}/${film}-${name}-true.png`, t.toBuffer('image/png'));
    const z = 3, cw = Math.min(300, w), ch = Math.min(110, h), y = Math.round(h * 0.08), k = createCanvas(cw * z, (ch * z + 10) * 3), q = k.getContext('2d'); q.imageSmoothingEnabled = false; q.fillStyle = '#fff'; q.fillRect(0, 0, k.width, k.height); cut.forEach((m, i) => q.drawImage(m, Math.round((m.width - cw) / 2), y, cw, ch, 0, i * (ch * z + 10), cw * z, ch * z)); writeFileSync(`${out}/${film}-${name}.png`, k.toBuffer('image/png'));
    say(`${film} on ${name}: ${how[0]} drawn, ${how[1].toFixed(1)} dots shown, ${(how[1] / 320).toFixed(3)} dots to one of its pixels`);
  }
  await c.close();
})); await b.close(); process.exit(0);
