// Closing an account that paid minutes ago ends what it pays with no email about it, and no word that the money can be had back; Stop paying says both. Needs no browser.
import { V, sleep, mails } from '/srv/notes/work/lib.mjs';
const id = Date.now(), closes = new V(), stops = new V(), to = [`cl${id}@gmail.com`, `st${id}@gmail.com`];
await closes.google(to[0]); await stops.google(to[1]); await closes.buy('small'); await stops.buy('small'); await sleep(500);
const before = to.map((one) => mails(one).length);
const done = [await closes.f('/account/close', { method: 'POST', body: {} }), await stops.f('/account/plan/stop', { method: 'POST', body: {} })];
await sleep(2500);
const after = to.map((one, i) => mails(one).slice(before[i]));
console.log(`closed: ${done[0].s} ${JSON.stringify(done[0].j)}; emails since: ${after[0].length}`);
console.log(`stopped: ${done[1].s}; emails since: ${after[1].length}, saying "${/Want your money back[^\n]*/.exec(after[1].join('\n'))?.[0] ?? 'nothing of money back'}"`);
const bad = done[0].s === 200 && done[1].s === 200 && after[1].length > 0 && after[0].length === 0;
process.exitCode = bad ? 1 : 0;
console.log(bad ? 'STILL THERE: closing a paying account says nothing by email, neither that no more is taken nor that the money can be had back' : 'GONE');
