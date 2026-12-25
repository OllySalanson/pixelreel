#!/usr/bin/env node
// Keeps Message in a Bottle's notes safe (docs/deploy.md, "Keeping the notes safe"), in both
// places they are kept: Pixel Reel's own (pixelreel.pro, its notes in the reels' bucket under
// bottles/) and the client sites' (ollysalanson.com/bottle on NameHero, its notes in a folder
// reached by SFTP). `--of pixelreel` (the default) or `--of namehero` says which.
//
//   npm run bottles-safe -- backup [--of <place>]   copies everything under bottles/ to a new
//                         folder of the backups bucket, checks the copy holds every note, and
//                         checks every note in the last backup is still kept
//   npm run bottles-safe -- check [--of <place>]    only the second: says LOST for a note no longer kept
//   npm run bottles-safe -- daily                   for both places, a backup if the last is a day
//                         old, then the check: for a watch run every hour or so, printing only
//                         when something is wrong
//   npm run bottles-safe -- restore <backup> [--of <place>]   puts back every file of that backup
//                         the place no longer has; it never replaces or deletes anything there
//   npm run bottles-safe -- gone <note> [--of <place>]   says somebody asked for that note to be deleted,
//                         so it is never said to be lost
//   npm run bottles-safe -- list [--of <place>]
//   npm run bottles-safe -- compare <site> [<site> ...]   whether both places hold the same notes of
//                         each site, in the same states (as after a site is copied from one to the other)
//   npm run deploy (scripts/deploy.mjs): a backup, the deploy, then a check that every note is still there
//
// A note is never deleted by anything in Pixel Reel or the bottle, so a note in an earlier backup
// that the service no longer lists is lost, and is said so, by every run until it is put back: every
// note there has been is in kept.txt, beside the backups, with the newest whole one that has it. Needs a gcloud signed in to the
// project, and for NameHero the SFTP key ~/.ssh/namehero_deploy and its login, kept on this machine (sftpAddress).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT = 'pixelreel-515501';
export const BUCKET = 'gs://pixelreel-515501-reels';
export const BACKUPS = 'gs://pixelreel-515501-bottle-backups';
export const SERVICE = 'https://pixelreel.pro';
const READER_SECRET = 'pixelreel-bottle-reader';

/** NameHero: where ollysalanson.com's Bottle keeps its notes. Its SFTP login is not here: see sftpAddress. */
export const NAMEHERO = {
  service: 'https://ollysalanson.com',
  key: join(homedir(), '.ssh', 'namehero_deploy'), data: 'bottle-data', settings: 'bottle-app/settings.env'
};

/** Where the SFTP login to NameHero is kept on this machine, when NAMEHERO_SFTP is not set. */
export const SFTP_SETTING = join(homedir(), '.config', 'ollysalanson-bottle', 'sftp');

/**
 * NameHero's SFTP login, { host, port }: NAMEHERO_SFTP, else the one line in SFTP_SETTING, either written
 * login@server:port (the port 22 if left out). Kept on the machine, never in this repository, which is public:
 * the login and its port tell anybody where to aim guesses. Throws, saying where to put it, if neither is there.
 */
export function sftpAddress({ env = process.env, read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null) } = {}) {
  const said = String(env.NAMEHERO_SFTP || read(SFTP_SETTING) || '').trim();
  if (!said) throw new Error(`NameHero's SFTP login is not set: put it in ${SFTP_SETTING} (or NAMEHERO_SFTP), as login@server:port`);
  const parts = /^([^\s@:]+@[^\s@:]+)(?::(\d+))?$/.exec(said);
  if (!parts) throw new Error(`NameHero's SFTP login must be written login@server:port, not as it is in ${env.NAMEHERO_SFTP ? 'NAMEHERO_SFTP' : SFTP_SETTING}`);
  return { host: parts[1], port: parts[2] ?? '22' };
}

/** Runs one batch of SFTP commands on NameHero, with its key and the login kept on this machine. */
function sftpOn(batch) {
  const { host, port } = sftpAddress();
  return execFileSync('sftp', ['-i', NAMEHERO.key, '-P', port, '-o', 'BatchMode=yes', '-q', '-b', '-', host], { input: batch, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

/** A note's folder in a listing: bottles/<id>/note.json, where an id is when it was left and a random part. */
const NOTE = /(?:^|\/)bottles\/(\d{8}-\d{6}-[0-9a-f]{8})\/note\.json$/;
const ID = /^\d{8}-\d{6}-[0-9a-f]{8}$/;
/** A backup's folder: when it was made, in UTC, so they sort by time. */
const BACKUP = /^\d{8}-\d{6}$/;
const DAY = 86400_000;

/** gcloud, run from a folder of no consequence (the Windows gcloud resets the one it is run from). */
const gcloud = (args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

/** The ids of the notes in a listing of files, one a line, that holds bottles/<id>/note.json. */
export function noteIds(listing) {
  return [...new Set(listing.split('\n').map((line) => NOTE.exec(line.trim())?.[1]).filter(Boolean))].sort();
}

/** The ids in `before` that `after` does not have. */
export const missing = (before, after) => { const kept = new Set(after); return before.filter((id) => !kept.has(id)); };

/** A backup's name for `now`: 20261127-093000. */
export const stampOf = (now) => new Date(now).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const timeOf = (stamp) => Date.parse(`${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}Z`);

/**
 * How long a service has to list its notes, in ms, and how often it is asked. Between two askings a release reads a backup back, minutes in which this program does nothing else, and the
 * connection it comes back to has died: the first asking on it fails after four minutes, and ended two releases that were live and well (25 Dec 2026). The next one has a connection of its own.
 */
export const LIST_MS = 30_000, LIST_ASKS = 3;

/** Every note a service lists, whole. Asked again where no answer comes; an answer that says no is an answer. */
export async function liveNotes({ fetch = globalThis.fetch, service = SERVICE, reader, listMs = LIST_MS }) {
  for (let ask = 1; ; ask++) {
    let res;
    try {
      res = await fetch(`${service}/bottle/notes?state=all`, { headers: { authorization: `Bearer ${reader}` }, signal: AbortSignal.timeout(listMs) });
      if (res.ok) return (await res.json()).notes;
    } catch (err) {
      if (ask === LIST_ASKS) throw new Error(`${service} did not answer when asked for its notes, ${LIST_ASKS} times: ${err.cause?.message ?? err.message}`, { cause: err });
      continue;
    }
    throw new Error(`${service} would not list its notes: ${res.status}`);
  }
}

/**
 * Says, for each of `sites`, whether the two places hold the same notes in the same states: how
 * many each has, and every note only one has or whose state differs. Gives back how many differ.
 */
export async function compare({ places, sites, out, fetch }) {
  const [a, b] = Object.values(places);
  const [left, right] = await Promise.all([a, b].map(async (p) => liveNotes({ fetch, service: p.service, reader: p.reader() })));
  let differ = 0;
  for (const site of sites) {
    const mine = (list) => new Map(list.filter((n) => n.site === site).map((n) => [n.id, n]));
    const x = mine(left), y = mine(right);
    const only = (m, other) => [...m.keys()].filter((id) => !other.has(id));
    const states = [...x.keys()].filter((id) => y.has(id) && x.get(id).state !== y.get(id).state);
    const wrong = [...only(x, y).map((id) => `${id} only on ${a.name}`), ...only(y, x).map((id) => `${id} only on ${b.name}`), ...states.map((id) => `${id} is ${x.get(id).state} on ${a.name}, ${y.get(id).state} on ${b.name}`)];
    differ += wrong.length;
    out(`${site}: ${x.size} notes on ${a.name}, ${y.size} on ${b.name}${wrong.length ? `; DIFFER: ${wrong.join('; ')}` : ', the same notes in the same states'}`);
  }
  return differ;
}

/** Every note a service lists, by its id. */
export const liveIds = async (asked) => (await liveNotes(asked)).map((n) => n.id).sort();

/** Every file under `dir`, as paths relative to it. */
function filesIn(dir, under = '') {
  if (!existsSync(join(dir, under))) return [];
  return readdirSync(join(dir, under)).flatMap((name) => {
    const rel = under ? `${under}/${name}` : name;
    return statSync(join(dir, rel)).isDirectory() ? filesIn(dir, rel) : [rel];
  });
}

/** The backups made of `prefix` in the backups bucket, oldest first (none yet, when gcloud finds nothing there). */
function backupsUnder(run, prefix) {
  let listing;
  try { listing = run(['storage', 'ls', `${BACKUPS}/${prefix}`]); } catch (err) {
    if (/matched no objects/.test(`${err.stderr ?? ''}${err.message}`)) return [];
    throw err;
  }
  return listing.split('\n').map((l) => l.trim().replace(/\/$/, '').split('/').pop()).filter((n) => BACKUP.test(n)).sort();
}

/** `run`, asked again where it fails, but for an answer that there is nothing there: one hiccup is no reason to stop a release. */
const asked = (run, args) => {
  for (let ask = 1; ; ask++) {
    try { return run(args); } catch (err) {
      const none = /matched no objects/.test(`${err.stderr ?? ''}${err.message}`);
      if (none || ask === LIST_ASKS) throw Object.assign(err, { none });
    }
  }
};

/**
 * Every note there has been, in a file beside the backups of `prefix`: an id and the newest whole backup that has it, one a line, or GONE for one that somebody asked us to delete. The last backup
 * alone said a lost note once, and then was one without it, so the next run said every note was kept (25 Dec 2026).
 */
const GONE = 'gone';
const listOf = (run, prefix) => {
  const url = `${BACKUPS}/${prefix}kept.txt`;
  return {
    kept: () => {
      let text;
      try { text = asked(run, ['storage', 'cat', url]); } catch (err) { if (err.none) return new Map(); throw err; }
      return new Map(text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
        const [id, stamp] = line.split(/\s+/);
        if (!ID.test(id) || !(BACKUP.test(stamp ?? '') || stamp === GONE)) throw new Error(`${url} has a line that is no note and its backup: ${line.slice(0, 60)}`);
        return [id, stamp];
      }));
    },
    keep: (notes) => {
      const dir = mkdtempSync(join(tmpdir(), 'bottles-kept-'));
      try {
        writeFileSync(join(dir, 'kept.txt'), [...notes].map(([id, stamp]) => `${id} ${stamp}\n`).sort().join(''));
        asked(run, ['storage', 'cp', join(dir, 'kept.txt'), url]);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
  };
};

/** Pixel Reel's own notes, in the reels' bucket, backed up to the top of the backups bucket. */
export function cloud({ run = gcloud } = {}) {
  return {
    name: 'pixelreel', service: SERVICE,
    reader: () => run(['secrets', 'versions', 'access', 'latest', `--secret=${READER_SECRET}`]).trim(),
    backups: () => backupsUnder(run, ''),
    liveNotes: () => noteIds(run(['storage', 'ls', '-r', `${BUCKET}/bottles/`])),
    backupNotes: (stamp) => noteIds(run(['storage', 'ls', '-r', `${BACKUPS}/${stamp}/bottles/`])),
    copy: (stamp) => run(['storage', 'cp', '-r', `${BUCKET}/bottles`, `${BACKUPS}/${stamp}/`]),
    ...listOf(run, ''),
    /** Copies only what the bucket does not have: nothing there is replaced. */
    putBack: (stamp) => run(['storage', 'cp', '-r', '--no-clobber', `${BACKUPS}/${stamp}/bottles`, `${BUCKET}/`])
  };
}

/**
 * The client sites' notes on NameHero (no shell there: SFTP only), backed up to namehero/ in the
 * backups bucket. A copy is made by fetching the whole folder, which is small (notes and their
 * screenshots), and putting it in the bucket.
 */
export function namehero({ run = gcloud, sftp = sftpOn, env = process.env } = {}) {
  /** NameHero's bottles/ fetched into a new folder here: give back the folder, and remove it once done with. */
  const fetched = () => {
    const dir = mkdtempSync(join(tmpdir(), 'bottles-namehero-'));
    sftp(`get -r ${NAMEHERO.data}/bottles ${dir}/\n`);
    if (!existsSync(join(dir, 'bottles'))) throw new Error('NameHero\'s bottles folder could not be fetched');
    return dir;
  };
  const withFetched = (work) => { const dir = fetched(); try { return work(dir); } finally { rmSync(dir, { recursive: true, force: true }); } };
  return {
    name: 'namehero', service: NAMEHERO.service,
    reader: () => {
      if (env.NAMEHERO_BOTTLE_READER) return env.NAMEHERO_BOTTLE_READER.trim();
      // kept on this machine for the admin tool, where there is one; else read from the app's settings there
      const here = join(homedir(), '.config', 'ollysalanson-bottle', 'reader-key');
      if (!env.NAMEHERO_FROM_SETTINGS && existsSync(here)) return readFileSync(here, 'utf8').trim();
      const dir = mkdtempSync(join(tmpdir(), 'bottles-namehero-'));
      try {
        sftp(`get ${NAMEHERO.settings} ${dir}/settings.env\n`);
        return /^BOTTLE_READER=(.*)$/m.exec(readFileSync(join(dir, 'settings.env'), 'utf8'))?.[1].trim() ?? '';
      } finally { rmSync(dir, { recursive: true, force: true }); }
    },
    backups: () => backupsUnder(run, 'namehero/'),
    liveNotes: () => withFetched((dir) => noteIds(filesIn(dir).join('\n'))),
    backupNotes: (stamp) => noteIds(run(['storage', 'ls', '-r', `${BACKUPS}/namehero/${stamp}/bottles/`])),
    copy: (stamp) => withFetched((dir) => run(['storage', 'cp', '-r', join(dir, 'bottles'), `${BACKUPS}/namehero/${stamp}/`])),
    ...listOf(run, 'namehero/'),
    /** Puts back every file of the backup NameHero does not have, and nothing else. */
    putBack: (stamp) => withFetched((there) => {
      const from = mkdtempSync(join(tmpdir(), 'bottles-backup-'));
      try {
        run(['storage', 'cp', '-r', `${BACKUPS}/namehero/${stamp}/bottles`, `${from}/`]);
        const have = new Set(filesIn(there));
        const isNote = (rel) => rel.endsWith('/note.json'), lacking = filesIn(from).filter((rel) => !have.has(rel)).sort((a, b) => isNote(a) - isNote(b));   // a note after its picture: cut off between them, it is still said to be lost
        if (!lacking.length) return;
        const folders = [...new Set(lacking.flatMap((rel) => rel.split('/').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('/'))))].sort();
        const batch = [...folders.map((f) => `-mkdir ${NAMEHERO.data}/${f}`), ...lacking.flatMap((rel) => [`put -p ${join(from, rel)} ${NAMEHERO.data}/${rel}.part`, `rename ${NAMEHERO.data}/${rel}.part ${NAMEHERO.data}/${rel}`])].join('\n');   // whole before it has its name: one cut off would be a note nothing can read
        sftp(`${batch}\n`);
      } finally { rmSync(from, { recursive: true, force: true }); }
    })
  };
}

const prefixOf = (store, stamp) => `${BACKUPS}/${store.name === 'pixelreel' ? '' : `${store.name}/`}${stamp}`;

/**
 * Says LOST for every note there has been that the service no longer lists, by the newest whole backup that has it. Gives back what is lost; `kept`, every note there has been; and `written`, whether
 * they are all in the list of them already.
 */
export async function check({ store, out, fetch }) {
  const last = store.backups().at(-1);
  if (!last) { out(`There is no backup of ${store.name} yet to check against: run npm run bottles-safe -- backup --of ${store.name}.`); return { lost: [], last: null, kept: new Map(), written: true }; }
  // what the list says of a note goes before the last backup, which may have been cut off with a note in it and not its picture
  const list = store.kept(), kept = new Map([...store.backupNotes(last).map((id) => [id, last]), ...list]), live = await liveIds({ fetch, service: store.service, reader: store.reader() });
  const lost = missing([...kept.keys()].filter((id) => kept.get(id) !== GONE).sort(), live);
  for (const stamp of [...new Set(lost.map((id) => kept.get(id)))].sort()) {
    const here = lost.filter((id) => kept.get(id) === stamp);
    out(`LOST: ${here.length} note${here.length === 1 ? '' : 's'} in ${store.name}'s backup of ${stamp} that ${store.service} no longer lists: ${here.join(', ')}`);
    out(`To put them back (nothing kept now is replaced): npm run bottles-safe -- restore ${stamp} --of ${store.name}`);
  }
  if (lost.length) out(`Where somebody asked for one to be deleted: npm run bottles-safe -- gone <note> --of ${store.name}`);
  return { lost, last, live, kept, written: kept.size === list.size };
}

/** A backup now: copies bottles/ across, and checks the copy has every note the place has. */
export async function backup({ store, out, fetch, now = Date.now() }) {
  const before = await check({ store, out, fetch });
  if (!before.written) store.keep(before.kept);   // before the copy: cut off, it would be the last backup, and what it lacks would be known nowhere
  const stamp = stampOf(now), there = store.liveNotes();
  store.copy(stamp);
  const copied = store.backupNotes(stamp);
  const short = missing(there, copied);
  if (short.length) throw new Error(`${store.name}'s backup ${stamp} is short of ${short.length} notes: ${short.join(', ')}`);
  // read again, as another run may have added to it while this one copied
  store.keep(new Map([...before.kept, ...store.kept(), ...copied.map((id) => [id, stamp])]));
  out(`Backed up ${copied.length} of ${store.name}'s notes (and the sites, people and keys with them) to ${prefixOf(store, stamp)}`);
  return { stamp, notes: copied, lost: before.lost };
}

/** Says of note `id` that somebody asked for it to be deleted, so it is never said to be lost. */
export function gone({ store, out, id }) {
  if (!ID.test(id ?? '')) throw new Error('name the note, as 20261127-093000-0a1b2c3d');
  store.keep(new Map([...store.kept(), [id, GONE]]));
  out(`${id} is gone from ${store.name} because somebody asked for it, and is not said to be lost. Its copies in the backups are still there.`);
}

/** Puts back every file of backup `stamp` the place no longer has. */
export async function restore({ store, out, fetch, stamp }) {
  if (!BACKUP.test(stamp ?? '') || !store.backups().includes(stamp)) throw new Error(`there is no backup ${stamp} of ${store.name}: npm run bottles-safe -- list --of ${store.name}`);
  store.putBack(stamp);
  const lost = missing(store.backupNotes(stamp), await liveIds({ fetch, service: store.service, reader: store.reader() }));
  out(lost.length ? `Still not listed after putting back: ${lost.join(', ')}` : `Every note of ${store.name}'s ${stamp} is kept.`);
  return lost;
}

/** The daily look at one place: a backup where the last whole one is a day old, and only what is wrong said, though the backup fails. */
async function daily({ store, out, fetch, now }) {
  const whole = [...store.kept().values()].filter((stamp) => stamp !== GONE).sort().at(-1);
  const say = (line) => { if (/^LOST|^To put them back|^Where somebody/.test(line)) out(`bottles-safe: ${line}`); };
  const { lost } = !whole || now - timeOf(whole) >= DAY ? await backup({ store, out: say, fetch, now }) : await check({ store, out: say, fetch });
  return lost.length ? 1 : 0;
}

export async function main(argv, { places = { pixelreel: cloud(), namehero: namehero() }, out = (line) => console.log(line), fetch = globalThis.fetch, now = Date.now() } = {}) {
  const of = argv.includes('--of') ? argv[argv.indexOf('--of') + 1] : 'pixelreel';
  const [command, stamp] = argv.filter((a, i) => a !== '--of' && argv[i - 1] !== '--of');
  const store = places[of];
  if (!store) { out(`--of is one of ${Object.keys(places).join(', ')}`); return 2; }
  try {
    if (command === 'backup') { const made = await backup({ store, out, fetch, now }); return made.lost.length ? 1 : 0; }
    if (command === 'check') {
      const { lost, last, live } = await check({ store, out, fetch });
      if (last && !lost.length) out(`Every note in ${store.name}'s backup of ${last} is kept (${live.length} kept now).`);
      return lost.length ? 1 : 0;
    }
    if (command === 'daily') {
      // each place on its own, so one that cannot be reached is said and the other still looked at
      let code = 0;
      for (const place of Object.values(places)) {
        try { code = Math.max(code, await daily({ store: place, out, fetch, now })); } catch (err) { out(`bottles-safe: ${place.name}: ${String(err.message ?? err).split('\n')[0]}`); code = 1; }
      }
      return code;
    }
    if (command === 'gone') { gone({ store, out, id: stamp }); return 0; }
    if (command === 'restore') return (await restore({ store, out, fetch, stamp })).length ? 1 : 0;
    if (command === 'list') { for (const b of store.backups()) out(b); return 0; }
    if (command === 'compare') {
      const sites = argv.slice(1).filter((a, i, all) => a !== '--of' && all[i - 1] !== '--of');
      if (!sites.length) { out('Name the sites to compare.'); return 2; }
      return (await compare({ places, sites, out, fetch })) ? 1 : 0;
    }
    out('Usage: npm run bottles-safe -- backup | check | daily | restore <backup> | gone <note> | list   [--of pixelreel|namehero]');
    return 2;
  } catch (err) {
    out(`bottles-safe: ${String(err.message ?? err).split('\n')[0]}`);
    return 1;
  }
}

const real = (file) => { try { return realpathSync(file); } catch { return resolve(file); } };
if (process.argv[1] && real(fileURLToPath(import.meta.url)) === real(process.argv[1])) process.exitCode = await main(process.argv.slice(2));
