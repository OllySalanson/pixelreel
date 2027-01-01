// How fast a reel is read: the one setting for the whole site, on the player's own key and in Easier reading.
// A player keeps time on a clock of its own, the reel's. Read slower, a second of the reel
// takes longer than a second on the wall; the voice is played at the same rate, so the
// pictures stay with the words. Nothing here touches the page, so Node can test it.
import { GAP_MS } from '../../src/timing.js';

/** How many seconds of a reel pass in one second, at each pace, slowest first. Their names are what devices have kept, so none is ever given another meaning. */
export const PACES = { slow: 0.8, usual: 1, quick: 1.25, fast: 1.5, double: 2 };

/** The rate for a pace's name (as kept on <html data-pace>), or the usual one. */
export const rateOf = (pace) => (Object.hasOwn(PACES, pace ?? '') ? PACES[pace] : PACES.usual);

/** The pace a press on the player's key goes to from `pace`: the next quicker, and from the quickest round to the slowest. */
export function paceAfter(pace) {
  const names = Object.keys(PACES);
  return names[(names.indexOf(Object.hasOwn(PACES, pace ?? '') ? pace : 'usual') + 1) % names.length];
}

/**
 * Has `audio` play at `rate`, now and with every recording it is given next (a new one starts at the default rate), with the
 * voice as deep as it was: browsers do so unasked, but for older ones, and Safari's before 17 know it by a name of their own.
 */
export function playsAt(audio, rate) {
  audio.preservesPitch = audio.webkitPreservesPitch = true;
  audio.defaultPlaybackRate = audio.playbackRate = rate;
}

/**
 * The rate to read at while some lines are still being recorded: `chosen`, or the quickest under it at which the player comes to no
 * line before it is there. `lines` are the reel's from the one being said on, in order: { seconds, wait }, with how long each lasts and in
 * how many seconds it will be there (0 once it is, null where nobody can say), and `said` how much of the first has been said.
 * Never under the usual rate for that, at which the service says a player may start (staysAhead, service/ahead.mjs).
 */
export function keepsBehind(chosen, lines, said = 0) {
  if (chosen <= PACES.usual) return chosen;
  let away = -said;   // seconds of the reel until the player comes to a line
  const waited = [];
  for (const { seconds, wait } of lines) {
    if (wait !== 0) waited.push({ away, wait });
    away += seconds + GAP_MS / 1000;
  }
  return Object.values(PACES).filter((rate) => rate > PACES.usual && rate <= chosen)
    .findLast((rate) => waited.every((line) => line.wait > 0 && line.away / rate >= line.wait)) ?? PACES.usual;
}

/**
 * A clock and timers for a reel read at a rate that can change. `now()` is the reel's time
 * in milliseconds, which runs `rate` times as fast as the wall's; `timer.set(fn, ms)` waits
 * `ms` of the reel's time. A timer already set keeps the wait it was given, so pause the
 * player round a change of rate: it sets its timers again when it plays.
 */
export function pacedClock({ now = () => performance.now(), set = (fn, ms) => setTimeout(fn, ms), clear = (id) => clearTimeout(id) } = {}) {
  let rate = 1, wallThen = now(), reelThen = 0;
  const reelNow = () => reelThen + (now() - wallThen) * rate;
  return {
    now: reelNow,
    timer: { set: (fn, ms) => set(fn, ms / rate), clear },
    get rate() { return rate; },
    setRate(next) {
      reelThen = reelNow();
      wallThen = now();
      rate = next;
    }
  };
}
