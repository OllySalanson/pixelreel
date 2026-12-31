// The speed key in real browsers (scripts/visit.mjs, --stand): that it reads at each speed with the voice as deep as ever and the pictures beside it,
// with a mouse and a keyboard, in step with Easier reading, in a reel still being made, and in frames.
/* global document, localStorage, AudioContext */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { chromium, devices, firefox, webkit } from 'playwright';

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
  return { pace: document.documentElement.dataset.pace ?? 'usual', rate: page.audio.playbackRate, reel: ((page.player.positionMs - from) / 1000 / s).toFixed(2), voice: page.player.index === scene ? ((page.audio.currentTime - voice) / s).toFixed(2) : 'next', apart: Math.round(page.player.elapsedMs - page.audio.currentTime * 1000), playing: page.player.playing };
};
const says = (page) => page.evaluate(() => [...document.querySelectorAll('.reel-speed [data-pace]')].find((one) => getComputedStyle(one).visibility === 'visible').textContent);

async function visit(name, kind) {
  const log = (...words) => console.log(name, ...words);
  const browser = await kind.launch(name === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {});
  const phone = name === 'firefox' ? { viewport: { width: 390, height: 844 }, hasTouch: true } : devices[name === 'webkit' ? 'iPhone 13' : 'Pixel 7'];
  const open = async (look, at = WATCH) => {
    const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    page.on('pageerror', (fault) => log('PAGE ERROR', fault.message));
    await page.goto(at, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    return page;
  };
  try {
    const laptop = await open({ viewport: { width: 1366, height: 768 } });
    await laptop.click('.reel-play');
    await laptop.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) {
      log('plays', await says(laptop), JSON.stringify(await laptop.evaluate(beat, 700)));
      await laptop.click('.reel-speed');
      await laptop.waitForTimeout(1300);
    }
    log('mouse then Space pauses:', await laptop.keyboard.press(' ').then(() => laptop.evaluate(() => !document.querySelector('.reel').pixelreel.player.playing)));
    await laptop.focus('.reel-speed');
    const was = await says(laptop);
    await laptop.keyboard.press('Enter'); await laptop.keyboard.press(' ');
    log('Enter and Space on the key:', was, '->', await says(laptop), 'named', await laptop.getByRole('button', { name: /^Speed: / }).first().evaluate((el) => el.innerText.replace(/\s+/g, ' ').trim()));
    for (const rate of [1, 2, 0.8]) log('pitch at', rate, JSON.stringify(await laptop.evaluate(pitch, rate).catch((err) => ({ err: err.message.slice(0, 200) }))));
    await laptop.evaluate(() => localStorage.setItem('pixelreel-comfort', '{"pace":"fast"}'));
    await laptop.reload(); await laptop.waitForTimeout(1000);
    log('kept, after a reload:', await says(laptop));
    await laptop.screenshot({ path: `${out}/${name}-laptop.png` });
    await laptop.context().close();

    const small = await open(phone);
    await small.locator('.reel-corner').scrollIntoViewIfNeeded();
    await small.locator('.reel-speed').tap();
    log('a finger:', await says(small));
    await small.screenshot({ path: `${out}/${name}-phone.png` });
    await small.context().close();
    for (const width of [320, 1366]) {
      const page = await open({ viewport: { width, height: 740 } });
      log('fit', width, await page.evaluate(fit));
      if (width === 1366) log('press', JSON.stringify(await page.evaluate(press)).slice(0, 600));
      await page.context().close();
    }
    const frames = await open({ viewport: { width: 1250, height: 1150 } }, 'http://localhost:8950/');
    await frames.waitForTimeout(2500);
    await frames.screenshot({ path: `${out}/${name}-frames.png` });
    await frames.context().close();

    // a reel made here, played at 2x from the moment it can be
    const maker = await open({ viewport: { width: 1000, height: 700 } }, site);
    const made = await maker.evaluate(async () => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes: `How do volcanoes work, and why now ${Math.random()}?` }) })).json());
    log('asked', JSON.stringify(made).slice(0, 160));
    await maker.goto(new URL(`/r/${made.id}`, site).href);
    await maker.waitForFunction(() => { const page = document.querySelector('.reel')?.pixelreel; return page?.player && !page.speedKey.disabled; }, null, { timeout: 90_000 });
    log('made', JSON.stringify(await maker.evaluate(async () => {
      const page = document.querySelector('.reel').pixelreel, seen = { from: page.coming, waits: 0, rates: [] };
      if (!page.player.playing) document.querySelector('.reel-play').click();
      for (let i = 0; i < 3; i++) document.querySelector('.reel-speed').click();
      const lines = new Set(), t = performance.now();
      while (!page.player.ended && performance.now() - t < 100_000) {
        await new Promise((done) => setTimeout(done, 100));
        if (page.narrator.lastSource === 'waiting') seen.waits += 1;
        if (page.narrator.lastSource === 'clip') lines.add(page.player.index);
        if (seen.rates.at(-1)?.[0] !== page.audio.playbackRate) seen.rates.push([page.audio.playbackRate, Math.round((performance.now() - t) / 1000)]);
      }
      return { ...seen, ended: page.player.ended, said: lines.size, scenes: page.show.reel.scenes.length, took: Math.round((performance.now() - t) / 1000) };
    })));
  } catch (err) { log('FAILED', err.message.slice(0, 600)); }
  await browser.close();
}
await Promise.all([['chromium', chromium], ['webkit', webkit], ['firefox', firefox]].map(([name, kind]) => visit(name, kind)));
host.close();
