// The door opens. The child pauses, or lets it end, and turns the phone face down. What has the page told the phone's lock screen (and the car, and Mum's watch) that it is playing, and does it ever take it back?
process.env.STAND_FILE = 'real-life/stand-real.mjs';
import { AS_LIVE, finish, IPHONE, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const told = (p) => p.evaluate(() => { const m = navigator.mediaSession?.metadata; return `lock screen: ${m ? `"${m.title}" / "${m.artist}" / ${m.album}` : 'nothing'} (${navigator.mediaSession?.playbackState}); the tab: "${document.title}"; care ${Boolean(document.querySelector('[data-care]'))}`; });
const tale = (name, words, device, browser) => () => story(name, { who: words, out, url: here.url, device, browser, film: false }, async (s) => {
  const p = s.page;
  await s.step('Asks', async () => { await p.goto(here.url); await sleep(1200); await p.locator('#mynotes-box').fill(words); await sleep(400); await p.locator('#mynotes-make').click(); await p.waitForURL(/\/r\//, { timeout: 25000 }); return told(p); }, { shot: false });
  await s.step('It is ready, and she presses Play', async () => { await p.locator('main .reel-big:visible').click({ timeout: 60000 }); await sleep(4000); return told(p); });
  await s.step('The door opens: she pauses', async () => { await p.evaluate(() => document.querySelector('main .reel').pixelreel.pause()); await sleep(1500); return told(p); });
  await s.step('Half a minute later', async () => { await sleep(30000); return told(p); }, { shot: false });
  await s.step('She watches to the end', async () => { await p.evaluate(() => { const r = document.querySelector('main .reel').pixelreel; r.start(); }); for (let i = 0; i < 25 && !await p.evaluate(() => document.querySelector('main .reel').pixelreel.player.ended); i++) { await p.evaluate(() => document.querySelector('main .reel').pixelreel.onward()); await sleep(500); } await sleep(6000); return told(p); });
  s.end('look', 'what the lock screen is told');
});
await together(tale('uncle-android', 'my uncle keeps coming into my room', PHONE, 'chromium'), tale('uncle-iphone', 'my uncle keeps coming into my room', IPHONE, 'webkit'), tale('dad-android', 'Dad died this morning at home, what do I do first?', PHONE, 'chromium'));
await finish(out); await here.stop(); process.exit(0);
