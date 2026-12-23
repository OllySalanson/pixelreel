// The front page's own questions about the night sky: is there one moon in each?
import { devices, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
for (const [i, words] of ['Why does the Moon follow your car?', 'Why can you see the Moon in the daytime?', 'How does the Moon move the sea?', 'How did sailors steer by the stars?'].entries()) {
  const v = await visitor(out, `moon${i + 1}`, { look: devices['Pixel 7'], film: false });
  await v.land(site); await v.page.waitForTimeout(1500);
  const plays = v.page.waitForResponse((r) => /play\.json/.test(r.url()) && r.ok(), { timeout: 30_000 }).catch(() => null);
  await v.type(words, { slow: 15 }); await v.press('#mynotes-make');
  const reel = (await (await plays)?.json().catch(() => null))?.reel;
  if (!reel) v.say('! no reel came');
  else for (const [n, s] of reel.scenes.entries()) v.say(`scene ${n + 1}: ${s.picture.place ?? s.picture.type} with ${(s.picture.things ?? []).map((t) => t.is).join(', ')}`);
  await v.reel(24_000, 4); await v.leave();
}
