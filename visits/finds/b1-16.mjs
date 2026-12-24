// A member signed out on another device saves their ending, and is told their plan does not have it. Needs no browser.
import { V } from '/srv/notes/work/lib.mjs';
const email = `en${Date.now()}@gmail.com`, laptop = new V(), phone = new V(), post = (v, path, body = {}) => v.f(path, { method: 'POST', body });
await laptop.google(email); await laptop.buy('big'); const before = await post(laptop, '/account/end', { name: 'Renew Bikes', web: '' });
await phone.google(email); await post(phone, '/account/out');
const after = await post(laptop, '/account/end', { name: 'Renew Bikes Ltd', web: '' }), stop = await post(laptop, '/account/plan/stop');
console.log(`saved while signed in: ${before.s}; signed out on the phone, then saved: ${after.s} "${after.j.error}"; Stop paying on the same page: "${stop.j.error}"`);
const bad = before.s === 200 && /plan does not have/i.test(after.j.error ?? '');
process.exitCode = bad ? 1 : 0;
console.log(bad ? `STILL THERE: somebody who pays for it is told "${after.j.error}"` : 'GONE');
