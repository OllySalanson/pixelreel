// The site's own questions: what does each ready reel open on, and how many moons are in it?
import { visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
await Promise.all(['Why do cats knead blankets?', 'Why does the Moon follow your car?', 'Why can you see the Moon in the daytime?', 'How does a heavy ship float?', 'Why is the sea salty?', 'Why do songs get stuck in your head?', 'Why do onions make you cry?', 'How does a QR code still work when torn?', 'Why does your tummy rumble?', 'How do you spot a fake email?'].map(async (words, i) => {
  const v = await visitor(out, `moon${i + 1}`, { look: { viewport: { width: 1280, height: 720 } }, film: false });
  await v.land(site); await v.page.waitForTimeout(1500);
  await v.type(words, { slow: 15 }); await v.press('#mynotes-make');
  await v.page.waitForURL(/\/r\//, { timeout: 30_000 }).catch(() => v.say('! no page'));
  const play = await (await fetch(`${v.page.url().split('#')[0]}/play.json`)).json();
  for (const [n, s] of play.reel.scenes.entries()) v.say(`scene ${n + 1}: ${s.picture.place ?? s.picture.type} with ${(s.picture.things ?? []).map((t) => t.is).join(', ')}`);
  await v.leave();
}));
