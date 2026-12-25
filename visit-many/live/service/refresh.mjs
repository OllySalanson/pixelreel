// Keeps what Claude is told kept to hand through a quiet spell. Where Claude writes first (eitherWriter in writer.mjs) its
// words are kept for an hour from the last time they were read (cached.mjs), and a reel that comes after a quieter hour pays
// for them to be kept anew: about 11 US cents, more than half of what it costs. A request that asks for no reply (`max_tokens: 0`,
// the API's own way to do it) reads them for a fortieth of that, 0.3 of a cent, and starts the hour again.
//
// It is sent only while somebody is asking the site for something anyway (`look`, on any request but /health): it has no timer and wakes
// nothing. It is sent once the words have gone unread for OLD_MS, and only within `hours` of the last reel they wrote, since
// on the live site a reel that comes is most often followed by another (16 to 23 December 2026). Nobody waits for it: a reel being
// written neither knows of it nor needs it. When the words were last read is kept with the service's counts (tally.mjs), so a
// copy that has just begun knows, and a release that changes the words sends nothing until a reel has been told the new ones.
import { createHash } from 'node:crypto';
import { AN_HOUR, keptSays, keptToHand, tokensIn } from './cached.mjs';
import { centsOf, unansweredCents } from './costs.mjs';
import { claudeClient } from './libraries.mjs';
import { counterOf, DAY, HOUR } from './tally.mjs';

/** How long after a reel the words are kept to hand, unless PIXELREEL_REFRESH_HOURS says otherwise (0 is never). */
export const REFRESH_HOURS = 4;

/** How long they have gone unread before they are read again, and after which they may have lapsed and are left alone. */
export const OLD_MS = 40 * 60_000, LAPSED_MS = 57 * 60_000;

/** How often to look at all, and how long after one was sent before another may be: one that failed is not sent again at once. */
const LOOK_MS = 60_000, AGAIN_MS = 5 * 60_000;

/** How long the API is given to answer, which it does in a second or two. */
const ANSWER_MS = 20_000;

/**
 * { used, look } for `words`, what the writer tells Claude for all but a few reels (createWriter's `standing`), asked of `model`
 * at `effort` as the writer asks, as both are part of what is kept. `used(told)` says a reel has just been told `told`, kept for
 * an hour; `look()` sends a refresh if one is wanted now, and gives its promise, else null. `spend(cents)` is told what each cost.
 * One that finds the words gone has paid to keep them anew: that is said in the log, and no other is sent for a day.
 */
export function createRefresh({ client = null, words, model, effort, hours = REFRESH_HOURS, tally = null, spend = () => {}, log = () => {}, now = () => Date.now() }) {
  client ??= claudeClient();
  const markOf = (told) => createHash('sha256').update(`${model} ${effort}\n${told}`).digest('hex');
  const mark = markOf(words);
  const [reels, reads, misses] = ['words-reels', 'words-reads', 'words-misses'].map((name) => counterOf(tally, name, DAY, now));
  const request = { model, max_tokens: 0, output_config: { effort }, system: keptToHand(words, AN_HOUR), messages: [{ role: 'user', content: '.' }] };
  let next = 0, asking = null;

  async function read() {
    try {
      const { usage } = await client.messages.create(request, { timeout: ANSWER_MS, maxRetries: 0 });
      spend(centsOf(usage, model));
      reads.add(mark);
      const anew = (usage?.cache_creation_input_tokens ?? 0) > 0;
      if (anew) misses.add(mark);
      log(`refresh: ${tokensIn(usage)} tokens in${keptSays(usage)}${anew ? '; they had gone, so none is sent again for a day' : ', so the next reel finds them'} (${model})`);
    } catch (err) {
      const cents = unansweredCents(err, request);
      if (cents) spend(cents);
      log(`refresh: what Claude is told could not be read again: ${err.message}`);
    }
  }

  return {
    used(told) {
      if (markOf(told) === mark) reels.add(mark);
    },
    look() {
      const at = now();
      if (asking || at < next) return null;
      next = at + LOOK_MS;
      const reel = reels.times(at - hours * HOUR, mark).at(-1);
      if (reel === undefined) return null;
      const unread = at - Math.max(reel, reads.times(at - HOUR, mark).at(-1) ?? 0);
      if (unread < OLD_MS || unread > LAPSED_MS || misses.since(at - DAY, mark)) return null;
      next = at + AGAIN_MS;
      asking = read().finally(() => { asking = null; });
      return asking;
    }
  };
}
