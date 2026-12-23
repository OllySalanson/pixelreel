// Lucia, in Spain, whose English is so-so, on an Android phone set to Spanish.
import { devices, tomorrow, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const how = { look: devices['Pixel 7'], locale: 'es-ES', timezoneId: 'Europe/Madrid' };
let v = await visitor(out, 'spain', how);
await v.land(site); await v.page.waitForTimeout(3500); await v.see('lands');
await v.press(/Spain/); await v.page.waitForTimeout(1200); await v.see('the-globe');
await v.press(/^Done/); await v.page.waitForTimeout(800); await v.see('after-the-globe');
await v.press('#mynotes-voice'); await v.page.waitForTimeout(1200); await v.see('voices');
await v.press(/^Spanish/); await v.page.waitForTimeout(1000); await v.see('spanish-voices');
await v.press(/^Done/); await v.page.waitForTimeout(700);
await v.press(/^Menu/); await v.page.waitForTimeout(900); await v.see('menu'); await v.press(/^Close/); await v.page.waitForTimeout(500);
await v.type('why the sea is salty', { slow: 120 }); await v.see('typed');
await v.press('#mynotes-make'); await v.reel(100_000, 16); await v.page.waitForTimeout(1500);
await v.scroll(600); await v.see('under');
const kept = await v.leave();
v = await visitor(out, 'spain-day2', { ...how, state: tomorrow(kept) });
await v.land(site); await v.page.waitForTimeout(3500); await v.see('back');
await v.leave();
