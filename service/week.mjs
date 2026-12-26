// The owner's week in six lines (owner.mjs), told on a Monday: the one thing to look at, then who came, what they made, who joined, what
// came in and what it cost, and who pays; each beside the week before. Only counts, by reading what the page of numbers reads
// (Numbers.week): never a share, as a week has too few people for one to say much, and never a word of who anybody is.
import { moneySays, secondsSays, wayOf } from '../site/js/numbers.js';

const manySays = (n) => n.toLocaleString('en-GB');
/** "3 January", the two kept on one line. */
const daySays = (day) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.parse(day)).replace(' ', '\u00a0');
/** "3 people", "1 person", and `none` for nobody. */
const count = (n, one, more, none = `No ${more}`) => (n ? `${manySays(n)} ${n === 1 ? one : more}` : none);
/** Says how a number stands beside the week before's, or nothing where there is none (null): in full the first time, and shortly after that. */
function besides() {
  let than = ' than the week before';
  return (now, then) => {
    if (then === null) return '';
    const says = now === then ? ', the same as the week before' : `, ${manySays(Math.abs(now - then))} ${now > then ? 'more' : 'fewer'}${than}`;
    than = '';
    return says;
  };
}

/** How far people get, in the order they do: each by its name in Numbers.week, what those who did it did, and what whoever stopped stopped before. */
const STEPS = { came: ['came'], pressed: ['pressed Make it', 'pressing Make it'], watched: ['watched their reel', 'watching their reel'], joined: ['made an account', 'making an account'], buyers: ['paid', 'paying'] };

/** Fewer than this of anything that went wrong is let be: it can be one person, on a bad day. */
const A_FEW = 3;
/** A wait for a reel longer than this, for the slowest tenth, is one to look at, in seconds; and of how many waits a tenth says anything. */
const LONG_WAIT = 60, WAITS = 30;

/** How many started paying in a week, those who had stopped before and came back among them. */
const startedIn = ({ buyers, returned = 0 }) => buyers + returned;

/**
 * The one thing to look at in `last` week (`before` is the week before it, or null): what loses somebody who pays, then what keeps people from a reel, then what
 * keeps them from the site, and with none of those, the step that most people stop before. A line, never empty.
 */
export function lookAt(last, before) {
  const { plans, failed, wrong, letters, waits } = last, started = startedIn(last), all = (list, of) => list.reduce((sum, one) => sum + of(one), 0);
  if (plans.stopped > started) return `more people stopped paying than started. ${manySays(plans.stopped)} stopped, and ${started ? manySays(started) : 'nobody'} started.`;
  if (plans.failed >= A_FEW) return `${manySays(plans.failed)} cards did not pay.`;
  const lost = all(failed, ({ many }) => many);
  if (lost >= A_FEW && lost * 10 >= last.pressed) return `${manySays(lost)} times, somebody who wanted a reel got none. Most of all: ${failed[0].name[0].toLowerCase()}${failed[0].name.slice(1)}.`;
  const [worst] = wrong, met = worst ? worst.phone + worst.computer : 0;
  if (met >= A_FEW) return `something broke ${manySays(met)} times. It is under What broke.`;
  const sent = all(letters, (one) => one.sent), back = all(letters, (one) => one.back);
  if (back >= A_FEW && back * 10 >= sent) return `${manySays(back)} of ${manySays(sent)} emails came back.`;
  if (waits.all.many >= WAITS && waits.all.slow > LONG_WAIT) return `some people wait long for a reel. One in ten waited ${secondsSays(waits.all.slow)}${waits.all.slow > 300 ? '' : ' or longer'}.`;
  if (before && before.came >= WAITS && last.came * 2 <= before.came) return `far fewer people came. ${manySays(last.came)}, and ${manySays(before.came)} the week before.`;
  const way = wayOf({ ...Object.fromEntries(Object.keys(STEPS).map((step) => [step, last[step]])), joined: last.far.joined, buyers: last.far.paid }), stop = way.findIndex((step) => step.stop);
  if (stop < 0) return 'nothing stands out this week.';
  const [had, got] = [way[stop - 1], way[stop]];
  return `most people stop before ${STEPS[got.name][1]}. ${['joined', 'buyers'].includes(got.name) ? 'Of those we can follow, ' : ''}${manySays(had.many)} ${STEPS[had.name][0]}, and ${got.many ? manySays(got.many) : 'nobody'} ${STEPS[got.name][0]}.`;
}

/** What is told of a week, { title, lines }, six of them. `week` is Numbers.week's: { from, to, earlier, since, unread, paying, last, before }. */
export function weekSays({ from, to, earlier, since, unread, paying, last, before }) {
  const whole = since !== null && since <= from, was = since !== null && since <= earlier ? before : null, begun = since !== null && !whole && since <= to ? `, counted from ${daySays(since)}` : '', beside = besides();
  return {
    title: `Your week, ${from.slice(0, 7) === to.slice(0, 7) ? Number(from.slice(8)) : daySays(from)} to ${daySays(to)}`,
    lines: [
      `Look at this: ${lookAt(last, was)}`,
      `${count(last.came, 'person', 'people', 'Nobody')} came${begun || beside(last.came, was?.came ?? null)}.`,
      unread ? `${manySays(last.reels)} or more reels were made. Some days could not be read just now.` : `${count(last.reels, 'reel was', 'reels were')} made${beside(last.reels, before.reels)}.`,
      `${count(last.joined, 'new account', 'new accounts')}${beside(last.joined, before.joined)}.`,
      `${last.taken ? `${moneySays(last.taken)} came in, before anything given back` : 'No money came in'}. Reels cost ${moneySays(last.spent)}.`,
      `${count(paying, 'person pays', 'people pay', 'Nobody pays')} now. ${startedIn(last) ? manySays(startedIn(last)) : 'None'} started, and ${last.plans.stopped ? manySays(last.plans.stopped) : 'none'} stopped.`
    ]
  };
}
