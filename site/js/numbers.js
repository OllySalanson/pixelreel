// The numbers at the top of the owner's page (/owner; service/numbers.mjs, numbersHtml in service/owner-page.mjs): who came, what they
// made, what it earned and cost, and where they stopped on the way, for today, 7 days or 30, as the service gives them (/owner/numbers).
import { linkFor } from './came.js';
import { placeName } from './place.js';
import { copyText } from './send.js';

/** Pence as money: "£1.50", "-40p" as "-£0.40", and no pence from a thousand pounds. */
export function moneySays(pence) {
  const most = Math.abs(pence) >= 100_000, pounds = (Math.abs(pence) / 100).toLocaleString('en-GB', { minimumFractionDigits: most ? 0 : 2, maximumFractionDigits: most ? 0 : 2 });
  return `${pence < 0 ? '-' : ''}£${pounds}`;
}

const manySays = (n) => n.toLocaleString('en-GB');
const inShort = (day, how = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat('en-GB', { ...how, timeZone: 'UTC' }).format(Date.parse(day)).replace('Sept', 'Sep');
const daySays = (day) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.parse(day));

/** How many people there must be before a share of them says anything: of fewer, only how many is said. */
const ENOUGH = 30;

/** How many of those before got this far, in words: "1 in 3", "all of them", "9 in 10". Nothing of fewer than ENOUGH. */
export function shareSays(n, of) {
  if (of < ENOUGH || n > of) return '';
  if (n === of) return 'all of them';
  if (!n) return 'none of them';
  const share = n / of;
  if (share < 0.35) return `1 in ${manySays(Math.round(1 / share))}`;
  const tenths = Math.min(9, Math.round(share * 10));   // from there up "1 in" says too little: 40 of 96 was "half of them"
  return tenths === 5 ? 'half of them' : `${tenths} in 10`;
}

/** The steps to paying (how many got to each, by its name), and which of them the most people stop before: { name, many, share, stop }. Said only once there are ten people to go by. */
export function wayOf(of) {
  const steps = Object.entries(of).map(([name, many], i, all) => ({ name, many, share: i ? shareSays(many, all[i - 1][1]) : '', kept: i && all[i - 1][1] >= 10 ? many / all[i - 1][1] : 1 }));
  const least = steps.reduce((worst, step) => (step.kept < worst.kept ? step : worst));
  return steps.map(({ kept, ...step }) => ({ ...step, stop: kept < 1 && step.name === least.name }));
}

const people = (n) => `${manySays(n)} ${n === 1 ? 'person' : 'people'}`;

/** How far people got in the shop, in a line. `range` is Numbers.show's `shop`. */
export function shopSays({ prices, paid, unpaid }) {
  if (!prices && !paid) return 'Nobody has looked at the prices yet.';
  return `${people(prices)} looked at the prices. ${paid ? manySays(paid) : 'Nobody'} paid.${unpaid ? ` ${manySays(unpaid)} went to pay and came back without.` : ''}`;
}

/** Seconds, as somebody says them: "14 seconds", "1 minute 20", and "over 5 minutes" for the longest that is counted. */
export function secondsSays(secs) {
  const minutes = Math.floor(secs / 60), rest = secs % 60;
  return secs > 300 ? 'over 5 minutes' : minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}${rest ? ` ${rest}` : ''}` : `${secs} ${secs === 1 ? 'second' : 'seconds'}`;
}

/** How long people waited for a reel, in a line. `all` is Numbers.show's `waits.all`. */
export function waitsSays({ many, middle, slow, longest }) {
  if (!many) return 'Nobody has waited for a reel yet.';
  if (many < ENOUGH) return many === 1 ? `1 person waited, ${secondsSays(longest)}.` : `${manySays(many)} waits. The middle one was ${secondsSays(middle)}, the longest ${secondsSays(longest)}.`;
  return `Half waited ${secondsSays(middle)} or less. The slowest tenth waited ${secondsSays(slow)}${slow > 300 ? '' : ' or longer'}.`;
}

/** Whether reels are watched to the end, in a line. `all` is Numbers.show's `reeled.all`. */
export function watchedSays({ played, ended, sent, again }) {
  if (!played) return 'Nobody has played a reel yet.';
  const share = ended && shareSays(ended, played), reels = (n) => `${manySays(n)} ${n === 1 ? 'was' : 'were'}`;
  return `${manySays(played)} played. ${ended ? reels(ended) : 'None was'} watched to the end${share ? `, ${share}` : ''}. ${sent ? reels(sent) : 'None was'} sent, and ${again ? manySays(again) : 'none'} made again.`;
}

/** And what those did who had used up their free reels. `range` is its `used`. */
export function usedSays({ used, back, paid }) {
  if (!used) return 'Nobody has used up their free reels yet.';
  return `${people(used)} used up their free reels. ${back ? manySays(back) : 'None'} came back another day, and ${paid ? manySays(paid) : 'none'} paid.`;
}

/** What everybody who ever paid has paid so far, in a line. `worth` and `paying` are Numbers.show's. */
export function lastingSays({ people: who, payments, taken }, paying) {
  if (!who) return 'Nobody has paid yet.';
  const times = (payments / who).toLocaleString('en-GB', { maximumFractionDigits: 1 });
  return `${people(paying)} ${paying === 1 ? 'pays' : 'pay'} now. So far each payer has paid ${moneySays(Math.round(taken / who))}, in ${times} ${times === '1' ? 'payment' : 'payments'}.`;
}

/** How many of the day's emails have gone, and the most that did in a day before it. `mails` and `days` are Numbers.show's. */
export function mailsSays({ most, days: each }, days) {
  const before = each.slice(0, -1), busiest = Math.max(...before);
  return `${manySays(each.at(-1))} of today's ${most} emails ${each.at(-1) === 1 ? 'has' : 'have'} gone.${busiest ? ` The busiest day was ${daySays(days[before.lastIndexOf(busiest)])}, with ${manySays(busiest)}.` : ''}`;
}

/** What became of the emails sent, in a line. `letters` is each kind's: { sent, here, back, spam }. */
export function lettersSays(letters) {
  const all = (name) => letters.reduce((sum, one) => sum + one[name], 0), [sent, here, back, spam] = ['sent', 'here', 'back', 'spam'].map(all);
  if (!sent) return 'None sent yet.';
  if (!here && !back) return `${manySays(sent)} sent. Whether ${sent === 1 ? 'it' : 'they'} arrived is not known yet.`;
  return `${manySays(sent)} sent. ${manySays(here)} arrived and ${back ? manySays(back) : 'none'} came back.${spam ? ` ${people(spam)} marked one as spam.` : ''}`;
}

/** Whether those who joined made a reel the week after, in a line: of every week that can be told of. `weeks` are Numbers.show's. */
export function weeksSays(weeks) {
  const told = weeks.filter(({ after: [next] }) => typeof next === 'number'), joined = told.reduce((all, one) => all + one.joined, 0), back = told.reduce((all, one) => all + one.after[0], 0), share = back && shareSays(back, joined);
  if (!joined) return weeks.length ? 'It is too soon to say.' : 'Nobody has joined yet.';
  return `${people(joined)} joined. ${back ? manySays(back) : 'None'}${share ? `, ${share},` : ''} made a reel the week after.`;
}

/** What became of the reels sent, in a line: "10 reels sent bring 3 new people.", or how many of each where too few have gone to say. `range` is Numbers.show's `sent`. */
export function sentSays({ sent, fresh }) {
  const fresher = (n) => `${manySays(n)} new ${n === 1 ? 'person' : 'people'}`;
  if (!sent && !fresh) return 'Nobody has sent a reel yet.';
  const by = [10, 100].find((many) => Math.round(fresh / sent * many) >= 1);
  return sent < ENOUGH || !by ? `${manySays(sent)} ${sent === 1 ? 'reel' : 'reels'} sent, ${fresher(fresh)}.` : `${by} reels sent bring ${fresher(Math.round(fresh / sent * by))}.`;
}

/** The way from a reel sent to somebody paying: { name, many, share } each. The second is people, so no share of the first, which is reels. */
export const sentWay = ({ sent, opened, fresh, made, joined, paid }) => [['Reels sent', sent], ['People who opened one', opened], ['New to Pixel Reel', fresh], ['Made their own', made], ['Made an account', joined], ['Paid', paid]]
  .map(([name, many], i, all) => ({ name, many, share: i > 1 ? shareSays(many, all[i - 1][1]) : '' }));

/** Which place brought the most who paid, in a line. `ways` are Numbers.show's, the most who paid first. */
export function waysSays(ways) {
  const paid = ways.reduce((all, one) => all + one.paid, 0), [best] = ways;
  if (!paid) return 'Nobody new has paid yet.';
  const who = `${people(paid)} paid.`, all = best.paid === paid;
  if (best.name === 'Not known') return `${who} Where ${all ? 'they' : `${manySays(best.paid)} of them`} came from is not known.`;
  const by = best.name === 'Straight here' ? 'straight here' : `from ${best.name.replace(/^An? |^Another /, (a) => a.toLowerCase())}`;
  return `${who} ${paid === 1 ? 'They' : all ? 'All' : manySays(best.paid)} came ${by}.`;
}

/** What the page says of a link just made: whether its line is there yet, and whether anybody has come by that name before. `line` is its own of Numbers.show's `links`. */
export const linkSays = (line) => (!line ? 'It works. Its line comes once somebody uses it.' : line.came ? `You have used this name before. Its line is above: ${people(line.came)} so far.` : 'It works. Its line is above.');

const makeLink = (link) => fetch('/owner/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ link }) });

export function startNumbers({ ask = () => fetch('/owner/numbers', { cache: 'no-store' }), make: tell = makeLink, copy = copyText } = {}) {
  const $ = (id) => document.getElementById(id), all = $('numbers'), lost = $('numbers-lost');
  const make = (tag, given = {}, ...parts) => { const one = Object.assign(document.createElement(tag), given); one.append(...parts); return one; };
  let got = null, asked = 0;

  /** A line of the last 30 days, a bar each, those being looked at in ink; `full` is what a whole one stands for, else the most there was. */
  const line = (id, values, many, says = manySays, full = 1) => {
    const most = Math.max(full, ...values);
    $(`line-${id}`)?.replaceChildren(...values.map((value, i) => {
      const bar = make('i', { title: `${daySays(got.days[i])}: ${says(value)}`, className: i >= values.length - many ? 'on' : '' });
      bar.style.setProperty('--tall', String(value > 0 ? Math.max(0.08, value / most) : 0));
      return bar;
    }));
  };
  const most = (id, list, none) => $(`most-${id}`).replaceChildren(...(list.length ? list.map(({ name, many }) => make('li', {}, make('span', { textContent: name[0].toUpperCase() + name.slice(1) }), make('b', { textContent: manySays(many) }))) : [make('li', { className: 'owner-none', textContent: none })]));

  /** Steps one under another, each with a bar as wide as it is many: { name, many, share, stop }. */
  const way = (id, steps) => {
    const widest = Math.max(1, ...steps.map(({ many }) => many));
    $(id).replaceChildren(...steps.map((step) => {
      const bar = make('i', { ariaHidden: 'true' }), row = make('li', {}, make('span', { textContent: step.name }), bar, make('b', { textContent: manySays(step.many) }), make('small', { textContent: step.stop ? [step.share, 'most stop here'].filter(Boolean).join(': ').replace(/^m/, 'M') : step.share }));
      bar.style.setProperty('--wide', String(step.many ? Math.max(0.005, step.many / widest) : 0));
      row.toggleAttribute('data-stop', Boolean(step.stop));
      return row;
    }));
  };

  /** The lines of a table (tableHtml): what each is of, then its figures. Hidden with none. */
  const table = (id, rows) => {
    $(id).hidden = !rows.length;
    $(id).querySelector('tbody').replaceChildren(...rows.map(([name, ...figures]) => make('tr', {},
      Object.assign(make('th', { textContent: name[0].toUpperCase() + name.slice(1) }), { scope: 'row' }), ...figures.map((n) => make('td', { textContent: typeof n === 'number' ? manySays(n) : n })))));
  };
  const brought = (id, list) => table(id, list.map(({ name, came, joined, paid }) => [name, came, joined, paid]));

  const paint = () => {
    const many = Number([...document.querySelectorAll('input[name="range"]')].find((one) => one.checked).value), range = got.ranges[many], { lines } = got;
    const put = (id, words, small = '') => { $(`n-${id}`).textContent = words; $(`small-${id}`).textContent = small; };
    put('came', manySays(range.came), range.robots ? `${manySays(range.robots)} more left in 10 seconds, robots too` : '');
    put('reels', manySays(range.reels), range.places.map(({ name, many: n }) => `${name === 'GB' ? 'UK' : name === 'US' ? 'US' : placeName(name)} ${manySays(n)}`).slice(0, 3).join(', '));
    put('joined', manySays(range.joined), `${manySays(got.accounts)} in all`);
    put('paying', manySays(got.paying), got.accounts ? `of ${manySays(got.accounts)} ${got.accounts === 1 ? 'account' : 'accounts'}` : '');
    put('taken', moneySays(range.taken), range.payments ? `${manySays(range.payments)} ${range.payments === 1 ? 'payment' : 'payments'}` : '');
    put('spent', moneySays(range.spent), range.written && range.spent ? `${Math.round(range.spent / range.written)}p a reel` : '');
    put('left', moneySays(range.left), 'before the server and Stripe\'s fees');
    $('n-left').toggleAttribute('data-short', range.left < 0);
    for (const [id, says] of [['came'], ['reels'], ['joined'], ['taken', moneySays], ['spent', moneySays]]) line(id, lines[id], many, says);
    way('owner-way', wayOf({ Came: range.came, 'Pressed Make it': range.pressed, 'Watched their reel': range.watched, 'Made an account': range.far.joined, Paid: range.far.paid }));
    $('sent-says').textContent = sentSays(range.sent);
    way('owner-sent', sentWay(range.sent));
    const { all: did, ...by } = range.reeled;
    $('watched-says').textContent = watchedSays(did);
    way('owner-watched', did.played ? wayOf({ Played: did.played, 'A quarter in': did.quarter, 'Half way': did.half, 'Three quarters in': did.three, 'To the end': did.ended }) : []);
    for (const [name, list] of Object.entries(by)) table(`owner-by-${name}`, list.map((one) => [one.name, one.played, one.ended, one.sent, one.again]));
    $('ways-says').textContent = waysSays(range.ways);
    brought('owner-ways', range.ways);
    brought('owner-links', range.links);
    $('waits-says').textContent = waitsSays(range.waits.all);
    table('owner-waits', [['Phone or tablet', range.waits.phone], ['Computer', range.waits.computer]].filter(([, one]) => one.many).map(([name, one]) => [name, one.many, secondsSays(one.middle), one.many < ENOUGH ? '-' : secondsSays(one.slow)]));
    $('wrong-says').textContent = range.wrong.length ? '' : 'Nothing, that we know of.';
    table('owner-wrong', range.wrong.map(({ name, phone, computer }) => [name, phone, computer]));
    const { shop, used } = range;
    $('shop-says').textContent = shopSays(shop);
    way('owner-shop', wayOf({ 'Saw the prices': shop.prices, 'Chose a plan': shop.plan, 'Went to pay': shop.stripe, Paid: shop.paid }));
    $('used-says').textContent = usedSays(used);
    way('owner-used', [['Used up their free reels', used.used], ['Came back another day', used.back], ['Saw the prices', used.prices], ['Made an account', used.joined], ['Paid', used.paid]].map(([name, many], i) => ({ name, many, share: i ? shareSays(many, used.used) : '' })));
    $('weeks-says').textContent = weeksSays(got.weeks);
    table('owner-weeks', got.weeks.map(({ week, joined, after }) => [inShort(week), joined, ...after.map((many) => ({ later: 'Not yet', unknown: 'Not known' })[many] ?? many)]));
    table('owner-each', [['Free', got.each.free], ['Paying', got.each.payer]].map(([name, { people: who, reels }]) => [name, who, reels, who ? (reels / who).toLocaleString('en-GB', { maximumFractionDigits: 1 }) : '-']));
    $('lasting-says').textContent = lastingSays(got.worth, got.paying);
    table('owner-months', got.months.map(({ month, taken, fresh, stopped, failed }) => [inShort(`${month}-01`, { month: 'short' }), moneySays(taken), fresh, stopped, failed]));
    table('owner-why', got.why.map(({ name, many: n }) => [name, n]));
    $('mails-says').textContent = mailsSays(got.mails, got.days);
    line('mails', got.mails.days, got.days.length, manySays, got.mails.most);
    $('letters-says').textContent = lettersSays(range.letters);
    table('owner-letters', range.letters.map(({ name, sent, here, back, used: pressed }) => [name, sent, here, back, pressed]));
    most('from', range.from, 'Nobody new yet.');
    most('topics', range.topics, 'No reels yet.');
    most('failed', range.failed, 'Nothing.');
    const from = got.since && got.days.slice(-many)[0] < got.since ? ` People and payments are counted from ${daySays(got.since)}.` : '';
    $('numbers-small').textContent = `Your own visits, reels and account are left out, and our checks. What reels cost has them in. People in the EU, Iceland, Liechtenstein, Norway and Switzerland are not counted as they come: the law there says to ask first. Whoever we cannot follow from the first page to the last is in New accounts and Money in, and not in How far they got: people there, and an account made by an email opened in another browser.${from}${got.unread ? ` The reels of ${got.unread === 1 ? 'one day' : `${got.unread} days`} could not be read just now, and are missing.` : ''}`;
  };

  const look = async () => {
    asked = Date.now();
    try {
      const res = await ask();
      if (!res.ok) throw new Error(String(res.status));
      got = await res.json();
    } catch {
      if (!got) lost.textContent = 'Your numbers did not come. Open this page again.';
      return;
    }
    lost.textContent = '';
    all.hidden = false;
    paint();
  };
  // a link of their own, there to copy at once: it works whether or not the service has heard of it, which only gives it its line
  $('link-make').addEventListener('submit', async (e) => {
    e.preventDefault();
    const made = linkFor($('link-name').value.trim(), location.origin), says = $('link-says');
    $('link-made').hidden = !made;
    if (!made) { says.textContent = 'Give it a name first.'; $('link-name').focus(); return; }
    $('link-is').textContent = made.href;
    $('link-copy').textContent = 'Copy';
    says.textContent = '';
    $('link-copy').focus();
    const then = await tell(made.link).then((res) => (res.ok ? res.json() : null)).catch(() => null);
    if (then) { got = then; paint(); }
    if ($('link-is').textContent === made.href) says.textContent = linkSays(then?.ranges[then.days.length].links.find(({ name }) => name === made.link.replaceAll('_', ' ')));
  });
  $('link-copy').addEventListener('click', async () => { $('link-copy').textContent = (await copy($('link-is').textContent)) ? 'Copied' : 'Press and hold the link to copy it'; });
  for (const one of document.querySelectorAll('input[name="range"]')) one.addEventListener('change', () => { if (got) paint(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - asked > 60_000) look(); });
  return look();
}
