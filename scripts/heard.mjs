// When each word of a recording is said, for a narrator who does not say so: heard from where the sound stops and starts again.
// Speechify gives the time of every word with what it reads (wordTimes in src/said.js); Peter and the other free voices give only the
// sound. Worked out from the letters alone, a word of Peter's was 0.3 of a second out on average, and every second one more than a
// quarter: he rests longer at a full stop than letters tell, and starts a quarter of a second in. Anchored to his rests it is about
// 0.1, and 6 in 100 (24 Dec 2026: 4,561 words of the site's own reels, against what a speech recogniser heard).
import { spawn } from 'node:child_process';
import { wordsOf } from '../src/said.js';
import { ending, FFMPEG_MS } from './loudness.mjs';

/** Samples a second that are listened to, and how many of them are weighed at a time: a hundredth of a second. */
const RATE = 8000, STEP = RATE / 100;
/** The shortest quiet that is a rest and not the stop in a "p" or a "t", in hundredths of a second. */
const REST = 12;
/** How far under the loud parts of a recording counts as quiet, in dB; and how loud the loud parts are at least, or there is no speech in it. */
const UNDER = 26, FAINT = 20;

/** Where recorded sound (16-bit samples, RATE a second) has speech in it: [[from, to], ...] in seconds, or null for one with nothing to hear. */
export function stretchesOf(sound) {
  const loud = [];
  for (let at = 0; at + STEP * 2 <= sound.length; at += STEP * 2) {
    let sum = 0;
    for (let i = 0; i < STEP; i++) sum += sound.readInt16LE(at + i * 2) ** 2;
    loud.push(10 * Math.log10(sum / STEP + 1e-3));
  }
  const top = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.9)], found = [];
  if (!(top > FAINT)) return null;
  loud.forEach((level, i) => {
    if (level <= top - UNDER) return;
    const last = found.at(-1);
    if (last && i - last[1] < REST) last[1] = i + 1; else found.push([i, i + 1]);
  });
  const speech = found.filter(([from, to]) => to - from > 3).map(([from, to]) => [from / 100, to / 100]);   // a click is no word
  return speech.length ? speech : null;
}

/** stretchesOf the recording at `file`, or null for one that cannot be heard whole `within` its time. Never throws: a reel is not lost for want of it. */
export const speechIn = (ffmpeg, file, within = FFMPEG_MS) => new Promise((ok) => {
  const child = spawn(ffmpeg, ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { stdio: ['ignore', 'pipe', 'ignore'], ...ending(within) }), sound = [];
  child.stdout.on('data', (data) => sound.push(data));
  child.on('error', () => ok(null));
  child.on('close', (code) => ok(code === null ? null : stretchesOf(Buffer.concat(sound))));   // stopped half way, it is half the line
});

/** What it costs to take a rest that was heard for none in the line (a breath, a long stop), and for one after a word with no comma or full stop. */
const STRAY = 0.35, BARE = 1.2;
/** How far a stretch between two rests is from the time its words should take: 0 when they fit, 0.7 when it is twice or half. */
const misfit = (took, want) => Math.abs(Math.log((took + 0.15) / (want + 0.15)));

/**
 * When each word of `say` (wordsOf) is said in a recording with speech at `speech` (stretchesOf), in seconds; null where that is not
 * known. The rests that are heard are joined, in order, to the places in the line where one is likely, so that what lies between
 * them takes about as long as its words should; and each stretch is then shared out among its own words by their letters.
 */
export function heardTimes(say, speech) {
  const words = wordsOf(say), n = words.length;
  if (!n || !speech?.length) return null;
  const from = speech[0][0], to = speech.at(-1)[1], before = [0];
  words.forEach(({ beats, pause }, i) => before.push(before[i] + beats + (i < n - 1 ? pause : 0)));
  const beat = (to - from) / before[n], rests = speech.slice(1).map(([start], i) => ({ stop: speech[i][1], start }));
  // each way so far: the word the next stretch starts with, when it starts, what it has cost, and the rests it has used
  let ways = [{ word: 0, at: from, cost: 0, used: [] }];
  for (const { stop, start } of rests) {
    const next = new Map(), length = start - stop, keep = (way) => { if (!(next.get(way.word)?.cost <= way.cost)) next.set(way.word, way); };
    for (const way of ways) {
      keep({ ...way, cost: way.cost + STRAY * Math.min(1, length / 0.3) * (length > 0.25 ? 2 : 1) });
      if (stop - way.at <= 0.05) continue;
      for (let i = way.word; i < n - 1; i++) {
        const cost = misfit(stop - way.at, (before[i + 1] - words[i].pause - before[way.word]) * beat * 0.95) + (words[i].pause ? 0 : BARE);
        if (cost <= 2.4) keep({ word: i + 1, at: start, cost: way.cost + cost, used: [...way.used, { word: i + 1, stop, start }] });
      }
    }
    ways = [...next.values()];
  }
  const whole = (way) => way.cost + misfit(to - way.at, (before[n] - before[way.word]) * beat);
  const marks = [{ word: 0, start: from }, ...ways.reduce((a, b) => (whole(b) < whole(a) ? b : a)).used, { word: n, stop: to }];
  return words.map((_, i) => {
    const k = marks.findLastIndex((m) => m.word <= i), a = marks[k], b = marks[k + 1];
    const beats = before[b.word] - before[a.word] - (b.word < n ? words[b.word - 1].pause : 0);
    return Math.round((a.start + ((b.stop - a.start) * (before[i] - before[a.word])) / beats) * 100) / 100;
  });
}
