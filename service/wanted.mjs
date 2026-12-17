// The pictures wanted: every thing a reel named that nobody has a picture of, and every place,
// with how many reels asked for it. Nothing is drawn while a visitor waits (Olly, 16 Dec
// 2026), and nothing on this list is drawn by itself, nightly or otherwise: it is reported to
// Olly (`npm run bank -- wanted`), with what drawing it would take, and drawn only when he
// says so, in the bank's own way (docs/bank.md), so each picture is drawn once, known
// without its name, and is there for every reel after.
//
// It is one small file in the store, beside the pictures the service drew (bank/drawn) and
// never among the reels: a name and its counts, never anything of the reel that asked.

/** Where the list is kept in the store. */
export const WANTED = 'bank/wanted.json';

/**
 * What drawing a name takes in a Claude Code session on Olly's Max plan, as the bank's lots
 * took in December 2026 (docs/bank.md, "The pictures wanted"): a lot of 40 to 50 names, drawn
 * by helpers, looked at blind once, the misses drawn once more and looked at again, used 1 to
 * 3 per cent of the week's use and took about half an hour to 45 minutes; about half the
 * names were known and went in. Each figure is per name.
 */
export const DRAWING = { weekly: [0.0003, 0.0006], minutes: [0.6, 0.9], known: 0.5, lot: 50 };

/** A name as the list keeps it. */
const nameOk = (name) => typeof name === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(name);

/**
 * The list as the store holds it, parsed: { name: { asked, first, last, as?, place? } }, where
 * `asked` is how many reels named it, `first` and `last` the days they did, `as` the picture
 * that last stood in for it (none if a card did) and `place` true for a place. Empty if there
 * is none, or it cannot be read.
 */
export async function readWanted(store) {
  try {
    const kept = JSON.parse(await store.get(WANTED) ?? '{}');
    return kept && typeof kept === 'object' && !Array.isArray(kept) ? kept : {};
  } catch {
    return {};
  }
}

/**
 * The list kept in `store`: `note({ cards, standIns, places })` counts one more reel for each
 * name it lacked: `cards` the names a plain card stood for, `standIns` ({ name: picture })
 * those a picture there is stood in for, and `places` the places nobody has drawn. Notes are
 * written one after another, so none is lost to another, and a note never throws.
 */
export function wantedList(store, { now = () => Date.now(), log = () => {} } = {}) {
  let writing = Promise.resolve();
  function note({ cards = [], standIns = {}, places = [] }) {
    const asked = [...cards.map((name) => [name, {}]), ...Object.entries(standIns).map(([name, as]) => [name, { as }]), ...places.map((name) => [name, { place: true }])].filter(([name]) => nameOk(name));
    if (!asked.length) return writing;
    writing = writing.then(async () => {
      const list = await readWanted(store), day = new Date(now()).toISOString().slice(0, 10);
      for (const [name, { as = null, place = false }] of new Map(asked)) {
        const had = list[name];
        list[name] = { asked: (Number(had?.asked) || 0) + 1, first: had?.first ?? day, last: day, ...(as ? { as } : {}), ...(place ? { place: true } : {}) };
      }
      await store.put(WANTED, JSON.stringify(list));
    }).catch((err) => log(`the pictures wanted could not be noted: ${err.message}`));
    return writing;
  }
  return { note };
}

/**
 * The list (readWanted) as a report for Olly, the names most asked for first: { names: [{ name,
 * asked, first, last, as, place }], drawn, estimate }. A name `has(name)` says has a picture
 * now (the bank's, since it was noted) is left out and counted in `drawn`. `estimate` says what
 * drawing the rest would take on his plan (DRAWING): { names, weekly: [low, high], minutes:
 * [low, high], known }, places counted as things.
 */
export function wantedReport(list, { has = () => false } = {}) {
  const names = [];
  let drawn = 0;
  for (const [name, entry] of Object.entries(list ?? {})) {
    if (!nameOk(name) || !entry || typeof entry !== 'object') continue;
    if (has(name, entry)) { drawn += 1; continue; }
    names.push({ name, asked: Number(entry.asked) || 0, first: entry.first ?? null, last: entry.last ?? null, as: entry.as ?? null, place: entry.place === true });
  }
  names.sort((a, b) => b.asked - a.asked || String(b.last).localeCompare(String(a.last)) || a.name.localeCompare(b.name));
  const n = names.length, upTo = (x, by) => Math.ceil(x / by) * by;
  const estimate = {
    names: n,
    weekly: DRAWING.weekly.map((each) => Number((each * n * 100).toFixed(1))),
    minutes: DRAWING.minutes.map((each) => upTo(each * n, 5)),
    known: Math.round(DRAWING.known * n)
  };
  return { names, drawn, estimate };
}

/** The report (wantedReport) in words, one name a line, then what drawing them would take. */
export function wantedInWords({ names, drawn, estimate }) {
  const lines = names.map(({ name, asked, last, as, place }) => `${String(asked).padStart(4)}  ${name}${place ? ' (a place), a plain stage meanwhile' : as ? `, shown as ${as} meanwhile` : ', a plain card meanwhile'}, last asked ${last}`);
  if (!names.length) lines.push('Nothing is wanted: no reel has asked for a picture the bank lacks, or every one has been drawn since.');
  else {
    const { weekly, minutes, known } = estimate, time = (m) => (m >= 90 ? `${Math.round(m / 6) / 10} hours` : `${m} minutes`);
    const took = minutes[0] === minutes[1] ? time(minutes[0]) : `${time(minutes[0])} to ${time(minutes[1])}`;
    lines.push('', `${names.length} pictures wanted, asked for ${names.reduce((sum, one) => sum + one.asked, 0)} times in all.`);
    lines.push(`Drawing them all in Claude Code sessions on Olly's plan: about ${weekly[0]} to ${weekly[1]}% of a week's use, about ${took}, in lots of ${DRAWING.lot}; about ${known} of them would be known and go in at the first go.`);
  }
  if (drawn) lines.push(`${drawn} more ${drawn === 1 ? 'was' : 'were'} asked for and ${drawn === 1 ? 'has' : 'have'} been drawn since.`);
  return lines.join('\n');
}
