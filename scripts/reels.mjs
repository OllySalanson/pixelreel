// npm run reels: what the day book says of the reels made (service/daybook.mjs).
//
//   npm run reels -- where [--from <day>] [--to <day>]   how many reels were made from each place (a country, or a UK
//                                                        nation) and each way (the website, Claude's connector, the
//                                                        browser button, the things to try), over those days
//
//   --from, --to   the first and last day, as YYYY-MM-DD (UTC): from seven days before --to, which is today
//   --data <dir>   a local service's folder (its PIXELREEL_DATA) rather than the live bucket
//
// The live bucket is reached with the service's own key, read with gcloud (liveSide in ready.mjs). Reels made before
// 16 Dec 2026 have no place or way kept, and are counted apart.
import { fileURLToPath } from 'node:url';
import { dayOf, entriesFor, whereFrom } from '../service/daybook.mjs';
import { DiskStore } from '../service/store.mjs';
import { placeName } from '../site/js/place.js';
import { liveSide } from './ready.mjs';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What the command line asks for: { command, from, to, data }, or { problem }. `today` is YYYY-MM-DD. */
export function parseArgs(argv, today) {
  const out = { command: null, from: null, to: null, data: null };
  const rest = [...argv];
  while (rest.length) {
    const arg = rest.shift();
    if (['--from', '--to', '--data'].includes(arg)) {
      if (!rest.length) return { problem: `${arg} needs a value` };
      out[arg.slice(2)] = rest.shift();
    } else if (arg.startsWith('--')) return { problem: `there is no option ${arg}` };
    else if (!out.command && arg === 'where') out.command = arg;
    else return { problem: `there is no command ${arg}: npm run reels -- where` };
  }
  if (!out.command) return { problem: 'say what to count: npm run reels -- where' };
  out.to ??= today;
  out.from ??= daysBefore(out.to, 7);
  for (const name of ['from', 'to']) if (!DAY.test(out[name]) || Number.isNaN(Date.parse(out[name]))) return { problem: `--${name} is a day, as YYYY-MM-DD` };
  if (out.from > out.to) return { problem: '--from is after --to' };
  return out;
}

const daysBefore = (day, n) => dayOf(Date.parse(day) - n * 86_400_000);

/** Every day from `from` to `to`, as YYYY-MM-DD. */
export function daysOf(from, to) {
  const days = [];
  for (let at = Date.parse(from); at <= Date.parse(to); at += 86_400_000) days.push(dayOf(at));
  return days;
}

/** Where the reels made on `from` to `to` in `store` came from (whereFrom in daybook.mjs). */
export async function whereOver(store, from, to) {
  const entries = [];
  for (const day of daysOf(from, to)) entries.push(...(await entriesFor(store, day)));
  return whereFrom(entries);
}

/** whereOver's counts, as lines to print. */
export function whereText({ reels, before, places, ways }, from, to) {
  const name = (place) => (place === 'unknown' ? 'not known' : `${placeName(place)} (${place})`);
  const rows = (list, label) => list.map((row) => `  ${String(row.reels).padStart(5)}  ${label(row.name)}`);
  return [
    `${reels} reel${reels === 1 ? '' : 's'} made ${from} to ${to}.`,
    ...(before ? [`${before} of them ${before === 1 ? 'was' : 'were'} made before where a reel is made from was kept, so ${before === 1 ? 'is' : 'are'} not counted below.`] : []),
    ...(places.length ? ['', 'By place:', ...rows(places, name), '', 'By way made:', ...rows(ways, (way) => way)] : [])
  ].join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2), dayOf(Date.now()));
  if (args.problem) { console.error(args.problem); process.exit(1); }
  const store = args.data ? new DiskStore(args.data) : liveSide().live;
  console.log(whereText(await whereOver(store, args.from, args.to), args.from, args.to));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
