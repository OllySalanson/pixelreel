#!/usr/bin/env node
// Whether each service Pixel Reel pays still takes its key (docs/deploy.md, "A key that is refused"):
// npm run keys                 asks each now, and says what each answered
// npm run keys -- --watch      for something that runs it by itself: silent unless there is news, and asks once an hour at most
//
// Claude's key stopped working on 22 Dec 2026 some time after 11:49 and nobody knew until 22:25: no reel was made in
// between, so nothing was refused and the log had nothing to say. So this asks, once an hour, with the same keys the live service
// has (read from Secret Manager, kept nowhere, never printed), a question each answers for nothing. It also reads the live
// service's log for refusals a good key can still get: no credit left, or a spending limit reached.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PROJECT } from './bottles-safe.mjs';

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
/** The brakes on --watch: how long after a look it looks again, how long after saying a thing it says it again while it lasts, and how long it may fail to look before it says that. */
export const LOOK_AGAIN = 55 * MINUTE, SAY_AGAIN = 6 * HOUR, BLIND = 3 * HOUR;
/** What is worth saying of a key that still works: OpenRouter's with less than this left to spend, in dollars, or this near its last day. */
const LOW = 2, NEAR = 7 * DAY;
/** Where --watch keeps when it last looked and what it said: times and names, never a key. */
const STATE = join(homedir(), '.cache', 'pixelreel', 'keys.json');

/**
 * Each paid service: the secret its key is in, a question it answers for nothing, what stops working without it, the
 * lines the live service logs when it is turned away (`logged`, asked of Google's log as it is, which takes no backslash), and what to say of a key it still takes (`warns`: its answer, now).
 */
export const PAID = [
  {
    name: 'Claude', secret: 'pixelreel-claude-key', url: 'https://api.anthropic.com/v1/models?limit=1',
    headers: (key) => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01' }),
    without: 'reels are not checked, and none is made in another language or from a careful letter',
    logged: /authentication_error|invalid x-api-key|credit balance is too low|billing_error|the Claude API turned the service itself away/i
  },
  {
    name: 'OpenRouter', secret: 'pixelreel-openrouter-key', url: 'https://openrouter.ai/api/v1/key',
    headers: (key) => ({ authorization: `Bearer ${key}` }),
    without: 'Claude writes every reel, which costs more',
    logged: /OpenRouter turned the key away/i,
    warns: ({ data } = {}, now) => {
      const left = data?.limit_remaining, last = Date.parse(data?.expires_at ?? '');
      if (typeof left === 'number' && left < LOW) return `has $${left.toFixed(2)} left to spend`;
      return last - now < NEAR ? `its key's last day is ${new Date(last).toISOString().slice(0, 10)}` : null;
    }
  },
  {
    name: 'Speechify', secret: 'pixelreel-speechify-key', url: 'https://api.sws.speechify.com/v1/voices?limit=1',
    headers: (key) => ({ authorization: `Bearer ${key}` }),
    without: 'Peter reads every reel',
    logged: /Speechify could not read it [(].*40[123]/i
  }
];

/** gcloud, run from a folder of no consequence (the Windows gcloud resets the one it is run from). */
const gcloud = (args) => execFileSync('gcloud', [...args, `--project=${PROJECT}`], { encoding: 'utf8', cwd: tmpdir(), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024, timeout: 2 * MINUTE });

/**
 * Asks service `paid` whether it takes its key: { refused } with the status it refused it with, { warning } for one it takes that wants
 * seeing to, { unasked } where nobody could be asked (no internet, a fault of its own), or {}. Only ever a status and our own words: an answer may repeat the key.
 */
export async function ask(paid, { run = gcloud, fetch = globalThis.fetch, now = Date.now() } = {}) {
  let key, res;
  try { key = run(['secrets', 'versions', 'access', 'latest', `--secret=${paid.secret}`]).trim(); } catch { return { unasked: 'its key could not be read from Secret Manager' }; }
  try { res = await fetch(paid.url, { headers: paid.headers(key), signal: AbortSignal.timeout(20_000) }); } catch { return { unasked: 'it did not answer' }; }
  if ([401, 402, 403].includes(res.status)) return { refused: res.status };
  if (!res.ok) return { unasked: `it answered ${res.status}` };
  const warning = paid.warns?.(await res.json().catch(() => ({})), now);
  return warning ? { warning } : {};
}

/** How many times the live service logged being turned away by each service since `since`, and when it last was: { Claude: { times: 3, last: '2026-12-22T13:40:00Z' } }. */
export function refusals({ since, run = gcloud }) {
  const filter = `resource.type="cloud_run_revision" AND resource.labels.service_name="pixelreel" AND timestamp>="${since}" AND textPayload=~"(?i)(${PAID.map((paid) => paid.logged.source).join('|')})"`;
  const lines = JSON.parse(run(['logging', 'read', filter, '--limit=200', '--order=desc', '--format=json(textPayload,timestamp)']) || '[]');
  return Object.fromEntries(PAID.map((paid) => [paid.name, lines.filter((line) => paid.logged.test(String(line.textPayload ?? '')))]).filter(([, seen]) => seen.length).map(([name, seen]) => [name, { times: seen.length, last: seen[0].timestamp ?? null }]));
}

/** Looks at everything: [{ name, line, bad, refused, unasked }], a line for each service in plain words, `bad` where somebody should see to it, and `refused` where the key itself is. */
export async function look({ since, run = gcloud, fetch = globalThis.fetch, now = Date.now() }) {
  let logged = {}, unread = false;
  try { logged = refusals({ since, run }); } catch { unread = true; }
  const all = [];
  for (const paid of PAID) {
    const so = await ask(paid, { run, fetch, now }), { times = 0, last = null } = logged[paid.name] ?? {};
    const seen = times ? `, and turned the live site away ${times === 200 ? 'at least ' : ''}${times} ${times === 1 ? 'time' : 'times'} since ${since.slice(0, 16).replace('T', ' ')} UTC${last ? `, the last at ${last.slice(0, 16).replace('T', ' ')}` : ''}` : '';   // the last, as a key changed since then is not to blame
    if (so.refused) all.push({ name: paid.name, bad: true, refused: true, line: `${paid.name} REFUSES our key (${so.refused})${seen}: ${paid.without}. It wants a new key` });
    else if (times) all.push({ name: paid.name, bad: true, line: `${paid.name} ${so.unasked ? 'could not be asked' : 'takes our key'}${seen}: look at its credit and its spending limit. Meanwhile ${paid.without}` });
    else if (so.warning) all.push({ name: paid.name, bad: true, line: `${paid.name} takes our key, but ${so.warning}` });
    else all.push({ name: paid.name, bad: false, unasked: Boolean(so.unasked), line: so.unasked ? `${paid.name} could not be asked: ${so.unasked}` : `${paid.name} takes our key` });
  }
  if (unread) all.push({ name: 'the log', bad: false, unasked: true, line: "the live service's log could not be read" });
  return all;
}

/** What --watch says now, given what it kept from before (`kept`: { looked, saw, told }), and what to keep: { lines, kept }. Nothing is asked where it looked a moment ago. */
export async function watch(kept, { run = gcloud, fetch = globalThis.fetch, now = Date.now() } = {}) {
  const { looked = 0, saw = looked, told = {} } = kept ?? {};
  if (now - looked < LOOK_AGAIN) return { lines: [], kept };
  // the log from a little before the last look that saw it, so nothing falls between two; a day at most
  const all = await look({ since: new Date(Math.max(now - DAY, (saw || now - HOUR) - 5 * MINUTE)).toISOString(), run, fetch, now });
  const lines = [], next = { ...told }, say = (name, line, refused = false) => { if (now - (told[name]?.at ?? 0) >= SAY_AGAIN) { lines.push(line); next[name] = { at: now, ...(refused ? { refused } : {}) }; } };
  for (const one of all) {
    if (one.bad) say(one.name, one.line, one.refused);
    // only a key that was refused when asked is known to be put right by being taken. One with no credit left is taken all the
    // same, and an hour in which nobody made a reel has nothing in the log: that said all was well when nothing was mended (23 Dec 2026)
    else if (!one.unasked && told[one.name]?.refused) { lines.push(`${one.name} takes our key again`); delete next[one.name]; }
    else if (!one.unasked && now - (told[one.name]?.at ?? now) >= SAY_AGAIN) delete next[one.name];
  }
  const blind = all.some((one) => one.unasked), since = blind ? (saw || now) : now;
  if (blind && now - since >= BLIND) say('blind', `this check has not been able to look since ${new Date(since).toISOString().slice(0, 16).replace('T', ' ')} UTC: ${all.filter((one) => one.unasked).map((one) => one.line).join('; ')}`);
  if (!blind) delete next.blind;
  return { lines, kept: { looked: now, saw: since, told: next } };
}

async function main() {
  const { values } = parseArgs({ options: { watch: { type: 'boolean', default: false }, state: { type: 'string', default: STATE } } });
  if (!values.watch) {
    const all = await look({ since: new Date(Date.now() - DAY).toISOString() });
    for (const one of all) console.log(`${one.bad ? 'BAD: ' : one.unasked ? '?    ' : 'ok:  '}${one.line}`);
    process.exitCode = all.some((one) => one.bad) ? 1 : 0;
    return;
  }
  let before = null;
  try { before = JSON.parse(readFileSync(values.state, 'utf8')); } catch { /* the first time */ }
  // kept before it looks as well as after, so that however it ends, or however often it is started, it cannot ask more than once an hour
  const keep = (state) => { mkdirSync(dirname(values.state), { recursive: true }); writeFileSync(`${values.state}.tmp`, JSON.stringify(state)); renameSync(`${values.state}.tmp`, values.state); };
  if (Date.now() - (before?.looked ?? 0) >= LOOK_AGAIN) keep({ ...before, saw: before?.saw ?? before?.looked ?? 0, looked: Date.now() });
  const { lines, kept } = await watch(before);
  if (kept) keep(kept);
  if (lines.length) console.log(`Pixel Reel: ${lines.join('. ')}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((err) => { console.error(`The keys could not be looked at: ${err.message.split('\n')[0]}`); process.exitCode = 1; });
