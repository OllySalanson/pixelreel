#!/usr/bin/env node
// Records a reel's narration: npm run voices my-reel [-- --voice stuart_bell --all]
// With Pocket TTS by default, Kokoro (--engine kokoro), Speechify's voices over its API
// (--engine speechify, with PIXELREEL_SPEECHIFY_KEY), or any other speech engine:
// --command "piper ... --output_file {out}". A reel keeps the narrator it was recorded with.
//
// Writes one small MP3 per scene into reels/<name>/audio/ plus manifest.json, which the
// player reads to find each scene's clip. Clips are named after a hash of their words,
// voice and speed, so a line that has not changed is never recorded twice, and clips
// nothing uses any more are deleted. See docs/voices.md.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { REEL_NAME } from '../src/reel.js';
import { wordTimes } from '../src/said.js';
import { asRead } from './as-read.mjs';
import { heardTimes, speechIn } from './heard.mjs';
import { ending, FFMPEG_MS, LOUD, levelled, loudnessOf } from './loudness.mjs';
import { easedBy, slowed, slowedBy, stretch } from './pace.mjs';
import { readReel, REEL_FILES, reelFile } from './reel-file.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/** The speech engines npm run voices runs itself, and each one's own settings. */
export const ENGINES = {
  pocket: { name: 'Pocket TTS', script: 'pocket_speak.py', voice: 'peter_yearsley' },
  kokoro: { name: 'Kokoro', script: 'kokoro_tts.py', voice: 'bm_george', speed: 0.92, lang: 'en-gb' },
  // Speechify's voices, read by its API (speakSpeechify): English only, and paid for by the letter
  speechify: { name: 'Speechify', voice: 'imogen_32', model: 'simba-3.5' }
};
export const DEFAULTS = { engine: 'pocket', bitrate: '48k', threads: 2 };
/** The bitrate of a recording that is only levelled: more than it had, as it is squeezed a second time. */
const RELEVELLED = '64k';

/** The languages Pocket TTS speaks, as it names them (its --lang). Each but English is a model of its own, fetched the first time it is used. */
export const POCKET_LANGUAGES = ['english', 'french', 'german', 'spanish', 'italian', 'portuguese', 'dutch'];

/** Kokoro's voices are named like bm_george or af_heart; Pocket TTS's like peter_yearsley. */
const KOKORO_VOICE = /^[a-z][fm]_[a-z]+$/;

/** Whether a recording by `settings` is one of those that were brought to a calm pace (pace.mjs) from 26 to 31 Dec 2026: English, by a narrator with no speed of their own to set. */
const paced = ({ engine, lang }) => (engine === 'pocket' && !lang) || engine === 'speechify';
/** Whether a recording by `settings` is brought to a calm pace still: a line of a reel that was, and of no other (paceFor). */
export const calmed = (settings) => paced(settings) && settings.pace !== 'natural';

/**
 * The file name a clip gets: the same words, the same narrator, the same loudness and the same pace always give the same name. `loud` null
 * names the one it had before every narrator was brought to one loudness (24 Dec 2026), `plain` false the one a line with a plain number
 * in it had before Pocket TTS was given those in words (25 Dec 2026) and 'numbers' the one a line with a website's address in it had before it was given that so (29 Dec 2026), and `calm` false the one it had before it was brought to a calm pace (26 Dec 2026).
 * Where `pace` is 'natural' it is as whoever read it did, as every new reel is since 31 Dec 2026 (paceFor), and has a name that says so.
 */
export function clipFile(text, { engine, voice, speed, lang, model, pace = 'calm' }, loud = LOUD, plain = true, calm = loud !== null) {
  // Kokoro and --command clips keep the names they had before there was a choice of engine
  // (and Pocket TTS's English clips the names they had before it spoke anything else)
  const narrator = engine === 'pocket' ? `pocket|${voice}${lang ? `|${lang}` : ''}` : engine === 'speechify' ? `speechify|${voice}|${model}` : `${voice}|${speed}|${lang}`;
  return createHash('sha256').update(`${narrator}|${given(text, { engine, lang }, plain)}${loud === null ? '' : `|${loud} LUFS`}${calm && paced({ engine, lang }) ? `|${pace}` : ''}`).digest('hex').slice(0, 16) + '.mp3';
}

/** How many times as long the recording of `text` that lasts `seconds` is to last by `settings`: as the rest of a calm reel, else only where it races, and never where another speed was asked for (pace.mjs). */
export const longerBy = (settings, text, seconds) => (calmed(settings) ? slowedBy : paced(settings) ? easedBy : () => 1)(text, seconds);

/** The names that a recording of `text` by `by` had before today's, the newest first, where it was given the same words to read (`plain`): as loud as the rest, and then as it was read. */
export const asItWas = (text, by, plain = true) => [clipFile(text, by, LOUD, plain, false), clipFile(text, by, null, plain)].filter((file) => file !== clipFile(text, by, LOUD, plain));

/** Every name a recording of `text` by `by` may have had before today's (clipFile). */
export const namesBefore = (text, by) => [...new Set([...asItWas(text, by), ...['numbers', false].flatMap((plain) => [clipFile(text, by, LOUD, plain), ...asItWas(text, by, plain)])])].filter((file) => file !== clipFile(text, by));

/** Every name a recording of `text` by `by` may have or have had, at its natural pace and at the calm one: for whoever asks by one that is not today's. */
export const everyName = (text, by) => [...new Set([{ ...by, pace: 'natural' }, { ...by, pace: 'calm' }].flatMap((one) => [clipFile(text, one), ...namesBefore(text, one)]))];

/** Whether `clip` has the name a recording by `by` has at `pace`, whatever its numbers were given as (clipFile). */
export const isAt = (clip, by, pace) => Boolean(clip?.file) && [true, 'numbers', false].some((plain) => clip.file === clipFile(clip.text, { ...by, pace }, LOUD, plain));

/** Whether what `manifest` lists was read at its narrator's own pace, as every new reel is since 31 Dec 2026. */
export const ownPace = (manifest) => paced(manifest ?? {}) && (manifest.clips ?? []).some((clip) => isAt(clip, manifest, 'natural'));

/**
 * `settings` with the pace a reel that has `clips` is read at. A new one is read at its narrator's own (31 Dec 2026), but for a line that races. One with a line that was brought to a calm pace has every line so,
 * a changed one too: a line at 190 words a minute beside one at 150 makes anybody jump.
 */
export function paceFor(settings, clips = []) {
  return paced(settings) ? { ...settings, pace: clips.some((clip) => isAt(clip, settings, 'calm')) ? 'calm' : 'natural' } : settings;
}

/** `text` as the voice of `settings` is given it. */
const given = (text, { engine, lang }, plain = true) => (stumbles({ engine, lang }) ? asRead(text, { plain: Boolean(plain) && engine === 'pocket', sites: plain === true && engine === 'pocket' }) : text);

/** Whether the voice of `settings` stumbles over figures and addresses, so that they are put in words for it (asRead): in English, and never Speechify's, who say 999 and £212.40 right as they are written (listened to on 24 Dec 2026). */
const stumbles = ({ engine, lang }) => engine !== 'speechify' && (!lang || /^en/i.test(lang));

/** The narrator a manifest says its clips were recorded with, or null when it was --command or unknown. */
function recordedWith(manifest) {
  const { engine, voice, speed, lang, model } = manifest ?? {};
  if (typeof voice !== 'string' || voice.startsWith('command: ')) return null;
  if (engine === 'speechify') return typeof model === 'string' ? { engine, voice, model } : null;
  if (engine === 'pocket') return { engine, voice, ...(POCKET_LANGUAGES.includes(lang) && lang !== 'english' ? { lang } : {}) };
  if ((engine ?? 'kokoro') === 'kokoro' && speed > 0 && typeof lang === 'string') return { engine: 'kokoro', voice, speed, lang };
  return null;
}

/**
 * Works out who narrates. `options` are the command line's --engine, --voice, --speed, --lang
 * and --command (each undefined when not given). Without them a reel keeps the narrator its
 * manifest says it was recorded with, so recording one changed line never changes the voice;
 * a new reel gets Pocket TTS's peter_yearsley. A Kokoro voice name picks Kokoro by itself.
 * For Pocket TTS, --lang is the language the words are in (POCKET_LANGUAGES); a reel keeps that too.
 */
export function narrator(options, manifest = null) {
  const { engine: wanted, voice, speed } = options;
  const lang = options.lang?.trim().toLowerCase();   // "French" is french
  const command = options.command?.trim();
  if (command !== undefined) {
    if (!command.includes('{out}')) {
      throw new Error('--command needs {out} where the audio file should go, for example: --command "piper --model voice.onnx --output_file {out}"');
    }
    if (wanted || voice || speed || lang) throw new Error('--command names its own voice, so it cannot go with --engine, --voice, --speed or --lang.');
    // another engine has no voice or speed of ours: the command itself names the voice
    return { voice: `command: ${command}`, speed: 1, lang: 'any' };
  }
  if (wanted && !ENGINES[wanted]) throw new Error(`--engine must be ${Object.keys(ENGINES).join(' or ')}, or use --command for any other speech engine.`);
  const before = recordedWith(manifest);
  const engine = wanted ?? (voice ? (KOKORO_VOICE.test(voice) ? 'kokoro' : 'pocket') : before?.engine ?? DEFAULTS.engine);
  const base = before?.engine === engine && !voice ? before : ENGINES[engine];
  if (engine === 'speechify') {
    if (speed || lang) throw new Error('Speechify reads English here, at its own pace: it takes no --speed or --lang.');
    return { engine, voice: voice ?? base.voice, model: base.model };
  }
  if (engine === 'pocket') {
    if (speed) throw new Error('Pocket TTS has no --speed. That is for Kokoro: add --engine kokoro.');
    if (lang !== undefined && !POCKET_LANGUAGES.includes(lang)) throw new Error(`--lang must be one of ${POCKET_LANGUAGES.join(', ')} for Pocket TTS.`);
    // English is Pocket TTS's own language and is not named, so its clips and manifests are as they always were
    const language = lang ?? base.lang;
    return { engine, voice: voice ?? base.voice, ...(language && language !== 'english' ? { lang: language } : {}) };
  }
  const settings = { engine, voice: voice ?? base.voice, speed: speed === undefined ? base.speed : Number(speed), lang: lang ?? base.lang };
  if (!(settings.speed > 0)) throw new Error('--speed must be a number above 0, for example 0.92');
  return settings;
}

/** True for a clip file this tool named, as opposed to a recording someone added by hand. */
export const isMadeClip = (file) => /^[0-9a-f]{16}\.mp3$/.test(file);

/**
 * Works out what to record. Returns { by, clips, todo, evener, stale }:
 *   by     `settings`, with the pace this reel is read at (paceFor): its narrator's own, or a calm one where it has a line at that already, and not `all` are read again
 *   clips  the manifest's new clip list, one per distinct line, in scene order
 *   todo   the clips that still need recording
 *   evener { clip, from, by, seconds } for each recorded before every narrator was as loud as the next: only levelled, and made `by` times as long (longerBy), from the file `from`, and not read again
 *   stale  MP3 files this tool made that nothing uses any more
 * A line with a recording someone added themselves (any other file name) keeps it, even
 * with `all`, and such files are never cleared away.
 */
export function planClips(scenes, settings, { manifest = null, existing = [], all = false } = {}) {
  const known = new Map((manifest?.clips ?? []).map((c) => [c.file, c]));
  const ownVoice = new Map((manifest?.clips ?? []).filter((c) => c?.file && !isMadeClip(c.file) && existing.includes(c.file) && c.seconds > 0).map((c) => [c.text, c]));
  const how = paceFor(settings, all ? [] : manifest?.clips), clips = [], todo = [], evener = [], seen = new Set();
  for (const scene of scenes) {
    if (seen.has(scene.say)) continue;
    seen.add(scene.say);
    const own = ownVoice.get(scene.say);
    if (own) { clips.push({ text: scene.say, file: own.file, seconds: own.seconds }); continue; }
    const file = clipFile(scene.say, how);
    const prev = known.get(file);
    if (!all && prev && existing.includes(file) && prev.seconds > 0) {
      clips.push({ text: scene.say, file, seconds: prev.seconds, ...(prev.said ? { said: prev.said } : {}) });
    } else {
      const from = all ? undefined : [...(calmed(how) ? [clipFile(scene.say, { ...how, pace: 'natural' })] : []), ...asItWas(scene.say, how)].find((name) => existing.includes(name) && known.get(name)?.seconds > 0), was = known.get(from);
      const clip = { text: scene.say, file, seconds: 0 };
      clips.push(clip);
      if (was) {
        const by = longerBy(how, scene.say, was.seconds), { seconds, said } = slowed(was, by);
        evener.push({ clip, from, by, seconds, ...(said ? { said } : {}) });
      }
      else todo.push(clip);
    }
  }
  const used = new Set(clips.map((c) => c.file));
  const stale = existing.filter((f) => isMadeClip(f) && !used.has(f));
  return { by: how, clips, todo, evener, stale };
}

/**
 * Finds the reel folder from a name ("my-reel") or a path ("reels/my-reel", ".../reel.js" or
 * ".../reel.json"), for `npm run <tool>`. Throws, saying what there is, if there is no reel there.
 */
export function reelDir(arg, tool = 'voices') {
  if (!arg) throw new Error(`Which reel? For example: npm run ${tool} what-is-pixelreel`);
  const named = REEL_NAME.test(arg) && !existsSync(arg);
  const full = resolve(arg);
  const dir = named ? join(ROOT, 'reels', arg) : REEL_FILES.includes(basename(full)) ? dirname(full) : full;
  if (reelFile(dir)) return dir;
  if (!named) throw new Error(`There is no reel.js or reel.json in ${dir}.`);
  const reels = readdirSync(join(ROOT, 'reels'), { withFileTypes: true }).filter((d) => d.isDirectory() && reelFile(join(ROOT, 'reels', d.name))).map((d) => d.name).sort();
  throw new Error(`There is no reel called "${arg}" in reels/. The reels there are: ${reels.join(', ')}. To start one: npm run new ${arg}`);
}

export function findPython() {
  if (process.env.PIXELREEL_PYTHON) return process.env.PIXELREEL_PYTHON;
  const venv = join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  return existsSync(venv) ? venv : 'python3';
}

const foundFfmpeg = new Map();   // by where it was looked for: the service looks for every reel, and starting ffmpeg to see holds it up

export function findFfmpeg() {
  const where = `${process.env.FFMPEG}|${process.env.PATH}`;
  if (!foundFfmpeg.has(where)) foundFfmpeg.set(where, lookForFfmpeg());
  return foundFfmpeg.get(where);
}

function lookForFfmpeg() {
  const candidates = [process.env.FFMPEG, 'ffmpeg', join(homedir(), '.local', 'bin', 'ffmpeg')].filter(Boolean);
  const found = candidates.find((c) => spawnSync(c, ['-version'], { stdio: 'ignore' }).status === 0);
  if (!found) throw new Error('ffmpeg is needed to make the MP3s. Install it (for example: sudo apt install ffmpeg, or brew install ffmpeg), or set FFMPEG to its path.');
  return found;
}

/**
 * Runs ffmpeg with `args`, and gives how many bytes it wrote to its output. Never in the way of whatever else is going on: the
 * service records several reels at once, and answers everybody's pages meanwhile. Throws, after `failed`, what it said if it could not, or not `within` its time.
 */
function runFfmpeg(ffmpeg, args, failed, within = FFMPEG_MS) {
  return new Promise((ok, fail) => {
    const child = spawn(ffmpeg, ['-loglevel', 'error', ...args], { stdio: ['ignore', 'pipe', 'pipe'], ...ending(within) });
    let bytes = 0, said = '';
    child.stdout.on('data', (data) => { bytes += data.length; });
    child.stderr.on('data', (data) => { said += data; });
    child.on('error', (err) => fail(new Error(`${failed}: ${err.message}`)));
    child.on('close', (code) => (code === 0 ? ok(bytes) : fail(new Error(`${failed}: ${code === null ? 'it did not end by itself' : said.trim()}`))));
  });
}

/** Writes recording `was` to `to` as loud as the rest (loudness.mjs) and `by` times as long (pace.mjs): one made before every narrator was so. Gives how loud it was, or null where that could not be told, and only its pace is changed. */
export async function evened(was, to, by = 1) {
  const ffmpeg = findFfmpeg(), loud = await loudnessOf(ffmpeg, was), how = [stretch(by), levelled(loud)].filter(Boolean);
  if (how.length) await runFfmpeg(ffmpeg, ['-y', '-i', was, '-af', how.join(','), '-ac', '1', '-b:a', RELEVELLED, to], `ffmpeg could not even ${was}`);
  else copyFileSync(was, to);
  return loud;
}

/** How long an audio file lasts, in seconds, worked out by decoding it with ffmpeg. */
export async function audioSeconds(ffmpeg, file, within) {
  const bytes = await runFfmpeg(ffmpeg, ['-i', file, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], `ffmpeg could not read ${file}`, within);
  return Math.round((bytes / 32000) * 100) / 100;   // 16000 two-byte samples a second
}

/**
 * Runs another speech engine once per line: `command` gets the words on its standard input
 * and must write an audio file where {out} says. Calls onDone(wav) as each finishes.
 */
export function speakWithCommand(lines, command, onDone) {
  for (const { text, wav } of lines) {
    const r = spawnSync(command.replaceAll('{out}', `"${wav}"`), { shell: true, input: text, stdio: ['pipe', 'inherit', 'inherit'] });
    if (r.error) throw new Error(`Could not run the speech command (${r.error.message}).`);
    if (r.status !== 0) throw new Error(`The speech command stopped with exit code ${r.status} on "${text.slice(0, 40)}...".`);
    if (!existsSync(wav)) throw new Error(`The speech command finished but wrote nothing at {out}. It must save its audio where {out} says.`);
    onDone(wav);
  }
}

/** A line Speechify could not read: no key, turned away (its allowance used up, say), or no answer in time. Whoever records may have another narrator read the reel instead. */
export class SpeechifyError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SpeechifyError';
  }
}

/** A line read in less than this many seconds a letter was cut short: the fastest whole one of Speechify's took 0.059. A line of a word or two is too short to tell by. */
const CUT_SHORT = 0.03, TELLS = 20;

/**
 * What is wrong with the `sound` (a WAV) that came back for `text`, or null where there is a voice in it: no sound at all, silence from end to end, or a line that stops at its beginning.
 * Any of them was kept as good, and a reel had a line with nobody reading it, or could not be made at all (25 Dec 2026). A WAV of a kind this cannot read is taken as it is.
 */
export function noVoiceIn(sound, text) {
  if (sound.length < 12 || sound.toString('latin1', 0, 4) !== 'RIFF' || sound.toString('latin1', 8, 12) !== 'WAVE') return 'what is no sound';
  let each = null, bits = 0, format = 0;
  for (let at = 12; at + 8 <= sound.length;) {
    const name = sound.toString('latin1', at, at + 4), size = sound.readUInt32LE(at + 4), from = at + 8;
    if (name === 'fmt ' && from + 16 <= sound.length) { format = sound.readUInt16LE(from); each = sound.readUInt32LE(from + 8); bits = sound.readUInt16LE(from + 14); }
    if (name === 'data') {
      const samples = sound.subarray(from, size ? Math.min(sound.length, from + size) : sound.length);   // one sent as it is made says it is as long as can be, or nothing yet
      if (!each) return null;
      if (!samples.length || (format === 1 && bits === 16 && samples.every((byte) => byte === 0))) return 'silence';
      return text.length >= TELLS && samples.length / each < CUT_SHORT * text.length ? 'a line cut short' : null;
    }
    at = from + size + (size % 2);
  }
  return 'silence';
}

/** Where Speechify's API reads a line aloud (docs.speechify.ai, "Create speech"). */
export const SPEECHIFY_SPEECH = 'https://api.sws.speechify.com/v1/audio/speech';

/** What asks for real: a test puts a stand-in in its place, which spends nothing. */
const REAL_FETCH = globalThis.fetch;
/** The letters this run has asked Speechify for. */
let usedHere = 0;

/** The letters a month Speechify's account has, which the live site's own reels come out of. */
export const SPEECHIFY_MONTH = 333_000;

/**
 * STOP, if you are about to read a lot of lines with Speechify from your own computer: the live site shares the account. On 30 Dec 2026 a lot of 24,000 letters used up
 * the month's last, and every new reel on the site was read by Peter until it was renewed. The site's log says only what the site used, and no API call says what is left:
 * the account's own page does. So anywhere but in the service itself this refuses, unless PIXELREEL_SPEECHIFY_LEFT says what that page shows today, and unless half the month
 * would still be left for visitors after `letters` more. What this run has asked for
 * already is taken off it; what an earlier run used is not, so look at that page again before each. Never put a guess there: have Peter read it (--engine pocket), or wait for the renewal. Null where it may be read, else why not.
 */
export function keptForVisitors(letters, env = process.env, used = usedHere) {
  if (env.K_SERVICE) return null;   // the service on Cloud Run: a visitor's own reel
  const said = String(env.PIXELREEL_SPEECHIFY_LEFT ?? '').replaceAll(',', '').trim(), half = SPEECHIFY_MONTH / 2;
  if (!/^\d+$/.test(said)) return `the live site shares Speechify's letters, so none are used from here: PIXELREEL_SPEECHIFY_LEFT is to say how many its account page shows as left today, never a guess. Peter costs nothing (--engine pocket)`;
  const left = Number(said) - used - letters;
  return left >= half ? null : `${letters} letters would leave ${Math.max(0, left)} of the month's ${SPEECHIFY_MONTH}, and half are kept for the live site's visitors. Peter costs nothing (--engine pocket)`;
}

/**
 * The language asked of a voice whose own is not English, by Speechify's name for the voice. Left out, a Speechify voice
 * reads numbers in its own: asked plainly, its Filipino and Mexican voices read "45 minutes" in Tagalog and in Spanish
 * (measured 18 Dec 2026). Asked for English, each still reads in its own accent, if a milder one.
 */
export const SPEECHIFY_LANGUAGE = {
  mihika: 'en-IN',
  ...Object.fromEntries(['isabelle-agent', 'augustin-agent', 'katharina-agent', 'benedikt-agent', 'iness', 'unai', 'gabi-agent', 'fidel-agent',
    'rosanna', 'salvatore', 'leticia-agent', 'thiago', 'madalena', 'gaspar', 'merel', 'wout', 'iga', 'kajetan', 'ebba', 'arvid', 'vasilisa',
    'tikhon', 'aseel', 'ismail', 'zeynep', 'mustafa', 'tsumugi', 'saku', 'yun-seul', 'do-yun', 'thoa', 'trinh', 'mayumi', 'bayani'].map((voice) => [voice, 'en']))
};

/**
 * How long one line may take Speechify, in ms, before it is asked for once more beside the first asking, whichever comes first being taken, and as long again before
 * both are given up on: it takes about a second. At 30 seconds and no second asking, one line that never came left whoever was listening in silence for that long, and then Peter began (25 Dec 2026).
 */
const SPEECHIFY_PATIENCE = 8_000;

/**
 * How long a whole reel may take Speechify, in ms: SPEECHIFY_LINE_MS a line, and SPEECHIFY_REEL_MS at the least, before it is
 * given up on and read by another narrator. On live a line took 0.8 s (half of them less) and a whole reel at most 1.9 s a
 * line (126 reels, 5 days to 18 Dec 2026). Slow but answering, 20 s a line, a 5-line reel took 100 s and a 10-line one would
 * take over 3 minutes, played in bursts, and never went to Peter, as no one line took 30 s (outside services hunt F8, 18 Dec 2026).
 */
export const SPEECHIFY_LINE_MS = 6_000, SPEECHIFY_REEL_MS = 30_000;
/**
 * When Speechify says too much was asked of it at once (429): the longest it may say to wait, in ms, for the line to be
 * asked for again (longer is its allowance, not the moment); the most a line waits so in all before it is given up on; and
 * the most that is added to each wait at random, so readers turned away together do not ask again together.
 */
const SPEECHIFY_WAIT = 10_000, SPEECHIFY_WAITING = 20_000, SPEECHIFY_SPREAD = 1_500;

/**
 * How long, in ms, before a line is asked for again each time something in front of Speechify's voices stumbles over it: a 5xx, a
 * 403 that is a web server's own page (its real refusals are words of its own), or a line that dropped. On 23 Dec 2026 it was about
 * one line in twelve, at random, whichever the voice, each read when asked for again; given up on at the first, two reels in a row asked for in
 * Harper's voice were read by Peter.
 */
export const SPEECHIFY_AGAIN = [250, 750, 1_500];

/** How many lines are asked of Speechify at once, and how far apart, in ms, once it has said it will take no more for now: its plan's rate. */
export const SPEECHIFY_AT_ONCE = 2, SPEECHIFY_GAP = 1_000;

/**
 * Turns at Speechify for every reel read by one program, as its limits are for the whole account: measured 18 Dec 2026,
 * it takes 10 lines at once and then one a second (its answers' ratelimit-remaining says how many more it will take now),
 * and three reels read side by side, each asking as soon as it could, were turned away again and again until about 1
 * reel in 12 gave up and went to Peter. So no more than `atOnce` lines are asked for at once, in the order asked, and once
 * Speechify says it has no more room (an answer's ratelimit-remaining of none, or a 429), they go one `gap` apart, or
 * after as long as a 429 said, until it says there is room again.
 */
export class SpeechifyTurns {
  constructor({ atOnce = SPEECHIFY_AT_ONCE, gap = SPEECHIFY_GAP, now = Date.now, sleep = (ms) => new Promise((ok) => { setTimeout(ok, ms); }) } = {}) {
    Object.assign(this, { atOnce, gap, now, sleep });
    this.asking = 0;          // lines asked for and not yet answered, or waiting for their moment
    this.waiting = [];        // lines waiting for one of those to be answered, in the order asked
    this.out = 0;             // lines asked for and not yet answered
    this.room = Infinity;     // how many more Speechify will take now, as its last answer said, less those asked for since
    this.next = 0;            // with no room, when the next line may be asked for
  }

  /**
   * Resolves once a line may be asked for, with what to call once its answer is in: done(headers) with the answer's
   * headers, or done(null, wait) with how long, in ms, a 429 said to wait.
   */
  async turn() {
    if (this.asking < this.atOnce) this.asking++;
    else await new Promise((ok) => { this.waiting.push(ok); });   // handed its turn by the line before
    if (this.room <= 0) {
      const at = Math.max(this.now(), this.next);
      this.next = at + this.gap;
      if (at > this.now()) await this.sleep(at - this.now());
    }
    this.room--;
    this.out++;
    let over = false;
    return (headers, wait = 0) => {
      if (over) return;
      over = true;
      this.out--;
      const left = headers?.get?.('ratelimit-remaining');
      if (wait) [this.room, this.next] = [0, Math.max(this.next, this.now() + wait)];
      // what it says it will take, less the lines on their way to it, which it may not have counted yet
      else if (headers) this.room = left == null || !Number.isFinite(Number(left)) ? Infinity : Number(left) - this.out;
      if (this.room <= 0 && !wait) this.next = Math.max(this.next, this.now() + this.gap);
      const next = this.waiting.shift();
      if (next) next();
      else this.asking--;
    };
  }
}

/** The turns every reel read by this program takes (speakSpeechify). */
const SPEECHIFY_TURNS = new SpeechifyTurns();

/**
 * Has Speechify read `lines` ([{ text, wav }]) one after another, writing each as a WAV file where
 * it says, and calling onDone(wav, seconds, { characters }) as each is written: `characters` is what
 * Speechify counted to bill for it. The key is PIXELREEL_SPEECHIFY_KEY. Its limits are for a whole account, and several
 * reels are read side by side, so each line waits its turn (SpeechifyTurns); told that too much was asked of it at once
 * all the same (by another program on the same account, say), it waits as long as it is told and a little more, at random,
 * and asks again, as a rush is no reason for somebody else's voice; nor is one stumble (SPEECHIFY_AGAIN). Throws a SpeechifyError if a line cannot be read,
 * having told onDone of the lines before it, and if the whole reel takes longer than `perLine` ms a line (SPEECHIFY_LINE_MS),
 * and `least` ms at the least (SPEECHIFY_REEL_MS): Speechify slow but answering.
 */
export async function speakSpeechify(lines, { voice, model }, onDone, { key = process.env.PIXELREEL_SPEECHIFY_KEY, fetch: get = globalThis.fetch, patience = SPEECHIFY_PATIENCE, perLine = SPEECHIFY_LINE_MS, least = SPEECHIFY_REEL_MS, turns = SPEECHIFY_TURNS, random = Math.random, now = Date.now } = {}) {
  if (!key) throw new SpeechifyError('there is no key for Speechify (PIXELREEL_SPEECHIFY_KEY)');
  const kept = get === REAL_FETCH ? keptForVisitors(lines.reduce((sum, { text }) => sum + text.length, 0)) : null;
  if (kept) throw new SpeechifyError(kept);
  if (get === REAL_FETCH) usedHere += lines.reduce((sum, { text }) => sum + text.length, 0);
  const most = Math.max(least, lines.length * perLine), by = now() + most;
  let read = 0;
  const tooSlow = () => new SpeechifyError(`Speechify was too slow: ${read} of ${lines.length} ${lines.length === 1 ? 'line' : 'lines'} in ${most / 1000} seconds`);
  /** One asking for `text`. With `onSlow`, told where nothing has come in `patience`, it has as long again; `stop` ends it, as where another asking has it. */
  const ask = async (text, { onSlow = null, stop = null } = {}) => {
    const done = await turns.turn(), most = onSlow ? 2 * patience : patience;
    let headers = null, wait = 0;
    const left = by - now();
    if (left <= 0 || stop?.aborted) {
      done(null);
      throw tooSlow();
    }
    // a timer of its own, not AbortSignal.timeout: that one's never keeps Node waiting, so with nothing
    // else to wait on (a socket never opened) Node 22 would end before the line was given up on.
    // A line has as long as is left of the reel's time, if that is less than its own
    const giveUp = new AbortController(), late = left < most;
    const timer = setTimeout(() => giveUp.abort(late ? tooSlow() : new DOMException('The operation timed out.', 'TimeoutError')), Math.min(most, left)), slow = onSlow ? setTimeout(onSlow, patience) : null;
    stop?.addEventListener('abort', () => giveUp.abort(), { once: true });
    try {
      const res = await get(SPEECHIFY_SPEECH, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ input: text, voice_id: voice, model, audio_format: 'wav', language: SPEECHIFY_LANGUAGE[voice] }),
        signal: giveUp.signal
      });
      headers = res.headers;
      if (!res.ok) {
        // its error says why (an allowance used up, a voice it does not have) in a word or two: never the key
        const body = await res.json().catch(() => null), said = body?.error?.code ?? body?.error?.message ?? body?.message;
        const stumbled = res.status >= 500 || (res.status === 403 && (!body || /^\s*<html/i.test(body.error?.message ?? '')));
        const after = Number(res.headers?.get?.('retry-after')) * 1000;   // only with one, and soon, is it the moment, not the month's allowance, that is full
        if (res.status === 429 && after > 0 && after <= SPEECHIFY_WAIT) wait = after + Math.round(random() * SPEECHIFY_SPREAD);
        throw Object.assign(new SpeechifyError(`Speechify said ${res.status}${typeof said === 'string' ? ` (${said.slice(0, 80)})` : ''}`), { status: res.status, stumbled, ...(wait ? { wait } : {}) });
      }
      return await res.json();
    } catch (err) {
      const none = err.name === 'TimeoutError', gone = giveUp.signal.aborted;
      throw err instanceof SpeechifyError ? Object.assign(err, { gone }) : Object.assign(new SpeechifyError(`Speechify did not answer (${none ? `nothing in ${2 * patience / 1000} seconds, asked twice` : err.message})`), { stumbled: !none, gone });
    } finally {
      clearTimeout(timer);
      clearTimeout(slow);
      done(wait ? null : headers, wait);
    }
  };
  /**
   * What comes for `text`, and how many askings for it were `lost`: where nothing has come in `patience` it is asked for once more, and the first is still listened for. Giving
   * that up lost whoever had chosen her for an answer that took nine seconds. One that was lost may be billed for all the same, so it is counted.
   */
  const asked = (text) => new Promise((ok, fail) => {
    const stops = [new AbortController(), new AbortController()];
    let out = 0, lost = 0;
    const send = (i, more = {}) => {
      out++;
      ask(text, { ...more, stop: stops[i].signal }).then((answer) => {
        stops[1 - i].abort();
        ok({ answer, lost: lost + out - 1 });
      }, (err) => {
        if (err.gone) lost++;
        if (!--out) fail(Object.assign(err, { lost }));
      });
    };
    send(0, { onSlow: () => send(1) });
  });
  /** One line's sound with a voice in it, asked for once more where there was none, and { characters } with all that was billed for it, which a line given up on says too (`billed`). */
  const voiced = async (text) => {
    let characters = 0;
    try {
      for (let goes = 1; ; goes++) {
        let answer, stumbles = 0;
        for (let waited = 0; answer === undefined;) {
          try {
            const came = await asked(text);
            characters += came.lost * text.length;
            ({ answer } = came);
          } catch (err) {
            characters += err.lost * text.length;
            if (err.stumbled && stumbles < SPEECHIFY_AGAIN.length) {
              await turns.sleep(SPEECHIFY_AGAIN[stumbles++]);
              continue;
            }
            if (!err.wait || (waited += err.wait) > SPEECHIFY_WAITING) throw err;   // its turn waits as long as it was told
          }
        }
        const none = typeof answer?.audio_data !== 'string' || !answer.audio_data;
        characters += Number(answer?.billable_characters_count) || (none ? 0 : text.length);
        const sound = none ? null : Buffer.from(answer.audio_data, 'base64'), wrong = none ? 'no audio' : noVoiceIn(sound, text);
        if (!wrong) return { sound, characters, marks: answer.speech_marks?.chunks };
        if (goes === 2) throw new SpeechifyError(`Speechify sent ${wrong}, twice`);
      }
    } catch (err) {
      throw Object.assign(err, { billed: characters });
    }
  };
  for (const { text, wav } of lines) {
    const { sound, characters, marks } = await voiced(text);
    writeFileSync(wav, sound);
    await onDone(wav, undefined, { characters, marks });
    read++;
  }
}

/** Runs Pocket TTS or Kokoro over `lines` ([{ text, wav }]), calling onDone(wav, seconds) as each finishes. */
export function speak(lines, settings, threads, onDone) {
  if (settings.engine === 'speechify') return speakSpeechify(lines, settings, onDone);
  const engine = ENGINES[settings.engine];
  const modelDir = process.env.KOKORO_HOME || join(ROOT, 'models');
  const job = settings.engine === 'kokoro'
    ? { model: join(modelDir, 'kokoro-v1.0.onnx'), voices: join(modelDir, 'voices-v1.0.bin'), voice: settings.voice, speed: settings.speed, lang: settings.lang, threads, lines }
    : { voice: settings.voice, threads, lines, ...(settings.lang ? { language: settings.lang } : {}) };
  return new Promise((ok, fail) => {
    const child = spawn(findPython(), [join(ROOT, 'scripts', engine.script)], { stdio: ['pipe', 'pipe', 'inherit'] });
    child.on('error', (err) => fail(new Error(`Could not start Python (${err.message}). Run scripts/setup-voices.sh, or set PIXELREEL_PYTHON.`)));
    let failed = null;
    createInterface({ input: child.stdout }).on('line', (line) => {
      let r;
      try { r = JSON.parse(line); } catch { console.log(line); return; }
      try { onDone(r.wav, r.seconds); } catch (err) { failed ??= err; child.kill(); }
    });
    child.on('close', (code) => {
      if (failed) fail(failed);
      else if (code === 0) ok();
      else fail(new Error(`${engine.name} stopped with exit code ${code}; see the message above.`));
    });
    // a Python that stops at once closes its end first: the exit code above says so, rather than an EPIPE that would stop the service
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(job));
  });
}

/**
 * Records the clips a reel needs. `args` are the command line arguments after npm run voices.
 * `onClip(clip, { done, of })` is told as each clip is recorded: the clip ({ text, file,
 * seconds }), and how many are done of how many there are to record. `speaker(lines,
 * settings, threads, onDone)` does the speaking in place of a Python started for this run,
 * for a caller that keeps a voice loaded (service/voice.mjs). `had` is for lines the folder has in another voice, which whoever is listening has
 * had: 'last' reads those again after all the rest, 'left' leaves them as they are, for a reading to come. `words` shows the start of each line beside its file, for whoever
 * records a reel at a terminal; the service's log never has them, as they are what somebody's letter says.
 */
export async function main(args = process.argv.slice(2), { log = console.log, onClip = () => {}, speaker = speak, words = false, had = null } = {}) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      engine: { type: 'string' },
      voice: { type: 'string' },
      speed: { type: 'string' },
      lang: { type: 'string' },
      bitrate: { type: 'string', default: DEFAULTS.bitrate },
      threads: { type: 'string', default: process.env.THREADS || String(DEFAULTS.threads) },
      command: { type: 'string' },
      all: { type: 'boolean', default: false }
    }
  });
  const dir = reelDir(positionals[0]);
  const audioDir = join(dir, 'audio');
  const manifestPath = join(audioDir, 'manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
  const settings = narrator(values, manifest);
  const command = settings.engine ? null : values.command.trim();

  const reel = await readReel(dir);
  mkdirSync(audioDir, { recursive: true });
  const { by: how, clips, todo, evener, stale } = planClips(reel.scenes, settings, { manifest, existing: readdirSync(audioDir), all: values.all });
  if (had) {
    const by = new Map((manifest?.clips ?? []).filter((c) => c?.text && c.seconds > 0 && stale.includes(c.file)).map((c) => [c.text, c])), again = todo.filter((c) => by.has(c.text));
    todo.splice(0, todo.length, ...todo.filter((c) => !by.has(c.text)), ...(had === 'last' ? again : []));
    if (had === 'left') for (const clip of again) { Object.assign(clip, by.get(clip.text)); stale.splice(stale.indexOf(clip.file), 1); }
  }

  const save = (list, header = settings) => {
    writeFileSync(manifestPath, JSON.stringify({ ...header, clips: list }, null, 2) + '\n');
  };
  let billed = 0;   // the letters Speechify counted, to pay for
  if (todo.length) {
    const ffmpeg = findFfmpeg();
    const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-'));
    const byWav = new Map(todo.map((c, i) => [join(tmp, `${i}.wav`), c]));
    const lines = [...byWav].map(([wav, c]) => ({ text: given(c.text, settings), wav }));
    let done = 0;
    const encodeOne = async (wav, seconds, { characters = 0, marks = null } = {}) => {
      billed += characters;
      const clip = byWav.get(wav);
      const level = levelled(await loudnessOf(ffmpeg, wav));   // no narrator is quieter than the next
      const took = seconds ?? await audioSeconds(ffmpeg, wav), by = longerBy(how, clip.text, took), filters = [stretch(by), level].filter(Boolean);   // and no line races
      // when each of its words is said: as whoever read it says, or as it is heard, while it is encoded
      const told = wordTimes(clip.text, marks), listened = told ? null : speechIn(ffmpeg, wav);
      await runFfmpeg(ffmpeg, ['-y', '-i', wav, ...(filters.length ? ['-af', filters.join(',')] : []), '-ac', '1', '-b:a', values.bitrate, join(audioDir, clip.file)], `ffmpeg could not encode ${clip.file}`);
      const said = told ?? heardTimes(clip.text, await listened);
      Object.assign(clip, slowed({ seconds: took, ...(said ? { said } : {}) }, by));
      log(`  ${clip.file}  ${clip.seconds.toFixed(1)}s${words ? `  "${clip.text.slice(0, 60)}${clip.text.length > 60 ? '...' : ''}"` : ''}`);
      onClip(clip, { done: ++done, of: todo.length, characters });
    };
    // one line after another, in the order they were spoken, while the next is spoken; a speaker may wait for its line or go on
    let encoded = Promise.resolve();
    const encode = (...line) => {
      encoded = encoded.then(() => encodeOne(...line));
      encoded.catch(() => {});   // thrown below, once the speaker is done
      return encoded;
    };
    log(`Recording ${todo.length} of ${clips.length} ${clips.length === 1 ? 'clip' : 'clips'} with ${command ? 'your speech command' : `${ENGINES[settings.engine].name}, voice ${settings.voice}${settings.engine === 'pocket' && settings.lang ? `, in ${settings.lang}` : ''}`}...`);
    try {
      if (command) speakWithCommand(lines, command, (wav) => encode(wav));
      else await speaker(lines, settings, Number(values.threads) || DEFAULTS.threads, encode);
      await encoded;
    } catch (err) {
      await encoded.catch(() => {});   // a line spoken before the speaker failed is kept
      // keep what was recorded, and the old recordings of lines it did not reach, so the reel
      // still plays and a rerun carries on from here; until the new narrator has recorded
      // something, the manifest goes on naming the old one
      const recorded = clips.filter((c) => c.seconds > 0), done = new Set(recorded.map((c) => c.text));
      const kept = (manifest?.clips ?? []).filter((c) => c?.text && !done.has(c.text) && c.file && existsSync(join(audioDir, c.file)));
      const before = Object.fromEntries(Object.entries(manifest ?? {}).filter(([key]) => key !== 'clips'));
      save([...recorded, ...kept], todo.some((c) => c.seconds > 0) ? settings : before);
      throw err;
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }

  // once the new lines are read, which somebody may be waiting to hear: until then, and where the reading failed, the old ones stand
  for (const { clip, from, by, seconds, said } of evener) {
    await evened(join(audioDir, from), join(audioDir, clip.file), by);
    Object.assign(clip, { seconds, ...(said ? { said } : {}) });
  }
  if (evener.length) log(`Brought ${evener.length} ${evener.length === 1 ? 'recording' : 'recordings'} to the loudness of today${evener.some(({ by }) => by !== 1) ? ' and the pace of the rest' : ''}.`);
  for (const f of stale) rmSync(join(audioDir, f));
  save(clips);
  const total = clips.reduce((s, c) => s + c.seconds, 0);
  log(`${clips.length} ${clips.length === 1 ? 'clip' : 'clips'} (${todo.length} new, ${stale.length} removed), ${total < 59.5 ? `${Math.max(1, Math.round(total))} seconds` : `${(total / 60).toFixed(1)} minutes`} of speech.${settings.engine === 'speechify' ? ` Speechify billed ${billed} characters.` : ''}`);
  return { characters: billed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(undefined, { words: true }).catch((err) => { console.error(err.message); process.exitCode = 1; });
}
