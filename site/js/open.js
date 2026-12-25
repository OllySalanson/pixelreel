// When a helpline is open, so that nobody is sent to ring one that is shut: National Debtline shut at 12:30 on 24 December 2026 until
// 4 January, and a page that said only "Ring National Debtline" would have had somebody with a debt letter ring nobody for eleven days.
// The hours are official.mjs's, read off each helpline's own page; `npm run official` reads those pages and these holidays again.

/** The days a helpline is shut on that is shut on bank holidays, by nation: from GOV.UK (HOLIDAYS_AT), and Ireland's from Citizens Information. */
export const HOLIDAYS = {
  'england-and-wales': '2026-12-25 2026-12-28 2027-01-01 2027-03-26 2027-03-29 2027-05-03 2027-05-31 2027-08-30 2027-12-27 2027-12-28 2028-01-03 2028-04-14 2028-04-17 2028-05-01 2028-05-29 2028-08-28 2028-12-25 2028-12-26'.split(' '),
  scotland: '2026-12-25 2026-12-28 2027-01-01 2027-01-04 2027-03-26 2027-05-03 2027-05-31 2027-08-02 2027-11-30 2027-12-27 2027-12-28 2028-01-03 2028-01-04 2028-04-14 2028-05-01 2028-05-29 2028-08-07 2028-11-30 2028-12-25 2028-12-26'.split(' '),
  'northern-ireland': '2026-12-25 2026-12-28 2027-01-01 2027-03-17 2027-03-26 2027-03-29 2027-05-03 2027-05-31 2027-07-12 2027-08-30 2027-12-27 2027-12-28 2028-01-03 2028-03-17 2028-04-14 2028-04-17 2028-05-01 2028-05-29 2028-07-12 2028-08-28 2028-12-25 2028-12-26 2029-01-01 2029-03-19 2029-03-30 2029-04-02 2029-05-07 2029-05-28 2029-07-12 2029-08-27 2029-12-25 2029-12-26'.split(' '),
  ireland: '2026-12-25 2026-12-26 2027-01-01 2027-02-01 2027-03-17 2027-03-29 2027-05-03 2027-06-07 2027-08-02 2027-10-25 2027-12-25 2027-12-26'.split(' ')
};
export const HOLIDAYS_AT = 'https://www.gov.uk/bank-holidays.json';
/** Whether `date` is one of `whose` holidays: Christmas Day, Boxing Day and New Year's Day themselves too, as where they fall at a weekend the bank holiday is the Monday. */
const isHoliday = (whose, date) => Boolean(HOLIDAYS[whose]) && (HOLIDAYS[whose].includes(date) || /-(?:12-2[56]|01-01)$/.test(date));

let clock = null;   // made when it is first asked for: it took a slow phone a thirtieth of a second, on every page (24 Dec 2026)
const london = () => (clock ??= new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
/** What a clock on the wall in Britain or Ireland says at `ms`: '2026-12-24T12:30', which sorts as time does. */
const wall = (ms) => { const { year, month, day, hour, minute } = Object.fromEntries(london().formatToParts(ms).map(({ type, value }) => [type, value])); return `${year}-${month}-${day}T${hour}:${minute}`; };

const dayOn = (date, more) => { const day = new Date(`${date}T12:00:00Z`); day.setUTCDate(day.getUTCDate() + more); return day.toISOString().slice(0, 10); };
const weekday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
const said = (date, how) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...how });
/** '09:00' is 9am, '09:30' 9:30am, '12:00' midday. */
const timeSaid = (time) => { const [hour, minute] = time.split(':').map(Number); return time === '12:00' ? 'midday' : `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''}${hour < 12 ? 'am' : 'pm'}`; };

/** How far on a line's next opening is looked for: longer than any Christmas. */
const LOOK_DAYS = 21;

/**
 * When a line is next open, from `now`: { open: true } as it is now, or as it never says when it is; else { open: false, at }, at on the
 * wall. Its `open` is its week, [first day, last day, from, to] each, Monday 1 to Sunday 7; `off` whose holidays it is shut on
 * (HOLIDAYS); `days` the hours of days unlike the others, a holiday it is open on too, by date, [from, to] each; `shut` the times its
 * own page says it is shut besides, [from, to] each.
 */
export function nextOpen({ open, off = null, days = {}, shut = [] }, now = Date.now()) {
  if (!open) return { open: true };
  const at = wall(now), today = at.slice(0, 10);
  for (let on = 0; on <= LOOK_DAYS; on++) {
    const date = dayOn(today, on);
    if (isHoliday(off, date) && !days[date]) continue;
    for (const [first, last, from, to] of days[date] ? [[1, 7, ...days[date]]] : open) {
      if (weekday(date) < first || weekday(date) > last) continue;
      let start = `${date}T${from}` > at ? `${date}T${from}` : at;
      for (const [since, until] of shut) if (start >= since && start < until) start = until;
      if (start < `${date}T${to}`) return start === at ? { open: true } : { open: false, at: start };
    }
  }
  return { open: false, at: null };
}

/**
 * "open until midday today" for a line that is open and shuts sooner today than its week says, as over Christmas, or ''. Its hours said "10am to
 * 3pm on weekdays" all through a morning on which it shut at midday. And in the one of its spells that its own words leave out, if any (`unsaid`: which of `open`).
 */
export function untilSays({ open, days = {}, shut = [] }, now = Date.now(), unsaid = null) {
  if (!open || !nextOpen({ open, days, shut }, now).open) return '';
  const at = wall(now), date = at.slice(0, 10), spans = days[date] ? [[1, 7, ...days[date]]] : open;
  const to = spans.find(([first, last, from, until]) => weekday(date) >= first && weekday(date) <= last && at >= `${date}T${from}` && at < `${date}T${until}`)[3];
  const ends = [`${date}T${to}`, ...shut.map(([since]) => since).filter((since) => since > at)].sort()[0].slice(11);
  const usual = open.some(([first, last, , until], spell) => spell !== unsaid && weekday(date) >= first && weekday(date) <= last && until === ends);
  return usual ? '' : `open until ${timeSaid(ends)} today`;
}

/**
 * Whether nobody knows if a line is open, as its page says nothing of holidays and it would next be open on one: `perhaps` is whose. "Shut now. Opens
 * 10am on Tuesday", on Christmas Day, said more of the NSPCC than anybody had read.
 */
export function mayBeShut({ open, perhaps = null, days = {}, shut = [] }, now = Date.now()) {
  if (!perhaps) return false;
  const next = nextOpen({ open, days, shut }, now);
  return isHoliday(perhaps, (next.at ?? wall(now)).slice(0, 10));
}

/** What to say after the number of a line that is shut: "Shut now. Opens 9am on Monday 4 January."; or '' for one that is open. */
export function shutSays(line, now = Date.now()) {
  const next = nextOpen(line, now);
  if (next.open) return '';
  if (!next.at) return 'Shut now.';
  const today = wall(now).slice(0, 10), [date, time] = next.at.split('T'), opens = `Shut now. Opens ${timeSaid(time)}`;
  if (date === today) return `${opens} today.`;
  if (date === dayOn(today, 1)) return `${opens} tomorrow.`;
  return `${opens} on ${said(date, date < dayOn(today, 7) ? { weekday: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' })}.`;
}
