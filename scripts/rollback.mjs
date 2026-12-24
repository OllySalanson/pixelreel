#!/usr/bin/env node
// Sends pixelreel.pro's traffic back to an earlier revision after a deploy that went wrong, and back to the newest once it is
// put right (docs/deploy.md, "When something goes wrong"). It refuses a revision too old to run on the store as it is now:
//
// npm run rollback                            the latest revisions, which one serves, and which are too old
// npm run rollback -- <revision> [--force]    all traffic to that revision; --force sends it to one too old all the same
// npm run rollback -- --latest                all traffic to the newest revision again
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { PROJECT } from './bottles-safe.mjs';

const REGION = 'europe-west1';
/** gcloud, run from a folder of no consequence (the Windows gcloud resets the one it is run from). */
const gcloud = (args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'] }).replace(/\r/g, '').trim();

/**
 * The revisions too old to run on today's store, and what each would do there. Cloud Run numbers a service's revisions in the
 * order they are made (pixelreel-00168-lq8 is the 168th), so each entry stands for every revision before `before`. A new
 * entry goes here whenever a build changes what it keeps in the store in a way an older build would undo, or keeps to itself something of somebody's that an
 * older one tells.
 */
export const TOO_OLD = [
  // pull 678 (88a28d8e, 01:19 UTC on 18 Dec 2026) kept saved reels across a change to the reel maker; a build from before it
  // deletes, as it starts, every kept reel made since (Saved.review), which is every typed question's. 00167 was built from
  // c223124e, the commit before it; 00168 from 46541e88, after it.
  { before: 168, why: 'it was built before pull 678, and as it starts it deletes every typed question\'s kept reel made since' },
  // pull 1145 (7544e505, 04:27 UTC on 24 Dec 2026) tells what was typed to make a reel, and which reel it was made from, to its maker alone; a build from
  // before it tells anybody with the reel's link. 00247 was built from before it; 00248 from it.
  { before: 248, why: 'it was built before pull 1145, and tells anybody who has a reel\'s link what was typed to make it' }
];

/** The revision's number, or null if `revision` is not one of the service's revisions' names. */
export const numberOf = (revision) => {
  const named = /^pixelreel-(\d{5})-[a-z0-9]{3}$/.exec(revision ?? '');
  return named ? Number(named[1]) : null;
};

/** Why `revision` must not be sent traffic, or null if nothing says so. */
export function tooOld(revision) {
  const number = numberOf(revision);
  return number === null ? null : TOO_OLD.find((old) => number < old.before)?.why ?? null;
}

/** Does what the command line asks (above), saying what it did. Gives the exit code. */
export function main(argv, { run = gcloud, out = (line) => console.log(line) } = {}) {
  const force = argv.includes('--force'), latest = argv.includes('--latest');
  const named = argv.filter((arg) => !arg.startsWith('--'));
  const serving = () => run(['run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=value(status.traffic[0].revisionName)']);
  if (latest && named.length) { out('Give a revision or --latest, not both.'); return 2; }
  if (!latest && !named.length) {
    const now = serving();
    const listed = run(['run', 'revisions', 'list', '--service=pixelreel', `--region=${REGION}`, '--limit=8', '--format=value(metadata.name,metadata.creationTimestamp)']);
    for (const line of listed.split('\n').filter(Boolean)) {
      const [revision, made] = line.split(/\s+/);
      const why = tooOld(revision);
      out(`${revision}  ${made ?? ''}${revision === now ? '  serving now' : ''}${why ? `  TOO OLD: ${why}` : ''}`);
    }
    out('Send traffic to one: npm run rollback -- <revision>');
    return 0;
  }
  const [revision] = named;
  if (!latest && (named.length > 1 || numberOf(revision) === null)) { out(`Not a revision of pixelreel: ${named.join(' ')}. npm run rollback lists them.`); return 2; }
  const why = latest ? null : tooOld(revision);
  if (why && !force) {
    out(`Not sending traffic to ${revision}: ${why}.`);
    out('Roll back to a newer revision (npm run rollback lists them), or deploy a fix. --force sends it there all the same: the store keeps what it deletes for 7 days (docs/deploy.md, "When something goes wrong").');
    return 1;
  }
  if (why) out(`Sending traffic to ${revision} although ${why}.`);
  run(['run', 'services', 'update-traffic', 'pixelreel', latest ? '--to-latest' : `--to-revisions=${revision}=100`, `--region=${REGION}`, '--quiet']);
  out(`Live traffic is on ${serving()}.`);
  if (!latest) out('A deploy now gets no traffic until it is sent there: once main is put right, npm run deploy, then npm run rollback -- --latest.');
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
