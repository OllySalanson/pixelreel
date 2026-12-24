// Maureen, 81, presses a key the way she presses a lift button: she puts her finger down and keeps it there till something happens. And Dele holds the microphone and talks,
// as he does in WhatsApp. Every kind of key we have, pressed for 0.1, 0.4, 0.7, 1.2 and 2.5 seconds: does it do what a quick press does?
// sheet: 240 wide, 12 of them, /./
process.env.KIT_BRAKE_MS = '300000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
const { chromium, sleep, stand } = await import('./kit.mjs');
const out = process.argv[3];
mkdirSync(out, { recursive: true });
const say = (w) => console.log(`[hold] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_FLOW_HEAR: '0' });
const b = await chromium.launch({ headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const watch = () => { globalThis.heard = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'contextmenu', 'selectionchange']) document.addEventListener(t, (e) => { globalThis.heard.push(t === 'contextmenu' && e.defaultPrevented ? 'contextmenu stopped' : t); }, true); };
const state = () => ({
  open: [...document.querySelectorAll('dialog[open], [popover]:popover-open')].map((d) => d.id || d.className).join(','), film: document.querySelector('.reel-title')?.innerText, time: document.querySelector('.reel-time')?.innerText,
  going: !!document.querySelector('.reel.is-playing, .reel [aria-label*="Pause"]:not([hidden])'), at: location.pathname + location.hash, picked: String(getSelection()).slice(0, 60), make: document.querySelector('#mynotes-make')?.innerText, mic: document.querySelector('.mynotes-mic, #mynotes-mic')?.innerText || document.querySelector('.mynotes-mic, #mynotes-mic')?.getAttribute('aria-label'), up: document.querySelector('#mynotes-mic')?.getAttribute('aria-pressed')
});
const KEYS = [
  ['/', 'Speak', (p) => p.locator('#mynotes-mic, .mynotes-mic').first()],
  ['/', 'Read by', (p) => p.locator('button:visible').filter({ hasText: /^\s*Read by/ }).first()],
  ['/', 'Easier reading', (p) => p.locator('button:visible, summary:visible').filter({ hasText: /Easier reading|^Aa/ }).first()],
  ['/', 'Menu', (p) => p.locator('button:visible, summary:visible').filter({ hasText: /^\s*Menu/ }).first()],
  ['/', 'Make it', (p) => p.locator('#mynotes-make'), 'why is the sky blue'],
  ['/watch/pension-letter', 'the big Play', (p) => p.locator('.reel-big:visible, .reel [aria-label^="Play"]:visible').first()],
  ['/watch/pension-letter', 'Next', (p) => p.locator('button:visible').filter({ hasText: /^\s*Next/ }).first()],
  ['/watch/pension-letter', 'the picture', (p) => p.locator('.reel canvas').first()],
  ['/how', 'a film to open', (p) => p.locator('button:visible, a:visible').filter({ hasText: /^\s*(Explain this page|Play|Watch)/ }).first()]
];
const rows = [];
try {
  for (const [path, name, find, typed] of KEYS) {
    const got = [];
    for (const ms of [100, 400, 700, 1200, 2500]) {
      const c = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
      const p = await c.newPage();
      p.setDefaultTimeout(7000);
      await p.addInitScript(watch);
      await p.goto(here.url + path, { waitUntil: 'load' });
      await sleep(1100);
      if (typed) { await p.locator('#mynotes-box').fill(typed); await sleep(300); }
      const cdp = await c.newCDPSession(p), e = find(p);
      try {
        await e.scrollIntoViewIfNeeded();
        await sleep(300);
        const r = await e.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        const before = await p.evaluate(state);
        await p.evaluate(() => { globalThis.heard = []; });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await sleep(ms);
        const during = await p.evaluate(state).catch(() => before);
        if (ms === 1200) await p.screenshot({ path: join(out, `${name.replace(/\W+/g, '-')}-held.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(900);
        const after = await p.evaluate(state).catch(() => ({ at: 'gone on' })), heard = await p.evaluate(() => globalThis.heard.join(' ')).catch(() => '?');
        const diff = (u, v) => Object.keys(v).filter((k) => u[k] !== v[k]).map((k) => `${k}: ${JSON.stringify(v[k])}`).join(', ');
        got.push({ ms, heard, did: diff(before, after), held: diff(before, during) });
      } catch (err) { got.push({ ms, heard: `?? ${err.message.split('\n')[0].slice(0, 90)}`, did: '' }); }
      await c.close();
    }
    rows.push([name, got]);
    say(`${name}: ${got.map((g) => `${g.ms}ms ${/\bclick\b/.test(g.heard) ? 'PRESSED' : `not pressed (${g.heard})`}${g.did ? ` {${g.did}}` : ' {nothing}'}`).join(' ; ')}`);
  }
} catch (e) { say(`?? ${e.message.split('\n')[0]}`); }
say(`== done: ${rows.map(([n, g]) => `${n} ${g.filter((x) => /\bclick\b/.test(x.heard)).map((x) => x.ms).join('/') || 'never'}`).join(' ; ')}`);
await b.close();
await here.stop();
process.exit(0);
