// A retired man on an iPad with its letters big, who does not trust websites: who are they, what does it cost, what do they keep?
import { devices, tomorrow, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const how = { kind: 'webkit', look: { ...devices['iPad (gen 7)'], viewport: { width: 540, height: 680 }, deviceScaleFactor: 2 } };
let v = await visitor(out, 'retired', how);
await v.land(site); await v.page.waitForTimeout(6000); await v.see('lands');
await v.press(/^Menu/); await v.page.waitForTimeout(1200); await v.see('menu');
await v.press(/^Questions/); await v.page.waitForTimeout(2000); await v.see('questions');
v.say(`every question: ${(await v.page.locator('summary').allInnerTexts()).join(' | ')}`);
for (const q of [/free/i, /who/i, /keep|private|see/i]) { if (await v.press(q, { within: 'main' })) { await v.page.waitForTimeout(900); await v.see('answer'); } }
await v.press(/^Menu/); await v.page.waitForTimeout(900); await v.press(/Easier reading/); await v.page.waitForTimeout(1200); await v.see('easier');
await v.press(/^Biggest/); await v.page.waitForTimeout(800); await v.see('biggest'); await v.press(/^Done/); await v.page.waitForTimeout(800);
await v.page.goto(`${site}/privacy`); await v.page.waitForTimeout(2000); await v.see('privacy');
await v.page.goto(site); await v.page.waitForTimeout(2500); await v.see('home-biggest');
await v.type('how can I tell if an email is a scam', { slow: 160 }); await v.see('typed');
await v.press('#mynotes-make'); await v.reel(); await v.page.waitForTimeout(1500);
await v.scroll(450); await v.see('under'); await v.scroll(450); await v.see('under');
await v.press(/^Delete/); await v.page.waitForTimeout(1200); await v.see('delete');
const kept = await v.leave();
v = await visitor(out, 'retired-day2', { ...how, state: tomorrow(kept) });
await v.land(site); await v.page.waitForTimeout(4000); await v.see('back');
await v.leave();
