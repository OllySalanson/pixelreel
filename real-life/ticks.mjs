// Colin sees no colour. In Easier reading, which one has he chosen? As it is, and with a tick; at the smallest and the biggest letters, on a phone, a small phone and a laptop.
// sheet: 300 wide, 24 of them, /./
process.env.KIT_BRAKE_MS = '240000'; process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { execSync } from 'node:child_process'; import { mkdirSync } from 'node:fs'; import { join } from 'node:path';
const { chromium, sleep, stand } = await import('./kit.mjs'); const out = process.argv[3]; mkdirSync(out, { recursive: true }); const say = (w) => console.log(`[tick] ${w}`);
const go = async (tag, port) => {
  const here = await stand(port, { PIXELREEL_FLOW_DOOR: '1' }), b = await chromium.launch();
  for (const [name, set] of [['phone', { viewport: { width: 390, height: 1500 }, isMobile: true, hasTouch: true }], ['small', { viewport: { width: 320, height: 1900 }, isMobile: true, hasTouch: true }], ['laptop', { viewport: { width: 1280, height: 900 } }]]) for (const big of [false, true]) {
    const c = await b.newContext({ ...set, serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(here.url, { waitUntil: 'load' }); await sleep(700); await p.locator('.mynotes-comfort').first().click(); await sleep(600);
    if (big) { for (const w of [/^OpenDyslexic/, /^Biggest/, /^Very roomy/]) { await p.locator('dialog[open] .pick label').filter({ hasText: w }).first().click(); await sleep(250); } await sleep(500); }
    const r = await p.evaluate(() => [...document.querySelectorAll('dialog[open] .pick label')].map((l) => { const s = l.querySelector('span'), i = l.querySelector('input'), q = l.getBoundingClientRect(), a = document.createRange(); a.selectNodeContents(s); const t = a.getBoundingClientRect(); return { w: s.textContent.trim(), on: i.checked, box: [q.left, q.top, q.width, q.height].map(Math.round).join(','), gap: Math.round(q.right - t.right) }; }));
    say(`${tag} ${name}${big ? ' biggest' : ''}: ${r.filter((x) => x.on).map((x) => `${x.w} (${x.gap}px at its side)`).join(', ')}; boxes ${r.map((x) => x.box).join(' ').length > 0 ? r.map((x) => x.box).join(' ').split('').reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) : ''}`);
    const cdp = await c.newCDPSession(p); if (name !== 'laptop') await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'achromatopsia' }); await p.locator('dialog[open]').screenshot({ path: join(out, `${name}${big ? '-biggest' : ''}-${tag}.jpg`), type: 'jpeg', quality: 75 }); await c.close();
  }
  await b.close(); await here.stop();
};
await go('as it is', 8800); execSync('git apply real-life/f87.patch'); await go('with a tick', 8850);
say(`tests: ${(() => { try { return execSync('node --test --test-reporter=tap test/site.test.js 2>&1', { encoding: 'utf8', timeout: 200000 }); } catch (e) { return e.stdout; } })().split('\n').filter((l) => /^# (pass|fail)|^ *not ok/.test(l)).join(' ')}`); say('== done'); process.exit(0);
