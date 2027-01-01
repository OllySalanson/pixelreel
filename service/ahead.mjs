// When a reel that is still being recorded can start playing. A reel used to wait for its
// last line before anything played, though the first line is ready in a few seconds and the
// recorder reads about as fast as the player plays. So a player may start early, as long as
// the recorder will have each later line ready before the player gets to it. Pure: no files,
// no clock.
import { GAP_MS } from '../src/timing.js';

/** The recorder is taken to be this much slower than it has been so far, to be on the safe side. */
export const MARGIN = 1.25;
/** How long a line that is ready may be on its way to whoever plays it, in seconds: their page asks every two (askAgainIn, site/js/reels.js). */
export const TOLD_S = 2;
/** How long a player is at a line, in seconds: the line, and the pause after it. A short one is over as soon as it has been said: counted as the 4 seconds a scene with no voice lasts, one reel in ten that Peter reads stopped for its next line (25 Dec 2026). */
const played = ({ seconds }) => seconds + GAP_MS / 1000;

/**
 * In how many seconds whoever plays a reel will have each of its `lines`, in order: 0 for one that is recorded, and null where nothing
 * can be promised, as the recorder is overdue with the line in hand or there is no pace to go by. A player that reads quicker than
 * usual goes by these (keepsBehind, site/js/pace.js); the rest is as in staysAhead.
 */
export function readyTimes(lines, pace, { spent = 0, margin = MARGIN } = {}) {
  let readyAt = -Math.max(0, spent), known = pace > 0 && Number.isFinite(pace);
  return lines.map((line) => {
    if (line.ready) return 0;
    readyAt += line.seconds * pace * margin;
    known &&= readyAt >= 0;   // it should have been done by now
    return known ? readyAt + TOLD_S : null;
  });
}

/**
 * True if a player that starts now will not catch the recorder up. `lines` are the scenes'
 * lines in order: { seconds, ready }, the length real for a line that is recorded and a guess
 * for one that is not. `pace` is how long the recorder has been taking over a second of
 * speech, and `spent` how long it has been at the line in hand, in seconds. The player
 * reaches a scene after every scene before it (its line, and the pause after); the recorder has a line ready after the unrecorded lines up to and including
 * it. A recorder that is overdue with the line in hand is not keeping to its pace, so
 * nothing is promised on it.
 */
export function staysAhead(lines, pace, { spent = 0, margin = MARGIN } = {}) {
  if (!lines.length || !lines[0].ready) return false;
  if (lines.every((line) => line.ready)) return true;
  return secondsToStart(lines, pace, { spent, margin }) === 0;
}

/**
 * How many seconds from now a player could start and not catch the recorder up, as staysAhead
 * reckons it: 0 if it could start now. Null where nothing can be promised: no line is recorded,
 * so there is no pace to go by, or the recorder is overdue with the line in hand. The wait says
 * it ("ready in about 10 seconds", waitingFor in site/js/reels.js), where it said only "Not long
 * now." and a fresh marker wanted a time (flow round 1216c).
 */
export function secondsToStart(lines, pace, { spent = 0, margin = MARGIN } = {}) {
  if (!lines.length || !lines[0].ready) return null;
  if (lines.every((line) => line.ready)) return 0;
  const ready = readyTimes(lines, pace, { spent, margin });
  if (ready.includes(null)) return null;
  let playAt = 0, most = 0;
  lines.forEach((line, i) => {
    if (!line.ready) most = Math.max(most, ready[i] - playAt);
    playAt += played(line);
  });
  return most;
}
