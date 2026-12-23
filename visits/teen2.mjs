// Eight seconds, from a link in a chat, thumbs only: what is on the screen at each second, and what one tap gets.
import { devices, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const one = async (name, tap) => {
  const v = await visitor(out, name, { look: devices['Pixel 7'] });
  await v.land(site); await v.page.waitForTimeout(1500); await tap(v);
  for (const s of [1, 2, 3, 4, 5, 6]) { await v.page.waitForTimeout(900); await v.see(`after-${s}s`, { read: s === 2 || s === 6 }); }
  await v.leave();
};
await one('taps-the-question', (v) => v.press('.mynotes-try-one'));
await one('taps-the-gold-play', async (v) => { v.say('presses the gold play on the example'); await v.page.locator('.hero').getByText('Your pension letter').first().tap(); });
