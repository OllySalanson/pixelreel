// The first screens of six visitors, second by second, and the page below.
import { devices, visitor } from './kit.mjs';
const [site, out] = process.argv.slice(2);
const phone = devices['iPhone 15'], droid = devices['Pixel 7'], pad = devices['iPad (gen 7)'];
const people = [
  ['priya', { kind: 'webkit', look: phone }],
  ['sam', { look: { viewport: { width: 1366, height: 650 } } }],
  ['teen', { look: droid }],
  ['retired', { kind: 'webkit', look: { ...pad, viewport: { width: 540, height: 680 }, deviceScaleFactor: 3 } }],
  ['spain', { look: droid, locale: 'es-ES', timezoneId: 'Europe/Madrid' }]
];
for (const pair of [people.slice(0, 2), people.slice(2, 4), people.slice(4)]) {
  await Promise.all(pair.map(async ([name, how]) => {
    const v = await visitor(out, name, how);
    await v.land(site);
    for (const s of [1, 2, 3, 5, 8]) { await v.page.waitForTimeout(Math.max(0, s * 1000 - Number(v.at()) * 1000)); await v.see(`at-${s}s`, { read: s === 1 || s === 5 }); }
    for (let i = 1; i <= 5; i++) { await v.scroll(how.look.viewport.height * 0.85); await v.see(`down-${i}`); }
    await v.leave();
  }));
}
