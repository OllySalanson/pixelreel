// The speed key in real browsers (scripts/visit.mjs, --stand): that it reads at each speed with the voice as deep as ever and the pictures beside it,
// with a mouse and a keyboard, in step with Easier reading, in a reel still being made, and in frames.
/* global document, Audio, AudioContext, getComputedStyle */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { devices, firefox, webkit } from 'playwright';

// Firefox plays nothing on a machine with no speakers: a pretend one
try { execSync('sudo apt-get install -y -q pulseaudio >/dev/null 2>&1; pulseaudio --start --exit-idle-time=-1; pactl load-module module-null-sink', { timeout: 120_000 }); } catch (err) { console.log('firefox no pretend speaker:', err.message.slice(0, 300)); }
const [site, out] = process.argv.slice(2), WATCH = new URL('/watch/why-does-popcorn-pop', site).href;
const fit = `document.fonts.ready.then(() => ${readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8').replace(/^\/\/.*$/gm, '').trim().replace(/;$/, '')})`;
const press = `document.fonts.ready.then(() => ${readFileSync(new URL('./site-press.js', import.meta.url), 'utf8').replace(/^\/\/.*$/gm, '').trim().replace(/;$/, '')})`;
const host = createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(`<body style="margin:4px">${[[320, 330], [300, 250], [480, 270], [560, 315], [854, 480], [320, 560]].map(([w, h]) => `<iframe src="${WATCH}/embed" width="${w}" height="${h}" allow="autoplay; fullscreen" style="border:0;margin:4px;vertical-align:top"></iframe>`).join('')}`); }).listen(8950);

/** The middle pitch of the first seconds of a recording read at `rate`, in Hz, as the browser gives it out. */
const pitch = async (rate) => {
  const { playsAt } = await import(document.querySelector('script[src*="main.js"]').src.replace('main.js', 'pace.js'));
  const audio = new Audio(document.querySelector('.reel').pixelreel.audio.src), context = new AudioContext(), box = context.createScriptProcessor(4096, 1, 1), found = [];
  playsAt(audio, rate);
  box.onaudioprocess = ({ inputBuffer }) => {
    const wave = inputBuffer.getChannelData(0), sr = inputBuffer.sampleRate;
    if (wave.reduce((sum, one) => sum + one * one, 0) / wave.length < 1e-4) return;
    let best = 0, at = 0;
    for (let lag = Math.floor(sr / 400); lag < sr / 60; lag++) { let sum = 0; for (let i = 0; i < 2000; i++) sum += wave[i] * wave[i + lag]; if (sum > best) { best = sum; at = lag; } }
    if (at) found.push(sr / at);
  };
  context.createMediaElementSource(audio).connect(box); box.connect(context.destination);
  await context.resume();
  await audio.play();
  await new Promise((done) => setTimeout(done, 3000));
  audio.pause();
  found.sort((a, b) => a - b);
  return { hz: Math.round(found[found.length >> 1] ?? 0), of: found.length, keeps: [audio.preservesPitch, audio.webkitPreservesPitch] };
};
const beat = async (ms) => {
  const page = document.querySelector('.reel').pixelreel, from = page.player.positionMs, voice = page.audio.currentTime, scene = page.player.index, t = performance.now();
  await new Promise((done) => setTimeout(done, ms));
  const s = (performance.now() - t) / 1000;
  return { by: page.narrator.lastSource, pace: document.documentElement.dataset.pace ?? 'usual', rate: page.audio.playbackRate, reel: ((page.player.positionMs - from) / 1000 / s).toFixed(2), voice: page.player.index === scene ? ((page.audio.currentTime - voice) / s).toFixed(2) : 'next', apart: Math.round(page.player.elapsedMs - page.audio.currentTime * 1000), playing: page.player.playing };
};
const says = (page) => page.evaluate(() => [...document.querySelectorAll('.reel-speed [data-pace]')].find((one) => getComputedStyle(one).visibility === 'visible').textContent);

/** Runs `work`, which has `s` seconds at most, and says what stopped it. */
const step = async (log, what, s, work) => {
  if (what !== 'made') return;
  let timer;
  try { await Promise.race([work(), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`not over in ${s} seconds`)), s * 1000); })]); } catch (err) { log('FAILED', what, err.message.slice(0, 400)); }
  clearTimeout(timer);
};

async function visit(name, kind) {
  const began = Date.now();
  const log = (...words) => console.log(name, ...words);
  const browser = await kind.launch(name === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {});
  const phone = name === 'firefox' ? { viewport: { width: 390, height: 844 }, hasTouch: true } : devices[name === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
  const open = async (look, at = WATCH) => {
    const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    page.on('pageerror', (fault) => log('PAGE ERROR', fault.message));
    await page.goto(at, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    return page;
  };
  const laptop = { viewport: { width: 1366, height: 768 } };
  await Promise.all([
    step(log, 'playing', 60, async () => {
      const page = await open(laptop);
      await page.click('.reel-play');
      await page.waitForTimeout(1500);
      for (let i = 0; i < 6; i++) {
        log('plays', await says(page), JSON.stringify(await page.evaluate(beat, 700)));
        await page.click('.reel-speed');
        await page.waitForTimeout(1300);
      }
      await page.keyboard.press(' ');
      log('mouse, then Space pauses:', await page.evaluate(() => !document.querySelector('.reel').pixelreel.player.playing));
      await page.waitForTimeout(1500);   // no hand is on another key in the same instant, which onepress.js takes for one press
      await page.focus('.reel-speed');
      const was = await says(page);
      await page.keyboard.press('Enter'); await page.waitForTimeout(600); await page.keyboard.press(' '); await page.waitForTimeout(300);
      log('Enter and Space on the key:', was, '->', await says(page));
      log('named', await page.locator('.reel-corner').first().ariaSnapshot());
      await page.evaluate(() => localStorage.setItem('pixelreel-comfort', '{"pace":"fast"}'));
      await page.reload(); await page.waitForTimeout(1000);
      log('kept, after a reload:', await says(page));
      await page.screenshot({ path: `${out}/${name}-laptop.png` });
    }),
  ]);
  await Promise.all([
    step(log, 'just after a press', 60, async () => {
      const page = await open(laptop);
      await page.click('.reel-play');
      await page.waitForTimeout(1500);
      for (let i = 0; i < 5; i++) log('after', JSON.stringify(await page.evaluate(async () => {
        const reel = document.querySelector('.reel').pixelreel, seen = [];
        document.querySelector('.reel-speed').click();
        for (let n = 0; n < 20; n++) { await new Promise((done) => setTimeout(done, 120)); seen.push(`${reel.player.index}:${reel.audio.currentTime.toFixed(2)}/${(reel.player.elapsedMs / 1000).toFixed(2)}${reel.audio.ended ? 'e' : reel.audio.readyState}`); }
        return [reel.audio.playbackRate, ...seen].join(' ');
      })));
    }),
    step(log, 'pitch', 60, async () => {
      const page = await open(laptop);
      await page.click('.reel-play');
      await page.waitForTimeout(1000);
      await page.click('.reel-play');
      for (const rate of [1, 2, 0.8]) log('pitch at', rate, JSON.stringify(await page.evaluate(pitch, rate)));
    }),
    step(log, 'a finger', 40, async () => {
      const page = await open(phone);
      await page.locator('main .reel-corner').first().scrollIntoViewIfNeeded();
      await page.locator('main .reel-speed').first().tap();
      log('a finger:', await says(page));
      await page.screenshot({ path: `${out}/${name}-phone.png` });
    }),
  ]);
  await Promise.all([
    ...[320, 1366].map((width) => step(log, `fit ${width}`, 90, async () => { const page = await open({ viewport: { width, height: 740 } }); log('fit', width, await page.evaluate(fit)); })),
    step(log, 'press', 90, async () => { const page = await open(laptop); log('press', JSON.stringify(await page.evaluate(press)).slice(0, 700)); }),
  ]);
  await Promise.all([
    step(log, 'frames', 40, async () => {
      const page = await open({ viewport: { width: 1250, height: 1150 } }, 'http://localhost:8950/');
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${out}/${name}-frames.png` });
    }),
    step(log, 'made', 150, async () => {   // a reel made here, played at 2x from the moment it can be
      const page = await open({ viewport: { width: 1000, height: 700 } }, site);
      await page.waitForTimeout(2000);
      await page.evaluate(() => { const box = document.getElementById('mynotes-box'); box.value = 'Why do volcanoes in Iceland rumble at night?'; box.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => document.getElementById('mynotes-make').click(), 300); });
      await page.waitForURL(/\/r\//).catch(async (err) => { await page.screenshot({ path: `${out}/${name}-made.png` }); throw err; });
      await page.waitForFunction(() => { const reel = document.querySelector('.reel')?.pixelreel; return reel?.player && !reel.speedKey.disabled; }, null, { timeout: 80_000 });
      await page.evaluate(() => { if (!document.querySelector('.reel').pixelreel.player.playing) document.querySelector('.reel-play').click(); for (let i = 0; i < 3; i++) document.querySelector('.reel-speed').click(); });
      log('made', JSON.stringify(await page.evaluate(async () => {
        const reel = document.querySelector('.reel').pixelreel, seen = { stillMade: reel.coming, waits: 0, rates: [] }, lines = new Set(), t = performance.now();
        while (!reel.player.ended && performance.now() - t < 80_000) {
          await new Promise((done) => setTimeout(done, 100));
          if (reel.narrator.lastSource === 'waiting') seen.waits += 1;
          if (reel.narrator.lastSource === 'clip') lines.add(reel.player.index);
          if (seen.rates.at(-1)?.[0] !== reel.audio.playbackRate) seen.rates.push([reel.audio.playbackRate, Math.round((performance.now() - t) / 1000)]);
        }
        return { ...seen, ended: reel.player.ended, said: lines.size, scenes: reel.show.reel.scenes.length, took: Math.round((performance.now() - t) / 1000) };
      })));
    })
  ]);
  log('over in', Math.round((Date.now() - began) / 1000), 's');
  await browser.close();
}
const all = async () => { for (const [name, kind] of [['firefox', firefox], ['webkit', webkit]]) await visit(name, kind); };
await Promise.race([all(), new Promise((done) => setTimeout(done, 700_000))]);
host.close();
process.exit(0);
