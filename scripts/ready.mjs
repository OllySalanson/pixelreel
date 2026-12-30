// npm run ready: the home page's things to try, kept ready, made on a Claude Code login
// (docs/service.md, "Things to try, kept ready").
//
//   npm run ready                          which of them are kept ready by the live reel maker (asks Claude nothing)
//   npm run ready -- make [question ...]   makes each one not kept, or made by the reel maker as it was, and keeps it
//                                          in the live store; with questions, only those
//
//   --site <url>   the service they are made for, whose /version names its reel maker's print (https://pixelreel.pro)
//   --weekly <share>  the most of the login's week it may use, as 0.99 (0.9)
//   --data <dir>   keep them in a local service's folder (its PIXELREEL_DATA) rather than the live bucket, with the
//                  reel maker's settings from this shell, to try this against `npm run service` (--site its address)
//
// The live service never makes them, as each would be paid for with the website's Claude key
// (saved.mjs). This runs the service's own code on this machine: its writer, drawer, critic and
// matcher (makers.mjs) with the live service's settings, each Claude call through claude -p on a Claude
// Code login (claude-login.mjs), and Peter recorded and the video made here (it needs the voice, as
// npm run voices does, and ffmpeg). Each reel is made in a scratch folder, and only what is
// kept goes into the live store, under saved/, where the service looks: it is handed out at
// the next press. It makes them only for the print the site names, so it is run from a
// checkout of the commit live serves, after a deploy. Before the first reel it checks the
// login (no API key, the Max plan, under 90% of the week's use, or --weekly's share) and stops if a
// call takes the week past that. That is its brake, with each run making each thing to try at most
// once. All of them take hours, so before each reel it asks the site whether its reel maker is still
// this one, and stops if a deploy has changed it. Another run makes only those not made yet. The
// store's count of a day's makings (Saved.perDay) does not stop it, so a remake need never wait
// for tomorrow. With Speechify's key in this shell (PIXELREEL_SPEECHIFY_KEY), and letters enough left for visitors (PIXELREEL_SPEECHIFY_LEFT:
// keptForVisitors in scripts/voices.mjs), Imogen reads them, as she does what live makes; without either Peter does, and the service has each read afresh by Imogen the first time it is pressed (Saved.hand).
// The live bucket is reached with the service's own key, read with gcloud.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reelMakers } from '../service/makers.mjs';
import { isPlayful } from '../service/next.mjs';
import { Reels, SPEECHIFY_NARRATORS, videoWith } from '../service/reels.mjs';
import { Saved } from '../service/saved.mjs';
import { keptReady } from '../service/server.mjs';
import { DiskStore, S3Store } from '../service/store.mjs';
import { readWanted, wantedInWords, wantedReport } from '../service/wanted.mjs';
import { checkLogin, loginAsker, loginClient, loginHome, loginSettings, newMeter, WEEKLY_MOST } from './claude-login.mjs';
import { settingsOf } from './deploy.mjs';
import { findFfmpeg, findPython } from './voices.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SITE = 'https://pixelreel.pro';
const PROJECT = 'pixelreel-515501', REGION = 'europe-west1', SECRET = 'pixelreel-s3-secret';

/**
 * How much longer a reel made here waits for its drawings and for the critic than one on the
 * live service does (DRAW in drawer.mjs, CRITIC_WAIT in reels.mjs): claude -p answers more
 * slowly than the API, and nobody is waiting for these. Waiting longer changes no print.
 */
export const SLOWER = 10;

/** How long a reel's writer here waits for the pictures Claude Haiku chooses for it (CHOOSE_WAIT_MS in hints.mjs): all it takes, for the same reason. */
export const HINTS_WAIT_MS = 120_000;

/**
 * A wait that does not keep the command running by itself: a reel races its drawings and its
 * critic against one (Reels), and the one that loses would otherwise hold the command open
 * for up to fifteen minutes after its last reel. While a reel is made, its Claude calls and
 * the watch on it (Saved.finished) keep the command running.
 */
const idleWait = (ms) => new Promise((done) => { setTimeout(done, ms).unref(); });

/** How long one reel may take to be recorded and have its video made, once written (Saved.finished). */
const PATIENCE = 45 * 60_000;

/**
 * A store that keeps everything under `saved/` in `live` (the live bucket) and everything
 * else in `local` (a scratch folder): the reels are made on this machine, and only what is
 * kept ready goes where the service looks.
 */
export class SplitStore {
  constructor({ local, live, prefix = 'saved' }) { Object.assign(this, { local, live, prefix }); }
  toString() { return `${this.local}, with ${this.prefix}/ in ${this.live}`; }
  pick(key) {
    const at = String(key ?? '');
    if (!at) throw new Error('a split store is asked of one side at a time, never of the whole');
    return at === this.prefix || at.startsWith(`${this.prefix}/`) ? this.live : this.local;
  }
  put(key, data) { return this.pick(key).put(key, data); }
  get(key) { return this.pick(key).get(key); }
  size(key) { return this.pick(key).size(key); }
  list(prefix) { return this.pick(prefix).list(prefix); }
  folders(prefix) { return this.pick(prefix).folders(prefix); }
  remove(prefix) { return this.pick(prefix).remove(prefix); }
}

/** What the command line asks for: { command, only, site, data, weekly }, or { problem }. */
export function parseArgs(argv) {
  const out = { command: 'status', only: [], site: null, data: null, weekly: WEEKLY_MOST };
  const rest = [...argv];
  while (rest.length) {
    const arg = rest.shift();
    if (['--site', '--data', '--weekly'].includes(arg)) {
      if (!rest.length) return { problem: `${arg} needs a value` };
      out[arg.slice(2)] = rest.shift();
    } else if (arg.startsWith('--')) return { problem: `there is no option ${arg}` };
    else if (out.command === 'status' && !out.only.length && ['make', 'status'].includes(arg)) out.command = arg;
    else out.only.push(arg);
  }
  out.weekly = Number(out.weekly);
  if (!(out.weekly > 0 && out.weekly < 1)) return { problem: '--weekly is a share of the week, more than 0 and less than 1, as 0.99' };
  if (out.only.length && out.command !== 'make') return { problem: 'questions are named only to make them: npm run ready -- make "Why is the sea salty?"' };
  out.site = (out.site ?? (out.data ? `http://localhost:${process.env.PORT || 8787}` : SITE)).replace(/\/$/, '');
  return out;
}

/** The ENV settings the service's image sets (Dockerfile), as name and value: the service's own settings go over them. */
export function imageEnv(dockerfile) {
  const env = {};
  for (const line of dockerfile.split('\n')) {
    if (!line.startsWith('ENV ')) continue;
    for (const [, name, value] of line.slice(4).matchAll(/([A-Z_][A-Z0-9_]*)=(\S*)/g)) env[name] = value;
  }
  return env;
}

/**
 * The live service's settings and its store, read with gcloud: { env, live }. `env` is every
 * setting it runs with but its secrets (the image's, and the service's own over them); `live`
 * is its bucket, reached with its own key, whose secret is read here and kept only in memory.
 */
export function liveSide({ gcloud = (args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 }), dockerfile = readFileSync(join(ROOT, 'Dockerfile'), 'utf8') } = {}) {
  const described = settingsOf(JSON.parse(gcloud(['run', 'services', 'describe', 'pixelreel', `--region=${REGION}`, '--format=json'])));
  const own = Object.fromEntries(Object.entries(described.env).filter(([, value]) => !value.startsWith('secret ')));
  const env = { ...imageEnv(dockerfile), ...own };
  const secretKey = gcloud(['secrets', 'versions', 'access', 'latest', `--secret=${SECRET}`]).replace(/\r/g, '').trim();
  if (!env.PIXELREEL_S3_BUCKET || !env.PIXELREEL_S3_KEY_ID || !secretKey) throw new Error('the live service does not say where its bucket is');
  // the store as the service makes its own (main.mjs), the secret in it and nowhere else
  return { env, live: S3Store.fromEnv({ ...env, PIXELREEL_S3_SECRET: secretKey }) };
}

/** What `site` says of itself at /version: { commit, kept: { ready, of, print } }, or null. */
export async function siteVersion(site, { fetch = globalThis.fetch } = {}) {
  try {
    const res = await fetch(`${site}/version`, { cache: 'no-store' });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** True if the voice can be recorded here, as Reels records it (scripts/voices.mjs), and its video made: or why not. */
export function voiceHere() {
  try { findFfmpeg(); } catch (err) { return err.message; }
  const python = findPython(), tried = spawnSync(python, ['-c', 'import pocket_tts'], { stdio: 'ignore' });
  return tried.status === 0 ? true : `Peter's voice (Pocket TTS) is not to hand in ${python}: run scripts/setup-voices.sh, or set PIXELREEL_PYTHON`;
}

/** A line for each thing to try: whether it is ready, made under another print, or not kept as one. */
export async function listing(saved) {
  const stale = new Map((await saved.stale()).map((one) => [one.question, one]));
  return saved.examples.map((question) => {
    const one = stale.get(question);
    if (!one) return `  ready  ${question}`;
    if (one.entry?.example) return `  old    ${question} (${Saved.why(one)}: it plays as it is until it is made again)`;
    return `  none   ${question} (${Saved.why(one)}: ${one.entry ? 'it is given as one typed is' : 'a press of it is written as anything typed is'})`;
  });
}

/**
 * The OpenRouter key kept on this machine (~/.config/openrouter/key), for a reel maker whose writer is another through
 * OpenRouter (PIXELREEL_WRITER): the live service's own is a secret, which this never reads. Empty if there is none here.
 */
export function openRouterKeyHere(home = homedir()) {
  try {
    return readFileSync(join(home, '.config', 'openrouter', 'key'), 'utf8').trim();
  } catch {
    return '';
  }
}

/**
 * Runs the command (see the top of this file): 0 if all went as asked, 1 if not. `out` is
 * told what happens; the rest is for a test to stand in for the live service, gcloud,
 * claude -p, the voice and the things to try.
 */
export async function main(argv, { out = (line) => console.log(line), fetch = globalThis.fetch, side = liveSide, home = loginHome(), run, voice = voiceHere, record, video, picture, wait = idleWait, every = 2000, patience = PATIENCE, openRouterKey = openRouterKeyHere, examples } = {}) {
  const asked = parseArgs(argv);
  if (asked.problem) { out(`npm run ready: ${asked.problem}`); return 1; }
  const stop = (why) => { out(`STOP: ${why}`); return 1; };
  const version = await siteVersion(asked.site, { fetch });
  if (!version) return stop(`${asked.site}/version did not answer`);
  if (!version.kept?.print) return stop(`${asked.site} does not say its reel maker's print at /version: it is from before npm run ready, or keeps no things to try (PIXELREEL_TRY and PIXELREEL_READY)`);

  let env, live;
  try {
    ({ env, live } = asked.data ? { env: { ...process.env }, live: new DiskStore(asked.data) } : side());
  } catch (err) {
    return stop(`the live service's settings could not be read with gcloud: ${err.message}`);
  }
  // the reel maker as the service has it, every Claude call of it on the login: the settings it needs Make it right here for,
  // and a writer that waits for every picture Claude Haiku chooses for it (makers.mjs), as nobody waits here and the login is slower
  const settings = { ...env, PIXELREEL_TRY: '1', PIXELREEL_HINTS_WAIT_MS: String(HINTS_WAIT_MS) };
  // where another writer writes first, through OpenRouter, it is asked with this machine's key: live's is a secret, named
  // in its settings only as "secret <name>", and with none here Claude writes them all, which `out` is told (makers.mjs)
  if (settings.PIXELREEL_WRITER && !asked.data) settings.PIXELREEL_OPENROUTER_KEY = openRouterKey();
  const scratch = mkdtempSync(join(tmpdir(), 'pixelreel-ready-'));
  const login = loginSettings(home);
  const meter = newMeter();
  const ask = loginAsker({ settings: login.dir, meter, weeklyMost: asked.weekly, log: out, ...(run ? { run } : {}) });
  const log = (line) => out(`${new Date().toISOString().slice(11, 19)} ${line}`);
  let reels = null;
  try {
    const { pictures, critic, facts, bank, swapper, matcher, picker, drawer, writer } = await reelMakers(settings, { store: live, log, client: (stage) => loginClient(stage, ask) });
    if (!writer) return stop('the writer could not be made');
    reels = new Reels({
      store: new SplitStore({ local: new DiskStore(scratch), live }), log, playful: isPlayful, pictures, critic, facts, bank, swapper, matcher, picker, drawer,
      ...(process.env.PIXELREEL_SPEECHIFY_KEY ? { narrators: SPEECHIFY_NARRATORS, usual: 'imogen' } : {}),
      ...(record ? { record } : {}), video: video ?? videoWith({ named: settings.PIXELREEL_VIDEO_NAME !== '0' }), ...(picture ? { picture } : {}),
      wait: (ms) => wait(ms * SLOWER)
    });
    // no cap on a day's makings here: each run makes each thing to try at most once, and the login's meter stops it (more, below)
    const saved = keptReady({ reels, writer, log, make: true, every, patience, perDay: Infinity, ...(examples ? { examples } : {}) });
    out(`${asked.site} (commit ${String(version.commit ?? 'unknown').slice(0, 7)}): ${version.kept.ready} of ${version.kept.of} things to try kept ready by its reel maker, ${version.kept.print}`);
    out(`this checkout's reel maker: ${saved.print}${saved.print === version.kept.print ? ', the same' : ''}`);
    if (saved.print !== version.kept.print) {
      return stop(`this checkout makes reels another way from ${asked.site}'s, so any it made would count as made by the reel maker as it was. Run it from a checkout of the commit live serves (git checkout ${version.commit ?? '<commit>'}), after the deploy`);
    }
    for (const line of await listing(saved)) out(line);
    if (asked.command !== 'make') return 0;

    const unknown = asked.only.filter((question) => !saved.examples.includes(question));
    if (unknown.length) return stop(`${unknown.map((q) => `"${q}"`).join(', ')} ${unknown.length === 1 ? 'is not one' : 'are not'} of the things to try`);
    const todo = (await saved.stale()).filter(({ question }) => !asked.only.length || asked.only.includes(question));
    if (!todo.length) { out('nothing to make: each is kept ready by the reel maker as it is'); return 0; }
    const here = voice();
    if (here !== true) return stop(here);

    // the login, checked before the first reel's call: no key, the Max plan, and the week's use under the most
    const check = await checkLogin({ ask, home, weeklyMost: asked.weekly });
    out(`Claude: the login through claude -p, key source ${check.keySource ?? 'unknown'}, ${check.plan === 'max' ? 'Max' : check.plan ?? 'no'} plan (${check.tier ?? 'tier unknown'}), weekly use ${check.weekly === null ? 'unknown' : `${Math.round(check.weekly * 100)}%`} (stops at ${Math.round(asked.weekly * 100)}%)`);
    if (check.problems.length) return stop(check.problems.join('; '));

    // the site's reel maker may change while they are made (a deploy): any made after that would be out of date as it was kept
    let moved = null;
    const still = async () => {
      const print = (await siteVersion(asked.site, { fetch }))?.kept?.print;   // not answered, or not said: carry on
      if (print && print !== saved.print) moved = `${asked.site} now has another reel maker (${print}): run this again from a checkout of the commit it serves`;
      return !moved;
    };
    out(`making ${todo.length}: ${todo.map(({ question }) => `"${question}"`).join(', ')}`);
    // no more are made once the login says stop, and none is kept that a refused call left part made (no critic, a card for a drawing)
    const made = await saved.prebuild({ only: todo.map(({ question }) => question), more: async () => !meter.stopped && await still(), sound: () => meter.refused === 0 });
    if (meter.stopped ?? moved) out(`stopped: ${meter.stopped ?? moved}`);
    const after = await siteVersion(asked.site, { fetch });
    out(`made and kept ${made} of ${todo.length}, with ${meter.calls} Claude calls, every one on the login (key sources: ${[...meter.keySources].join(', ') || 'none made'})${meter.weekly === null ? '' : `; weekly use now ${Math.round(meter.weekly * 100)}%`}`);
    // the pictures they named that nobody has drawn, which went with the scratch folder: said here, for a maintainer to say
    // yes or no to drawing (docs/bank.md, "The pictures wanted")
    const lacked = wantedReport(await readWanted(reels.store));
    if (lacked.names.length) out(`the pictures they asked for that nobody has drawn:\n${wantedInWords(lacked)}`);
    if (after?.kept) out(`${asked.site}/version: ${after.kept.ready} of ${after.kept.of} kept ready`);
    return made === todo.length ? 0 : 1;
  } finally {
    await reels?.stop();
    login.remove();
    ask.remove();
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
