// How long somebody waits, from Make it to a reel that plays and on to its end being made, on a phone and a laptop, on good and on slow internet
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const browser = await chromium.launch();
const SIZES = { phone: { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 760 } } };
const NETS = { good: null, slow: { offline: false, latency: 300, downloadThroughput: 60_000, uploadThroughput: 30_000 } };   // about what a phone gets on a weak 4G signal
const names = ['Borinton', 'Tasketham', 'Kidovaby', 'Lulenbywick', 'Momossaton', 'Rerinham', 'Botasket', 'Tadovaton', 'Kilenbyham', 'Lumossaby', 'Morinwick', 'Reskethove', 'Bodovaham', 'Talenbyton', 'Kimossawick', 'Lurinby'];
let n = 0;
for (const [size, net] of [['phone', 'good'], ['laptop', 'good'], ['phone', 'good'], ['laptop', 'good'], ['phone', 'slow'], ['phone', 'slow']]) {
  const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage(), tag = `${size}-${net}-${n + 1}`;
  if (NETS[net]) { const cdp = await context.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', NETS[net]); }
  const opened = Date.now();
  await page.goto(site);
  await page.waitForSelector('#mynotes-box');
  await page.click('#mynotes-box');
  await page.keyboard.type(`Why is the sky blue over ${names[n++]}?`);
  const typed = Date.now();
  await page.click('#mynotes-make');
  const at = {}, first = (what) => { if (!(what in at)) at[what] = ((Date.now() - typed) / 1000).toFixed(1); }, said = [];
  let last = '';
  while (Date.now() < typed + 150_000 && !at.whole) {
    const now = await page.evaluate(async () => {
      const id = /^\/r\/([\w-]+)/.exec(location.pathname)?.[1], text = (sel) => { const e = document.querySelector(sel); return e?.checkVisibility() ? e.innerText.replace(/\s*\n\s*/g, ' / ') : ''; };
      const { clock } = { clock: /\d:\d\d \/ \d:\d\d/.exec(document.querySelector('.reel')?.innerText ?? '')?.[0] };
      return { id, says: text('#mynotes-says'), reel: text('.reel').slice(0, 170), clock, state: id ? (await fetch(`/r/${id}/play.json`).then((r) => r.json()).catch(() => ({}))).state : null };
    }).catch(() => null);
    if (now) {
      if (now.id) first('page');
      if (/Writing it/.test(now.reel)) first('says how long');
      if (/scenes? so far/.test(now.reel)) first('first scene');
      if (now.state === 'recording') first('written');
      if (now.clock && !/^0:00/.test(now.clock)) first('playing');
      if (now.state === 'ready') first('whole');
      const words = now.id ? now.reel.replace(/\d:\d\d \/ \d:\d\d/, '') : now.says;
      if (words !== last && !at.playing) { said.push(`${((Date.now() - typed) / 1000).toFixed(1)}s ${words.slice(0, 120)}`); last = words; await page.screenshot({ path: `${out}/${tag}-${String(said.length).padStart(2, '0')}.png` }); }
    }
    await wait(250);
  }
  console.log(tag, 'home page to typed', ((typed - opened) / 1000).toFixed(1), JSON.stringify(at));
  if (n <= 2 || n === 5) for (const line of said) console.log('   ', line);
  await context.close();
}
await browser.close();
