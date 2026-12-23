// A teenager from a TikTok, who gives it eight seconds; then the same one who taps the first thing there is.
import { devices, tomorrow, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const how = { look: devices['Pixel 7'] };
let v = await visitor(out, 'teen', how);
await v.land(site); await v.page.waitForTimeout(1200); await v.see('first');
await v.press('Play', { within: '.hero' }); await v.page.waitForTimeout(1500); await v.see('the-gold-play');
await v.watch(8000, { pictures: 5, within: 'body' });
await v.page.keyboard.press('Escape'); await v.page.waitForTimeout(500); await v.see('gives-up-on-that');
await v.press('.mynotes-try-one'); await v.page.waitForTimeout(700); await v.see('tapped-one');
if (/\/r\//.test(v.page.url()) === false) { v.say('nothing plays yet: the words only went in the box'); await v.press('#mynotes-make'); }
await v.reel(90_000, 12); await v.page.waitForTimeout(1200);
await v.press(/^Send it/); await v.page.waitForTimeout(2000); await v.see('sent');
await v.scroll(600); await v.see('under');
const kept = await v.leave();
v = await visitor(out, 'teen-day2', { ...how, state: tomorrow(kept) });
await v.land(site); await v.page.waitForTimeout(3000); await v.see('back');
await v.leave();
