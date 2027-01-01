// How fast a line is read, with the voice as deep as it was. A new reel is as fast as whoever read it, but for a line that races, which is eased to RACES words a minute
// (easedBy; 31 Dec 2026). From 26 to 31 Dec 2026 every line was brought to an even, calm pace (slowedBy), which was too slow to listen to: now only a line
// of a reel whose others are at that is, so that it is as fast as those (paceFor in voices.mjs; docs/voices.md, "How fast it is"). Why there is a rule at all: Pocket TTS has no speed of its own to set, and Peter read the 536 lines of the
// site's examples at 188 words a minute in the middle, one line in four at over 200 and the last line of a film at 244 after one at 188 (26 Dec 2026):
// somebody who reads aloud for a living keeps to about 155. The longer a line's words, the faster he goes. So each recording was slowed by its own amount, once,
// as it was recorded (voices.mjs) or as an answer's film made before was next asked for (service/spoken.mjs), and every time that is known of it goes with it:
// when each word is said, and so when each picture moves. None is ever hurried, so a line he takes slowly keeps its rests.
//
// English only: what is a calm pace in another language nobody here has measured. A narrator with a speed of their own (Kokoro) keeps it.
import { figuresSaid } from '../src/figures.js';
import { wordsOf } from '../src/said.js';
import { asRead } from './as-read.mjs';

/** The fewest and the most words a minute a line is brought to, its rests counted. */
export const CALMEST = 140, QUICKEST = 168;
/** How long a letter takes at that pace, a rest being so many letters (wordsOf), and the breath either side of a line, in seconds: long words take longer than short ones, so by words alone they would still be a gabble. */
const LETTER = 0.062, BREATH = 0.45;
/** What nobody hears: a line this near its pace is left as it was read. */
const NEAR = 1.03;
/** As far as a recording can be slowed at once: one that needs more broke off part way through its line, and ffmpeg refuses it, which lost the whole reel (29 Dec 2026). */
const MOST = 2;

/** The most words a minute a line of a new reel is read at: one that is clearly over it is brought down to it, and none is ever made slower than it. */
export const RACES = 205;

/** How many words `text` is read aloud in: "1866" is three, and "£212.40" six. The dots of an address are no words of it, or a line read before Peter said them would count as quicker than it is. */
export const wordsSaid = (text) => (asRead(text, { sites: false }).replace(/\d[\d,.:]*\d|\d/g, (figures) => ` ${figuresSaid(figures)} `).match(/[\p{L}\p{N}'’]+/gu) ?? []).length;

/** How many words a minute `text` is read at in `seconds`. */
export const paceOf = (text, seconds) => (wordsSaid(text) / seconds) * 60;

/** How many times as long the recording of `text` that lasts `seconds` is to last in a reel at the calm pace: 1 for one that is slow enough already. */
export function slowedBy(text, seconds) {
  const words = wordsSaid(text);
  if (!words || !(seconds > 0)) return 1;
  const calm = wordsOf(text).reduce((sum, { beats, pause }) => sum + beats + pause, 0) * LETTER + BREATH;
  const by = Math.min((words / CALMEST) * 60, Math.max((words / QUICKEST) * 60, calm)) / seconds;
  return by < NEAR ? 1 : Math.min(by, MOST);
}

/** How many times as long the recording of `text` that lasts `seconds` is to last in a new reel: 1, but for one that races (RACES). */
export function easedBy(text, seconds) {
  const by = seconds > 0 ? paceOf(text, seconds) / RACES : 1;
  return by < NEAR ? 1 : Math.min(by, MOST);
}

const hundredth = (n) => Math.round(n * 100) / 100;
/** `clip` ({ seconds, said }) as it is once its recording is slowed `by` so many times: all of it stretches alike, so each of its times does. */
export const slowed = (clip, by) => (by === 1 ? clip : { ...clip, seconds: hundredth(clip.seconds * by), ...(clip.said ? { said: clip.said.map((at) => hundredth(at * by)) } : {}) });

/** The ffmpeg filter that makes a recording last `by` times as long, or null for one that is to stay as it is. */
export const stretch = (by) => (by === 1 ? null : `atempo=${(1 / by).toFixed(4)}`);
