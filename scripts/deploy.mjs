#!/usr/bin/env node
// Puts main online at pixelreel.pro, keeping Message in a Bottle's notes and every setting safe
// on the way (docs/deploy.md, "Deploying main"):
// npm run deploy [-- <more gcloud run deploy settings, such as --update-env-vars X=1>]
// npm run deploy -- --whole     builds the whole image again, voices and all, as every deploy did before 23 Dec 2026
//
// 1. stops unless this checkout is clean and exactly origin/main (gcloud uploads the folder as
//    it is), and main's CI checks passed;
// 2. waits for any other build of the service to finish, so deploys never overlap;
// 3. once the line is free (beforeUpload), starts building the site on the voices already made (scripts/image.mjs) and, while that builds,
//    backs up every note, with the sites and people (scripts/bottles-safe.mjs), and stops if a
//    note in the last backup is no longer kept;
// 4. stops if live has moved on to a commit this one has not got in it, or deploys the image, with deployed.json in it (the commit, served at /version), keeping every
//    other setting; where the site was not built so, or with --whole, it is all built from the
//    checkout instead (`gcloud run deploy --source .`);
// 5. checks the new version lists every note it listed before, and says LOST, with how to put
//    them back, if not;
// 6. checks every setting, secret and env var is as it was (unless settings were given), and
//    runs the live check (scripts/live-check.mjs): the site, the commit served, a reel made end
//    to end, and the log;
// 7. visits the live site in the Safari of older iPhones, on GitHub's machine (scripts/visit-older-iphones.sh,
//    about 3 minutes): Play plays, and the keys that matter can be pressed. Where any of it needs a look, or a check could
//    not be made at all, its last line names the revision that served before, for npm run rollback (scripts/rollback.mjs), which refuses one too old
//    for the store;
// 8. tells search engines which pages changed (scripts/tell-search.mjs), if that is on: also where a check above needs a look, as they are told of what the
//    live site really says, whatever version that is, and one line in the log once left 103 changed pages untold (29 Dec 2026).
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { backup, check, cloud, liveIds, missing, PROJECT, SERVICE } from './bottles-safe.mjs';
import { builtImage, plan } from './image.mjs';
import { liveCheck } from './live-check.mjs';
import { tellSearch } from './tell-search.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REGION = 'europe-west1';
const out = (line) => console.log(line);
const stop = (line) => { out(`Not deploying: ${line}`); process.exit(1); };
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
/** gcloud, run from a folder of no consequence (the Windows gcloud resets the one it is run from). */
const gcloud = (...args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 }).replace(/\r/g, '').trim();
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** How GitHub says that it is turning everybody on this account away for a while, or that it could not be reached: worth asking again. */
const AWAY = /rate limit|HTTP (?:429|5\d\d)|error connecting|connection (?:reset|refused)|timed? ?out|unexpected EOF/i;
/** How often GitHub is asked anything, and for how long it is asked again while it turns us away. */
const ASK_EVERY_MS = 60_000, ASK_FOR_MS = 15 * 60_000;

/**
 * What GitHub's command line answers to `args`, asked again once a minute for up to 15 minutes while GitHub turns us away: its asks are shared
 * by everybody on the account, and a release that could not see whether main was green stopped for want of a minute's patience (24 Dec 2026).
 * Any other failure is thrown at once.
 */
export async function askGitHub(args, { ask = (a) => execFileSync('gh', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), wait = pause, say = out } = {}) {
  for (let waited = 0; ; waited += ASK_EVERY_MS) {
    try { return ask(args).trim(); } catch (err) {
      if (!AWAY.test(`${err.stderr ?? ''} ${err.message}`) || waited >= ASK_FOR_MS) throw err;
      if (!waited) say('GitHub is turning us away for now. Asking again once a minute, for up to 15 minutes...');
      await wait(ASK_EVERY_MS);
    }
  }
}
/** A program of this computer's own, if it has one: when the line it shares with somebody is free (beforeUpload). */
const BEFORE_UPLOAD = join(homedir(), '.config', 'pixelreel', 'before-upload');

/**
 * Waits until what is sent next, some 15 MB as fast as the line takes it, is in nobody's way: `program` (BEFORE_UPLOAD) is run, and ends once it is not. Asked for
 * just before each time something is sent, not as a release begins, which may be twenty minutes earlier (30 Dec 2026). Null once it may be sent, at once where
 * there is no such program, or why not: one that could not say is no yes.
 */
export function beforeUpload({ program = BEFORE_UPLOAD, run = (file) => spawnSync(file, [], { stdio: 'inherit' }) } = {}) {
  if (!existsSync(program)) return null;
  const { status, signal, error } = run(program);
  return status === 0 ? null : `${program} did not say that it may be sent now (${error?.message ?? signal ?? `it ended with ${status}`}), so nothing was`;
}
const whole = process.argv.includes('--whole'), more = process.argv.slice(2).filter((arg) => arg !== '--whole');
/** Where `gcloud run deploy --source` keeps what it is given to build, so what is sent here goes there too. */
const SENT = 'gs://run-sources-pixelreel-515501-europe-west1/site';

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

/**
 * Starts building the image of `commit`, the site on the voices already made (or on new ones, where what they are made from
 * has changed), from what is committed and nothing else in the folder. Gives { image, stop }: `image` is its address once it
 * is built, or null, having said why, where it could not be.
 */
function building(commit) {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-image-')), said = join(dir, 'build.json'), wrong = join(dir, 'build.log');
  const clear = () => rmSync(dir, { recursive: true, force: true });
  const failed = (why) => { out(`The site could not be built on the voices (${why}), so the whole image is built again, which takes about 10 minutes.`); clear(); return null; };
  let child;
  try {
    const { voicesImage, files, config } = plan(ROOT, { tag: commit.slice(0, 12) }), src = join(dir, 'src');
    let made = true;
    try { gcloud('artifacts', 'docker', 'images', 'describe', voicesImage, '--format=value(image_summary.digest)'); } catch { made = false; }
    out(made ? `Building the site on ${voicesImage}...` : `Building the voices again (${voicesImage} is not made yet), and the site on them...`);
    mkdirSync(src);
    execFileSync('git', ['archive', '--format=tar', '-o', join(dir, 'src.tar'), commit, '--', '.', ':(exclude)docs'], { cwd: ROOT });   // as .dockerignore has it, so 15 MB goes up and not 52
    execFileSync('tar', ['-xf', join(dir, 'src.tar'), '-C', src]);
    for (const [name, text] of Object.entries({ ...files, 'deployed.json': `${JSON.stringify({ commit })}\n` })) writeFileSync(join(src, name), text);
    execFileSync('tar', ['-czf', join(dir, 'src.tgz'), '-C', src, '.']);
    writeFileSync(join(dir, 'cloudbuild.json'), JSON.stringify(config(made)));
    // what it says goes to files: the backup made meanwhile holds this program up, and a full pipe would hold the build up
    const [fd, fdWrong] = [openSync(said, 'w'), openSync(wrong, 'w')];
    child = spawn('gcloud', ['builds', 'submit', join(dir, 'src.tgz'), `--config=${join(dir, 'cloudbuild.json')}`, `--region=${REGION}`, `--gcs-source-staging-dir=${SENT}`, '--suppress-logs', '--format=json', '--quiet', `--project=${PROJECT}`], { cwd: tmpdir(), stdio: ['ignore', fd, fdWrong] });
    closeSync(fd); closeSync(fdWrong);
  } catch (err) { return { image: Promise.resolve(failed(err.message.split('\n')[0])), stop: () => {} }; }
  const image = new Promise((ok) => {
    child.on('error', (err) => ok(failed(err.message)));
    child.on('close', () => {
      let image = null;
      try { image = builtImage(JSON.parse(readFileSync(said, 'utf8'))); } catch { /* said below */ }
      ok(image ?? failed(readFileSync(wrong, 'utf8').trim().split('\n').at(-1) || 'gcloud did not say why'));
      if (image) clear();
    });
  });
  return { image, stop: () => { child.kill(); clear(); } };
}

/** The commit live serves now, or null where it does not say: a release that mends a site that is down has to go out. */
export async function servedCommit({ fetch = globalThis.fetch, service = SERVICE, wait = pause, tries = 3 } = {}) {
  for (let go = 1; ; go++) {
    try { return (await (await fetch(`${service}/version`, { signal: AbortSignal.timeout(30_000) })).json()).commit ?? null; } catch { if (go >= tries) return null; }
    await wait(3_000);   // one connection that died is no site that is down
  }
}

/**
 * Why `commit` may not go over what live `serves`, or null where it may. Two releases on their way at once can land the wrong way round, the
 * older over the newer. `holds(one, other)` is whether the second commit has the first in it.
 */
export const notOver = (serves, commit, holds) => (!serves || serves === commit || holds(serves, commit) ? null
  : `live serves ${serves}, which ${commit} has not got in it: somebody else has released since this one began. Start again from main.`);

/**
 * The last line of a release that needs a look: how to go back to the revision that served `before` it. Where that one serves `now`, there is nothing to put back,
 * and going back to it would hold the next release off live; where nobody could say which serves (`now` null), that is said, as it may be either. `held`: live was held on it by hand before this release,
 * and what is newest is this release only where it `went`: a deploy that failed left the newest one there was, which may be the bad one live was taken off.
 */
export const wayBack = (before, now, held = false, went = true) => (!before ? 'To put an earlier revision back: npm run rollback'
  : before === now ? (held ? `Live is held on ${before}, as before this release. ${went ? 'To send it this release: npm run rollback -- --latest' : 'Nothing new was put there.'}` : `${before} serves still, as before this release: there is nothing to put back.`)
    : now ? `To put back the revision that served before: npm run rollback -- ${before}` : `Which revision serves could not be asked. Before this release it was ${before}: if another serves now and is wrong, npm run rollback -- ${before}`);

/** How long the new version has to answer for itself, in ms, before a release says that it does not. */
const ANSWER_MS = 5 * 60_000;

const described = () => JSON.parse(gcloud('run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=json'));
const describe = () => settingsOf(described());

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 1. clean, and exactly main, and main is green
  const changed = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (changed) stop(`this checkout has changes not committed, and gcloud would upload them:\n${changed}`);
  git('fetch', '--quiet', 'origin', 'main');
  const commit = git('rev-parse', 'HEAD'), main = git('rev-parse', 'origin/main');
  if (commit !== main) stop(`this checkout is at ${commit}, not main (${main}). Deploy from main only: git checkout --detach origin/main`);
  const github = (args) => askGitHub(args).catch((err) => stop(`GitHub would not say whether main is green: ${String(err.stderr || err.message).trim()}`));
  const repo = await github(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner']);
  for (let tries = 0; ; tries++) {
    const runs = JSON.parse(await github(['api', `repos/${repo}/commits/${commit}/check-runs`, '--jq', '[.check_runs[] | {name, status, conclusion}]']));
    const test = runs.find((run) => run.name === 'test');
    if (test?.conclusion === 'success') { out(`Main is ${commit}, and its CI passed.`); break; }
    if (test?.status === 'completed') stop(`main's CI did not pass (${test.conclusion}) for ${commit}.`);
    if (tries >= 20) stop(`main's CI has not finished for ${commit} after 20 minutes.`);
    if (tries === 0) out(`Waiting for main's CI to finish for ${commit}...`);
    await pause(ASK_EVERY_MS);
  }

  // 2. one deploy at a time
  for (let tries = 0; ; tries++) {
    const ongoing = gcloud('builds', 'list', `--region=${REGION}`, '--ongoing', '--format=value(id)');
    if (!ongoing) break;
    if (tries >= 60) stop(`another build has been running for 30 minutes: ${ongoing.split('\n').join(', ')}`);
    if (tries === 0) out(`Waiting for another build to finish: ${ongoing.split('\n').join(', ')}`);
    await pause(30_000);
  }

  // 3. the site's image, started, as nothing is served from it until 4; and the notes
  const waits = () => { const not = beforeUpload(); if (not) stop(not); };
  if (!whole) waits();
  const build = whole ? null : building(commit), store = cloud();
  let made;
  try { made = await backup({ store, out }); } catch (err) { build?.stop(); stop(`the notes could not be backed up first (${err.message}). If the site is down, go back to an earlier revision first: npm run rollback`); }
  if (made.lost.length) { build?.stop(); stop('put the lost notes back first.'); }
  const reader = store.reader(), before = await liveIds({ reader });

  // 4. deploy the image; or from the checkout itself, as --source uploads the folder it names; deployed.json is git-ignored, so the checkout stays clean
  const image = await build?.image;
  if (image) out(`Built ${image}.`); else waits();   // the folder is sent, whole
  // what serves, and how it is set, as it is once the image is made and not as it was minutes before: somebody may have gone back to an older one meanwhile, or released
  // main is fetched again first, or a commit released from another clone is one this has never heard of, and nothing is known of it
  const serves = await servedCommit();
  if (!serves) out('Live does not say which commit it serves, so nothing says that this one is newer. Going on, as it may be what mends it.');
  spawnSync('git', ['fetch', '--quiet', 'origin', 'main'], { cwd: ROOT, stdio: 'ignore' });
  const no = notOver(serves, commit, (one, other) => spawnSync('git', ['merge-base', '--is-ancestor', one, other], { cwd: ROOT, stdio: 'ignore' }).status === 0);
  if (no) stop(no);
  const live = described(), settings = settingsOf(live);
  // the revision serving now, to roll back to if this one goes wrong; traffic sent to one by hand (a rollback) stays there
  const [serving] = live.status?.traffic ?? [];
  if (serving && !serving.latestRevision) out(`Live traffic is held on ${serving.revisionName} (rolled back): the new revision gets none until npm run rollback -- --latest.`);
  const since = new Date().toISOString();
  out(`The service lists ${before.length} notes. Deploying ${commit}...`);
  writeFileSync(join(ROOT, 'deployed.json'), `${JSON.stringify({ commit })}\n`);
  let deployed;
  try {
    deployed = spawnSync('gcloud', ['run', 'deploy', 'pixelreel', ...(image ? ['--image', image] : ['--source', '.']), `--region=${REGION}`, `--project=${PROJECT}`, '--quiet', ...more], { cwd: ROOT, stdio: 'inherit' });
  } finally { rmSync(join(ROOT, 'deployed.json'), { force: true }); }
  if (deployed.status !== 0) out('gcloud did not say the deploy went. The build may still finish without a new revision: docs/deploy.md, "Deploying main", says what to do. Checking the notes anyway.');

  // whatever happens from here, the last line says how to go back: a connection that died once ended a release with no word of it (25 Dec 2026)
  let revision = null;
  const servesNow = () => gcloud('run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=value(status.traffic[0].revisionName)');
  const end = (ok) => {
    if (ok) process.exit(0);
    try { revision = servesNow(); } catch { /* what was known before, or nothing: asked afresh, as a deploy gcloud lost sight of may have gone live since */ }
    out(wayBack(serving?.revisionName, revision, Boolean(serving && !serving.latestRevision), deployed.status === 0));
    process.exit(1);
  };
  // 8. search engines hear which pages changed, where that is on: no part of whether the release is well, so it is done where a check needs a look, too
  const tell = () => tellSearch({ go: true, out }).catch((err) => out(`Search engines were not told: ${err.message}. The next release tells them, or: npm run tell-search -- --go`));
  try {
    // 5. the notes again: the new version may take a moment to answer for itself
    let after = null, why = '';
    for (const until = Date.now() + ANSWER_MS; !after;) {
      try { after = await liveIds({ reader }); } catch (err) {
        if (Date.now() > until) break;
        if (err.message !== why) out(`${why = err.message}. Asking again...`);
        await pause(10_000);
      }
    }
    if (!after) { out(`LOST?: ${SERVICE} would not list its notes after the deploy, in ${ANSWER_MS / 60_000} minutes of asking. Look at the site itself, then: npm run bottles-safe -- check`); end(false); }
    const lost = missing(before, after);
    if (lost.length) {
      out(`LOST: the new version does not list ${lost.length} of the notes it listed before: ${lost.join(', ')}`);
      out(`To put them back (nothing kept now is replaced): npm run bottles-safe -- restore ${made.stamp}`);
      end(false);
    }
    out(`Every note is still kept: ${after.length} now, ${before.length} before.`);
    const kept = await check({ store, out });

    // 6. every setting as it was, and the live check
    const differ = changedSettings(settings, describe());
    let ok = deployed.status === 0 && !kept.lost.length;
    if (differ.length && !more.length) { ok = false; out(`SETTINGS CHANGED, though none were given: ${differ.join(', ')}`); }
    else if (differ.length) out(`Settings changed, as asked: ${differ.join(', ')}`);
    else out('Every setting, secret and env var is as it was.');
    revision = servesNow();
    out(`Live revision: ${revision}`);
    if (!(await liveCheck({ commit, since, out }))) ok = false;

    // 7. the live site on older iPhones, which no test here can be: the visit as it is in the commit released, not as main
    // has it by now, or a look merged while a release was on its way is put to a site that has not got what it looks for (24 Dec 2026)
    const seen = mkdtempSync(join(tmpdir(), 'pixelreel-older-iphones-'));
    if (spawnSync('node', ['scripts/visit.mjs', 'scripts/visit-older-iphones.sh', seen, '--on=main', `--at=${commit}`], { cwd: ROOT, stdio: 'inherit' }).status === 0) out('It plays, and can be used, on older iPhones.');
    else { ok = false; out(`WRONG  older iPhones: the visit above failed, or could not be made. Its pictures are in ${seen}. To visit again: node scripts/visit.mjs scripts/visit-older-iphones.sh <an empty folder> --on=main --at=${commit}`); }
    await tell();
    out(ok ? `DEPLOYED ${commit} (${revision})` : `DEPLOY OF ${commit} NEEDS A LOOK: see above.`);
    end(ok);
  } catch (err) {
    out(`DEPLOY OF ${commit} NEEDS A LOOK: a check could not be made (${err.message}${err.cause ? `: ${err.cause.message}` : ''}). It may be live and well: npm run live-check -- --commit ${commit} --since ${since}`);
    await tell();
    end(false);
  }
}
