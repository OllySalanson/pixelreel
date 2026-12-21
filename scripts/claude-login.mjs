// Claude on a Claude Code login of this machine's, through Claude Code's command line (claude -p), never an
// API key: for work done on this machine that the website's Claude key must not pay for, such
// as making the reels kept ready (scripts/ready.mjs). It stands in for the Anthropic client
// the writer, the drawer and the critic are given, answering only the calls they make
// (messages.create, beta.messages.create, beta.messages.stream(...).finalMessage()), with no
// tools. Each call runs with a settings folder holding nothing but a link to the login's
// credentials, so no skill, hook, CLAUDE.md or MCP server of the login's own reaches it, and with
// ANTHROPIC_API_KEY taken out of its environment. Every call is checked: Claude Code must say
// it used no key (apiKeySource "none"), and the login's weekly use, which it reports with each
// call, must stay under the most allowed (90% unless told), or no more calls are made.
import { spawn as spawnChild } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

/** The most of the login's weekly use there may be before no more calls are made (0 to 1). */
export const WEEKLY_MOST = 0.9;

/** Where Claude Code keeps the login: its own settings folder, or ~/.claude. */
export const loginHome = (env = process.env) => env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');

/**
 * The login's plan, from its credentials file: { plan, tier } (such as "max" and its
 * rate-limit tier), never its tokens. Null if there is no login on this machine.
 */
export function loginPlan(home = loginHome()) {
  let oauth;
  try { oauth = JSON.parse(readFileSync(join(home, '.credentials.json'), 'utf8'))?.claudeAiOauth; } catch { return null; }
  return oauth ? { plan: oauth.subscriptionType ?? null, tier: oauth.rateLimitTier ?? null } : null;
}

/**
 * A settings folder for claude -p holding only a link to the login's credentials: { dir, remove() }.
 */
export function loginSettings(home = loginHome()) {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-login-'));
  symlinkSync(join(home, '.credentials.json'), join(dir, '.credentials.json'));
  return { dir, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

/** How much of the login's weekly allowance is used (0 to 1), from a rate_limit_event Claude Code wrote, or null. */
export function weeklyOf(event) {
  const info = event?.rate_limit_info;
  const use = info?.unifiedWindows?.seven_day?.utilization ?? (info?.rateLimitType === 'seven_day' ? info.utilization : undefined);
  return typeof use === 'number' ? use : null;
}

const textOf = (content) => (typeof content === 'string' ? content : content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
const blocks = (content) => (typeof content === 'string' ? [{ type: 'text', text: content }] : content.map((b) => (b.type === 'image' ? { type: 'image', source: b.source } : { type: 'text', text: b.text ?? '' })));

/**
 * A conversation as one turn of the user's: claude -p is given none of the assistant's, so
 * a reply sent back to be mended is given as "You replied:" and its words.
 */
export function oneTurn(messages) {
  if (messages.length === 1) return blocks(messages[0].content);
  const out = [];
  for (const m of messages) {
    if (m.role === 'user') out.push(...blocks(m.content));
    else out.push({ type: 'text', text: `\n\nYou replied:\n${textOf(m.content)}\n\n` });
  }
  return out;
}

/**
 * What claude -p is run with for one call: { args, env, input }. Its own settings folder,
 * `settings`, and never an API key: those it would use instead of the login are taken out.
 * The system prompt is in the file `system` (the caller writes it).
 */
export function callOf({ model, effort = null, messages }, { settings, system, env = process.env }) {
  const args = ['-p', '--model', model, '--system-prompt-file', system, '--tools', '', '--strict-mcp-config', '--setting-sources', '',
    '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', ...(effort ? ['--effort', effort] : [])];
  const clean = { ...env, CLAUDE_CONFIG_DIR: settings };
  for (const name of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX']) delete clean[name];
  return { args, env: clean, input: `${JSON.stringify({ type: 'user', message: { role: 'user', content: oneTurn(messages) } })}\n` };
}

/** What claude -p wrote, read: { result, keySource, weekly, model } or an Error saying why it failed. */
export function readCall(out, code, err = '') {
  const lines = String(out).split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean);
  const result = lines.find((line) => line.type === 'result');
  const init = lines.find((line) => line.type === 'system' && line.subtype === 'init');
  const limits = lines.filter((line) => line.type === 'rate_limit_event').map(weeklyOf).filter((use) => use !== null);
  if (!result || result.is_error) return new Error(`claude -p failed (${code}): ${String(result?.result ?? (err || out)).slice(-500)}`);
  return { result, keySource: init?.apiKeySource ?? null, weekly: limits.length ? Math.max(...limits) : null, model: init?.model ?? null };
}

/** How long a call may take before it is killed, unless whoever asks says otherwise. */
export const CALL_MS = 15 * 60_000;

/** Runs claude -p once, as callOf() says: what readCall() made of it. Killed after `timeout` ms. */
export function runClaude({ args, env, input }, { spawn = spawnChild, cwd = tmpdir(), timeout = CALL_MS } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), timeout);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', (failure) => { clearTimeout(timer); reject(failure); });
    child.on('close', (code) => {
      clearTimeout(timer);
      const read = readCall(out, code, err);
      if (read instanceof Error) reject(read); else resolve(read);
    });
    child.stdin.end(input);
  });
}

/**
 * Asks Claude through claude -p on the login, as the Anthropic client would be asked: one
 * `ask` per call, at most `most` at once, each killed after `timeout` ms. `meter` is shared by
 * every client of a run, and says what the calls so far found (newMeter). A call that used a
 * key, or one after the weekly use passed `weeklyMost`, fails, and so does every call after it.
 */
export function loginAsker({ settings, meter = newMeter(), weeklyMost = WEEKLY_MOST, most = 2, timeout = CALL_MS, run = runClaude, log = () => {} }) {
  const cwd = mkdtempSync(join(tmpdir(), 'pixelreel-login-cwd-'));
  let running = 0;
  const waiting = [];
  const slot = () => new Promise((go) => { if (running < most) { running += 1; go(); } else waiting.push(go); });
  const free = () => { const next = waiting.shift(); if (next) next(); else running -= 1; };
  async function ask(stage, params) {
    const refuse = () => { meter.refused += 1; throw new Error(meter.stopped); };
    if (meter.stopped) refuse();
    await slot();
    const dir = mkdtempSync(join(tmpdir(), 'pixelreel-login-call-')), system = join(dir, 'system.txt');
    const words = typeof params.system === 'string' ? params.system : Array.isArray(params.system) ? params.system.map((b) => b.text).join('\n') : '';
    writeFileSync(system, words.trim() ? words : '.');   // a call with no words of its own (the drawer's looker) gets the least there can be
    const started = Date.now();
    let got;
    try {
      if (meter.stopped) refuse();
      got = await run(callOf({ model: params.model, effort: params.output_config?.effort ?? null, messages: params.messages }, { settings, system }), { cwd, timeout });
    } finally {
      free();
      rmSync(dir, { recursive: true, force: true });
    }
    meter.calls += 1;
    meter.keySources.add(got.keySource);
    if (got.weekly !== null) meter.weekly = got.weekly;
    log(`claude: ${stage}, ${params.model}, ${((Date.now() - started) / 1000).toFixed(0)} s, key source ${got.keySource}${got.weekly === null ? '' : `, weekly use ${Math.round(got.weekly * 100)}%`}`);
    if (got.keySource !== 'none') meter.stopped ||= `a Claude call used an API key (key source ${got.keySource}), not the login: nothing more is asked`;
    else if (got.weekly === null) meter.stopped ||= 'a Claude call did not say how much of the login\'s weekly use is used: nothing more is asked';
    else if (got.weekly >= weeklyMost) meter.stopped ||= `the login's weekly use is ${Math.round(got.weekly * 100)}%, past ${Math.round(weeklyMost * 100)}%: nothing more is asked`;
    if (got.keySource !== 'none') refuse();   // what a key answered is never used
    return got;
  }
  /** Takes away the empty folder the calls are run in. */
  ask.remove = () => rmSync(cwd, { recursive: true, force: true });
  return ask;
}

/**
 * What a run's calls found so far (loginAsker): how many were made, the key sources they used,
 * the week's use last said, why no more are made (or null), and how many were refused for it.
 */
export const newMeter = () => ({ calls: 0, keySources: new Set(), weekly: null, stopped: null, refused: 0 });

/**
 * A stand-in for the Anthropic client, for one `stage` ('writer', 'drawer', 'critic'), that
 * asks through `ask` (loginAsker). What it answers has the reply's words and what it used.
 */
export function loginClient(stage, ask) {
  async function call(params) {
    const { result } = await ask(stage, params);
    const used = result.usage ?? {};
    return {
      model: params.model, stop_reason: result.stop_reason ?? 'end_turn',
      content: [{ type: 'text', text: result.result ?? '' }],
      usage: { input_tokens: (used.input_tokens ?? 0) + (used.cache_read_input_tokens ?? 0) + (used.cache_creation_input_tokens ?? 0), output_tokens: used.output_tokens ?? 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
    };
  }
  const stream = (params) => {
    const handlers = [];
    const self = {
      on(event, fn) { if (event === 'text') handlers.push(fn); return self; },
      async finalMessage() {
        const message = await call(params);
        for (const fn of handlers) fn(message.content[0].text, message.content[0].text);
        return message;
      }
    };
    return self;
  };
  const countTokens = async () => { throw new Error('claude -p cannot count tokens: only a PDF needs that, and no reel made here is of one'); };
  return { messages: { create: call, countTokens, stream }, beta: { messages: { create: call, stream } } };
}

/**
 * Checks the login before any reel is asked for, with one small call: { plan, tier,
 * keySource, weekly, problems }. `problems` says what is wrong, if anything: no login here,
 * a plan that is not Max, a call that used a key, or a weekly use not known or past the most.
 */
export async function checkLogin({ ask, home = loginHome(), weeklyMost = WEEKLY_MOST }) {
  const problems = [], found = loginPlan(home);
  if (!found) problems.push(`there is no Claude login on this machine (${join(home, '.credentials.json')}): sign in with claude first`);
  else if (found.plan !== 'max') problems.push(`the login is on the ${found.plan ?? 'unknown'} plan, not Max`);
  let keySource = null, weekly = null;
  if (found) {
    try {
      ({ keySource, weekly } = await ask('check', { model: 'claude-haiku-5-5', output_config: { effort: 'low' }, system: 'Reply with the one word ok.', messages: [{ role: 'user', content: 'ok?' }] }));
    } catch (err) {
      problems.push(`the check's call failed: ${err.message}`);
    }
    if (keySource !== null && keySource !== 'none') problems.push(`the check's call used an API key (key source ${keySource}), not the login`);
    if (keySource === 'none' && weekly === null) problems.push('the check\'s call did not say how much of the weekly use is used');
    if (weekly !== null && weekly >= weeklyMost) problems.push(`the login's weekly use is ${Math.round(weekly * 100)}%, past ${Math.round(weeklyMost * 100)}%`);
  }
  return { plan: found?.plan ?? null, tier: found?.tier ?? null, keySource, weekly, problems };
}
