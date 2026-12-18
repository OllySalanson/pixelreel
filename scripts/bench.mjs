#!/usr/bin/env node
// The test bench: fixed topics (bench/topics: ten documents, and six questions whose names
// begin q-), written into reels by the website's own writer and drawn side by side, so a
// change to the pictures, or to what Claude is told, is seen and not guessed. See bench/README.md.
//
//   npm run bench -- write <run> [--pictures stage|cards] [--model m] [--effort e] [--draw] [--only topic,topic] [--login]
//                                [--writer openrouter:<model>] [--topics <dir>] [--weekly 0.95]
//       has the writer (service/writer.mjs) write every topic, with the service's own checks
//       and its one round of putting a reel right (with --writer, another writer through OpenRouter
//       first and Claude for what it gives up, as the service has them where PIXELREEL_WRITER is set:
//       its key from PIXELREEL_OPENROUTER_KEY or ~/.config/openrouter/key), hands each reel its pictures from the
//       picture bank as the service does (a thing it lacks matched to a picture of the same
//       thing, service/match.mjs), and keeps each reel, its time and its cost in
//       bench/runs/<run>/. With --draw, a thing the bank lacks is drawn as
//       the service draws it (service/drawer.mjs); unless said, nothing is drawn and a card
//       stands for it. It costs money: about 2 to 10 US cents a topic, and 2 to 3 more for
//       each picture drawn. It needs ANTHROPIC_API_KEY, or --login: every call through claude -p
//       on a Claude Code login (scripts/claude-login.mjs), which spends none of the website's credit,
//       and stops at 90% of its weekly use unless --weekly names another share allowed.
//   npm run bench -- look <run> [--login] [--model m]
//       has the critic (service/critic.mjs) look at every reel of a run, as the service does
//       while Peter records, and keeps what it made of them in bench/runs/<run>-looked/.
//   npm run bench -- sheet <before> <after> [--out file.png] [--only ...]
//       draws both runs' reels a scene at a time, one topic under another, before above
//       after, and says what each run cost and which pictures it chose.
//   npm run bench -- sheet <run> [--out file.png]
//       draws one run by itself.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { reelFromData } from '../src/format.js';
import { ReelError } from '../src/reel.js';
import { H, W } from '../src/kit.js';
import { createBank, fill, withPictures } from '../service/bank.mjs';
import { KEEP, PRICES, READ_BACK } from '../service/costs.mjs';
import { drawScenes } from '../service/frames.mjs';
import { laidOut, layoutInShort } from '../service/layout.mjs';
import { limitProblems } from '../service/limits.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TOPICS = join(ROOT, 'bench', 'topics');
export const RUNS = join(ROOT, 'bench', 'runs');

export { PRICES };

/** The topics, by name, in a steady order: the bench's, or those in `dir`. */
export function topicNames(dir = TOPICS) {
  return readdirSync(dir).filter((f) => f.endsWith('.txt')).map((f) => basename(f, '.txt')).sort();
}

/** Tokens in and out from the writer's log lines ("try: text, 4610 tokens in, 1197 out ..."). */
export function tokensFrom(lines) {
  let inTokens = 0, outTokens = 0;
  for (const line of lines) {
    const m = /(\d+) tokens in, (\d+) out/.exec(line);
    if (m) { inTokens += Number(m[1]); outTokens += Number(m[2]); }
  }
  return { in: inTokens, out: outTokens };
}

/**
 * What log lines cost in US cents, each priced on the model it names: the writer's, the
 * critic's and the drawer's ("drawer: bee, 2900 tokens in, 640 out (claude-fable-5-2), 2165 of
 * them read back and 0 newly kept to hand"), where every token in is counted, and those kept
 * to hand are priced as such (cached.mjs). A line that names no model is priced as `model`. A line
 * that says what it was billed (a writer through OpenRouter: ", billed 0.0812 cents") is that.
 */
export function usageCents(lines, model = 'claude-sonnet-5-5') {
  let total = 0;
  for (const line of lines) {
    const m = /(\d+) tokens in, (\d+) out/.exec(line);
    if (!m) continue;
    const billed = /, billed ([\d.]+) cents/.exec(line);
    if (billed) { total += Number(billed[1]); continue; }
    const named = /\((claude-[a-z0-9-]+)\)/.exec(line)?.[1] ?? model;
    const k = /(\d+) of them read back and (\d+) newly kept to hand( for an hour)?/.exec(line);
    const read = Number(k?.[1] ?? 0), kept = Number(k?.[2] ?? 0);
    total += cents(named, { in: Number(m[1]) - read - kept + read * (READ_BACK[named] ?? 0.1) + kept * (k?.[3] ? KEEP.hour : KEEP.minutes), out: Number(m[2]) });
  }
  return Math.round(total * 10) / 10;
}

/** What `tokens` cost on `model`, in US cents. */
export function cents(model, tokens) {
  const [inPrice, outPrice] = PRICES[model] ?? PRICES['claude-sonnet-5-5'];
  return Math.round(((tokens.in * inPrice + tokens.out * outPrice) / 1e6) * 1000) / 10;
}

/** What the service would say is wrong with a reel the writer gave: [] when it would take it. */
export function benchProblems(raw) {
  try {
    const reel = reelFromData(raw);
    return limitProblems(reel, raw);
  } catch (err) {
    if (err instanceof ReelError) return err.problems;
    throw err;
  }
}

/**
 * A reel the writer gave, apart from what it says beside it, as the service takes them apart (Reels.write): the things
 * it wished for, the topic it files the reel under, whether it is general, how far its answer holds, what it checked on the web, what it taught,
 * and an "improves" that is not its to say. Left in, "general" and "taught" were a problem in every reel, so the bench
 * asked for every reel twice where the service asks once.
 */
export const apart = ({ wishes = [], topic = null, improves: _connectors, general: _general, reach: _reach, checked: _checked, taught: _taught, ...reel }) => ({ reel, wishes, filed: topic });

/**
 * A topic as the website would hand it to the writer: a document is writing a visitor gave,
 * and a question (a topic whose name begins q-) is a note left in the box on the home page.
 */
export const sourceOf = (topic, text) => (topic.startsWith('q-') ? { kind: 'notes', notes: [text.trim()] } : { kind: 'text', text });

/** The kinds of picture a reel chose, a scene at a time. */
export const kindsOf = (reel) => (reel?.scenes ?? []).map((scene) => scene.picture?.type ?? 'card');

/**
 * The login's clients for a bench run, after a check that it is the login and not a key: { client(stage), meter, done() }.
 * No call is made once the login's weekly use reaches `weeklyMost` (WEEKLY_MOST in claude-login.mjs unless --weekly says).
 */
async function loginAsks(weeklyMost) {
  const { checkLogin, loginAsker, loginClient, loginSettings, newMeter, WEEKLY_MOST } = await import('./claude-login.mjs');
  weeklyMost = Number(weeklyMost) || WEEKLY_MOST;
  const settings = loginSettings(), meter = newMeter(), ask = loginAsker({ settings: settings.dir, meter, weeklyMost });
  const checked = await checkLogin({ ask, weeklyMost });
  if (checked.problems.length) { ask.remove(); settings.remove(); throw new Error(`not on a Claude Code login: ${checked.problems.join('; ')}`); }
  console.log(`on a Claude Code login (${checked.plan}, key source ${checked.keySource}, weekly use ${Math.round(checked.weekly * 100)}%)`);
  return { client: (stage) => loginClient(stage, ask), meter, done: () => { ask.remove(); settings.remove(); } };
}

/** The OpenRouter key for --writer: PIXELREEL_OPENROUTER_KEY, else the one kept on this machine (scripts/ready.mjs). */
async function openRouterKey() {
  if (process.env.PIXELREEL_OPENROUTER_KEY) return process.env.PIXELREEL_OPENROUTER_KEY;
  const { openRouterKeyHere } = await import('./ready.mjs');
  const key = openRouterKeyHere();
  if (!key) throw new Error('--writer needs PIXELREEL_OPENROUTER_KEY, or a key in ~/.config/openrouter/key');
  return key;
}

async function write(run, { model = 'claude-sonnet-5-5', effort, only, pictures, draw, login, weekly, writer: other = null, topics = TOPICS }) {
  const { createWriter, eitherWriter, writeChecked } = await import('../service/writer.mjs');
  const { thinness } = await import('../service/depth.mjs');
  // --writer: another writer first, through OpenRouter, as the service has it (otherWriter in service/makers.mjs)
  const otherEnv = other ? { PIXELREEL_WRITER: other, PIXELREEL_OPENROUTER_KEY: await openRouterKey() } : null;
  // --login: every Claude call through claude -p on a Claude Code login, never an API key (scripts/claude-login.mjs)
  const onLogin = login ? await loginAsks(weekly) : null;
  const dir = join(RUNS, run);
  mkdirSync(dir, { recursive: true });
  // as the service does: a reel is handed the pictures its stages name, from the bank, before it is checked
  const bank = pictures === 'stage' ? createBank() : null;
  const drawLogs = [];
  // and, as the service does, a thing the bank lacks that is a picture there is under another name is that picture (match.mjs)
  const { createMatcher, matchedIn } = await import('../service/match.mjs');
  const matcher = bank ? createMatcher({ ...(onLogin ? { client: onLogin.client('matcher') } : {}), perDay: Infinity }) : null;
  const drawer = bank && draw ? (await import('../service/drawer.mjs')).createDrawer({ ...(onLogin ? { client: onLogin.client('drawer') } : {}), listed: bank.named, log: (line) => drawLogs.push(line) }) : null;
  for (const topic of only ?? topicNames(topics)) {
    const text = readFileSync(join(topics, `${topic}.txt`), 'utf8');
    const logs = [];
    const claude = createWriter({ ...(onLogin ? { client: onLogin.client('writer') } : {}), model, effort, pictures, log: (line) => logs.push(line) });
    const { otherWriter } = await import('../service/makers.mjs');
    const second = otherEnv ? await otherWriter(otherEnv, { createWriter, pictures, log: (line) => logs.push(line), fetch: globalThis.fetch }) : null;
    const writer = second ? eitherWriter({ other: second, claude, log: (line) => logs.push(line) }) : claude;
    const source = sourceOf(topic, text);
    const started = Date.now();
    let reel = null, given, problems = [], rounds = 1, error = null, wishes = [], filed = null, firstProblems = [], found = [], missing = [], matched = {}, matchCents = 0, written = 0;
    // the visitor's wait for a first whole scene, from the start, of the writer that wrote it; and who that was
    let firstScene = null, by = null, handed = null, thin = [];
    const onProgress = (so) => { if (so.done.length && firstScene === null) firstScene = Math.round((Date.now() - started) / 100) / 10; };
    const laid = [];
    // and what the service mends itself, where things stand (layout.mjs), it mends here too, before the checks
    const pictured = async (given) => {
      const whole = { format: 'pixelreel/1', ...given };
      let filled = bank ? fill(whole, bank) : { raw: whole, found: [], missing: [] };
      matched = {};
      const looked = matcher && filled.missing.length ? await matchedIn(filled.raw, filled.missing, { things: bank.things(), match: matcher }) : null;
      matchCents += looked?.cents ?? 0;
      if (looked?.pairs.size) { matched = Object.fromEntries(looked.pairs); filled = fill(whole, bank, { matched: looked.pairs }); }
      ({ found, missing } = filled);
      const { raw, steps } = laidOut(filled.raw);
      laid.push(...steps);
      return raw;
    };
    try {
      // as the service does (writeChecked): one chance to put it right, from the reel as it was written, and where another
      // writer writes first, Claude writes what it gives up. The reel the writer gives is kept whole, for a mend to start from.
      await writeChecked(writer, source, {
        onProgress,
        named: (whole) => { ({ reel: given, wishes, filed } = apart(whole)); return whole; },
        check: async (_whole, wrote) => {
          by = wrote;
          reel = await pictured(given);
          problems = benchProblems(reel);
          if (problems.length) throw new ReelError(problems);
        },
        thin: thinness,   // and a thin one goes back once to be made deeper, as the service has it
        onThin: (lacks) => { thin = lacks; },
        onAgain: (again) => { rounds++; firstProblems = again; },
        onHandOver: (from) => { handed = from; firstScene = null; rounds = 1; }
      });
      written = Math.round((Date.now() - started) / 100) / 10;
    } catch (err) {
      error = err instanceof ReelError ? null : err.message;
    }
    // and a thing the bank lacks is drawn, as it is while Peter records
    const drawn = { names: [], seconds: 0, cents: 0, log: [] };
    if (reel && drawer && missing.length && !problems.length) {
      const from = drawLogs.length, began = Date.now(), made = {};
      await Promise.all(missing.map(async (name) => {
        const one = await drawer(name);
        if (one?.person) made[name] = 'person';
        if (one?.picture) { made[name] = one.picture; drawn.names.push(`${name}${one.known ? '' : ` (taken for "${one.seen}")`}`); }
      }));
      reel = withPictures(reel, made);
      Object.assign(drawn, { seconds: Math.round((Date.now() - began) / 100) / 10, log: drawLogs.slice(from), cents: usageCents(drawLogs.slice(from)) });
    }
    const seconds = Math.round((Date.now() - started) / 100) / 10, tokens = tokensFrom(logs);
    const kept = { topic, model, ...(other ? { other, by: by?.model ?? null, ...(handed ? { handed } : {}) } : {}), effort, pictures, seconds, written, firstScene, rounds, firstProblems, ...(thin.length ? { thin } : {}), ...(laid.length ? { laid: layoutInShort(laid) } : {}), tokens, wishes, filed, cents: Math.round((usageCents(logs, model) + drawn.cents + matchCents) * 100) / 100, problems, ...(bank ? { bank: { found, missing, matched, matchCents: Math.round(matchCents * 1e4) / 1e4, draw, drawn } } : {}), ...(error ? { error } : {}), ...(onLogin ? { keySources: [...onLogin.meter.keySources] } : {}), reel };
    writeFileSync(join(dir, `${topic}.json`), `${JSON.stringify(kept, null, 1)}\n`);
    const alike = Object.entries(matched).map(([name, picture]) => `${name} is ${picture}`);
    const banked = found.length || missing.length ? `  [bank: ${found.join(', ') || 'none'}${alike.length ? ` (${alike.join(', ')})` : ''}; ${drawn.names.length ? `drawn: ${drawn.names.join(', ')}` : `missing: ${missing.join(', ') || 'none'}`}]` : '';
    const who = other ? `${by?.model ?? '-'}${handed ? ` (from ${handed.model}: ${handed.why})` : ''}  ` : '';
    console.log(`${topic.padEnd(20)} ${String(seconds).padStart(5)} s ${String(kept.cents).padStart(5)} c  first scene ${firstScene ?? '-'} s  ${who}${error ? `FAILED: ${error}` : `${kindsOf(reel).join(' ')}${problems.length ? `  (${problems.length} problems left)` : ''}${banked}`}`);
  }
  if (onLogin) {
    onLogin.done();
    console.log(`${onLogin.meter.calls} calls on the login, key sources ${[...onLogin.meter.keySources].join(', ')}, weekly use ${Math.round((onLogin.meter.weekly ?? 0) * 100)}%${onLogin.meter.stopped ? `; stopped: ${onLogin.meter.stopped}` : ''}`);
  }
}

async function look(run, { model, effort, only, login, weekly }) {
  const { createCritic } = await import('../service/critic.mjs');
  // the critic's own model, as the service has it, unless one is named: the writer's was used, so a look cost what the live one no longer does
  const onLogin = login ? await loginAsks(weekly) : null;
  const dir = join(RUNS, `${run}-looked`), kept = readRun(run);
  // what the critic's pictures name is handed to them from the bank, as the service does (makers.mjs)
  const bank = createBank(), filled = (raw) => fill(raw, bank).raw;
  mkdirSync(dir, { recursive: true });
  for (const topic of only ?? Object.keys(kept)) {
    const one = kept[topic];
    if (!one?.reel) continue;
    const logs = [], started = Date.now();
    const critic = createCritic({ ...(onLogin ? { client: onLogin.client('critic') } : {}), ...(model ? { model } : {}), effort, filled, log: (line) => logs.push(line) });
    const { raw, faults } = await critic(one.reel, { id: topic });
    const seconds = Math.round((Date.now() - started) / 100) / 10, tokens = tokensFrom(logs), spent = usageCents(logs, model ?? 'claude-haiku-5-5');
    const looked = { ...one, looked: { model: model ?? 'claude-haiku-5-5', effort, seconds, tokens, cents: spent, faults, mended: raw !== one.reel, log: logs }, reel: raw, cents: Math.round((one.cents + spent) * 10) / 10, problems: benchProblems(raw) };
    writeFileSync(join(dir, `${topic}.json`), `${JSON.stringify(looked, null, 1)}\n`);
    console.log(`${topic.padEnd(20)} ${String(seconds).padStart(5)} s ${String(spent).padStart(5)} c  ${faults.length} faults${raw !== one.reel ? ', mended' : ''}`);
  }
  if (onLogin) {
    onLogin.done();
    console.log(`${onLogin.meter.calls} calls on the login, key sources ${[...onLogin.meter.keySources].join(', ')}, weekly use ${Math.round((onLogin.meter.weekly ?? 0) * 100)}%`);
  }
}

/** A run's reels, by topic. */
export function readRun(run) {
  const dir = join(RUNS, run);
  if (!existsSync(dir)) throw new Error(`there is no run called ${run} in ${RUNS}`);
  return Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => [basename(f, '.json'), JSON.parse(readFileSync(join(dir, f), 'utf8'))]));
}

/** One line about a run's reel of a topic: its time, its cost and the pictures it chose. */
const about = (kept) => (kept.reel ? `${kept.seconds} s, ${kept.cents} c, ${kept.reel.scenes.length} scenes: ${kindsOf(kept.reel).join(' ')}${kept.problems.length ? ` (${kept.problems.length} problems)` : ''}` : `failed: ${kept.error}`);

const SHEET = { gap: 12, head: 30, label: 20, max: 8, bg: '#0d1b2a', gold: '#ffcc4d', grey: '#9fb3c8', words: '#ebeac5' };

/**
 * The sheet: for each topic its name, then each run's reel as a strip of its scenes, a scene's
 * picture as it stands near the end of its line, at the picture's own size (one picture pixel
 * to one of the sheet's), so its pixels and words are seen as they are.
 */
async function sheet(runs, { out, only }) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const kept = runs.map(readRun);
  // the topics, or for runs of other reels (runs/puzzled) the reels they hold
  const topics = (only ?? [...new Set([...topicNames(), ...kept.flatMap(Object.keys).sort()])]).filter((t) => kept.some((k) => k[t]));
  const stripH = SHEET.label + H + SHEET.gap, blockH = SHEET.head + runs.length * stripH;
  const width = SHEET.gap + SHEET.max * (W + SHEET.gap);
  const c = createCanvas(width, SHEET.gap + topics.length * blockH), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = SHEET.bg;
  g.fillRect(0, 0, c.width, c.height);
  g.textBaseline = 'top';
  const totals = runs.map(() => ({ cents: 0, seconds: 0, scenes: 0, kinds: {} }));
  for (const [n, topic] of topics.entries()) {
    const top = SHEET.gap + n * blockH;
    g.fillStyle = SHEET.gold;
    g.font = 'bold 20px Verdana, sans-serif';
    g.fillText(topic, SHEET.gap, top + 4);
    for (const [r, run] of runs.entries()) {
      const y = top + SHEET.head + r * stripH, one = kept[r][topic];
      g.fillStyle = SHEET.grey;
      g.font = '14px Verdana, sans-serif';
      g.fillText(`${run}: ${one ? about(one) : 'not in this run'}`, SHEET.gap, y);
      if (!one?.reel) continue;
      totals[r].cents += one.cents; totals[r].seconds += one.seconds; totals[r].scenes += one.reel.scenes.length;
      for (const kind of kindsOf(one.reel)) totals[r].kinds[kind] = (totals[r].kinds[kind] ?? 0) + 1;
      const scenes = await drawScenes(one.reel);
      scenes.slice(0, SHEET.max).forEach((scene, i) => {
        const x = SHEET.gap + i * (W + SHEET.gap);
        g.drawImage(scene.frames[0], x, y + SHEET.label);
        if (scene.broken) { g.fillStyle = '#d63a3a'; g.fillText(`broken: ${scene.broken}`, x + 4, y + SHEET.label + 4); }
      });
    }
  }
  const file = out ?? join(RUNS, `${runs.join('-vs-')}.png`);
  writeFileSync(file, c.toBuffer('image/png'));
  console.log(`${file} (${c.width} x ${c.height})`);
  for (const [r, run] of runs.entries()) {
    const t = totals[r], kinds = Object.entries(t.kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
    console.log(`${run}: ${topics.length} reels, ${t.scenes} scenes, ${Math.round(t.cents * 10) / 10} c in all, ${Math.round((t.seconds / topics.length) * 10) / 10} s a reel; pictures: ${kinds}`);
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { pictures: { type: 'string', default: 'stage' }, model: { type: 'string' }, writer: { type: 'string' }, topics: { type: 'string' }, effort: { type: 'string', default: 'low' }, draw: { type: 'boolean', default: false }, only: { type: 'string' }, out: { type: 'string' }, login: { type: 'boolean', default: false }, weekly: { type: 'string' } }
  });
  const [command, ...names] = positionals, only = values.only?.split(',').map((t) => t.trim()).filter(Boolean);
  const topics = values.topics ?? TOPICS;
  for (const topic of only ?? []) if (!topicNames(topics).includes(topic)) throw new Error(`there is no topic called ${topic}; there are ${topicNames(topics).join(', ')}`);
  if (command === 'write' && names.length === 1) return write(names[0], { ...values, topics, only });
  if (command === 'look' && names.length === 1) return look(names[0], { ...values, only });
  if (command === 'sheet' && names.length >= 1) return sheet(names, { out: values.out, only });
  console.error('npm run bench -- write <run> [--model m] [--effort e] [--only topics] [--login]\nnpm run bench -- sheet <run> [<run> ...] [--out file.png] [--only topics]');
  process.exitCode = 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
