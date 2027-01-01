// Loads the reels the site plays: /reels/<name>/reel.json and its recordings. They are
// plain data, checked by the player's own checks, so nothing in them ever runs.
import { reelFromData } from '../../src/format.js';
import { checkedOf } from './checked.js';
import { sentencesOf } from './follow.js';
import { sad } from './gentle.js';
import { readYou, youAs } from './looks.js';
import { within } from './older.js';
import { deviceStorage } from './stored.js';
import { reelTrouble } from './trouble.js';
import { clipLookup, openingOf } from '../../src/reel.js';
import { narrationMs, timeline } from '../../src/timing.js';

const loading = new Map();
/** How long each of a reel's two files may take to come, in ms: an ask that hung was kept for good, and joined by every press after it (25 Dec 2026). */
const COMES_MS = 15_000;

/** What draws whoever is watching in reel `raw`: them, where they have said which one they are (which.js), unless its name or its first
 * line says it is no moment to play (gentle.js; never a later line, which comes while it plays), or it is not known to be an ordinary
 * question (`plays` false: a made reel's `playful` in play.json). Else null. */
export const youIn = (raw, plays = true) => (!plays || sad(`${raw?.title ?? ''} ${raw?.scenes?.[0]?.say ?? ''}`) || reelTrouble(raw) ? null : youAs(readYou(deviceStorage())));

/** Reel `raw` as whoever is watching has it: the person it calls You is them. Every reel the site plays is read by this. */
export const readReel = (raw, plays = true) => reelFromData(raw, { you: youIn(raw, plays) });

/**
 * A reel ready to play: { name, reel, clipFor, durations, line, opens }. `source` is the
 * reel's JSON, as text or already read; `manifest` its recordings ({ clips: [...] } or null),
 * whose files are found under `audioBase`; `plays` false keeps whoever is watching out of its pictures (youIn). What a page knows of a made reel besides its scenes
 * (its topic, and the drawings it was missing) may be put in `about`, for counting (count.js).
 */
export function showOf(name, source, manifest, audioBase = '', plays = true) {
  const raw = typeof source === 'string' ? JSON.parse(source) : source;
  const reel = readReel(raw, plays);
  const clipFor = clipLookup(manifest, audioBase);
  const durations = reel.scenes.map((s) => narrationMs(s, clipFor(s)));
  // the kind of picture the reel opens on, so the Play button can keep off a title's words
  const opens = raw.scenes[0]?.picture?.type ?? 'card';
  // and the title itself, so the player can stand Play under where its words end
  const opening = openingOf(raw);
  return { name, reel, clipFor, durations, line: timeline(durations), opens, opening, plays };
}

/**
 * Tells the service that a line of reel `id` had no recording to play, by its `scene`'s number, and `how` it went (the narrator's
 * onMissing), for its log: so whoever runs it hears of it before anybody watching has to say so (handleUnheard, service/server.mjs).
 */
export function tellUnheard(id, { scene, how }, post = fetch) {
  post(`/r/${encodeURIComponent(id)}/unheard`, { method: 'POST', keepalive: true, body: JSON.stringify({ scene, how }) }).catch(() => {});
}

/**
 * True if the player can read reel `raw` (play.json's `reel`). A reel the service has ready may not be: one made by rules the
 * player has since left behind, or one not all there. Its page and a frame of it on another website then say so in words
 * (CANNOT_PLAY), in the player's place, and offer nothing to pass on; before, Play did nothing and nothing said why.
 */
export function readable(raw) {
  try {
    reelFromData(raw);
    return true;
  } catch {
    return false;
  }
}

/** What is said over Reelie and under the picture of a reel that is ready but cannot be read (readable()). */
export const CANNOT_PLAY = { sign: 'THIS REEL CANNOT PLAY', words: 'This reel cannot be played.' };

async function fetchReel(name) {
  const base = `/reels/${name}/`;
  let lost = false;
  const [text, manifest] = await Promise.all([
    within(COMES_MS, (signal) => fetch(`${base}reel.json`, { signal }).then((res) => {
      if (!res.ok) throw new Error(`There is no reel called "${name}".`);
      return res.text();
    })),
    within(COMES_MS, (signal) => fetch(`${base}audio/manifest.json`, { signal }).then((res) => (res.ok ? res.json() : null))).catch(() => { lost = true; return null; })
  ]);
  if (lost) loading.delete(name);   // it plays with no recordings this once, and whoever asks next asks for them again: kept so, Try again never found a voice (25 Dec 2026)
  return showOf(name, text, manifest, `${base}audio/`);
}

/**
 * The reel called `name` in reels/, ready to play (see showOf). Each reel is fetched once,
 * however many players and pictures ask for it.
 */
export function loadReel(name) {
  if (!loading.has(name)) {
    loading.set(name, fetchReel(name).catch((err) => { loading.delete(name); throw err; }));
  }
  return loading.get(name);
}

/** Has a reel that is already in hand (see showOf) answer to its name, as if it had been loaded: for one that is not in reels/. */
export function haveReel(show) {
  loading.set(show.name, Promise.resolve(show));
}

/**
 * What a reel's poster is called, to a screen reader: its lines with the stops a reader sees where they break, "How to
 * read your gas meter. A chore, 39 seconds". Named by its words alone, a poster ran them together, "How to read your gas
 * meter A chore 39 seconds" (round 139, Lee, with a screen reader); and a stop drawn by the stylesheet was given a space
 * of its own, "meter . A chore", which a screen reader may say as "dot". A name with its own stop keeps it alone.
 */
export function posterName(title, kind, words = '') {
  const named = title.trim(), ends = /[.?!]$/.test(named) ? named : `${named}.`;
  return [ends, [kind, words].map((part) => part.trim()).filter(Boolean).join(', ')].filter(Boolean).join(' ');
}

/** How long something lasts, for people: "39 seconds", "1 minute 16". */
export function lengthWords(ms) {
  const s = Math.floor(ms / 1000);   // whole seconds, as the player's clock counts them, so a reel has one length everywhere
  if (s < 60) return `${s} seconds`;
  return `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}${s % 60 ? ` ${s % 60}` : ''}`;
}

/**
 * How long a reel is as somebody says it, for the key that plays it (player.js): "57 seconds", "1 minute", "90 seconds". Its clock
 * beside that key gives the length to the second, and "Play 1 minute 3" read as if something were missing (24 Dec 2026).
 */
export function lengthSaid(ms) {
  const s = Math.floor(ms / 1000), minutes = Math.round(s / 60);
  if (s >= 75 && s < 105) return '90 seconds';
  return s < 60 ? lengthWords(ms) : `${minutes} minute${minutes > 1 ? 's' : ''}`;
}

/**
 * Words that go on one line together, joined by no-break spaces, so a line of the wait never starts
 * with "it:" nor ends on "It", "12" or "Pixel" (round P2 on a phone: "Claude is writing / it: 3
 * scenes so far."). Two short words, 13 letters at most, as many as a line holds at the biggest
 * letters on the narrowest phone: longer, they are left to break (a reader's name may be a language's).
 */
const together = (words) => (words.length <= 13 && !widest() ? words.replaceAll(' ', '\u00a0') : words);
/**
 * Whether somebody reads here in the biggest or the widest letters (Easier reading), where a phone's line does not hold thirteen: "When pressure", kept
 * together, was one word too long for it, and "pressure" was cut in two (24 Dec 2026). Every space may end a line for them.
 */
const widest = () => { const { font, size, space } = globalThis.document?.documentElement?.dataset ?? {}; return font === 'opendyslexic' || size === '3' || space === '3'; };

/**
 * A reel's first line under its picture, before Play, with each sentence after the first starting on two words kept
 * together (as together), so that no line ends on a sentence's first word (round P4 on a phone: "Sound will start.
 * Use / Next and Back any time."). The wait's own words are glued where they are written (waitingFor).
 */
export function keepStarts(line) {
  return String(line).replace(/([.!?]["')\]]*\s+)(\S+) (?=(\S+))/g, (all, end, first, next) => end + together(`${first} ${next}`).slice(0, first.length + 1));
}

/**
 * A line as what stands outside and inside the last part of a web address, in turn: that part is kept whole where it fits (`.whole`, site.css), so
 * the line may break after "www.gov.uk/" and never at a hyphen. "find-" at the end of a line and "local-council" under it read as two addresses to
 * somebody about to type it (30 Dec 2026). A stop or a comma after it goes with it.
 */
export function addressParts(line) {
  const parts = [];
  let rest = String(line);
  for (let found; (found = /\w\.\w[\w.]*\/([\w-]+[.,;:!?]*)/.exec(rest)); rest = rest.slice(found.index + found[0].length)) parts.push(rest.slice(0, found.index + found[0].length - found[1].length), found[1]);
  return [...parts, rest];
}

/**
 * A line under a reel's picture as its sentences, each to be kept whole where it fits (`.whole`, site.css), with a space
 * between them: the wait's words are balanced as a caption is, and "Peter is reading it aloud. Not long now." broke inside
 * its first sentence, "Peter is reading / it aloud. Not long now.", half its first line empty on a phone (flow round,
 * 15 Dec 2026). Trimmed, as a space at the end of a kept sentence is lost.
 */
export const wholeSentences = (line) => sentencesOf(line).map((sentence) => sentence.trim()).filter(Boolean);

/**
 * What a reel's page shows while the reel is not ready: { sign, words, part }. `play` is
 * what the service says of it (its state, and how far it has got); `waited` is how many
 * seconds the page has been waiting, and `shown` how many scenes' pictures it already shows (which
 * may be more than Claude has finished writing: usability test, 12 Dec, "One scene so far" under five
 * pictures). `sign` is a word or two for the screen, `words` a
 * plain sentence, and `part` how much of the making is done, from 0 to 1 (null when it
 * cannot be known). Making a reel is two jobs, each about half of the wait: Claude writes
 * it, which gives no sign of how far along it is, then its voice is added, a scene at a time.
 * The words say what is being done, and by nobody but Pixel Reel itself: four of five visitors
 * did not know Claude, two took the names for a stranger reading their letter, and "recording" had
 * one ask if it was recording her (12 Dec 2026). "Peter is reading it aloud" named a reader nobody
 * had met, and "Our storyteller is reading it aloud" was a real person reading their text into a
 * microphone to a fresh marker (16 Dec 2026), as "Our storyteller's voice is being recorded" was;
 * "Recording the voice", with the box's microphone just under it, was them being recorded, and
 * "Adding the voice" left one asking if they had to add it. "Pixel Reel is adding the voice: scene
 * 2 of 6. Not long now." said the site was doing it, there was nothing to do, and not for long
 * (4 of 5, over 3 for each of the others). A narrator the visitor chose by name is named as theirs
 * ("Pixel Reel is adding Anna’s voice"), and "Not long now." goes where there is no room for it.
 */
/** A wait of `seconds`, as the wait says it: "a few seconds", "about 15 seconds" (to the next five), "about 2 minutes". */
export function secondsWords(seconds) {
  if (seconds <= 5) return 'a few seconds';
  if (seconds <= 55) return `about ${together(`${Math.ceil(seconds / 5) * 5} seconds`)}`;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes === 1 ? 'about a minute' : `about ${together(`${minutes} minutes`)}`;
}

/**
 * The time a reel's wait says it can be played in, kept steady: `kept` is the time last said ({ at, seconds }, or null),
 * `readyIn` the service's own word now (in seconds, or none), and `at` the page's clock (in milliseconds). It counts down by
 * the page's clock, takes the service's word only where that is sooner, and once it has run out says no time again, so it
 * never goes back up. On the live site it went from "ready in about 10 seconds" to "about 10" again by the service's next
 * guess, and from "a few seconds" to "Not long now." and back as the service had a guess or had none (flow round 1216e,
 * Owen and Kayla). Gives { kept, readyIn }: what to keep for next time, and the time to say now (0 for none).
 */
export function steadyReady(kept, readyIn, at) {
  const left = kept ? kept.seconds - (at - kept.at) / 1000 : Infinity;
  if (readyIn > 0 && readyIn < left) return { kept: { at, seconds: readyIn }, readyIn };
  return { kept, readyIn: kept && left > 0 ? Math.ceil(left) : 0 };
}

/**
 * How long, in ms, before a reel's page asks again how far it has got: it has been in `state` for `waited` ms, and there is nothing of
 * it to show yet where `bare`. Every second or two at first, as a reel is made in under a minute; then less and less often, though never
 * not at all. A page left open on one that was long in coming asked every second for as long as it took, and with 47 in line each of
 * their pages asked 900 times (24 Dec 2026). One being recorded may be playing already, and its next line must not come late.
 */
export function askAgainIn(state, waited = 0, bare = false) {
  const minutes = waited / 60_000;
  if (state === 'recording') return minutes < 10 ? 2000 : 5000;
  if (minutes < 2) return state === 'unreachable' ? 4000 : state === 'writing' && bare ? 1000 : 2000;
  return minutes < 10 ? 5000 : 15_000;
}

export function waitingFor(play, waited = 0, shown = 0) {
  // whose voice it is given: the service names a narrator chosen by name, never the usual one
  const named = typeof play.narrator === 'string' && /^[A-Z][a-z]{1,15}$/.test(play.narrator) ? `${play.narrator}’s voice` : null;
  switch (play.state) {
    case 'writing': {
      // with no news the bar creeps towards half way, quickly at first, and never gets there by itself;
      // each scene Claude has written moves it on for certain (a reel has six or so)
      const creep = 0.45 * (1 - Math.exp(-Math.max(0, waited) / 14)), scenes = Math.max(play.written > 0 ? play.written : 0, shown > 0 ? shown : 0);
      return {
        sign: 'WRITING',
        words: `${together('Writing it:')} ${scenes ? `${together(scenes === 1 ? 'one scene' : `${scenes} scenes`)} so far` : 'about half a minute'}.`,
        part: scenes ? Math.max(creep, 0.05 + 0.4 * Math.min(scenes, 6) / 6) : creep
      };
    }
    case 'queued':
      return {
        sign: 'WRITTEN',
        // how long, where the last few reels say: 47 in line, the last for half an hour, were told only how many were before them (23 Dec 2026)
        words: play.ahead > 0 && play.readyIn > 0 ? `It is written. ${play.ahead === 1 ? `${together('One reel')} goes` : `${together(`${play.ahead} reels`)} go`} first: ${secondsWords(play.readyIn)}.` : play.ahead > 0 ? `It is written. ${play.ahead === 1 ? `${together('One reel')} gets its voice first.` : `${together(`${play.ahead} reels`)} get their voice first.`}` : `It is written. ${together('Pixel Reel')} adds ${named ?? together('the voice')} next.`,
        part: 0.5
      };
    case 'recording': {
      // the service counts the lines that have their voice, of how many: one a scene, as a rule
      const known = play.lines > 0 && Number.isInteger(play.recorded);
      const done = known ? Math.min(play.recorded, play.lines) : 0;
      // enough is recorded to play, and it waits only for pictures nobody had, which are being drawn
      if (play.drawing > 0) {
        // (never the whole bar: with every scene recorded it is still not ready)
        return { sign: 'DRAWING', words: `Drawing ${together(play.drawing === 1 ? 'one picture' : `${play.drawing} pictures`)} for it. Not long now.`, part: known ? Math.min(0.95, 0.5 + 0.5 * done / play.lines) : 0.75 };
      }
      // whoever chose a voice that could not be had is told why another reads: the reel simply played in Peter's (25 Dec 2026)
      const instead = play.stoodFor ? insteadWords(play.stoodFor) : null, adding = instead ?? `${together('Pixel Reel')} is adding ${named ?? together('the voice')}`;
      // half way, where the voice begins, until it says how many lines: the first line's count comes with its recording,
      // and at three quarters the bar, which never goes back, stood still from there until more than half the lines had
      // their voice, while the words counted "scene 2 of 6" under it; three of three fresh markers took it for stuck
      // (flow round 1216c, Jade, Sean and Priti)
      // in how many seconds it can be played, where the service can say (`readyIn`: by the recorder's pace, or before the
      // first line by how long the last few reels' took): "Not long now." alone left a fresh marker wanting a time (flow
      // round 1216c). Never where it would be longer than the room kept for a scene's words
      const soon = play.readyIn > 0 ? `${adding}: ready in ${secondsWords(play.readyIn)}.` : '', timed = soon.length < ROOM.length ? soon : '';
      if (!known) return { sign: 'RECORDING', words: timed || `${adding}. Not long now.`, ...(timed ? { plain: `${adding}. Not long now.` } : {}), part: 0.5 };
      // "Not long now." where the room kept for a scene's words has it, as it has for the usual voice (not "Charles’s"); and
      // `plain`, the words without it, the room the wait keeps (waitingWords), said where it would take a line more (watch.js)
      const counted = `${adding}: scene ${Math.min(done + 1, play.lines)} of ${play.lines}.`, reassured = `${counted} Not long now.`;
      // the count where the time would take a line more (watch.js)
      return { sign: 'RECORDING', words: timed || (reassured.length < ROOM.length ? reassured : counted), plain: instead ? `${instead}.` : counted, part: 0.5 + 0.5 * done / play.lines };
    }
    default:
      return { sign: 'ONE MOMENT', words: `Trying to reach ${together('Pixel Reel.')} One moment.`, part: null };
  }
}

/**
 * The steps of making a reel, in the order they happen: Claude reads what was given and
 * writes the scenes, its voice is added (Voice), its pictures are made ready (Draw: the critic's
 * last look and the timing to the voice once every line is recorded, or, where the service draws
 * while a visitor waits, the pictures nobody had), and it plays.
 * Voice, with a speaker, not Record with a microphone: beside the box's own microphone, even in cream, a bold Record
 * read as "record yourself" to a fresh marker (flow round, 15 Dec 2026).
 */
export const STEPS = [['read', 'Read'], ['write', 'Write'], ['voice', 'Voice'], ['draw', 'Draw'], ['ready', 'Ready']];

/**
 * Which of STEPS a reel is at, by what the service says of it (play.json): its index, or
 * null when that cannot be said (the service could not be reached), which leaves the steps
 * as they were.
 */
export function stepOf(play) {
  switch (play?.state) {
    case 'writing': return play.written > 0 ? 1 : 0;
    case 'queued': return 2;
    case 'recording': return play.drawing > 0 || (play.lines > 0 && play.recorded >= play.lines) ? 3 : 2;
    case 'ready': return 4;
    default: return null;
  }
}

/** Where the browser keeps, for the move to a reel's page, that its poster was pressed there to play it. */
export const ASKED_TO_PLAY = 'pixelreel-play';
/** How long that lasts: the time it takes a page to come, not a visit a minute later by some other way. */
export const ASKED_MS = 15000;

/**
 * Notes that reel `id` was pressed to be played, on a page that leads to its own (a poster in
 * Your reels): `storage` is the browser's sessionStorage, which lasts no longer than the tab.
 */
export function askToPlay(storage, id, now = Date.now()) {
  try { storage?.setItem(ASKED_TO_PLAY, JSON.stringify({ id, at: now })); } catch { /* it waits for Play, as ever */ }
}

/**
 * Whether reel `id` was pressed to be played a moment ago, on the page before. Asked once:
 * the note is gone when it has been read, so loading the page again, or coming back to it,
 * waits for Play.
 */
export function askedToPlay(storage, id, now = Date.now()) {
  try {
    const kept = JSON.parse(storage?.getItem(ASKED_TO_PLAY) ?? 'null');
    storage?.removeItem(ASKED_TO_PLAY);
    return Boolean(kept) && kept.id === id && Number.isFinite(kept.at) && kept.at <= now && now - kept.at < ASKED_MS;
  } catch {
    return false;
  }
}

/**
 * What a reel's page says the moment a reel made while it was open can be played (watch.js): under the picture, and to a
 * screen reader. Watch, not hear: it was said to someone on a bus with the sound off (round 57), and the site says "Watch it."
 */
export const READY = 'Your reel is ready. Press Play to watch it.';

/**
 * The same, to someone who did not make the reel: a friend opens the link the maker copied from the address bar while it
 * was still being made, and "Your reel" told them the site had made something for them (bug hunt, 12 Dec 2026, F4).
 */
export const READY_SENT = 'Ready. Press Play to watch it.';

/** What whoever chose a voice that could not be had is told (`stoodFor`, its name, in play.json), with no stop. */
export const insteadWords = (name) => `${name} could not read it, so Peter does`;

/** What a reel's page says once a reel made while it was open is ready (READY), for whoever is looking: its maker or not; and where the voice they chose could not be had, who reads it. */
export const readyWords = (maker, stoodFor = null) => (!maker ? READY_SENT : stoodFor ? `Your reel is ready. ${insteadWords(stoodFor)}.` : READY);

/**
 * Where the browser keeps that the sound was switched off, so the next reel starts quiet too,
 * on this visit and the next: it was on again with every reel, and someone who watches with no
 * sound (in an office, on a bus) switched it off before each one (overnight rounds 2 and 4).
 * Only 'off' is kept; with the sound on, nothing is.
 */
export const SOUND_KEPT = 'pixelreel-sound';

/** What a reel says before Play while the sound is off, in place of the words that promise sound (INTRO): as long, so it takes the same room. */
export const HUSHED = 'The sound is off.';

/** Words before Play, without what Next and Back do at their end: a chat's player has keys of those names, and here they are arrows, which come as it plays. */
export const beforeKeys = (line) => line.replace(/ Use[ \u00a0]Next[ \u00a0]and[ \u00a0]Back.*$/, '');

/** Whether the sound was switched off, the last time it was switched. */
export function soundKeptOff(storage) {
  try { return storage?.getItem(SOUND_KEPT) === 'off'; } catch { return false; }
}

/** Keeps that the sound is off (`muted`), or forgets it. Where the browser keeps nothing, it lasts as long as the page. */
export function keepSound(storage, muted) {
  try { if (muted) storage?.setItem(SOUND_KEPT, 'off'); else storage?.removeItem(SOUND_KEPT); } catch { /* until the page is left */ }
}

/** What the player says under the picture while a scene waits for a line Peter is still recording (player.js). */
export const STILL = `This line is still being recorded. ${together('It plays')} in a moment.`;

/**
 * What the player says under the picture while a scene waits for the internet to come back, to carry on in the same voice
 * (narrator.js): the browser's own voice read the scene instead, a robot voice in the middle of the reel, or on a phone
 * with none, nothing over moving pictures (bug hunt on phones, 18 Dec 2026).
 */
export const UNREACHED = 'Waiting for the internet.';

/**
 * What a button that asks the service for something (a reel, a delete) says when the service could not be reached at
 * all (fetch threw). `navigator.onLine` is false only with no network: on a train's or a cafe's
 * wifi with no internet behind it, it is still true, and waiting a minute will not help there.
 */
export const unreached = (online) => (online === false ? 'You are not online. Check your internet, then try again.' : 'Pixel Reel could not be reached. Check your internet, then try again.');

/**
 * Never shown: words about as long as the longest a scene is given (writers are told 12 words at
 * most; the longest of the reels here is 68 letters). A reel's page keeps them out of sight under
 * the picture while the reel is made, and after, so the room for its scenes' words is there before
 * they come (playerHtml in service/site.mjs, and the player's words: setWords in player.js).
 */
export const ROOM = 'Under each picture go a few words, and Peter says more about them.';

/**
 * `text`, cut short at a word, as a name may end: with no stop, comma or joining word before its "…" (not "gone up
 * and…" nor "makes no sense to…", round 80). What was asked for, on a reel's page while it is made, is cut so.
 */
export const endAtWord = (text) => `${text.replace(/(?:[\s,.;:!?-]+|\s+(?:and|or|but|so|the|a|an|to|of|in|on|at|for|with|my|your))+$/i, '')}…`;

/** A name as long as the longest of the reels here: the wait keeps the room it takes under the picture until Claude names the reel. */
export const LONG_NAME = 'Your pension letter, in plain words';

/**
 * Every sentence a reel's page may say while it waits, each at its longest (as many scenes and
 * reels as there might be, read by `who`, a narrator's first name, or null for the usual voice): the page has them all in
 * its words, out of sight, so that they keep room for the longest and none of them moves what is under them. The count
 * of scenes keeps room without its "Not long now." (`plain`), said only where it fits (watch.js): each sentence kept
 * whole, "Pixel Reel is adding the voice: scene 12 of 12. Not long now." took three lines on a 1366 x 650 laptop and a
 * 320 phone, a line more than a reel keeps, and everything under the picture went up 31 pixels as the reel began
 * (flow round, 16 Dec 2026).
 */
export function waitingWords(who = null) {
  const many = 12;
  return [{ state: 'writing' }, { state: 'writing', written: many }, { state: 'queued' }, { state: 'queued', ahead: many }, { state: 'queued', ahead: many, readyIn: many * 60 }, { state: 'recording', lines: many, recorded: many - 1 }, { state: 'recording' }, { state: 'recording', drawing: many }, {}]
    .map((play) => { const wait = waitingFor({ ...play, narrator: who }); return wait.plain ?? wait.words; });
}


/** What a reel was made from, as its end says it to whoever made it and to whoever was sent it (endOf). */
const FROM_WORDS = {
  question: ['From your question.', 'From a question.'],
  document: ['From your document.', 'From a document.'],
  picture: ['From your picture.', 'From a picture.'],
  writing: ['From the words you gave it.', 'From some writing.']   // never "your writing": a letter pasted in is somebody else's (25 Dec 2026)
};

/** Names in a row as English lists them: "A", "A and B", "A, B and C". */
const listed = (names) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(names);

/** What goes in front of what a question's reel taught, to whoever asked it and to whoever was sent it (endOf). */
const ANSWER_WORDS = ['Your answer:', 'The answer:'];

/**
 * What a made reel's end says under its last picture, from what its page knows of it (play.json): `taught`, the one thing
 * it teaches in its writer's words, and `from`, what it was made from, as whoever is looking (`maker`, or whoever was
 * sent it) would say it: "From your document.", "From which.co.uk.", or the sites a reel that looked something up on the
 * web took its facts from. Null where the page knows neither: an example, or a reel made in a chat. Every marker who saw a
 * reel's end called it plain, and one wanted "a one-line answer to keep" (flow round 1216c). A question's reel says what
 * it taught as its answer (`label`), "Your answer:" in front of it, and not "From your question." after it, which read
 * as a label left over (flow round 1216d); it still names the sites a search gave it. One made from a few words that asked
 * nothing (`asked` false: a subject, a line of an offer) is no answer: what it taught stands by itself.
 */
export function endOf({ taught = null, from = null, checked = null } = {}, maker = false) {
  const sure = checkedOf(checked), line = typeof taught === 'string' ? taught.replace(/\s+/g, ' ').trim() : '';
  const sites = sure ? sure.from.map((source) => source.site) : from?.what === 'page' && Array.isArray(from.sites) ? from.sites.filter((site) => typeof site === 'string' && site) : [];
  const short = from?.what === 'question', answer = line && short && from.asked !== false;
  const said = sites.length ? `From ${listed(sites)}.` : answer || (short && from.asked === false) ? '' : FROM_WORDS[from?.what]?.[maker ? 0 : 1] ?? '';
  return line || said ? { label: answer ? ANSWER_WORDS[maker ? 0 : 1] : '', taught: line, from: said } : null;
}
