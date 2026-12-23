// The retired man again: who are they, what does it cost, what do they keep, and bigger letters.
import { devices, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const v = await visitor(out, 'retired', { kind: 'webkit', look: { ...devices['iPad (gen 7)'], viewport: { width: 540, height: 680 }, deviceScaleFactor: 2 } });
await v.land(site); await v.page.waitForTimeout(3000);
await v.press(/^Menu/); await v.page.waitForTimeout(900); await v.press(/^Questions/); await v.page.waitForTimeout(2500); await v.see('questions');
for (const q of ['Does it cost anything?', 'Can it get things wrong?', 'Can I keep my reel?']) { await v.press(q); await v.page.waitForTimeout(700); }
await v.see('answers');
v.say(`the foot of the page: ${(await v.page.locator('footer').innerText()).replace(/\s+/g, ' ')}`);
await v.press(/^Menu/); await v.page.waitForTimeout(900); await v.press(/Easier reading/); await v.page.waitForTimeout(1200); await v.see('easier');
await v.press(/^Biggest/); await v.page.waitForTimeout(700); await v.see('biggest'); await v.press(/^Done/); await v.page.waitForTimeout(700);
await v.page.goto(site); await v.page.waitForTimeout(2500); await v.see('home-biggest'); await v.scroll(500); await v.see('home-biggest-down');
await v.type('How do you spot a fake email?', { slow: 60 }); await v.press('#mynotes-make'); await v.page.waitForTimeout(3500); await v.see('comes');
await v.press('.reel-play'); await v.reel(75_000, 9); await v.page.waitForTimeout(800);
await v.scroll(450); await v.see('under'); await v.scroll(450); await v.see('under');
await v.press(/^Menu/); await v.page.waitForTimeout(900); await v.press(/^Your reels/); await v.page.waitForTimeout(2500); await v.see('his-reels');
await v.press(/^Delete/); await v.page.waitForTimeout(900); await v.see('delete'); await v.press(/Yes, delete/); await v.page.waitForTimeout(2000); await v.see('deleted');
await v.leave();
