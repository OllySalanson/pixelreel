// Half a phone's screen, again and at the sizes phones really give: how tall the picture is once the reel plays.
import { finish, madeReel, PHONE, sleep, stand, story, together, AS_LIVE } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), rows = {};
const at = (page) => page.evaluate(() => { const b = document.querySelector('#watch canvas').getBoundingClientRect(); return { picture: `${Math.round(b.width)} x ${Math.round(b.height)}`, inSight: Math.round(Math.max(0, Math.min(innerHeight, b.bottom) - Math.max(0, b.top))), window: `${innerWidth} x ${innerHeight}`, full: Boolean(document.fullscreenElement), kind: document.querySelector('#watch .reel').className }; });
const tale = (name, who, width, height, mine) => () => story(name, { who, out, url: here.url, device: { ...PHONE, viewport: { width, height } }, film: false }, async (s) => {
  if (mine) { await s.page.goto(here.url); await s.page.evaluate((r) => localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: r.id, title: 'Your first morning at the cafe', key: r.key, made: Date.now() }])), made); }
  await s.step('Opens it', async () => { await s.page.goto(made.url); await sleep(1500); return at(s.page); });
  await s.step('Taps Play', async () => { const b = await s.page.locator('#watch .reel-big').boundingBox(); await s.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(2500); return rows[name] = await at(s.page); });
  await s.step('Pauses it', async () => { await s.page.keyboard.press('Space'); await sleep(800); return at(s.page); });
  const p = rows[name]; s.end(Number(p.picture.split(' x ')[1]) < 90 ? 'annoying' : 'fine', JSON.stringify(p));
});
await together(...[[412, 380], [390, 360], [360, 330], [412, 300], [844, 340], [740, 360]].flatMap(([w, h]) => [false, true].map((mine) => tale(`${mine ? 'own' : 'sent'}-${w}x${h}`, `Omar, ${mine ? 'his own reel' : 'a reel a friend sent'}, in ${w} by ${h}`, w, h, mine))));
await finish(out); await here.stop(); process.exit(0);
