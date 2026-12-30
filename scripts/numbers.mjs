// The site's own numbers, day by day, for whoever plans what to try next: npm run numbers [-- --days 30] [--to <file>]
// (docs/service.md, "The numbers, handed over"). They are what the owner's page has (service/numbers.mjs), and only how many:
// nobody's name, address or id, and nothing anybody wrote.
//
// It only looks. It asks the live service what it runs with and reads its database and its bucket with a maintainer's own sign-in,
// by gcloud, and has no way to write in either. Alone it says the days in a table; --to writes them to a file, as JSON:
//
//   { "what", "address", "read_at", "currency", "names": { "came": "People who came", ... },
//     "days": [{ "day": "2026-12-24", "over": false, "counts": { "came": 12, ... }, "money": 0 }],
//     "links": [{ "day": "2026-12-24", "link": "reddit_post_28_december", "counts": { "came": 3, "joined": 1, "paid": 0 } }],
//     "pages": [{ "day": "2026-12-30", "page": "front", "counts": { "phone": 5, "computer": 2 } }] }
//
// `pages` is where people came in: each is counted once a day, on the page where they first moved, pressed or stayed.
//
// `over` is false for a day still going, and a day from before people were counted leaves out what is not known of it.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { accountIdOf, emailOf } from '../service/accounts.mjs';
import { FirestoreDb } from '../service/db.mjs';
import { GAP_MOST, Numbers } from '../service/numbers.mjs';
import { liveSide as liveStore } from './ready.mjs';

/** What each count is, in the order somebody does them. */
export const NAMES = {
  came: 'People who came', ours: 'Played one of the site\'s own reels', idea: 'Pressed the question ready in the box, on a phone', next: 'Pressed a question at the end of the front page\'s film', pressed: 'Pressed Make it', reels: 'Reels made', watched: 'Watched their reel', sent: 'Reels sent to somebody',
  joined: 'Made an account', prices: 'Looked at the prices', paid: 'Paid for the first time'
};

/** `db` with its two ways to read, and none to write. What the numbers would keep to save reading it again (Numbers, a day's reels) is not kept. */
export const onlyReads = (db) => ({ get: (doc) => db.get(doc), having: (...asked) => db.having(...asked), create: async () => false });

/** The live service's side: { baseUrl, db, store, ours }. */
export function liveSide() {
  const { env, live } = liveStore(), { PIXELREEL_URL: baseUrl, PIXELREEL_FIRESTORE_PROJECT: project, PIXELREEL_OWNER: owner } = env;
  if (!baseUrl || !project) throw new Error('the live service does not say its address, or where its accounts are');
  const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'] }).trim();   // good for an hour, and asked for once
  return { baseUrl, store: { list: (at) => live.list(at), get: (key) => live.get(key) }, db: new FirestoreDb({ project, token: async () => token, timeout: 60_000 }), ours: owner ? accountIdOf(emailOf(owner).key) : null };
}

/** The numbers as they are handed over: the last `days` of what `numbers` (Numbers) has, read at `now`. */
export async function handed(numbers, { baseUrl, days = GAP_MOST, now = Date.now() }) {
  const today = new Date(now).toISOString().slice(0, 10), all = await numbers.daily(), last = all.days.slice(-days);
  if (all.unread) throw new Error(`the reels of ${all.unread} of the days could not be read, so the numbers would be too low`);
  return {
    what: "The site's own count", address: `${baseUrl}/owner`, read_at: new Date(now).toISOString(), currency: 'GBP', names: NAMES,
    days: last.map(({ day, counts, pence }) => ({ day, over: day < today, counts, money: pence })),
    links: last.flatMap(({ day, links }) => Object.entries(links).sort(([a], [b]) => a.localeCompare(b)).map(([link, counts]) => ({ day, link, counts }))),
    pages: last.flatMap(({ day, pages }) => Object.entries(pages).sort(([a, x], [b, y]) => y.phone + y.computer - x.phone - x.computer || a.localeCompare(b)).map(([page, counts]) => ({ day, page, counts })))
  };
}

/** The same in words: a line a day, the latest first, `-` for what was not counted yet, and then each link. */
export function inWords({ days, links, pages = [] }) {
  const names = Object.keys(NAMES), row = (first, cells) => [first.padEnd(12), ...cells.map((cell, i) => String(cell).padStart(Math.max(names[i].length, 5)))].join('  ');
  const lines = [row('day', names), ...days.toReversed().map(({ day, over, counts }) => row(over ? day : `${day} *`, names.map((name) => counts[name] ?? '-')))];
  return [...lines, '', '* not over yet. Everybody is counted once a day, so days added up are not people.', ...links.map(({ day, link, counts }) => `${day}  ${link}: ${counts.came} came, ${counts.joined} joined, ${counts.paid} paid`),
    ...pages.map(({ day, page, counts }) => `${day}  came in on ${page}: ${counts.phone} on a phone or tablet, ${counts.computer} on a computer`)].join('\n');
}

/** Runs it with `argv`: the code to end with. `side` is for a test to stand in for the live service. */
export async function main(argv, { side = liveSide, now = Date.now(), out = console.log } = {}) {
  const given = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] ?? '' : null), days = given('--days') ?? String(GAP_MOST), to = given('--to');
  const stop = (why) => { out(why); return 1; };
  const odd = argv.find((arg, i) => !['--days', '--to'].includes(arg) && !['--days', '--to'].includes(argv[i - 1]));
  if (odd !== undefined || to === '' || !/^\d+$/.test(days) || +days < 1 || +days > GAP_MOST) return stop(`npm run numbers -- [--days <1 to ${GAP_MOST}>] [--to <file>]`);
  try {
    const { baseUrl, db, store, ours } = await side(), numbers = new Numbers({ db: onlyReads(db), store, ours, now: () => now, log: out });
    const all = await handed(numbers, { baseUrl, days: +days, now });
    if (to) writeFileSync(to, `${JSON.stringify(all, null, 2)}\n`);
    out(to ? `${all.days.length} days, to ${to}` : inWords(all));
    return 0;
  } catch (err) {
    return stop(`The numbers were not read: ${err.message}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
