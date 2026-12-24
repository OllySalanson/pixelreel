import { execSync } from 'node:child_process';
import { firefox } from 'playwright';
import { chromium, open, wait, webkit } from './lib.mjs';
const out = process.argv[2], what = process.argv[3], NAMES = { 8791: 'before', 8792: 'now' };
const at = (page) => page.evaluate(() => { const r = document.querySelector('.reel').pixelreel, p = r.player; return { scene: p.index + 1, s: Math.round(p.positionMs / 100) / 10, ended: p.ended, playing: p.playing, from: r.narrator.lastSource, plays: window.plays, all: Math.round(r.show.line.total / 1000), words: document.querySelector('.reel-words p.on')?.textContent.trim().slice(0, 90) }; });
const counted = { fn: () => { window.plays = 0; const was = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (...a) { window.plays++; this.addEventListener('error', () => { window.fault = `${this.error?.code} ${this.error?.message?.slice(0, 60)}`; }, { once: true }); return was.apply(this, a); }; } };
const made = async (browser, port) => {
  const { context, page } = await open(browser, 1280, { init: counted, more: { serviceWorkers: 'block' } });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(700);
  await page.locator('#make textarea').first().fill('why has my gas bill gone up');
  await page.getByRole('button', { name: /^Make it/ }).first().click();
  await page.waitForURL(/\/r\//, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').pixelreel.coming, null, { timeout: 60000 });
  return { context, page };
};
const quiet = async (kind, port) => {
  const browser = await kind.launch(), name = `${NAMES[port]}-${kind.name()}-${what}`;
  try {
    const { page } = await made(browser, port), t0 = Date.now();
    if (!(await at(page)).playing) await page.locator('.reel-play').first().click();
    if (what === 'taken') { await wait(7000); console.log(name, 'before they go', JSON.stringify(await at(page))); return { browser, page, name }; }
    for (const s of [3, 12, 35]) { await wait(Math.max(0, s * 1000 - (Date.now() - t0))); console.log(name, `after ${s} s`, JSON.stringify(await at(page)), await page.evaluate(() => window.fault ?? 'no fault')); }
    await page.screenshot({ path: `${out}/${name}.png` });
    const left = await at(page);
    if (!left.ended && left.scene > 1) { await page.waitForFunction(() => document.querySelector('.reel').pixelreel.player.ended, null, { timeout: 90000 }).catch(() => {}); console.log(name, `after ${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(await at(page))); }
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await browser.close();
};
if (what === 'none') {
  await Promise.all([[firefox, 8791], [firefox, 8792], [webkit, 8792], [chromium, 8792]].map((one) => quiet(...one)));
  const browser = await chromium.launch();
  for (const port of [8791, 8792]) {
    const { context, page } = await made(browser, port), name = `${NAMES[port]}-held`;
    await page.evaluate(() => { const r = document.querySelector('.reel'); window.full = window.sound = window.play = 0; let was = r.classList.contains('is-full'), p = r.pixelreel.player, muted = p.muted, playing = p.playing; const look = () => { if (r.classList.contains('is-full') !== was) { was = !was; window.full++; } if (p.muted !== muted) { muted = p.muted; window.sound++; } if (p.playing !== playing) { playing = p.playing; window.play++; } requestAnimationFrame(look); }; look(); });
    for (const key of ['f', 'm', 'k', ' ', 'ArrowRight', 'ArrowLeft']) {
      const before = await at(page), changes = await page.evaluate(() => [window.full, window.sound, window.play]);
      const t0 = Date.now(); let i = 0; while (Date.now() - t0 < 3000) { await page.keyboard.down(key); i++; await wait(20); } await page.keyboard.up(key); await wait(700);
      const after = await at(page), now = await page.evaluate(() => [window.full, window.sound, window.play]);
      console.log(name, JSON.stringify(key), `held 3 s (${i} keydowns): full screen changed ${now[0] - changes[0]}, sound ${now[1] - changes[1]}, play ${now[2] - changes[2]}, scene ${before.scene} to ${after.scene}`);
    }
    await page.evaluate(() => document.querySelector('.reel-full').focus());
    const was = await page.evaluate(() => window.full); for (let i = 0; i < 60; i++) { await page.keyboard.down('Enter'); await wait(20); } await page.keyboard.up('Enter'); await wait(700);
    console.log(name, 'Enter held on the full screen key: changed', await page.evaluate(() => window.full) - was);
    await context.close();
  }
  await browser.close();
} else {
  const all = (await Promise.all([[firefox, 8791], [firefox, 8792], [webkit, 8792], [chromium, 8792]].map((one) => quiet(...one)))).filter(Boolean);
  execSync('pulseaudio -k'); console.log('the speakers are gone');
  for (const s of [3, 15, 40]) { await wait(s === 3 ? 3000 : s === 15 ? 12000 : 25000); for (const { page, name } of all) console.log(name, `${s} s after`, JSON.stringify(await at(page)), await page.evaluate(() => window.fault ?? 'no fault')); }
  for (const { browser } of all) await browser.close();
}
