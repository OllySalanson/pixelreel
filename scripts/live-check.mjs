#!/usr/bin/env node
// Checks the live service after a deploy (docs/deploy.md, "Deploying main"):
// npm run live-check [-- --commit <sha>] [--since <ISO time>] [--site <url>]
//
// 1. it answers: /health, the home page and How it works;
// 2. it was made from the commit meant (/version, from the deployed.json scripts/deploy.mjs
//    writes), waiting a few minutes for a new revision to take the traffic;
// 3. a reel can be made end to end: make_reel through /mcp as Claude would, waits until it is
//    recorded, plays its page and first recording, then deletes it with its key;
// 4. nothing in the service's log since --since (default: ten minutes ago) is an error.
// It also says how many of the home page's things to try are kept ready (/version): a note,
// never a failure, as after a deploy that changes the reel maker the ones kept before go on
// playing as they are, and are made again only when a maintainer asks for it by name.
// And it names, as a note, any film on the wall with a line that nobody has read, which whoever presses it first would wait for (unreadNote).
// And it says so, as a note too, where Google Analytics' script has a part that nobody here has looked at (googleNote).
// Prints what it saw, and ends with "LIVE CHECK PASSED" or "LIVE CHECK FAILED".
import { execFileSync } from 'node:child_process';
import { get as getPlain } from 'node:http';
import { get as getSecure } from 'node:https';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECK_TITLE } from '../service/daybook.mjs';
import { LASTING } from '../service/lasting.mjs';
import { GOOGLE_NOT, gtagSource } from '../site/js/count.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://pixelreel.pro';
export const PROJECT = 'pixelreel-515501';
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** The reel the check makes: short, so it records in seconds, and deleted at once. */
export const CHECK_REEL = {
  title: CHECK_TITLE,
  topic: 'pixel reel',
  scenes: [
    { title: 'Check', caption: 'A quick check.', say: 'This is a quick check that Pixel Reel is working.', picture: { type: 'title', text: 'CHECK', sub: 'Pixel Reel is working' } }
  ]
};

/**
 * `fetch`, tried again up to twice, `gap` ms apart, when the request does not get through at
 * all (a revision that has just taken the traffic can drop a connection: seen 11 Dec 2026). An
 * answer, even an error status, is never asked again.
 */
export function steady(fetch, { gap = 10_000, out = () => {} } = {}) {
  return async (url, options) => {
    for (let tries = 1; ; tries++) {
      try { return await fetch(url, options); } catch (err) {
        const why = err.cause?.code ?? err.cause?.message ?? err.message;
        if (tries >= 3) throw new Error(`${err.message} (${why}) at ${url}, three times`, { cause: err });
        out(`  ${url} did not answer (${why}); asking again`);
        await pause(gap);
      }
    }
  };
}

/** One tool call through /mcp, as a connector makes it: the result, whether it came as JSON or as a stream. */
export async function callTool(site, name, args, { fetch = globalThis.fetch } = {}) {
  const res = await fetch(`${site}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`${name}: ${res.status} ${body.slice(0, 200)}`);
  const json = (res.headers.get('content-type') ?? '').includes('text/event-stream')
    ? JSON.parse(body.split('\n').filter((line) => line.startsWith('data:')).map((line) => line.slice(5)).join(''))
    : JSON.parse(body);
  if (json.error) throw new Error(`${name}: ${json.error.message}`);
  return json.result;
}

/** Lines in the service's log since `since` that are errors, or say so (the service logs to stdout, so its own failures are not marked ERROR), or that a part of it stays off because its setting is wrong: the front door did, and the check passed. */
export function logErrors({ since, run = (args) => execFileSync('gcloud', args, { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 }) }) {
  const filter = `resource.type="cloud_run_revision" AND resource.labels.service_name="pixelreel" AND timestamp>="${since}" AND (severity>=ERROR OR textPayload=~"(?i)error|failed|crash|unhandled|stays off:")`;
  const entries = JSON.parse(run(['logging', 'read', filter, `--project=${PROJECT}`, '--limit=50', '--format=json']) || '[]');
  return entries.map((entry) => `${entry.timestamp} ${entry.severity ?? ''} ${entry.resource?.labels?.revision_name ?? ''}: ${(entry.textPayload ?? JSON.stringify(entry.jsonPayload ?? entry.protoPayload ?? '')).trim().slice(0, 300)}`);
}

/** What to say of the things to try kept ready, from what /version answered: a line, or null where none are kept. */
export function keptNote(version) {
  const kept = version?.kept;
  if (!kept || !Number.isInteger(kept.ready) || !Number.isInteger(kept.of)) return null;
  return kept.ready >= kept.of
    ? `note: all ${kept.of} things to try are kept ready`
    : `note: ${kept.ready} of the ${kept.of} things to try were made by the reel maker as it is now; the rest play as they are, and nothing need be done`;
}

/** What to say of the films on the wall at `site` that have a line nobody has read (service/spoken.mjs keeps what was put right), or null where every one plays whole. It only asks what there is: nothing is read for it. */
export async function unreadNote(site, { fetch = globalThis.fetch, names = LASTING } = {}) {
  const left = [...names], unread = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let name = left.shift(); name; name = left.shift()) if ((await (await fetch(`${site}/reels/${name}/audio/manifest.json`)).json()).more) unread.push(name);
  }));
  return unread.length ? `note: ${unread.length} of the ${names.length} films on the wall ${unread.length === 1 ? 'has' : 'have'} a line nobody has read, which the first to press it waits for: ${unread.sort().slice(0, 5).join(', ')}${unread.length > 5 ? ' and more' : ''}` : null;
}

/** The parts of Google Analytics' script that have been looked at: those let run, and what it reads a page by. What may not is GOOGLE_NOT (site/js/count.js). */
const GOOGLE_RUNS = ['c', 'e', 'f', 'u', 'v', 'gct', 'dest_ga', 'set_product_settings', 'ccd_ga_first', 'ccd_ga_last', 'ccd_ga_regscope', 'ccd_auto_redact', 'ccd_conversion_marking', 'ccd_em_scroll', 'ogt_auto_events', 'ogt_referral_exclusion'];

/** What to say of Google Analytics' `script` as the site's visitors are given it: a line where it has a part nobody has looked at, which may tell Google what it should not, or null. */
export function googleNote(script) {
  const fresh = [...new Set([...script.matchAll(/"function":"__([a-z0-9_]+)"/g)].map(([, part]) => part))].filter((part) => !GOOGLE_RUNS.includes(part) && !GOOGLE_NOT.includes(part));
  return fresh.length ? `note: Google Analytics' script has a part nobody here has looked at, ${fresh.join(', ')}: see what it tells Google (docs/service.md, "Counting visits")` : null;
}

/**
 * `url` as a browser asks for it when somebody opens a page, and no further than its first answer. Not Node's fetch: that says it is a
 * script (`sec-fetch-mode: cors`), whatever it is told to say, and a script is answered under any name (24 Dec 2026).
 */
export function openPage(url) {
  return new Promise((ok, no) => {
    const get = url.startsWith('https:') ? getSecure : getPlain;
    const asked = get(url, { headers: { 'sec-fetch-mode': 'navigate' }, timeout: 20_000 }, (res) => {
      res.resume();
      ok({ status: res.statusCode, to: res.headers.location ?? null });
    });
    asked.on('timeout', () => asked.destroy(new Error('no answer in 20 seconds'))).on('error', no);
  });
}

/**
 * Whether somebody who types www. before `site` is taken to the same page there: null if so, or it has no such name (one on this machine),
 * else what happened. Shown the page under that name, nothing on it worked (properHome in service/server.mjs).
 */
export async function wwwFault(site, open = openPage) {
  const { protocol, host, origin } = new URL(site);
  if (protocol !== 'https:' || host.startsWith('www.')) return null;
  const from = `https://www.${host}/plans?from=paper`, { status, to } = await open(from);
  return status === 301 && to === `${origin}/plans?from=paper` ? null : `${from} answered ${status}${to ? `, to ${to}` : ''}, not the same page at ${origin}`;
}

/** Runs every check; gives back whether all passed. `commit` null skips the version check. */
export async function liveCheck({ site = SITE, commit = null, since = new Date(Date.now() - 600_000).toISOString(), out = (line) => console.log(line), fetch: plain = globalThis.fetch, logs = logErrors, wait = 300_000, gap = 10_000, late = 20_000 } = {}) {
  const fetch = steady(plain, { gap, out });
  let ok = true;
  const fail = (line) => { ok = false; out(`FAIL: ${line}`); };
  const pass = (line) => out(`ok: ${line}`);

  // 1. it answers
  try {
    const health = await fetch(`${site}/health`);
    if (health.ok && (await health.text()) === 'ok') pass('/health says ok'); else fail(`/health answered ${health.status}`);
    for (const path of ['/', '/how']) {
      const page = await fetch(`${site}${path}`);
      const html = await page.text();
      if (page.ok && html.includes('<html')) pass(`${path} loads (${html.length} bytes)`); else fail(`${path} answered ${page.status}`);
    }
  } catch (err) { fail(`the site did not answer: ${err.message}`); }

  // 2. the commit it was made from
  if (commit) {
    let served;
    for (const end = Date.now() + wait; ; await pause(15_000)) {
      try { served = (await (await fetch(`${site}/version`, { cache: 'no-store' })).json()).commit; } catch { served = null; }
      if (served === commit || Date.now() > end) break;
    }
    if (served === commit) pass(`serves commit ${commit}`); else fail(`serves commit ${served ?? 'unknown'}, not ${commit}`);
  }
  try {
    const note = keptNote(await (await fetch(`${site}/version`, { cache: 'no-store' })).json());
    if (note) out(note);
  } catch { /* a note only */ }

  try {
    out((await unreadNote(site, { fetch })) ?? 'every film on the wall plays whole');
  } catch { /* a note only */ }

  try {
    const [, id] = /<html[^>]* data-count="(G-[A-Z0-9]+)"/.exec(await (await fetch(`${site}/`)).text()) ?? [];
    const note = id && googleNote(await (await fetch(gtagSource(id))).text());
    if (note) out(note);
  } catch { /* a note only */ }

  try {
    const fault = await wwwFault(site, steady(openPage, { gap, out }));
    if (fault) fail(fault); else if (site.startsWith('https:')) pass('www. goes to the same page at the site\'s own address');
  } catch (err) { fail(`www. did not answer: ${err.message}`); }

  // 3. a reel, end to end
  try {
    const made = (await callTool(site, 'make_reel', CHECK_REEL, { fetch })).structuredContent;
    if (!made?.id || !made?.key) throw new Error('make_reel gave no id and key');
    out(`made reel ${made.id} (${made.state})`);
    let status = made;
    for (let end = Date.now() + 240_000, gap = 500; status.state !== 'ready' && status.state !== 'failed' && Date.now() < end; gap = 5_000) {
      await pause(gap);
      status = (await callTool(site, 'get_reel', { id: made.id }, { fetch })).structuredContent ?? status;
    }
    if (status.state !== 'ready') fail(`the reel did not get recorded: ${status.state} ${status.error ?? ''}`);
    else {
      const page = await fetch(`${site}/r/${made.id}`);
      const play = await (await fetch(`${site}/r/${made.id}/play.json`)).json();
      const clip = play.clips?.[0]?.file;
      const sound = clip ? await fetch(clip) : null;
      if (page.ok && sound?.ok) pass(`the reel was recorded, its page loads and its first recording plays (${(await sound.arrayBuffer()).byteLength} bytes)`);
      else fail(`the reel is ready but its page answered ${page.status} and its recording ${sound ? sound.status : 'was not listed'}`);
    }
    const gone = await callTool(site, 'delete_reel', { id: made.id, key: made.key }, { fetch });
    if (gone.content?.[0]?.text?.startsWith('Deleted')) pass('the reel was deleted'); else fail(`the reel was not deleted: ${gone.content?.[0]?.text}`);
    // its video is being made as it is deleted, and four of this check's own came back whole with theirs, about ten seconds on (11 and 12 Dec 2026): asked at once, and again once a video has had time to be made
    const answers = async () => (await Promise.all(['', '/video.mp4'].map((part) => fetch(`${site}/r/${made.id}${part}`)))).map(({ status }) => status);
    const said = [await answers()];
    await pause(late);
    said.push(await answers());
    if (said.flat().every((code) => code === 404)) pass('and it stays deleted, its video too'); else fail(`the deleted reel still answers: its page and video said ${said.map((each) => each.join(' and ')).join(', then ')}`);
  } catch (err) { fail(`making a reel: ${err.message}`); }

  // 4. the log
  try {
    const errors = logs({ since });
    if (errors.length) { fail(`${errors.length} error lines in the log since ${since}:`); for (const line of errors) out(`  ${line}`); }
    else pass(`no errors in the log since ${since}`);
  } catch (err) { fail(`could not read the log: ${err.message.split('\n')[0]}`); }

  out(ok ? 'LIVE CHECK PASSED' : 'LIVE CHECK FAILED');
  return ok;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const option = (name) => { const at = argv.indexOf(`--${name}`); return at < 0 ? null : argv[at + 1]; };
  const commit = option('commit') ?? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const ok = await liveCheck({ site: option('site') ?? SITE, commit: commit === 'none' ? null : commit, ...(option('since') ? { since: option('since') } : {}) });
  process.exit(ok ? 0 : 1);
}
