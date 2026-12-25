// What a call to a model costs, in US cents, for the log and the day book. Claude's are worked
// out from its usage at Anthropic's list prices, with the words kept to hand (cached.mjs) priced
// as such; a call through OpenRouter (openrouter.mjs) says what it was billed, which is taken as it is.
// A call that breaks off, or is not answered in time, is paid for too, and nobody says how much, so it is worked out as near
// as can be, sooner over than under: the day's safety stop (money.mjs) can only hold what is counted.
import { Anthropic } from './libraries.mjs';

/** The list prices, US dollars for a million tokens in and out: Claude's, and Muse Ember's at OpenRouter (for one that broke off: its bill says otherwise). */
export const PRICES = { 'meta/muse-ember-1.1': [0.07, 0.35], 'claude-sonnet-5-6': [2, 10], 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20], 'claude-haiku-5-5': [0.1, 0.5], 'claude-fable-5-2': [8, 40] };

/**
 * What a token the API kept to hand costs to read back, beside a token read afresh, on each model
 * (a fortieth on Claude Fable 5.2, a twentieth on Claude Sonnet 5.6 and 5.5 and Claude Opus 5.5, a tenth
 * elsewhere), and to keep: a quarter more for five minutes, twice for an hour (cached.mjs).
 */
export const READ_BACK = { 'claude-fable-5-2': 0.025, 'claude-sonnet-5-6': 0.05, 'claude-sonnet-5-5': 0.05, 'claude-opus-5-5': 0.05 };
export const KEEP = { minutes: 1.25, hour: 2 };

/**
 * What one reply cost, in US cents, from its `usage`: OpenRouter's bill (`cost`, in dollars) where
 * it gave one, else Claude's list price for `model` (Claude Sonnet's for a model not in PRICES),
 * every token kept to hand priced as such.
 */
export function centsOf(usage, model) {
  if (typeof usage?.cost === 'number') return usage.cost * 100;
  const [inward, outward] = PRICES[model] ?? PRICES['claude-sonnet-5-5'];
  const read = usage?.cache_read_input_tokens ?? 0, kept = usage?.cache_creation_input_tokens ?? 0;
  const hour = (usage?.cache_creation?.ephemeral_1h_input_tokens ?? 0) > 0;
  const tokensIn = (usage?.input_tokens ?? 0) + read * (READ_BACK[model] ?? 0.1) + kept * (hour ? KEEP.hour : KEEP.minutes);
  return (tokensIn * inward + (usage?.output_tokens ?? 0) * outward) / 10_000;
}

/** How many letters a token is, of a reel's JSON: 2.56 with Claude Sonnet, measured on the guide's own reel (23 Dec 2026). */
const LETTERS = 2.5;

/** The tokens `letters` letters come to, about. */
export const tokensOf = (letters) => Math.ceil(letters / LETTERS);

/** The most tokens one page, search or PDF that Claude was given is counted as: a page is cut to 10,000 (PAGE_TOKENS in writer.mjs). */
const GIVEN_MOST = 20_000;

/**
 * What a reply that broke off cost, in US cents: `message` is as much of it as came (a stream's `currentMessage`), whose
 * usage says what had been read as it began. What it wrote since, and what a page or a search gave it to read, are counted by
 * their letters. Nothing where nothing came: a request turned away is not billed.
 */
export function brokenOffCents(message, model) {
  if (!message?.usage) return 0;
  let wrote = 0, given = 0;
  for (const block of message.content ?? []) {
    if (/_tool_result$/.test(block.type)) given += Math.min(GIVEN_MOST, tokensOf(JSON.stringify(block.content ?? '').length));
    else wrote += (block.text ?? block.thinking ?? JSON.stringify(block.input ?? '')).length;
  }
  const { usage } = message;
  return centsOf({ ...usage, input_tokens: (usage.input_tokens ?? 0) + given, output_tokens: Math.max(usage.output_tokens ?? 0, tokensOf(wrote)) }, model);
}

/** What a picture is counted as, in tokens, and an answer nobody waited for: about what the critic's and the fact check's come to. */
const PICTURE_TOKENS = 1000, ANSWER_TOKENS = 1000;

/** The tokens of `content` (a request's words, blocks or messages), about: words by their letters, never a picture or a PDF by its own. */
export function requestTokens(content) {
  if (typeof content === 'string') return tokensOf(content.length);
  if (Array.isArray(content)) return content.reduce((sum, one) => sum + requestTokens(one), 0);
  if (content?.type === 'image') return PICTURE_TOKENS;
  if (content?.source?.type === 'base64') return GIVEN_MOST;
  return requestTokens(content?.text ?? content?.content ?? content?.source?.data ?? '');
}

/**
 * What `request` to Claude may have cost, in US cents, where it failed with `err`: nothing if it was turned away, or never
 * got there, but where it was given up on unanswered Claude had read it and begun its answer, each of the `times` it was sent.
 */
export function unansweredCents(err, { system = '', messages = [], model }, times = 1) {
  if (!(err instanceof Anthropic().APIConnectionTimeoutError || err instanceof Anthropic().APIUserAbortError)) return 0;
  // the words the API keeps to hand (cached.mjs) are read back from there, for all but the first to ask in a while
  const kept = Array.isArray(system) && system.some((block) => block.cache_control), told = requestTokens(system);
  return times * centsOf({ input_tokens: requestTokens(messages) + (kept ? 0 : told), cache_read_input_tokens: kept ? told : 0, output_tokens: ANSWER_TOKENS }, model);
}

/** How much longer than its client waits for an answer to begin is an answer waited for whole, in milliseconds. */
const WHOLE_MS = 1000;

/** Asks Claude `request`, whole, telling `spend(cents)` what it may have cost where no answer came in time. What an answer cost is its caller's to count, from its usage. The client's own time limit ends once an answer begins, and one that stopped half way was waited for as long as the connection stood (25 Dec 2026), so it has one of its own. */
export async function askWhole(client, request, spend) {
  const tries = 1 + (client.maxRetries ?? 0), late = client.timeout > 0 ? AbortSignal.timeout(client.timeout * tries + WHOLE_MS) : null;
  try {
    return await client.messages.create(request, ...(late ? [{ signal: late }] : []));
  } catch (failed) {
    const err = late?.aborted ? new (Anthropic().APIConnectionTimeoutError)() : failed;
    const cents = unansweredCents(err, request, tries);
    if (cents > 0) spend(cents);
    throw err;
  }
}

/** Cents as the day book keeps them: to a ten-thousandth. */
export const cents4 = (cents) => Number(Number(cents).toFixed(4));
