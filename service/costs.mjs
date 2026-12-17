// What a call to a model costs, in US cents, for the log and the day book. Claude's are worked
// out from its usage at Anthropic's list prices, with the words kept to hand (cached.mjs) priced
// as such; a call through OpenRouter (openrouter.mjs) says what it was billed, which is taken as it is.

/** Claude's list prices, US dollars for a million tokens in and out. */
export const PRICES = { 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20], 'claude-haiku-5-5': [0.1, 0.5], 'claude-fable-5-2': [8, 40] };

/**
 * What a token the API kept to hand costs to read back, beside a token read afresh, on each model
 * (a fortieth on Claude Fable 5.2, a twentieth on Claude Sonnet 5.5 and Claude Opus 5.5, a tenth
 * elsewhere), and to keep: a quarter more for five minutes, twice for an hour (cached.mjs).
 */
export const READ_BACK = { 'claude-fable-5-2': 0.025, 'claude-sonnet-5-5': 0.05, 'claude-opus-5-5': 0.05 };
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

/** Cents as the day book keeps them: to a ten-thousandth. */
export const cents4 = (cents) => Number(Number(cents).toFixed(4));
