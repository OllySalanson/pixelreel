#!/usr/bin/env node
// Puts main online at pixelreel.pro, keeping Message in a Bottle's notes and every setting safe
// on the way (docs/deploy.md, "Deploying main"):
// npm run deploy [-- <more gcloud run deploy settings, such as --update-env-vars X=1>]
//
// 1. stops unless this checkout is clean and exactly origin/main (gcloud uploads the folder as
//    it is), and main's CI checks passed;
// 2. waits for any other build of the service to finish, so deploys never overlap;
// 3. backs up every note, with the sites and people (scripts/bottles-safe.mjs), and stops if a
//    note in the last backup is no longer kept;
// 4. writes deployed.json (the commit, served at /version) and deploys with
//    `gcloud run deploy --source .`, keeping every other setting;
// 5. checks the new version lists every note it listed before, and says LOST, with how to put
//    them back, if not;
// 6. checks every setting, secret and env var is as it was (unless settings were given), and
//    runs the live check (scripts/live-check.mjs): the site, the commit served, a reel made end
//    to end, and the log; and where any of it needs a look, names the revision that served before,
//    for npm run rollback (scripts/rollback.mjs), which refuses one too old for the store.
import { execFileSync, spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { backup, check, cloud, liveIds, missing, PROJECT, SERVICE } from './bottles-safe.mjs';
import { liveCheck } from './live-check.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REGION = 'europe-west1';
const out = (line) => console.log(line);
const stop = (line) => { out(`Not deploying: ${line}`); process.exit(1); };
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
/** gcloud, run from a folder of no consequence (the Windows gcloud resets the one it is run from). */
const gcloud = (...args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 }).replace(/\r/g, '').trim();
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const more = process.argv.slice(2);

/** What must not change in a deploy: who it runs as, its size and limits, and every env var and secret it is given. */
export function settingsOf(service) {
  const template = service.spec.template, container = template.spec.containers[0];
  const annotations = Object.fromEntries(Object.entries(template.metadata.annotations ?? {}).filter(([key]) => !key.startsWith('run.googleapis.com/client-')));
  const env = Object.fromEntries((container.env ?? []).map((e) => [e.name, e.valueFrom ? `secret ${e.valueFrom.secretKeyRef.name}:${e.valueFrom.secretKeyRef.key}` : e.value ?? '']));
  return {
    account: template.spec.serviceAccountName, concurrency: template.spec.containerConcurrency, timeout: template.spec.timeoutSeconds,
    resources: container.resources, annotations, env, labels: service.metadata.labels ?? {}
  };
}

/** Each setting that differs between `before` and `after`, without showing any value (an env var may be a key). */
export function changedSettings(before, after) {
  const flat = (value, at = '') => (value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, inner]) => flat(inner, at ? `${at}.${key}` : key))
    : [[at, JSON.stringify(value)]]);
  const a = new Map(flat(before)), b = new Map(flat(after));
  return [...new Set([...a.keys(), ...b.keys()])].filter((key) => a.get(key) !== b.get(key)).sort();
}

const described = () => JSON.parse(gcloud('run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=json'));
const describe = () => settingsOf(described());

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 1. clean, and exactly main, and main is green
  const changed = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (changed) stop(`this checkout has changes not committed, and gcloud would upload them:\n${changed}`);
  git('fetch', '--quiet', 'origin', 'main');
  const commit = git('rev-parse', 'HEAD'), main = git('rev-parse', 'origin/main');
  if (commit !== main) stop(`this checkout is at ${commit}, not main (${main}). Deploy from main only: git checkout --detach origin/main`);
  const repo = execFileSync('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], { cwd: ROOT, encoding: 'utf8' }).trim();
  for (let tries = 0; ; tries++) {
    const runs = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/commits/${commit}/check-runs`, '--jq', '[.check_runs[] | {name, status, conclusion}]'], { cwd: ROOT, encoding: 'utf8' }));
    const test = runs.find((run) => run.name === 'test');
    if (test?.conclusion === 'success') { out(`Main is ${commit}, and its CI passed.`); break; }
    if (test?.status === 'completed') stop(`main's CI did not pass (${test.conclusion}) for ${commit}.`);
    if (tries >= 40) stop(`main's CI has not finished for ${commit} after 20 minutes.`);
    if (tries === 0) out(`Waiting for main's CI to finish for ${commit}...`);
    await pause(30_000);
  }

  // 2. one deploy at a time
  for (let tries = 0; ; tries++) {
    const ongoing = gcloud('builds', 'list', `--region=${REGION}`, '--ongoing', '--format=value(id)');
    if (!ongoing) break;
    if (tries >= 60) stop(`another build has been running for 30 minutes: ${ongoing.split('\n').join(', ')}`);
    if (tries === 0) out(`Waiting for another build to finish: ${ongoing.split('\n').join(', ')}`);
    await pause(30_000);
  }

  // 3. the notes
  const store = cloud();
  const made = await backup({ store, out });
  if (made.lost.length) stop('put the lost notes back first.');
  const before = await liveIds({ reader: store.reader() });
  const live = described(), settings = settingsOf(live);
  // the revision serving now, to roll back to if this one goes wrong; traffic sent to one by hand (a rollback) stays there
  const [serving] = live.status?.traffic ?? [];
  if (serving && !serving.latestRevision) out(`Live traffic is held on ${serving.revisionName} (rolled back): the new revision gets none until npm run rollback -- --latest.`);
  const since = new Date().toISOString();
  out(`The service lists ${before.length} notes. Deploying ${commit}...`);

  // 4. deploy, from the checkout itself, as --source uploads the folder it names; deployed.json is git-ignored, so the checkout stays clean
  writeFileSync(join(ROOT, 'deployed.json'), `${JSON.stringify({ commit })}\n`);
  let deployed;
  try {
    deployed = spawnSync('gcloud', ['run', 'deploy', 'pixelreel', '--source', '.', `--region=${REGION}`, `--project=${PROJECT}`, '--quiet', ...more], { cwd: ROOT, stdio: 'inherit' });
  } finally { rmSync(join(ROOT, 'deployed.json'), { force: true }); }
  if (deployed.status !== 0) out('gcloud did not say the deploy went. The build may still finish without a new revision: docs/deploy.md, "Deploying main", says what to do. Checking the notes anyway.');

  // 5. the notes again: the new version may take a moment to answer for itself
  let after = null;
  for (let i = 0; i < 30 && !after; i++) {
    try { after = await liveIds({ reader: store.reader() }); } catch { await pause(10_000); }
  }
  if (!after) { out(`LOST?: ${SERVICE} would not list its notes after the deploy. Check it now: npm run bottles-safe -- check`); process.exit(1); }
  const lost = missing(before, after);
  if (lost.length) {
    out(`LOST: the new version does not list ${lost.length} of the notes it listed before: ${lost.join(', ')}`);
    out(`To put them back (nothing kept now is replaced): npm run bottles-safe -- restore ${made.stamp}`);
    process.exit(1);
  }
  out(`Every note is still kept: ${after.length} now, ${before.length} before.`);
  await check({ store, out });

  // 6. every setting as it was, and the live check
  const differ = changedSettings(settings, describe());
  let ok = deployed.status === 0;
  if (differ.length && !more.length) { ok = false; out(`SETTINGS CHANGED, though none were given: ${differ.join(', ')}`); }
  else if (differ.length) out(`Settings changed, as asked: ${differ.join(', ')}`);
  else out('Every setting, secret and env var is as it was.');
  const revision = gcloud('run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=value(status.traffic[0].revisionName)');
  out(`Live revision: ${revision}`);
  if (!(await liveCheck({ commit, since, out }))) ok = false;
  out(ok ? `DEPLOYED ${commit} (${revision})` : `DEPLOY OF ${commit} NEEDS A LOOK: see above.`);
  if (!ok && serving?.revisionName && serving.revisionName !== revision) out(`To put back the revision that served before: npm run rollback -- ${serving.revisionName}`);
  process.exit(ok ? 0 : 1);
}
