// Prompt caching: the words a stage of the reel maker (the writer, the critic, the drawer) is
// told every time are the same for every reel, so each request marks them to be kept to hand,
// and the Claude API reads them back for a twentieth of their price (a fortieth on Claude
// Fable) instead of reading them afresh. Keeping them costs a quarter more than reading them,
// once (twice their price for an hour), so it pays from the second request that finds them
// kept. Only what comes before the mark is kept, and only while it is the same to the byte:
// whatever differs from reel to reel (the visitor's words, the day, a reel's pictures) goes in
// the messages after it. Nothing Claude is told changes, so neither does any reel.

/** How long the API keeps the words: five minutes unless asked for an hour, each read starting the time again. */
export const FIVE_MINUTES = { type: 'ephemeral' };
export const AN_HOUR = { type: 'ephemeral', ttl: '1h' };

/** A request's `system`: the stage's standing words, marked to be kept to hand for `keep`. */
export const keptToHand = (text, keep = FIVE_MINUTES) => [{ type: 'text', text, cache_control: keep }];

/** Every token a request read: those read afresh, those read back from what was kept, and those newly kept. */
export const tokensIn = (usage) => (usage?.input_tokens ?? 0) + (usage?.cache_read_input_tokens ?? 0) + (usage?.cache_creation_input_tokens ?? 0);

/**
 * What the log says of what was kept to hand, after "N tokens in, M out (model)": the tokens read
 * back and newly kept, and whether they are kept for an hour, which costs more (scripts/bench.mjs
 * prices it). Nothing when nothing was.
 */
export function keptSays(usage) {
  const read = usage?.cache_read_input_tokens ?? 0, kept = usage?.cache_creation_input_tokens ?? 0;
  if (!read && !kept) return '';
  const hour = (usage?.cache_creation?.ephemeral_1h_input_tokens ?? 0) > 0;
  return `, ${read} of them read back and ${kept} newly kept to hand${hour ? ' for an hour' : ''}`;
}

/**
 * `usage` saying how long the words it newly kept are kept for, which sets their price, where the API gave only how many there were, as it
 * does of the writer's streamed replies (seen on the live site, 23 Dec 2026, whose log then said no hour and whose day's money counted 4 US
 * cents a time too little): what it said of each turn (`iterations`), or else as long as was asked, `keep`.
 */
export function keptFor(usage, keep) {
  const kept = usage?.cache_creation_input_tokens ?? 0;
  const said = [usage?.cache_creation, ...(usage?.iterations ?? []).map((turn) => turn.cache_creation)].find((of) => of?.ephemeral_1h_input_tokens || of?.ephemeral_5m_input_tokens);
  if (!kept || (said && said === usage.cache_creation)) return usage;
  return { ...usage, cache_creation: said ?? { ephemeral_5m_input_tokens: keep.ttl === '1h' ? 0 : kept, ephemeral_1h_input_tokens: keep.ttl === '1h' ? kept : 0 } };
}

/** Two requests' usage, added together, as far as the log needs it. */
export const addedUsage = (a, b) => ({
  input_tokens: (a?.input_tokens ?? 0) + (b?.input_tokens ?? 0),
  output_tokens: (a?.output_tokens ?? 0) + (b?.output_tokens ?? 0),
  cache_read_input_tokens: (a?.cache_read_input_tokens ?? 0) + (b?.cache_read_input_tokens ?? 0),
  cache_creation_input_tokens: (a?.cache_creation_input_tokens ?? 0) + (b?.cache_creation_input_tokens ?? 0),
  cache_creation: { ephemeral_1h_input_tokens: (a?.cache_creation?.ephemeral_1h_input_tokens ?? 0) + (b?.cache_creation?.ephemeral_1h_input_tokens ?? 0) }
});
