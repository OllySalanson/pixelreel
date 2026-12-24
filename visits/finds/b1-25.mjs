// The emails that tell the owner the day's money is nearly spent, or that somebody paid twice and wants it back, stop once 60 emails have gone that day: the busy days they are for. Needs no browser: the site's own Money and MailBudget, put together as service/main.mjs does.
import { readFileSync } from 'node:fs';
const from = '/srv/pixelreel/service/', { MailBudget } = await import(`${from}accounts.mjs`), { Money } = await import(`${from}money.mjs`);
const main = readFileSync(`${from}main.mjs`, 'utf8'), kind = /bottle\.mail = mailBudget\.wrap\(bottle\.mail, '([a-z-]+)'\)/.exec(main)?.[1], byBottle = /tellOwner = [^\n]*bottle\.mail\(/.test(main);
const day = async (before) => {
  const sent = [], logged = [], budget = new MailBudget({}), mail = budget.wrap(async (message) => { sent.push(message.subject); }, kind ?? 'other');
  for (let i = 0; i < before; i++) await budget.take('sign-in');   // people signing in
  const money = new Money({ stop: 1000, log: (line) => logged.push(line), tell: async (subject, text) => mail({ to: 'owner', subject, text }) });
  for (let i = 0; i < 10; i++) { const { ticket } = await money.hold(90); if (!ticket) break; money.bind(ticket, `r${i}`); money.spend(120, { reel: `r${i}` }); money.end(ticket); await new Promise((ok) => setTimeout(ok, 5)); }
  await money.hold(500); await new Promise((ok) => setTimeout(ok, 20));
  return { sent, logged };
};
const quiet = await day(10), busy = await day(60);
console.log(`10 emails gone that day: the owner is sent ${JSON.stringify(quiet.sent)}`);
console.log(`60 emails gone that day: the owner is sent ${JSON.stringify(busy.sent)}; the log: ${busy.logged.slice(-2).join(' / ').slice(0, 260)}`);
const bad = byBottle && quiet.sent.length > 0 && busy.sent.length === 0;
process.exitCode = bad ? 1 : 0;
console.log(bad ? 'STILL THERE: on a busy day the owner is not told the money is nearly spent, or spent' : 'GONE');
