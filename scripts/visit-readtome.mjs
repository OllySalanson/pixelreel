// Read this page to me: is the key that stops it in sight, is the page left alone once they move it, does it go on from there; and Moving, on a device that asks for less motion
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`READ ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 600)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const VOICE = () => {
  let line = [], now = null, late = 0; window.said = [];
  const next = () => { now = line.shift() ?? null; if (!now) return; window.said.push(now.text); now.onstart?.(); late = setTimeout(() => { const done = now; now = null; done.onend?.(); next(); }, window.quick ? 260 : 700); };
  const voice = { getVoices: () => [{ lang: 'en-GB', name: 'Stand-in', default: true, localService: true }], speak(u) { line.push(u); if (!now) next(); }, cancel() { clearTimeout(late); line = []; now = null; }, pause() {}, resume() {}, addEventListener() {}, get speaking() { return Boolean(now); }, get pending() { return line.length > 0; } };
  Object.defineProperty(window, 'speechSynthesis', { value: voice, configurable: true }); window.SpeechSynthesisUtterance = class { constructor(words) { this.text = words; } };
  localStorage.setItem('pixelreel-count', 'off');
};
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const [kind, launcher] of [['chromium', chromium], ['webkit', webkit]]) {
  const c = await launcher.launch();
  const open = async (w, h, more = {}) => { const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', ...(w < 700 ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}), ...more }); await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(VOICE); const page = await context.newPage(); page.on('pageerror', (e) => say(`${kind} page error`, e.message)); return page; };
  const shot = (page, name) => page.screenshot({ path: `${out}/${kind}-${name}.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
  const stands = (page) => page.evaluate(() => { const keys = [...document.querySelectorAll('button')].filter((b) => /^(Stop reading|Go on reading|Read this page to me)$/.test(b.textContent) && getComputedStyle(b).visibility !== 'hidden' && b.offsetWidth); return `${keys.map((b) => { const r = b.getBoundingClientRect(); return `"${b.textContent}" ${r.top >= 0 && r.bottom <= innerHeight ? 'in sight' : `off the screen, at ${Math.round(r.top)} of ${innerHeight}`}`; }).join(' and ')} | page at ${Math.round(scrollY)} | keyboard on "${document.activeElement?.textContent.trim().slice(0, 24)}" | reading "${document.querySelector('.is-aloud')?.textContent.trim().slice(0, 40) ?? ''}"`; });
  for (const [to, w, h] of [['/app', 390, 780], ['/claude', 1280, 720]]) {
    const page = await open(w, h); await page.goto(to, { waitUntil: 'load' }); await wait(900);
    const key = page.locator('button[data-read-page]:visible').first(); await key.scrollIntoViewIfNeeded(); await wait(400); say(`${kind} ${to}, before`, await stands(page));
    await key.click(); await wait(1500); say(`${kind} ${to}, 1.5 seconds in`, await stands(page)); await shot(page, `${to.slice(1)}-reading`);
    if (w > 700) await page.mouse.wheel(0, 700); else await page.evaluate((webkit) => { if (webkit) { dispatchEvent(new WheelEvent('wheel', { deltaY: 700 })); scrollBy(0, 700); return; } document.body.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: 300 })] })); scrollBy(0, 700); }, kind === 'webkit');
    await wait(600); const at = await page.evaluate(() => scrollY); await wait(3000); say(`${kind} ${to}, moved on to ${Math.round(at)}, three seconds later`, await stands(page));
    await page.keyboard.press('Escape'); await wait(300); say(`${kind} ${to}, Escape`, await stands(page));
    const n = await page.evaluate(() => window.said.length), last = await page.evaluate(() => window.said.at(-1));
    if (await page.locator('.stop-reading:visible').count()) { await shot(page, `${to.slice(1)}-stopped`); await page.locator('.stop-reading:visible').click(); } else { const again = page.locator('button[data-read-page]:visible').first(); await again.scrollIntoViewIfNeeded(); await again.click(); } await wait(500); say(`${kind} ${to}, pressed again`, `stopped at "${last}", goes on with "${await page.evaluate((i) => window.said[i], n)}"`);
  }
  for (const w of [390, 1280]) {   // Add to Claude to its end, quickly: is what is being said in sight, its shut questions among them
    const page = await open(w, 780, { reducedMotion: 'reduce' }); await page.addInitScript(() => { window.quick = true; }); await page.goto('/claude', { waitUntil: 'load' }); await wait(900); await page.locator('button[data-read-page]:visible').first().click();
    const seen = { out: 0, of: 0, which: [] }; let last = -1;
    for (let i = 0; i < 260; i++) { const now = await page.evaluate(() => { const one = document.querySelector('.is-aloud'); if (!one) return null; const { top, bottom } = one.getBoundingClientRect(); return { n: window.said.length, words: window.said.at(-1), y: Math.round(scrollY), out: bottom < 60 || top > innerHeight - 60 }; }); if (!now) break; if (now.n !== last) { last = now.n; await wait(90); const again = await page.evaluate(() => { const one = document.querySelector('.is-aloud'); if (!one) return null; const { top, bottom } = one.getBoundingClientRect(); return bottom < 60 || top > innerHeight - 60; }); seen.of++; if (again) { seen.out++; seen.which.push(`"${now.words.slice(0, 24)}" at ${now.y}`); } } await wait(40); }
    say(`${kind} /claude ${w} to its end`, `${seen.out} of ${seen.of} sentences said out of sight ${seen.which.slice(0, 6).join(' ; ')}`);
  }
  if (kind === 'chromium') {
    const app = await open(390, 780); await app.goto('/app', { waitUntil: 'load' }); await wait(800); await app.locator('button[data-read-page]:visible').first().click(); await wait(900);
    say('what /app says of its keys', (await app.evaluate(() => window.said.filter((one) => /press|there/i.test(one)))).join(' | '));
    for (const [to, w] of []) { const p = await open(w, 780); await p.goto(to, { waitUntil: 'load' }); await wait(900); say(`fit ${to} ${w}`, await p.evaluate(FIT)); await shot(p, `${to.slice(1)}-${w}`); }
    const big = await open(320, 700); await big.addInitScript(() => localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', font: 'opendyslexic', space: '3' }))); await big.goto('/app', { waitUntil: 'load' }); await wait(900); await big.locator('button[data-read-page]:visible').first().click(); await wait(1200); say('biggest letters', await stands(big)); await shot(big, 'biggest');
  }
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const page = await open(1280, 800, { reducedMotion }); await page.goto('/', { waitUntil: 'load' }); await wait(900);
    const motion = () => page.evaluate(() => { const probe = document.body.appendChild(Object.assign(document.createElement('span'), { className: 'foot-key is-pressed' })), moves = getComputedStyle(probe).animationName; probe.remove(); return `ticked "${document.querySelector('[name="motion"]:checked')?.value}" | a blink is ${moves} | kept ${localStorage.getItem('pixelreel-comfort')}`; });
    await page.locator('[data-open="comfort"]:visible').first().click(); await wait(700); say(`${kind} motion ${reducedMotion}, as it comes`, await motion());
    await page.locator('label:has([name="motion"][value="on"])').click(); await wait(300); say(`${kind} motion ${reducedMotion}, Moving pressed`, await motion());
    await page.reload({ waitUntil: 'load' }); await wait(700); say(`${kind} motion ${reducedMotion}, loaded again`, await motion());
    await page.locator('[data-open="comfort"]:visible').first().click(); await wait(500); await page.locator('label:has([name="motion"][value="off"])').click(); await wait(300); say(`${kind} motion ${reducedMotion}, Still pressed`, await motion());
  }
  await c.close();
}
process.exit(0);
