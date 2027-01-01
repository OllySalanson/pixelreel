// The reels the service makes: each is checked, given an id nobody can guess, recorded in
// the background, and kept until whoever made it deletes it. What can safely be done side by side is
// (AT_ONCE): reels Speechify reads, one read on this machine, and one video, which gives way to both. Everything lives in the
// store (store.mjs); a job copies what it needs to a folder of its own and puts the results back.
import { fork, spawn } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REEL_FORMAT, reelFromData } from '../src/format.js';
import { PEOPLE } from '../src/library.js';
import { PICTURES } from '../src/pictures.js';
import { clipLookup, ReelError } from '../src/reel.js';
import { drawsNobody, moods, nobodyIn, realIn, stillKept, tidySaid } from '../src/grave.js';
import { drawingOf, STAGE_MAX } from '../src/stage.js';
import { readyTimes, secondsToStart, staysAhead } from './ahead.mjs';
import { flagsNow, plainCards, weathered, wishedFor, withPicturesThatFit } from './bank.mjs';
import { leftBehind, reworded, swapped, swapsIn, tidyLine, withLine } from '../src/line.js';
import { asItIs } from './keep-awake.mjs';
import { laidOut, layoutInShort, roomFor, stepInWords } from './layout.mjs';
import { DRAW } from './drawer.mjs';
import { withPutRight, withWords } from './facts.mjs';
import { firstPart } from './first-part.mjs';
import { helpAsked, helpKept, helpOf, helpSent } from './official.mjs';
import { DANGER, filmPromise, filmTrouble, gravest, inTurns, isFine, makersMoment, noSignYet, ofNobodysOwn, ORDINARY, ownPage, rulesHear, tellsOfThem, typedBeside, wasGiven, weighsHeavy } from './moment.mjs';
import { WONT_SAYS } from './try.mjs';
import { shapeOf, widest } from './namewidth.mjs';
import { matchedIn } from './match.mjs';
import { asPictured } from './words-went.mjs';
import { REACHES } from './reach.mjs';
import { isLetter, quotesFor, readPaper } from './slips.mjs';
import { wantedList } from './wanted.mjs';
import { LIMITS, limitProblems, peterMs, reelMs, slipProblems } from './limits.mjs';
import { SPEECHIFY_CENTS } from './money.mjs';
import { captionOf, LineError, noNewLines, NOT_NOW, TURNED_AWAY } from './line.mjs';
import { drawnAnswers } from './answers.mjs';
import { mends } from './mends.mjs';
import { pacePicture, paceReel, unpacedPicture } from './pacing.mjs';
import { DAYBOOK, dayOf, entryOf, gapsOf, madeOf, plainName, unnamed } from './daybook.mjs';
import { repeats } from './depth.mjs';
import { tidied } from './swap.mjs';
import { countWords, narrationMs, timeline } from '../src/timing.js';
import { checkedLine, checkedOf } from '../site/js/checked.js';
import { sentencesOf } from '../site/js/follow.js';
import { NOTE_MAX, noteFits } from '../site/js/given.js';
import { filmDanger } from '../site/js/danger.js';
import { sad } from '../site/js/gentle.js';
import { goesAway, KINDS, readPromise, readTrouble, reelTrouble, troubleIn } from '../site/js/trouble.js';
import { callsFirst } from '../site/js/trouble-lines.js';
import { WRITING_TITLE } from '../site/js/mine.js';
import { frameLayout } from '../scripts/video.mjs';
import { uprightLayout } from '../scripts/upright.mjs';

/** The pictures there were not yet when the cards were all there was (PIXELREEL_PICTURES=cards): the stage, and those that came after it. */
export const SINCE_THE_CARDS = ['stage', 'ways', 'waves', 'squeeze', 'tosses', 'drawn'];

/**
 * How long a reel waits for the critic once Peter has finished it, in seconds. The critic
 * looks while Peter records and is mostly done by then; a slow answer from Claude is
 * dropped, and the reel goes on as it was written. The next reel in line is recorded
 * meanwhile, as nobody's reel waits for another's critic.
 */
export const CRITIC_WAIT = 20;

/**
 * How many jobs of each kind are done at once (Reels.mayStart), on the two processors the service has (docs/deploy.md):
 *   here   reels read by a voice on this machine: one, as the loaded voice reads one at a time and keeps both busy
 *   away   reels read by Speechify, whose voices are on its own machines, so this one only waits: three, whose lines
 *          take turns at Speechify's account (SpeechifyTurns in scripts/voices.mjs: two at once, and one a second once its
 *          plan's ten are used), so a rush of them is read a little slower, never by somebody else
 *   video  MP4s: one, as drawing one keeps both busy (more on a bigger machine: videosAtOnce); it is drawn in a program of its own that gives way to all else (videoWith)
 */
/** The most a reel waits, in seconds, for what tells of a line put right. */
const TELL_WAIT = 10;
export const AT_ONCE = { here: 1, away: 3, video: 1 };

/**
 * How many videos are drawn at once on a machine with `cores` processors: one for each two of them, as each keeps two busy, and
 * two at most, for the memory they take (about 300 MB each).
 */
export const videosAtOnce = (cores = availableParallelism()) => Math.min(2, Math.max(1, Math.floor(cores / 2)));

/** How long reels are lined up for this machine's voice once Speechify could not read one, in ms, as Peter reads them all while it cannot. */
const AWAY_MS = 60_000;

/**
 * And for how long once it turned the account itself away (no letters left this month, say), as the next reel's would be too:
 * as long as the writer rests from a key turned away (REST_MS, writer.mjs). Each reel still asks Speechify first, so the first
 * it reads again ends it.
 */
const ACCOUNT_AWAY_MS = 15 * 60_000;

/**
 * And for how long nobody asks Speechify at all once it said the month's letters are used up (402): Peter reads from the first line (30 Dec 2026). The next reel
 * after that asks once more. The letters are taken to be used up for longer: until Speechify has read a line again, which is what the pages go by, as most
 * visitors come more than an hour after the last reel and read "Read by Imogen" just the same.
 */
export const EMPTY_AWAY_MS = 60 * 60_000;
/** And how long after it last said so the service asks for itself, with one short line, as it wakes or while it is awake: only a reel asked, so after the month began again the pages might have said for days that she could not read. */
export const ASKS_AGAIN_MS = 24 * 60 * 60_000;
const ONE_LINE = 'Hello.';
/** Where both are kept, as { until }, as the service sleeps when nobody is on it and each start had forgotten: there while the letters are used up, and nobody asks before `until`. */
const VOICE_RESTS = 'voice/rests.json';

/** How many reels must have been read before the line says how long it will take (lineIn): the last this many to five say it. */
const READINGS = 3;

/**
 * How long a kept reel read afresh for somebody who chose no voice may take to its first line, in seconds, before they are
 * given it in the voice it has: less than a new reel's first scene takes, and some ten times what Speechify takes for a line.
 */
export const SPARE_WAIT = 10;

/** How long a video may go without another two seconds of it being drawn, in ms, before it is given up as stuck. */
const VIDEO_PATIENCE = 5 * 60_000;

/**
 * How long a reel waits for the fact check once its lines are read, in seconds, at the same time as it waits for the critic: the check
 * begins as its words are written, so it is mostly done by then. A reel it did not answer for plays as it was written, and
 * is never kept for anybody else (FACTS).
 */
export const FACTS_WAIT = 20;

/**
 * What the fact check (facts.mjs) made of a reel, as its status says (`facts`): 'checking' until it is known; 'passed', with
 * nothing in it wrong; 'mended', with what was wrong put right; or 'unchecked', where it could not be checked. None at all where
 * nothing here checks facts, or the reel came through the connector.
 */
export const FACTS = ['checking', 'passed', 'mended', 'unchecked'];

/** Whether reel `status` may be kept for anybody else by its facts: never one that was to be checked and was not. */
export const factsStand = (status) => !status?.facts || status.facts === 'passed' || status.facts === 'mended';

/** True if the first `upTo` scenes of reel `raw` (reel.json, parsed) play by themselves: what the recorder is given to read first (Reels.work). */
function prefixPlays(raw, upTo) {
  try {
    reelFromData({ ...raw, scenes: raw.scenes.slice(0, upTo) });
    return true;
  } catch (err) {
    if (!(err instanceof ReelError)) throw err;
    return false;
  }
}

/** Resolves after `ms`, and never keeps the service awake for it. */
const waitFor = (ms) => new Promise((done) => { setTimeout(done, ms).unref(); });

const ID = /^[A-Za-z0-9_-]{22}$/;

/** The file, beside a reel's own, that holds what its owner's key hashes to (begin() and owns()). */
const OWNER = 'owner.txt';

/** The file, beside a reel made from notes, that holds the notes it was made from (begin() and chain()). */
const NOTES = 'notes.json';

/** The notes in a reel's notes.json, `bytes`, each cut to a note's length: none where it has none, or they cannot be read. */
function notesIn(bytes) {
  try {
    const kept = JSON.parse(bytes ?? '[]');
    return Array.isArray(kept) ? kept.filter((note) => typeof note === 'string').map(cutNote) : [];
  } catch {
    return [];
  }
}

/**
 * What the status of a reel that could not be made keeps (forget()), and nothing else, so that a thing added to a status later is not kept for good by mistake. `typed` is whether anything was typed beside the photo or
 * the page it was made from (typedBeside), as its notes are gone, and danger typed there opens the page on 999 whenever it is heard; `follows` and `again` are the reel before it, for its page to go back to.
 */
const FAILED_KEEPS = ['id', 'state', 'scenes', 'seconds', 'created', 'video', 'error', 'plain', 'paused', 'givenBack', 'wont', 'unread', 'notCounted', 'cannot', 'language', 'typed', 'momentAsked', 'momentMade', 'follows', 'again'];
/** And where its page says who to ring: what that goes by (helpOf, helpSent). */
const HELP_KEEPS = ['help', 'reads', 'topic', 'checked', 'example', 'facts'];
/** How many reels that failed as none could be made for anybody have what they were asked with kept in memory, for their pages (forget()). */
const ASKED_KEPT = 200;
/** In a kept reel's reading by another narrator (saved.mjs), what is known of it, written once it is whole: never part of a reel. */
export const READING = 'reading.json';
/**
 * What a kept copy (lend()) has once a reel has been handed out from it (adopt()): such a reel is played from the copy (`copy` in
 * its status, file()), so the copy is kept for good, as the reel is (Saved.drop). A press of a thing to try once copied the whole
 * reel, about 1.3 MB, for good, and for each press again (scale hunt F3, 18 Dec 2026).
 */
export const HANDED = 'handed.json';
/** Beside a kept copy's video, where its reel has drawn answers (answers.mjs): the mark of those it was filmed with. A video without it, or with another, shows the pictures there were before. */
export const FILMED_WITH = 'filmed-with.txt';
/**
 * The two films there may be of a reel, by what its status calls each: `video`, for a computer and for Claude, the caption under the picture; and
 * `upright`, for a phone held upright, which it fills (scripts/upright.mjs). `file` is what each is kept as, `part` and `asked` how its status says how much of
 * it is drawn and that somebody waits for it, and `mark` what is beside a kept copy's (FILMED_WITH). A reel begun on a phone has the upright one made once its
 * voice is, and any other the wide (ownFilm), so there are no more films made than there were; the other is made if it is asked for (requestVideo).
 */
export const FILMS = {
  video: { file: 'video.mp4', part: 'videoPart', asked: 'videoAsked', mark: FILMED_WITH },
  upright: { file: 'upright.mp4', part: 'uprightPart', asked: 'uprightAsked', mark: 'upright-with.txt' }
};
export const FILM_KINDS = Object.keys(FILMS);
const isFilm = (kind) => Object.hasOwn(FILMS, kind), FILM_FILES = FILM_KINDS.map((kind) => FILMS[kind].file), FILM_MARKS = FILM_KINDS.map((kind) => FILMS[kind].mark);
/** Which of them is made of a reel once its voice is, with nobody asking: the one in the shape of what it was begun on (`tall` in its status). */
const ownFilm = (status) => (status?.tall ? 'upright' : 'video');
/** The logo at the end of a reel that has an ending of its maker's own (`end` in its status, ending.mjs): never part of a copy kept for anybody else. */
export const LOGO = 'end.png';

/**
 * What a reel's own picture for a link is kept as, and what it was kept as when it was another picture (until 24 Dec 2026), or might have a big empty square in it for a thing nobody had
 * drawn (until 25 Dec 2026): nobody is shown those again, and a build older than this one draws its own.
 */
const CARD = 'link-2.png', OLD_CARDS = ['link.png', 'card.png'], CARDS = [CARD, ...OLD_CARDS];
/** How many pictures of reels still being recorded are kept to hand, so that a crowd sent one has it drawn once. */
const EARLY_KEPT = 20;

/**
 * True if a reel played from kept copy `copy` (`{ from, voice }` in its status) plays `name` from it, where it has none of its own:
 * any of a reel's files the copy has; but where `voice` is false, as for the copy's scenes read afresh by another, none of its voice;
 * where `film` is false, as for a reel with an ending of its maker's own, not its video, and its upright one only where `upright` says it is this
 * reel's too, as a copy may be given that long after; where `card` is false, as for one drawn again since,
 * not its picture for a link; and where a line of it was `changed` by whoever made this one, none of those, which say the old one.
 */
const fromCopy = (copy, name) => typeof copy?.from === 'string' && name !== READING && name !== HANDED && !FILM_MARKS.includes(name) && (copy.voice === true || !(name.startsWith('audio/') || FILM_FILES.includes(name))) &&
  !(copy.film === false && name === FILMS.video.file) && !(copy.upright !== true && name === FILMS.upright.file) && !(copy.card === false && CARDS.includes(name)) && !(copy.changed && SAYS_IT_ALL.includes(name));
/** What of a reel is drawn from every one of its lines: made afresh once one is changed (change()). */
const SAYS_IT_ALL = [...FILM_FILES, ...CARDS];
/** Beside a reel whose maker has changed a line of it: what each line changed said and showed before, and its recording, to put it back with (change()). */
const LINES = 'lines.json';
/** How long the words of a letter are held at the most, from when its reel is written, and once its reel is handed over ready: Reels.letter(). */
const LETTER_MS = 30 * 60_000, HANDED_MS = 60_000;
/** How many of them are kept: more than anybody changes at a sitting. */
const LINES_KEPT = 60;
/** A note as far as a reel after it is told it: NOTE_MAX letters, and "..." where it goes on; a link whole (noteFits), as a part of one leads nowhere. */
const cutNote = (note) => (typeof note === 'string' && !noteFits(note) ? `${firstPart(note, NOTE_MAX)}...` : note);

/** What a reel's status says when its voice could not be recorded, or its video made: the waiting page then says so. */
const VOICE_FAILED = { state: 'failed', error: 'The voice could not be recorded. Try again in a while.', plain: true, drawing: undefined, recorded: undefined, lines: undefined, since: undefined, spoken: undefined, spokenAt: undefined };
/** What a reading of a kept reel says when it gave way to the copy as it was kept (adopt(), `spare`): there is nothing more to do. */
const GIVEN = Symbol('given');
/** The widest of a reel's scenes' names, as its player says them ("3. Read left to right"): its page keeps room for it before the reel is there (playerHtml, site.mjs). */
const longestName = (raw) => widest(raw.scenes.map((scene, i) => `${i + 1}. ${scene.title ?? ''}`));
/** And the longest of the words under its pictures, which has the most lines of them in 119 of 122 reels, at any width: a sentence as long as any may be kept a line too many on a phone, or one too few (25 Dec 2026). Only their shape, as its page holds none of its words. */
const longestSaid = (raw) => shapeOf(longestOf(raw.scenes.map((scene) => scene.caption ?? '')));
const longestOf = (lines) => lines.reduce((most, one) => (one.length > most.length ? one : most), '');
/** What a reel's status says once its voice is recorded: nothing of the recording is left in it. */
const VOICE_DONE = { state: 'ready', drawing: undefined, reread: undefined, spare: undefined, recorded: undefined, lines: undefined, since: undefined, spoken: undefined, spokenAt: undefined };
const filmFailed = (kind) => ({ [kind]: 'failed', [FILMS[kind].part]: undefined, [FILMS[kind].asked]: undefined });
/** True if film `kind` of reel `status` is waiting to be made, or being made. */
const inTheMaking = (status, kind) => ['queued', 'making'].includes(status?.[kind]);

/** A recording the recorder made and named itself (scripts/voices.mjs), which it will know again by its name. */
const MADE_CLIP = /^[0-9a-f]{16}\.mp3$/;

/**
 * Why a reel that was not made was not, from its status: all of it to whoever asked for it (`mine`), and to anybody else only what
 * says nothing of what was asked (`plain`, fail()). One kept from before that was noted is taken as its writer's own words.
 */
export const whyNot = (status, mine = false) => (mine || status.plain ? status.error : WONT_SAYS);

/** What a reel's page says when the service stopped while it was being written: no other copy can pick that up. */
export const RESTARTED_SAYS = 'Pixel Reel was restarted while it was being written. Make it again.';

/**
 * How long a copy that has just woken leaves the reels the store says are being made to whoever is making them (Reels.wake):
 * a deploy wakes the new copy before the one it replaces is told to stop, which then has ten seconds to finish (Cloud Run).
 * Picked up at once, a reel the old copy was still writing was failed under it, its visitor's go kept, and one it was
 * recording was recorded twice, by both copies side by side (bug hunt, 18 Dec 2026).
 */
export const HANDOVER_MS = 30_000;

/**
 * Where each reel that is not finished has a mark in the store, `making/<id>`: put before its status says it is being written,
 * waiting for its voice or for its video, and taken away once it says it is done. resume() reads these, not every reel there
 * is: at each start it read the status of every reel ever kept, one at a time, 43 ms each, so a reel a deploy left waiting
 * for its voice waited 21 minutes at 30,000 reels (scale hunt F1, 18 Dec 2026).
 */
export const MAKING = 'making';
/**
 * Where each reel that is being deleted has a mark in the store, `going/<id>`: put before the first of it goes, and taken away
 * once all of it has. What the store would not give up just then, or a copy stopped half way through, is asked for again
 * (clear(), wake()): before, one file refused for longer than a request is tried stayed in the store for good, while its
 * maker, pressing again, was told that the reel had gone already (24 Dec 2026).
 */
export const GOING = 'going';
/** How long until what the store would not give up is asked for again. */
export const GOING_AGAIN_MS = 10 * 60_000;
/**
 * How long until the store is told again how a reel ended, in ms, where it could not take it: twice as long after each time, a minute at the most,
 * and for ten minutes (untilTaken()).
 */
const AGAIN_MS = 2000, AGAIN_MOST_MS = 60_000, AGAIN_FOR_MS = 10 * 60_000;
/** Written once every unfinished reel has its mark: until then a start looks at every reel, as builds before the marks left none (resume()). */
const MAKING_SINCE = `${MAKING}/since.json`;
/** True if reel `status` is not finished: a start must pick it up (resume()). One the service makes for itself is, until it is deleted. */
export const unfinished = (status) => Boolean(status) && (status.quiet === true || ['writing', 'queued', 'recording'].includes(status.state) || (status.state !== 'failed' && FILM_KINDS.some((kind) => inTheMaking(status, kind))));   // one that failed has no film to wait for

/** Too many jobs are waiting: the reel is not made, and the person should try again soon. */
export class BusyError extends Error {
  /** `seconds`: how long until one more may wait, where the last few reels say (Reels.lineIn). */
  constructor(seconds = null) {
    const minutes = Math.ceil((seconds ?? 0) / 60);
    super(`Pixel Reel is busy recording other reels. Try again in ${minutes > 3 ? `about ${minutes} minutes` : 'a few minutes'}.`);
    this.name = 'BusyError';
  }
}

/**
 * How many of its scenes are written before Claude is asked what kind of moment a letter's reel is so far (Reels.judgeSoon): of ten made-up letters about
 * somebody's own trouble, three gave nine of them away and two gave eight, a child protection conference being only a worry till its third (24 Dec 2026).
 */
const SOON = 3;

/** How long after Claude could not say what kind of moment a reel is it is first asked again, and then after twice as long each time (judgeLate). */
const LATE_MS = 5000;
/** What of a reel's moment (Reels.judge) goes in its status. */
const momentKept = ({ asked, made } = {}) => ({ ...(asked ? { momentAsked: asked } : {}), ...(made ? { momentMade: made } : {}) });

/** The words of reel `raw`, for what kind of moment it is (moment.mjs): its name, and what is said in it. */
export const wordsOfReel = (raw) => [raw?.title, ...(raw?.scenes ?? []).map((scene) => scene.say)].filter(Boolean).join('. ');

/**
 * What a reel begun beside another takes from that one's status once it is written (Reels.took): what its scenes are, who
 * reads them, and what its page says of them. The check of its facts comes along by itself (took()), and what came of it with its reading (asKept()).
 */
const BESIDE = ['title', 'scenes', 'seconds', 'language', 'narrator', 'topic', 'missing', 'general', 'reach', 'checked', 'taught', 'careful', 'sent'];

/**
 * How long any one text or name in a reel may be before it is no reel at all, how much may lie in one list or thing, and how deep one may lie in another: in
 * real ones 264 letters is the longest, 128 the most, and 6 the deepest.
 */
const ONE_TEXT = 2_000, WIDE = 400, DEEP = 20;

/**
 * What is far too much for a reel in `value` or in anything in it, and where, in a few words, or null: a text or a name longer than ONE_TEXT, a list of more than
 * WIDE, or a thing that lies too deep. A drawn picture's `moments` are longer: each has a letter for every one of its cells.
 */
const sprawls = (value, at = 'the reel', name = '', deep = 0) => {
  if (typeof value === 'string') return value.length > ONE_TEXT && name !== 'moments' ? `${at} is one text of ${value.length} letters, and none may pass ${ONE_TEXT}. Scenes, pictures and drawings are sent as lists and objects, never as text` : null;
  if (value === null || typeof value !== 'object') return null;
  if (deep > DEEP) return `${at.slice(0, 120)} lies inside too many others`;
  const listed = Array.isArray(value), all = Object.entries(value);
  if (all.length > WIDE) return `${at} holds ${all.length} things, and none may hold more than ${WIDE}`;
  for (const [key, one] of all) {
    if (key.length > ONE_TEXT) return `${at} has a name of ${key.length} letters in it`;
    const found = sprawls(one, listed ? `${at}, number ${Number(key) + 1}` : `${deep ? `${at}, ` : ''}${key.slice(0, 40)}`, listed ? name : key, deep + 1);
    if (found) return found;
  }
  return null;
};

/**
 * What a reel somebody sent (create()) holds so much more of than a reel can that it is not even looked through, in a few words, or null: more scenes, more on a stage or more
 * words than any reel that is taken has, several times over, or any other text or name that long. Of anything less check() says what is wrong with it.
 */
const overfull = (raw) => {
  if (raw === null || typeof raw !== 'object' || !Array.isArray(raw.scenes)) return sprawls(raw);
  const { scenes, title: named, ...beside } = raw, many = `at most ${LIMITS.scenes} scenes, and ${STAGE_MAX.things} things and ${STAGE_MAX.moves} moves on a stage`;
  if (scenes.length > LIMITS.scenes * 2) return `it has ${scenes.length} scenes: ${many}`;
  let letters = 0;
  /** What is read out or written large is counted together, as check() says of a long one how many words it may have. */
  const counted = (texts, at) => {
    for (const text of texts) {
      if (typeof text !== 'string') { const found = sprawls(text, at, '', 1); if (found) return found; } else letters += text.length;
      if (letters > 20_000) return `its title and what its scenes say and show in words come to more than 20,000 letters by ${at}`;
    }
    return null;
  };
  const inScene = (scene, i) => {
    const at = `scene ${i + 1}`;
    if (scene === null || typeof scene !== 'object') return sprawls(scene, at, '', 1);
    const { title, caption, say, picture, ...more } = scene, found = counted([title, caption, say], at) ?? sprawls(more, at, '', 1);
    if (found || picture === null || typeof picture !== 'object') return found ?? sprawls(picture, `${at}, picture`, '', 1);
    const { text, sub, ...shown } = picture, [name, list] = Object.entries(shown).find(([key, one]) => Array.isArray(one) && one.length > (['things', 'moves', 'ways'].includes(key) ? 12 : 200)) ?? [];
    return counted([text, sub], at) ?? (list ? `${at} has ${list.length} ${name.slice(0, 40)}: ${many}` : sprawls(shown, `${at}, picture`, '', 1));
  };
  let found = counted([named], 'its title') ?? sprawls(beside);
  for (let i = 0; !found && i < scenes.length; i++) found = inScene(scenes[i], i);
  return found;
};

/** A new reel id: 16 random bytes, so a link to a reel cannot be guessed. */
export const newId = () => randomBytes(16).toString('base64url');

/** What reel `mine`, given the reading of `leader`, says of who reads it where the voice asked for could not be had: as leader does, unless nobody chose that voice for it (`spare`). */
const stoodIn = (leader, mine) => (leader?.stoodFor && !mine?.spare ? { narrator: leader.narrator, stoodFor: leader.stoodFor } : {});

/** The most reels one press may come to (Reels.pressed): each after the first is for one that failed. */
const PRESS_MOST = 20;

/** True for something shaped like a reel id. */
export const isId = (id) => typeof id === 'string' && ID.test(id);

/** Has Speechify's `voice` read `text`, which nobody hears: how many letters it billed. Throws where it cannot, as speakSpeechify does. */
async function oneLine(text, { voice }) {
  const { ENGINES, speakSpeechify } = await import('../scripts/voices.mjs'), dir = await mkdtemp(join(tmpdir(), 'pixelreel-hello-'));
  let letters = 0;
  try {
    await speakSpeechify([{ text, wav: join(dir, 'hello.wav') }], { ...ENGINES.speechify, voice }, (_wav, _seconds, { characters }) => { letters += characters ?? 0; });
    return letters;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Whether the reel in the folder `dir` has a line that `voice` (one of NARRATORS) has not read yet, as the recorder itself sees it. */
async function hasUnread(dir, voice) {
  const { narrator, planClips } = await import('../scripts/voices.mjs'), audio = join(dir, 'audio');
  const existing = await readdir(audio).catch(() => []), manifest = existing.includes('manifest.json') ? JSON.parse(await readFile(join(audio, 'manifest.json'), 'utf8')) : null;
  const { scenes } = reelFromData(JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8')));
  return planClips(scenes, narrator({ engine: voice.engine, voice: voice.voice }, manifest), { manifest, existing }).todo.length > 0;
}

/**
 * A recorder: records the voice for the reel in folder `dir`, with npm run voices (Pocket TTS,
 * voice peter_yearsley), telling `onLine(done, of, clip, characters)` as each line is recorded: how
 * many are done of how many, the recording ({ text, file, seconds }), by then in the folder's audio/,
 * and what Speechify billed for it. The recorder's last argument may name the `language` the words
 * are in, if not English, and the `voice` to read them in, if not the usual one: a NARRATORS value,
 * { engine, voice }. With a `speaker` (a WarmVoice's, service/voice.mjs) the lines are spoken by a
 * voice kept loaded.
 *
 * A reel Speechify cannot read (no key, its allowance used up, no answer) is read by Peter
 * instead, every line of it, so a reel is never left silent: it resolves to { peter: true } then,
 * and { characters } with what Speechify billed otherwise. With `spare`, whoever waits has another recording to be given,
 * so Peter reads nothing: it resolves to { unread: true }. With `part`, the folder has only the start of the reel yet: what another voice read of it
 * is left for the reading of the whole. `onAway({ account, characters })` is told the moment Speechify could not read it,
 * before Peter begins: `account` where it turned the account itself away (no letters left this month, `empty`, or its key refused), and `characters` what it billed for the line given up on.
 */
export const recordWith = (speaker = null) => async (dir, log, onLine, { language = null, voice = null, spare = false, part = false, onAway = () => {} } = {}) => {
  const { main, SpeechifyError } = await import('../scripts/voices.mjs');
  const run = (choices, more = {}) => main([dir, ...choices], { log, onClip: (clip, { done, of, characters }) => onLine(done, of, clip, characters), ...(speaker ? { speaker } : {}), ...more });
  const had = part ? 'left' : 'last';   // what somebody else read of it before they gave up, which whoever is waiting has by now
  const lang = language ? ['--lang', language] : [];
  // said, as the list of recordings a reel has may name the voice that could not be had, and one picked up from another copy was then read by it, or by nobody
  if (voice?.engine !== 'speechify') return run(['--engine', 'pocket', ...lang, ...(voice ? ['--voice', voice.voice] : [])], { had });
  try {
    return await run(['--engine', 'speechify', '--voice', voice.voice]);
  } catch (err) {
    if (!(err instanceof SpeechifyError)) throw err;
    onAway({ account: [401, 402, 403].includes(err.status), ...(err.status === 402 ? { empty: true } : {}), ...(err.billed ? { characters: err.billed } : {}) });
    if (spare) {
      log(`Speechify could not read it (${err.message}), so it is given as it was`);
      return { unread: true };
    }
    log(`Speechify could not read it (${err.message}), so Peter reads it`);
    await run(['--engine', 'pocket', ...lang], { had });   // all of it, in one voice, but first what nobody has heard: they had stood in silence while he said again what she had said
    return { peter: true };
  }
};

/**
 * The narrators besides Peter that a service may offer, by the first name people ask for
 * them by, and the voice each one is: Pocket TTS's, as Peter is, or Speechify's (read by its
 * API, where PIXELREEL_SPEECHIFY_KEY is set). Each speaks English in the `accent` named, or
 * in British English, as Peter does, where none is.
 */
export const NARRATORS = {
  anna: { engine: 'pocket', voice: 'anna' },
  vera: { engine: 'pocket', voice: 'vera' },
  stuart: { engine: 'pocket', voice: 'stuart_bell' },
  charles: { engine: 'pocket', voice: 'charles' },
  paul: { engine: 'pocket', voice: 'paul' },
  // Speechify's, never one it marks as a real person's (docs/service.md, "Speechify's voices"): Imogen reads unless someone chooses another
  imogen: { engine: 'speechify', voice: 'imogen_32' },
  // and Hugh is offered second, the man among them nearest to Peter (18 Dec 2026; docs/service.md, "Speechify's voices")
  hugh: { engine: 'speechify', voice: 'hugh_32' },
  benjamin: { engine: 'speechify', voice: 'benjamin' },
  beatrice: { engine: 'speechify', voice: 'beatrice_32' },
  edmund: { engine: 'speechify', voice: 'edmund_32' },
  wren: { engine: 'speechify', voice: 'wren' },
  harper: { engine: 'speechify', voice: 'harper_32', accent: 'American' },
  dominic: { engine: 'speechify', voice: 'dominic_32', accent: 'American' },
  lexi: { engine: 'speechify', voice: 'lexi', accent: 'American' },
  wyatt: { engine: 'speechify', voice: 'wyatt_32', accent: 'American' },
  claudette: { engine: 'speechify', voice: 'claudette', accent: 'American' },
  catriona: { engine: 'speechify', voice: 'catriona', accent: 'Scottish' },
  hamish: { engine: 'speechify', voice: 'hamish', accent: 'Scottish' },
  senga: { engine: 'speechify', voice: 'senga', accent: 'Scottish' },
  linda: { engine: 'speechify', voice: 'linda', accent: 'Australian' },
  kim: { engine: 'speechify', voice: 'kim', accent: 'Australian' },
  mihika: { engine: 'speechify', voice: 'mihika', accent: 'Indian' },
  rohit: { engine: 'speechify', voice: 'rohit', accent: 'Indian' },
  elijah: { engine: 'speechify', voice: 'elijah', accent: 'Nigerian' },
  // and English read by voices born to other languages, in their own accent (18 Dec 2026; docs/service.md, "Speechify's voices"):
  // each is asked for English (SPEECHIFY_LANGUAGE in scripts/voices.mjs), or it reads numbers in its own language
  isabelle: { engine: 'speechify', voice: 'isabelle-agent', accent: 'French' },
  augustin: { engine: 'speechify', voice: 'augustin-agent', accent: 'French' },
  katharina: { engine: 'speechify', voice: 'katharina-agent', accent: 'German' },
  benedikt: { engine: 'speechify', voice: 'benedikt-agent', accent: 'German' },
  ines: { engine: 'speechify', voice: 'iness', accent: 'Spanish' },
  unai: { engine: 'speechify', voice: 'unai', accent: 'Spanish' },
  gabi: { engine: 'speechify', voice: 'gabi-agent', accent: 'Mexican' },
  fidel: { engine: 'speechify', voice: 'fidel-agent', accent: 'Mexican' },
  rosanna: { engine: 'speechify', voice: 'rosanna', accent: 'Italian' },
  salvatore: { engine: 'speechify', voice: 'salvatore', accent: 'Italian' },
  leticia: { engine: 'speechify', voice: 'leticia-agent', accent: 'Brazilian' },
  thiago: { engine: 'speechify', voice: 'thiago', accent: 'Brazilian' },
  madalena: { engine: 'speechify', voice: 'madalena', accent: 'Portuguese' },
  gaspar: { engine: 'speechify', voice: 'gaspar', accent: 'Portuguese' },
  merel: { engine: 'speechify', voice: 'merel', accent: 'Dutch' },
  wout: { engine: 'speechify', voice: 'wout', accent: 'Dutch' },
  iga: { engine: 'speechify', voice: 'iga', accent: 'Polish' },
  kajetan: { engine: 'speechify', voice: 'kajetan', accent: 'Polish' },
  ebba: { engine: 'speechify', voice: 'ebba', accent: 'Swedish' },
  arvid: { engine: 'speechify', voice: 'arvid', accent: 'Swedish' },
  vasilisa: { engine: 'speechify', voice: 'vasilisa', accent: 'Russian' },
  vladimir: { engine: 'speechify', voice: 'tikhon', accent: 'Russian' },
  aseel: { engine: 'speechify', voice: 'aseel', accent: 'Arabic' },
  ismail: { engine: 'speechify', voice: 'ismail', accent: 'Arabic' },
  zeynep: { engine: 'speechify', voice: 'zeynep', accent: 'Turkish' },
  mustafa: { engine: 'speechify', voice: 'mustafa', accent: 'Turkish' },
  tsumugi: { engine: 'speechify', voice: 'tsumugi', accent: 'Japanese' },
  saku: { engine: 'speechify', voice: 'saku', accent: 'Japanese' },
  yunseul: { engine: 'speechify', voice: 'yun-seul', accent: 'Korean' },
  doyun: { engine: 'speechify', voice: 'do-yun', accent: 'Korean' },
  thoa: { engine: 'speechify', voice: 'thoa', accent: 'Vietnamese' },
  trinh: { engine: 'speechify', voice: 'trinh', accent: 'Vietnamese' },
  mayumi: { engine: 'speechify', voice: 'mayumi', accent: 'Filipino' },
  bayani: { engine: 'speechify', voice: 'bayani', accent: 'Filipino' }
};

/** `narrators` (first names, Peter's among them) by their accent: [[accent, names]], each accent where its first narrator stands. */
export function byAccent(narrators) {
  const groups = new Map();
  for (const narrator of narrators) {
    const accent = NARRATORS[narrator]?.accent ?? 'British';
    groups.set(accent, [...(groups.get(accent) ?? []), narrator]);
  }
  return [...groups];
}

/** Who read a recording, by first name, as its manifest says: one of NARRATORS, or 'peter' for anyone else. */
export const readerOf = (manifest) => Object.keys(NARRATORS).find((narrator) => NARRATORS[narrator].engine === manifest?.engine && NARRATORS[narrator].voice === manifest?.voice) ?? 'peter';

/** The narrators offered where Speechify reads, Imogen first: she reads unless someone chooses another. */
export const SPEECHIFY_NARRATORS = Object.keys(NARRATORS).filter((narrator) => NARRATORS[narrator].engine === 'speechify');

/** A language's name, or a narrator's, as it is written in a sentence: french is French, anna is Anna. */
export const languageName = (language) => language[0].toUpperCase() + language.slice(1);

/** Draws a reel's own picture for link previews, from its reel.json, parsed, and `about` it (drawCard in card.mjs). Resolves to a PNG. */
export async function drawPicture(raw, about = {}) {
  const { drawCard } = await import('./card.mjs');
  return drawCard(raw, about);
}

/** How many seconds the reel in reel.json `raw` lasts, with its recordings (`manifest`). */
export function lengthOf(raw, manifest) {
  const clipFor = clipLookup(manifest);
  return Math.round(timeline(reelFromData(raw).scenes.map((scene) => narrationMs(scene, clipFor(scene)))).total / 1000);
}

/** How big a reel's MP4 is drawn: four times the picture's size, the caption under it (1280 x 1080). */
const VIDEO_SCALE = 4;
export const VIDEO_SIZE = (({ width, height }) => ({ width, height }))(frameLayout(VIDEO_SCALE));
/** And its upright one, at three times (960 x 1706): as fast to draw, its frame being as big. */
const UPRIGHT_SCALE = 3;
export const UPRIGHT_SIZE = (({ width, height }) => ({ width, height }))(uprightLayout(UPRIGHT_SCALE));

/** What a page says it has of the pictures it was given (`?seen=`): different whenever they are. */
const markOf = (pictures) => createHash('sha256').update(JSON.stringify(pictures)).digest('base64url').slice(0, 12);

/**
 * What a reel's page needs to draw its pictures while it waits (Reels.sketches): each scene's title, caption and picture, how it is told where that is quietly
 * (`tone`) and the names in it that are somebody real (`real`), both by all of its words, which the page is not given; the drawings they name, and a mark of them all.
 */
export function sketchOf(raw) {
  const scenes = (Array.isArray(raw?.scenes) ? raw.scenes : []).filter((scene) => scene && typeof scene === 'object');
  if (!scenes.length) return null;
  const whole = { ...raw, scenes }, tones = moods(whole), real = realIn(whole), nobody = drawsNobody(whole);
  // of the Prophet Muhammad, his places with nobody in them, or the scene's name alone: the page could not tell whose they are
  const seen = scenes.map(({ title, caption, picture }, i) => ({ title, caption, picture: nobody ? nobodyIn(picture) ?? { type: 'title', text: title } : picture, ...(tones[i] ? { tone: nobody ? 'calm' : tones[i] } : {}) }));
  const drawings = raw.drawings && typeof raw.drawings === 'object' && !Array.isArray(raw.drawings) ? raw.drawings : {};
  return { mark: markOf([seen, drawings, ...real]), scenes: seen, drawings, ...(real.length ? { real } : {}) };
}

/** The most pictures a reel's page is given of those that fit what was asked: what stands in a row under it (rowOf in site/js/making.js). */
const PICKS_MOST = 6;

/**
 * The pictures Claude chose for what a reel was asked for (hints.picked in hints.mjs), for its page to show until there is a scene to draw: { mark,
 * scenes: [], things, drawings }, the names of the first few of `names` that are things, and the drawings of those that are the bank's
 * (`find`), not the player's own; or null for none. Never two that share a word (a radiator, its key and its valve: the first says
 * it, and the further down the list, the oftener one was there for its word alone: a lava lamp for a volcano), nor anybody.
 */
export async function picksOf(names, find) {
  const things = [], drawings = {}, said = new Set();
  for (const name of names) {
    if (things.length === PICKS_MOST) break;
    const words = name.split('-');
    if (words.some((word) => said.has(word)) || Object.hasOwn(PEOPLE, name)) continue;
    const own = drawingOf(name), drawn = own ? null : await find(name);
    if (!own && !drawn) continue;
    if (drawn) drawings[name] = { rows: drawn.rows, ...(drawn.colours ? { colours: drawn.colours } : {}) };
    for (const word of words) said.add(word);
    things.push(name);
  }
  if (!things.length) return null;
  return { mark: markOf([things, drawings]), scenes: [], things, drawings };
}

/**
 * What draws the reel in folder `dir` into the MP4 `out`, as npm run video does, telling `progress` how much is drawn
 * (0 to 1). Each ends with "Made with Pixel Reel" and the address, in the reel's `language`, unless `named` is false, or with its
 * maker's own `end` (ending.mjs), where it has one, and `still`, with no Reelie, on one about somebody's own trouble.
 * Before ours, where it may be played with, its story is `wound` back on to its reel. `upright` is the one for a phone held upright.
 * Drawn in a program of its own (video-worker.mjs), and one that gives way: drawn in the service itself, every frame held up
 * every page and every reel being written, and a voice had to share the processor with it evenly.
 */
export const videoWith = ({ named = true, worker = new URL('./video-worker.mjs', import.meta.url), patience = VIDEO_PATIENCE, before = [] } = {}) =>
  (dir, out, progress = () => {}, { language = null, end = null, still = false, wound = false, upright = false } = {}) => new Promise((ok, fail) => {
    // what it keeps while it draws goes in the job's own folder, which goes with the job, even where it is stopped part way
    const how = { stdio: ['ignore', 'inherit', 'inherit', 'ipc'], env: { ...process.env, TMPDIR: dir } };
    const child = before.length ? spawn(before[0], [...before.slice(1), process.execPath, fileURLToPath(worker)], how) : fork(worker, [], { ...how, execArgv: [] });
    let quiet;
    const settle = (err) => {
      clearTimeout(quiet);
      child.removeAllListeners();
      child.on('error', () => {});   // a kill that comes too late
      child.kill('SIGKILL');
      if (err) fail(err); else ok();
    };
    const wait = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => settle(new Error(`nothing more of the video was drawn in ${Math.round(patience / 1000)} seconds`)), patience);
    };
    child.on('error', settle);
    child.on('exit', (code, signal) => settle(new Error(`the video's program stopped (${signal ?? `exit code ${code}`})`)));
    child.on('message', (said) => {
      if (said.error !== undefined) settle(new Error(said.error));
      else if (said.done) settle();
      else { wait(); progress(said.part); }
    });
    wait();
    child.send({ dir, out, fps: 20, scale: upright ? UPRIGHT_SCALE : VIDEO_SCALE, named, still, language, end, wound, upright });
  });

/**
 * A reel that looked something up, with what it looked up said in its last caption, in its own
 * language (checkedLine in site/js/checked.js): "Checked on 12 December 2026. From: Sky Sports." That
 * caption is the service's, made from the pages the search really gave, never Claude's. A last
 * scene with no words to say had its caption read aloud, so it keeps those words to say.
 */
function withChecked(raw, checked, language) {
  if (!Array.isArray(raw?.scenes) || !raw.scenes.length) return raw;
  const last = raw.scenes.at(-1);
  if (!last || typeof last !== 'object') return raw;
  const said = last.say === undefined && typeof last.caption === 'string' ? { say: last.caption } : {};
  return { ...raw, scenes: [...raw.scenes.slice(0, -1), { ...last, ...said, caption: checkedLine(checked, language) }] };
}

/**
 * And that reel once whoever made it changes a line of it (Reels.change), or takes it into a chat to change there (get_reel): the pages it was checked against never said its new words, so its
 * last caption no longer says it was checked, and says the first of that scene's own words instead.
 */
export function unchecked(raw, checked, language) {
  const last = raw.scenes.at(-1);
  if (!checked || ![true, false].some((year) => last.caption === checkedLine(checked, language, { year }))) return raw;   // with the year, or as a reel made before 25 December 2026 has it
  const first = sentencesOf(last.say ?? '')[0]?.trim();
  return { ...raw, scenes: [...raw.scenes.slice(0, -1), { ...last, caption: first && first.length <= LIMITS.captionChars ? first : last.title }] };
}

/** What `scene` says, as one line is told from another. */
const lineIn = (scene) => tidyLine(scene.say ?? scene.caption);

/** What a visitor may ask of a reel that none can do yet, as its writer names it ("undone"), for its page to say to whoever made it (cannotSays in watch.js). */
export const UNDONE = ['photo', 'music', 'ownvoice', 'long'];
/**
 * Which of them a writer named, or null where it named none of them. It may name a language the reel was asked for in, too ("in Welsh"): that is
 * 'language', or its own name where it is one of the `languages` read here, as they can have it so (cannotSays).
 */
export function undoneOf(undone, languages = []) {
  if (UNDONE.includes(undone)) return undone;
  const named = typeof undone === 'string' ? /^in ([a-z][a-z -]{2,30})$/.exec(undone.trim().toLowerCase())?.[1].split(/[ -]+/) : null;
  if (!named || named.includes('english')) return null;
  return languages.find((language) => named.includes(language)) ?? 'language';
}

/** The most letters the line a reel's end says it taught may have: one short sentence (the website writer is asked for six short words). */
export const TAUGHT_MOST = 80;

/** What the website's writer says a reel taught (`taught`), as its end says it: one line, or null where it gave none that will do. */
export function taughtOf(taught) {
  if (typeof taught !== 'string') return null;
  const line = dashed(taught.replace(/\s+/g, ' ')).trim();
  return line && line.length <= TAUGHT_MOST ? line : null;
}

/** `text` with each long dash (an em dash, or an en dash with a space either side) as a plain one with a space either side. The short one in a range, 9 to 5, stays. Spaces are looked at from the first of them only, so many in a row take no time. */
const dashed = (text) => text.replace(/(?<!\s)\s*\u2014\s*|\u2014\s*|(?<!\s)\s+\u2013\s+/g, ' - ');

/** Any part of a picture with its words' long dashes plain, a letter for a letter, as a label or a table's cell has only so much room; but a cue as the line it is in has it. */
const plainIn = (part, key) => (typeof part === 'string' ? (key === 'cue' ? dashed(part) : part.replace(/\u2014|(?<=\s)\u2013(?=\s)/g, '-')) : Array.isArray(part) ? part.map((one) => plainIn(one)) : part !== null && typeof part === 'object' ? Object.fromEntries(Object.entries(part).map(([name, value]) => [name, plainIn(value, name)])) : part);

/**
 * Reel `given` (reel.json, parsed) with plain dashes in every word of it that is seen or said: its title, and all its scenes hold. A
 * long one reads as a computer's writing to many, and the site writes none itself, but a line kept its writer's unless the fact check
 * had mended it: a bike shop's video said "12 Mill Lane, ring to book" with one for its comma (strangers F4, 23 Dec 2026). Code and a terminal's lines are left as they are typed, and so is a reel with none, which is given back itself.
 */
export function plainDashes(given) {
  if (given === null || typeof given !== 'object' || !Array.isArray(given.scenes) || !/[\u2013\u2014]/.test(JSON.stringify([given.title, given.scenes]))) return given;
  const plainScene = (scene) => (scene === null || typeof scene !== 'object' || Array.isArray(scene) ? scene : {
    ...scene,
    ...Object.fromEntries(['title', 'caption', 'say'].filter((part) => typeof scene[part] === 'string').map((part) => [part, dashed(scene[part])])),
    ...(scene.picture === undefined || ['code', 'terminal'].includes(scene.picture?.type) ? {} : { picture: plainIn(scene.picture) })
  });
  return { ...given, ...(typeof given.title === 'string' ? { title: dashed(given.title) } : {}), scenes: given.scenes.map(plainScene) };
}

/**
 * True if `files` (a reel's own files by name, as copied: lend()) hold all it needs to play: its reel.json, its recordings'
 * manifest, and the recording of every scene. A reel deleted while it was copied leaves some out, as two kept reels on live
 * were (18 Dec 2026), each with an entry and a few of its recordings.
 */
function wholeCopy(files) {
  try {
    const { scenes } = reelFromData(JSON.parse(String(files.get('reel.json'))));
    const clipFor = clipLookup(JSON.parse(String(files.get('audio/manifest.json'))));
    return scenes.every((scene) => files.has(`audio/${clipFor(scene)?.url}`));
  } catch {
    return false;
  }
}

/** stillKept (src/grave.js), with the drawings that no scene of it shows any more left out: with the ones it gives back a dark reel had more than a reel carries, and could not be recorded. */
function keptStill(before, after) {
  const kept = stillKept(before, after);
  return kept === after ? after : tidied(kept);
}

export class Reels {
  /**
   * @param {object} options
   * @param {import('./store.mjs').DiskStore} options.store   where reels are kept
   * @param {(dir: string, log: Function, onLine: (done: number, of: number, clip?: object) => void) => Promise<void>} [options.record]   records a folder's voices, saying as each line is done
   * @param {(dir: string, out: string, progress?: (part: number) => void, said?: { language: string | null }) => Promise<void>} [options.video]   draws a folder's reel as an MP4, saying how much is drawn (videoWith)
   * @param {boolean} [options.videoAfterVoice]   makes each reel's MP4 as soon as its voice is recorded, not only when it is asked for: the
   *   reel's page shares it as a file (Send it, site/js/sendit.js) and names it for a link's preview (og:video)
   * @param {(raw: object) => Promise<Uint8Array>} [options.picture]   draws a reel's picture for link previews, as a PNG
   * @param {string[]} [options.languages]   the languages besides English the narrator can read here (those whose voice models are to hand)
   * @param {string[]} [options.narrators]   the narrators besides Peter that may be asked for here, by first name (see NARRATORS)
   * @param {string} [options.usual]   who reads a reel when nobody chose: 'peter', or one of `narrators`
   * @param {Function} [options.critic]   looks at a reel's pictures while it is recorded, and may mend them (createCritic in critic.mjs)
   * @param {Function} [options.facts]   checks the facts of a reel the website's writer wrote, and mends what is wrong (createFactCheck in facts.mjs)
   * @param {object} [options.bank]   the picture bank: hands a reel the pictures its stages name that the player lacks, and keeps the ones drawn here (keptBank in bank.mjs)
   * @param {Function} [options.drawer]   draws a picture the bank lacks, while the reel is recorded (createDrawer in drawer.mjs): only where
   *   PIXELREEL_DRAW=1 asks for it, as before 16 Dec 2026; with none, a thing the bank lacks stands as a picture there is that is fair enough, or a card
   * @param {Function} [options.swapper]   puts right, while the reel is recorded and before the critic looks, a picture that shows something
   *   else than the words mean where there is one that shows it (createSwapper in swap.mjs)
   * @param {Function} [options.matcher]   finds, for a thing the bank lacks, a picture there is of the same thing under another name, or one
   *   fair enough to stand in for it (createMatcher in match.mjs)
   * @param {Function} [options.picker]   picks, by what it means, the pictures there are that might stand in for a thing the bank lacks,
   *   for the matcher to judge (createPicker in picker.mjs): only where nothing is drawn
   * @param {object} [options.wanted]   the pictures wanted, which every reel's lacks are noted in (wantedList in wanted.mjs)
   * @param {(ms: number) => Promise<void>} [options.wait]   resolves after so long: how long a reel waits for its drawings, and for the critic (CRITIC_WAIT)
   * @param {number} [options.maxQueue]   how many reels may wait for each reader before the next visitor is asked to come back (full())
   * @param {{ here?: number, away?: number, video?: number }} [options.atOnce]   how many jobs of each kind are done at once, where not AT_ONCE's
   * @param {Function} [options.during]   told of each job begun, during(what, promise), so that the service stays awake until it is done (keep-awake.mjs)
   * @param {(reels: Reels, id: string, status: object) => Promise<boolean>} [options.playful]   whether a reel may be played with, and so ends with its
   *   story wound back on to its reel (isPlayful in next.mjs): none may, unless this says so
   * @param {string} [options.pictures]   'stage', or 'cards' to take only the cards, as before the stage (PIXELREEL_PICTURES; PICTURE_MODES in mcp.mjs)
   */
  constructor({ store, record = recordWith(), video = videoWith(), picture = drawPicture, now = () => Date.now(), maxQueue = 20, languages = [], narrators = [], usual = 'peter', pictures = 'stage', critic = null, facts = null, lines = null, bank = null, drawer = null, swapper = null, matcher = null, picker = null, wanted = null, wait = waitFor, videoAfterVoice = true, answers = drawnAnswers(), mended = mends(), momentOf = null, atOnce = {}, playful = async () => false, spend = () => {}, ended = () => {}, booked = () => {}, failed = () => {}, voiced = () => {}, during = asItIs, log = () => {}, againMs = AGAIN_MS }) {
    // `spend(cents, { reel })` is told what a reel's voice cost, where Speechify read it, and `ended(id)` when a reel is
    // ready, has failed or is deleted: the front door's money counts them (money.mjs), where it is on. `booked(entry)` is told of each reel
    // made, as its line in the day book has it, and `failed(why, status)` of each that failed ('voice' or 'writing') and `voiced()` as one is read, for the site's owner (owner.mjs)
    Object.assign(this, { store, record, video, picture, now, maxQueue, languages, narrators, usual: narrators.includes(usual) ? usual : 'peter', pictures, critic, facts, lines, bank, drawer, swapper, matcher, picker, wait, videoAfterVoice, answers, mended, momentOf, atOnce: { ...AT_ONCE, ...atOnce }, playful, spend, ended, booked, failed, voiced, log, during, againMs });
    this.settled = () => {};   // told of each reel as it can be watched, or has failed: the front door's too (Door.over)
    this.saidLate = async () => {};   // told of a reel whose kind of moment was said only as it was watched (judgeLate). The front door's too
    this.giveBack = async () => false;   // gives back what a reel was counted against (`counted`, begin()): true once it is. The front door's, where there is one (createService)
    this.wanted = wanted ?? wantedList(store, { now, log });
    this.private = new Set();   // those about somebody's own trouble, of which nothing is said in any list: hushed(), noted()
    this.judged = new Map();   // and those asked about as they were watched, each with its asking: judgeLate()
    this.unanswered = new Map();   // and of those, the ones Claude could still not say it of: how often it was asked, and from when it may be again
    this.judging = new Map();   // what Claude is being asked this moment, by reel and by what of it ('asked' or 'made'), each with its asking: askOnce()
    this.log = (line) => log(this.hushed(line));
    this.uncounted = new Set();   // those of them that showed who to ring, and so are not counted: uncount()
    this.asked = new Map();   // what each of the last few that failed with nothing to be made for anybody was asked with: forget()
    this.letters = new Map(); // the words of a letter somebody was sent, while its reel is made and no longer: letter()
    this.papers = new Map(); // what the plain rules heard in a document each reel under way is made from: hearPaper()
    this.moments = new Map(); // what kind of moment each reel under way is, by what was asked and by its own words: judge()
    this.queue = [];          // the jobs waiting, in the order they are to be done: enqueue()
    this.active = new Set();  // and those under way: start()
    this.stopped = false;     // the service is stopping, and starts no more of them: stop()
    this.noAway = 0;          // until when reels are lined up for this machine's voice, Speechify having failed (AWAY_MS)
    this.restsUntil = 0;      // until when Speechify is not asked at all, as the month's letters are used up (EMPTY_AWAY_MS)
    this.voiceEmpty = false;  // whether they still are, as far as anybody knows: the pages say that only Peter can read (readAway)
    this.oneLine = oneLine;   // how it asks for one line, for a test to stand in for
    this.restKnown = null;    // both being read from the store, once a start: voiceRest()
    this.turns = new Map();   // the changes being made to each reel's status, one after another: update()
    this.booking = new Map(); // and to its line in the day book: bookMore()
    this.notes = new Map();   // how far each reel that is still being written has got: note()
    this.drafts = new Map();  // and the pictures of its scenes written whole so far: sketch()
    this.picks = new Map();   // and before there are any, the pictures that fit what was asked: pick()
    this.changing = new Map(); // the lines being changed in each ready reel, one after another: change()
    this.checks = new Map();  // and what the fact check says of each whose words are written: checkFacts()
    this.website = new Map(); // and, of each the website wrote, what its line in the log says of what came before its voice: sayChecks()
    this.made = new Set();    // the reels begun since this service started, which resume() leaves alone
    this.landing = new Set(); // those written, whose scenes are being saved here this moment: too late to hand on (handOn())
    this.handed = new Set();  // those handed on, as this copy stops, to the one that takes over: nothing is done to them here any more
    this.passOn = null;       // asks the copy that takes over to pick up a reel, once this one is stopped: stop()
    this.passing = new Set(); // each such asking under way
    this.left = new Set();    // the reels it was asked for while a job of theirs was in hand here: nothing more is kept of them from here
    this.marked = new Map();  // the reels whose mark in MAKING is put, or being put, by this copy: as it is put (mark())
    this.waking = null;       // ends the wait before what a copy before left is picked up: wake()
    // the visitors' reels begun here and still being written, with who is to read each: each will want a voice, so they count
    // towards full() as those already waiting for one do (launch crowd, 18 Dec 2026: 80 let in at once, 77 waiting)
    this.writing = new Map();
    // the reels begun beside another being written for the same question (begin() with `beside`): each is given that one's
    // scenes and reading (took()), and its page shows how far that one has got meanwhile (progress(), sketches())
    this.beside = new Map();
    // the reels deleted since it started: a job, the writer or a link's picture still at work on one never puts any of it
    // back (put()). It knows of those deleted through this copy of the service alone: during a deploy another is at work as
    // well, and what that puts back is taken away as its job ends (afterDeleted) and once it has gone (wake). Ids are never used twice.
    this.removed = new Set();
    this.earlyCards = new Map();   // the pictures of reels still being recorded (card)
    // how many seconds each of the last few reels waited for its first line once its voice began: what the wait says
    // before a reel has a line of its own to go by (firstLineIn)
    this.firstLines = [];
    // how many seconds apart the last few reels were read, by where (slotOf), while there was one to read: what the line's
    // length is reckoned by (lineIn); and when the last of each was done
    this.readings = { here: [], away: [] };
    this.readAt = { here: 0, away: 0 };
  }

  /** How many seconds a reel waits for its first line once its voice begins: the middle of the last few, or null. */
  usualFirstLine() {
    return [...this.firstLines].sort((a, b) => a - b)[Math.floor(this.firstLines.length / 2)] ?? null;
  }

  /**
   * In how many seconds reel `status`, whose voice has begun but has no line yet, may have its first, as the last few
   * reels took (the middle of them), less the time it has waited: null where none has gone before it here, or it has
   * waited longer than they took. The wait said only "Not long now." for 10 to 20 seconds there, and a fresh marker
   * wanted a time (flow round 1216c).
   */
  firstLineIn(status) {
    if (!this.firstLines.length || !(status?.since > 0) || status.recorded > 0) return null;
    const left = this.usualFirstLine() - (this.now() - status.since) / 1000;
    return left > 0 ? Math.ceil(left) : null;
  }

  /**
   * Who reads a reel in `language` (null or 'english' for English) that `narrator` was asked to
   * read: that narrator, by first name, if offered here, 'peter' for Peter, or the usual
   * narrator where none was asked for, or one no longer offered (a choice kept on a device from
   * before). Speechify reads English only, so a reel in another language is Peter's.
   */
  reader(narrator, language = null) {
    const who = narrator === 'peter' ? 'peter' : this.narrators.includes(narrator) && NARRATORS[narrator] ? narrator : this.usual;
    return language && language !== 'english' && NARRATORS[who]?.engine === 'speechify' ? 'peter' : who;
  }

  /**
   * A reel (parsed reel.json) checked: the reel, or a ReelError if it has problems or is past
   * the service's limits. With `slips`, a slip in one of its drawings is a problem too.
   */
  check(raw, { slips = false } = {}) {
    // with the cards alone, neither a stage nor what came after it is a picture here, just as before there were any
    const staged = this.pictures === 'cards' && Array.isArray(raw?.scenes) ? raw.scenes.map((scene, i) => (SINCE_THE_CARDS.includes(scene?.picture?.type) ? i : -1)).filter((i) => i >= 0) : [];
    if (staged.length) throw new ReelError(staged.map((i) => `scene ${i + 1}: picture.type must be one of: ${Object.keys(PICTURES).filter((type) => !SINCE_THE_CARDS.includes(type)).join(', ')}`));
    const reel = reelFromData(raw);
    const over = [...limitProblems(reel, raw), ...(slips ? slipProblems(raw) : [])];
    if (over.length) throw new ReelError(over);
    return reel;
  }

  /** What a reel's status begins as: an id nobody can guess (`id`, where it has one already: pressed()), and when it was made. */
  blank(title, state, id = newId()) {
    const created = this.now();
    this.made.add(id);
    return {
      id,
      title,
      scenes: 0,
      state,
      seconds: 0,
      created: new Date(created).toISOString(),
      video: 'none'
    };
  }

  /** What is known of a reel once its scenes are: how many, and about how long it will run. */
  measure(reel) {
    return { title: reel.title, scenes: reel.scenes.length, seconds: Math.round(reelMs(reel) / 1000) };
  }

  /**
   * Checks a reel (parsed reel.json) and starts recording it. Throws a ReelError if it has
   * problems or is past the service's limits, or a BusyError if too many jobs are waiting.
   * `improves` is the id of an earlier reel this one is a change to: the lines the two share
   * keep their recordings, so only what changed is recorded (`kept` in its status says how
   * many). The earlier reel need not be recorded yet: it will be by the time this one's turn comes. It is read by whoever
   * read that one, or was asked to, unless another is asked for or it is in another language: made clearer, a reel Hugh had
   * been asked to read came back in Imogen's voice, and none of its lines kept their recordings (24 Dec 2026).
   * `language` is the language its words are in, for the narrator to read it in: one of `languages`, or English.
   * `narrator` is who reads it, by first name: one of `narrators`, or Peter.
   * What comes back says too, as `lacks`, what the bank had no picture of, where nothing is drawn for it: { cards, standIns, places }.
   * `wishes` are the things it wished the library had, and `topic` what it is about (one of
   * TOPICS in daybook.mjs): both are kept in the day book, and in its status for counting.
   * With `owned`, what comes back has a `key` too, as begin() gives one: only its holder may delete the reel.
   */
  async create(given, { improves = null, language = null, narrator = null, wishes = null, topic = null, owned = false, sure = false } = {}) {
    const taken = tidySaid(given), much = overfull(taken);
    if (much) throw new ReelError([`This holds far more than a reel can: ${much}.`]);
    const spoken = language && language !== 'english' ? language : null;
    let before = null, reader = null, last = null;
    /** The reel as it would be made of `given`: laid out, and checked. */
    const fits = (given) => {
      if (last?.given === given) return last;
      const { raw, steps: laid } = laidOut(given);   // a slip in where things stand is mended here
      last = { given, raw, laid, reel: this.check(raw, { slips: true }) };   // whoever sent it can mend anything else and send it again, at no cost
      return last;
    };
    // what it can be sent back for is said before anybody is asked for its pictures: that is seconds, and no reel comes of it. Its scenes are only looked at then where
    // it is to be `sure`: a person under a name nobody has is a plain card until they are found, and a card can wear no coat, so a good reel would go back too
    const words = tidySaid(plainDashes(taken));
    let pictured = await this.pictured(words, { first: async (given) => {
      if (sure) fits(given);
      if (narrator && narrator !== 'peter' && !(this.narrators.includes(narrator) && NARRATORS[narrator])) {
        throw new ReelError([`narrator: the narrators here are ${[...new Set([this.usual, 'peter', ...this.narrators])].map(languageName).join(', ')}, not ${JSON.stringify(narrator)}. Leave it out for ${languageName(this.usual)}.`]);
      }
      before = improves ? await this.status(improves) : null;
      const readBefore = before && (before.language ?? null) === spoken ? before.stoodFor ?? before.narrator ?? 'peter' : null;
      reader = this.reader(narrator || readBefore, spoken);
      if (spoken && !this.languages.includes(spoken)) {
        throw new ReelError([`language: Peter reads ${['English', ...this.languages.map(languageName)].join(', ')} here, not ${JSON.stringify(language)}. Write the reel in English, and tell the person so.`]);
      }
      this.mayWait(reader);
    } });
    let sound;
    try {
      try { sound = fits(pictured.raw); } catch (err) {
        if (!sure || !pictured.looked) throw err;
        pictured = await this.pictured(words, { look: false });   // right with plain cards, which is all that was asked of it, and not with what was found: so it has the cards
        sound = fits(pictured.raw);
      }
      this.mayWait(reader);   // and again, as others may have come while they were looked for
    } catch (err) { throw Object.assign(err, { looked: pictured.looked === true }); }
    const { missing, unplaced, stoodIn, drawing } = pictured, { raw, laid, reel } = sound, who = reader === 'peter' ? null : reader;
    const status = { ...this.blank(reel.title, 'queued'), ...this.measure(reel) };
    await this.put(status.id, 'reel.json', JSON.stringify(raw));
    const kept = await this.shared(improves, reel, { language: spoken, narrator: who });
    if (kept) Object.assign(status, { improves, kept });   // its recordings are fetched when this one's turn comes (run)
    // the reel it is a change to, whatever it kept of it, for whoever deletes it to hear that one is still up (delete_reel): the one they named, never what
    // that one was made from, which may be somebody else's. Only the holder of its key is told
    if (before) status.earlier = improves;
    if (spoken) status.language = spoken;
    if (who) status.narrator = who;
    if (drawing) status.drawing = drawing;
    status.made = madeOf({ way: 'connector' });   // Claude is told no place, so the reel answers for none
    if (reelTrouble(raw)) this.private.add(status.id);
    const noted = this.noted(status, raw, { how: 'connector', wishes: [...missing, ...Object.keys(stoodIn), ...unplaced, ...(Array.isArray(wishes) ? wishes : [])], topic });
    if (unplaced.length) this.log(`${status.id}: no place called ${unplaced.join(', ')}, so its stage is plain`);
    if (pictured.narrowed?.length) this.log(`${status.id}: the kind the reel means, not a general picture: ${pictured.narrowed.join(', ')}`);
    await this.save(status);
    if (laid.length) this.log(`${status.id}: laid out by the service: ${layoutInShort(laid)}`);
    const key = owned ? await this.keyFor(status.id) : null;
    const judged = await this.bookNew(status.id, noted, pictured);
    this.during('what kind of moment a reel is', this.judge(status.id, 'made', wordsOfReel(raw), { given: wasGiven(status) }).then(judged));
    this.enqueue(this.voiceJob(status));
    // with nothing before it its recording has begun already, and whoever asked is told so
    const made = this.hand(status.id) ? { ...status, state: 'recording' } : status;
    const lacks = !this.drawer && (missing.length || unplaced.length || Object.keys(stoodIn).length) ? { cards: missing, standIns: stoodIn, places: unplaced } : null;
    return { ...made, ...(lacks ? { lacks } : {}), ...(key ? { key } : {}) };
  }

  /**
   * A reel (reel.json, parsed) with the pictures its stages name that the player does not draw
   * itself, from the picture bank (fill in bank.mjs): { raw, missing, unplaced, stoodIn, drawing }. `missing` are
   * the names the bank had no picture of, each with a plain card to stand for it, and `unplaced`
   * the places a stage named that nobody has, each such stage plain instead. Before that, a name
   * the bank lacks that is a picture there is under another name ("flying bee" is the bee) is
   * that picture, and is not missing; and one that a picture there is is fair enough to stand
   * in for ("wyvern" as the dragon) is that picture under its own label, and is in `stoodIn`
   * ({ name: picture }) instead (matched()). Nothing is drawn while a visitor waits: `drawing`
   * is null, and every name in `missing`, `stoodIn` and `unplaced` goes on the list of pictures
   * wanted once the reel is taken (want()). `narrowed` says each general name that gave way to
   * the kind the reel means ("planet as earth", fill in bank.mjs).
   *
   * Only where the service has a drawer (PIXELREEL_DRAW=1, as before 16 Dec 2026) does no
   * picture stand in, and `drawing` say which names will be drawn while the reel is recorded, as
   * { names }. Every reel is drawn the one way (DRAW in drawer.mjs): `names` are as many as it
   * draws (its `most`, the reel's drawing places), and `more` the rest, in turn, for a place
   * one of them gives up by turning out to be a person, who is never drawn (drawMissing). A
   * name with less room where it stands than the widest drawing takes has it in `room`, in
   * letters across, for the drawer to keep to (roomFor in layout.mjs).
   *
   * `first` is given the reel as the bank alone fills it, before the matcher is asked for anything, and what it throws ends it there. `looked` is whether the
   * matcher was asked, which is paid for whatever comes of it; with `look` false it is not.
   */
  async pictured(raw, { first = null, look = true } = {}) {
    if (!this.bank || this.pictures === 'cards') { await first?.(raw); return { raw, missing: [], unplaced: [], narrowed: [], stoodIn: {}, drawing: null }; }
    let { raw: filled, missing, unplaced = [], narrowed = [] } = await this.bank.fill(raw);
    await first?.(filled);
    const asks = look && missing.length > 0 && Boolean(this.matcher && this.bank.things), looked = asks ? await this.matched(filled, missing) : null;
    const lacked = missing, matched = looked?.pairs ?? new Map(), standIns = this.drawer ? new Map() : looked?.standIns ?? new Map();
    if (matched.size || standIns.size) ({ raw: filled, missing, unplaced = [], narrowed = [] } = await this.bank.fill(raw, { matched, standIns }));
    const stoodIn = Object.fromEntries([...standIns].filter(([name]) => lacked.includes(name) && !missing.includes(name)));
    const names = this.drawer ? missing.slice(0, DRAW.most) : [];
    if (!names.length) return { raw: filled, missing, unplaced, narrowed, stoodIn, drawing: null, looked: asks };
    const more = missing.slice(DRAW.most), room = roomFor(filled, missing);
    return {
      raw: filled,
      missing,
      unplaced,
      narrowed,
      stoodIn,
      looked: asks,
      drawing: { names, ...(more.length ? { more } : {}), ...(Object.keys(room).length ? { room } : {}) }
    };
  }

  /**
   * For the names `missing` of a reel the bank has filled (`filled`), the pictures there are of
   * the same things under other names, and of things fair enough to stand in for them (the
   * matcher, match.mjs, shown what the picker chose too, where nothing is drawn): { pairs,
   * standIns }, two Maps from a name to a picture's, or null when there is no matcher or no
   * look was made (matchedIn).
   */
  async matched(filled, missing) {
    if (!this.matcher || !this.bank.things) return null;
    return matchedIn(filled, missing, { things: this.bank.things(), match: this.matcher, pick: this.drawer ? null : this.picker });
  }

  /**
   * Notes what a reel that has been taken lacked (pictured() gave it) on the list of pictures
   * wanted (wanted.mjs): the things a card or a stand-in showed, and the places a stage was
   * plain for. Never throws.
   */
  want({ missing = [], stoodIn = {}, unplaced = [] }) {
    if (this.pictures === 'cards') return Promise.resolve();
    return this.wanted.note({ cards: missing, standIns: stoodIn, places: unplaced });
  }

  /**
   * How many of a checked reel's lines the earlier reel `from` also says, word for word, in the
   * same language and the same voice. None if `from` is not a reel.
   */
  async shared(from, reel, { language = null, narrator = null } = {}) {
    const earlier = await this.status(from);
    if (!earlier || (earlier.language ?? null) !== language || (earlier.narrator ?? null) !== narrator) return 0;
    let before;
    try { before = reelFromData(await this.reel(from)); } catch { return 0; }   // not written yet
    const said = new Set(before.scenes.map((scene) => scene.say));
    return new Set(reel.scenes.map((scene) => scene.say).filter((line) => said.has(line))).size;
  }

  /**
   * Gives reel `to` the recordings reel `from` has of `lines` (the words `to` says), so the
   * recorder finds them done and records only the rest. How many it gave; none if `from`
   * has gone, or could not be recorded.
   */
  async borrow(from, to, lines) {
    return this.#carry((await this.status(from))?.state === 'ready' ? await this.manifest(from) : null, (name) => this.file(from, name), to, lines);
  }

  /** borrow() from a reading kept at `at` in the store (Saved.readings), which is of `to`'s own reader. */
  async borrowKept(at, to, lines) {
    const manifest = await this.store.get(`${at}/audio/manifest.json`);
    return this.#carry(manifest && JSON.parse(manifest), (name) => this.store.get(`${at}/${name}`), to, lines);
  }

  /** borrow()'s work: the recordings of `lines` that `manifest` lists, each had by `fileOf(name)`, put in reel `to`. How many. */
  async #carry(manifest, fileOf, to, lines) {
    const wanted = new Set(lines), kept = [];
    for (const clip of manifest?.clips ?? []) {
      if (!wanted.has(clip?.text) || !MADE_CLIP.test(clip.file)) continue;
      const bytes = await fileOf(`audio/${clip.file}`);
      if (!bytes) continue;
      await this.put(to, `audio/${clip.file}`, bytes);
      kept.push(clip);
    }
    if (kept.length) await this.put(to, 'audio/manifest.json', JSON.stringify({ ...manifest, clips: kept }));
    return kept.length;
  }

  /**
   * Starts a reel whose scenes are still being written: it has an id, and so a page to wait
   * on, at once. write() gives it its scenes, or fail() gives up on it. With `owned`, what
   * comes back has a `key` too, which is kept nowhere: whoever holds it may delete the reel
   * (owns()). With `quiet` it is the service's own, made with nobody waiting for it (a reel
   * to keep ready, saved.mjs): every visitor's reel is recorded before it. Throws a BusyError
   * if too many reels are waiting for whoever is to read it: `narrator`, in `language`, as write() is told them.
   * With `beside`, the id of a reel being written for the same question this moment, it is not written: it is given that
   * one's scenes once they are (took()), and its reading as it comes, so it costs nothing and keeps nobody out.
   * `own` is what its maker's plan gives it, or null (Door.ownOf): { first, end }, that it is read before the others waiting,
   * and the ending of their own it is to have (ending.mjs).
   * `as` is what pressed() gave for the press it is made for: its id, and its key.
   * `sameMaker`: whoever asked for it holds the key of the reel it `follows`, or is made `again` from, so what was typed for that one is theirs (chain()).
   */
  async begin(title, { as = null, owned = false, follows = null, sameMaker = false, again = null, notes = null, quiet = false, from = null, made = null, language = null, narrator = null, beside = null, cannot = null, own = null, counted = null, notCounted = false } = {}) {
    const reader = this.reader(narrator, language), first = own?.first === true;
    if (!beside) this.mayWait(reader, first);
    const status = this.blank(title, 'writing', as?.id);
    if (quiet) status.quiet = true;
    else if (beside) {
      this.beside.set(status.id, beside);
      if (first) this.during('a reel made first', this.goFirst(beside).catch((err) => this.log(`${beside}: could not be made first: ${err.message}`)));
    }
    else this.writing.set(status.id, { reader, first });   // counted from now, before anything is waited for, so that a press a moment after this one counts it
    // where it is made from (madeOf in daybook.mjs): which way it was asked for, and the place it answers for
    if (made) status.made = madeOf(made);
    if (made?.phone) status.tall = true;   // so that its film is one for a phone (ownFilm)
    // what it is made from (fromOf in writer.mjs: a question, a page, a document...), for its end to say once it is written
    if (from) status.from = from;
    // what it was counted against (Door.countedOf), for whichever copy finds that it cannot be heard: never sent to a page, and gone once it plays
    if (counted) status.counted = counted;
    if (notCounted) status.notCounted = true;   // as it showed who to ring (uncount)
    // a question about somebody's health, money, rights or safety: what about, for its maker's page to say who to ring (helpOf in official.mjs)
    const help = again ? (await this.status(again))?.[sameMaker ? 'help' : 'reads'] : from?.what === 'question' && notes ? helpAsked(notes.at(-1)) : null;
    if (help) status.help = help;
    if (again && sameMaker) Object.assign(status, momentKept({ asked: (await this.status(again))?.momentAsked }));   // the same thing asked, made simpler or shorter: whoever was only sent that one is told nothing of it
    if (tellsOfThem(status.momentAsked) || (notes && await inTurns(readTrouble(notes.at(-1))))) this.private.add(status.id);
    // what the plain rules hear in it, or heard in the one that whoever asks made before it: one made simpler has no words of its own, and one made from a note has only the note,
    // and its link said the name of a cry that Claude had called ordinary (nameable in server.mjs, 25 Dec 2026)
    const cries = [notes ? await rulesHear(notes.at(-1), Boolean(from) && from.what !== 'question') : null, sameMaker && (again || follows) ? (await this.status(again || follows))?.cries : null];
    if (cries.some(Boolean)) status.cries = cries.includes('away') ? 'away' : 'heard';
    // what it was asked for that no reel can do (cannotDo in try.mjs: 'logo'; its writer may find another: UNDONE), for its page to say to whoever made it
    if (cannot) status.cannot = cannot;
    // a reel made from notes: the ones it was made from, and the reel they were left on (if any), so that the reel after it can be told the whole chain (chain())
    if (follows) status.follows = follows;
    if (follows && sameMaker) status.sameMaker = true;
    // a reel made again, simpler or shorter: the one it was made from, for its page to lead back to (never part of a chain)
    if (again) status.again = again;
    // kept only as far as chain() will ever give them: a first reel's notes may be a whole letter or transcript, which is not kept
    if (notes) await this.put(status.id, NOTES, JSON.stringify(notes.map(cutNote)));
    await this.#theirs(status, own);
    await this.save(status);
    return owned ? { ...status, key: await this.keyFor(status.id, as?.key) } : status;
  }

  /**
   * The reel of one press of Make it, by the word its page made up for that press and told nobody else (pressOf in
   * site/js/door.js): { id, key, status }, its `status` null until it is begun, with begin()'s `as`. The id and the key both
   * come out of the word, and neither gives the word away, so nothing more is kept, and the copy of the service a release brings
   * knows the press as well as the one it was made on. A press whose answer never reached its page is so given the reel
   * already begun, and its key. One that failed, or was deleted, is not given again: the press then makes another.
   */
  async pressed(word) {
    for (let n = 0; n < PRESS_MOST; n++) {
      const [id, key] = [['reel', 16], ['key', 24]].map(([what, bytes]) => createHash('sha256').update(`pixelreel ${what} ${n} ${word}`).digest().subarray(0, bytes).toString('base64url'));
      const status = this.removed.has(id) ? { state: 'failed' } : await this.status(id);
      if (status?.state !== 'failed') return { id, key, status };
    }
    return null;
  }

  /**
   * Gives reel `id`, begun beside reel `leader` (begin() with `beside`), leader's scenes now that they are written, and what its
   * status says of them: it is then waiting for its voice, which it is to be given by leader's reading (follow(), asKept()),
   * so it is lined up for none. Its line in the day book has it made from a copy of another's, as a kept reel's is. Its status,
   * or null where either reel has gone, or leader was never written, or `id` is no longer waiting for its scenes.
   */
  async took(id, leader) {
    // the check of its facts, looked for before its words are read: should leader be deleted, changed or lost, this one is read for itself, and what was wrong is
    // put right in it as it would have been in leader's. It read out the words as they were before the check, and nothing said so (25 Dec 2026)
    const check = this.checks.get(leader);
    const theirs = await this.status(leader), raw = theirs && !theirs.changed && ['queued', 'recording', 'ready'].includes(theirs.state) ? await this.file(leader, 'reel.json', theirs) : null;
    const mine = raw ? await this.status(id) : null;
    if (mine?.state !== 'writing' || this.handed.has(id) || await this.reworded(leader)) return null;   // or a line of it is being changed as it is read
    this.landing.add(id);
    await this.put(id, 'reel.json', raw);
    const reel = JSON.parse(raw), changes = { ...Object.fromEntries(BESIDE.filter((name) => theirs[name] !== undefined).map((name) => [name, theirs[name]])), ...helpKept(mine.help, { ...reel, topic: theirs.topic }),
      ...(check ? { facts: 'checking' } : theirs.facts ? { facts: factsStand(theirs) ? theirs.facts : 'unchecked' } : {}), state: 'queued' };
    // paid for once, by leader
    if (check) this.checks.set(id, { answer: check.answer, get back() { return check.back; }, get found() { return check.found && { ...check.found, cents: 0 }; } });
    const noted = this.noted({ ...mine, ...changes }, reel, { how: 'a kept copy', topic: theirs.topic ?? null, kept: { match: 'same words' } });
    const status = await this.update(id, changes);
    const judged = status ? await this.bookNew(id, noted, {}) : null;
    this.landing.delete(id);
    // its film is the other's, so what is said of that one is said of it, once it is
    if (judged) this.during('what kind of moment a reel is', this.askOnce(id, 'made', async () => {
      await this.judging.get(`${leader} made`);
      const { made } = this.moment(await this.status(leader) ?? { id: leader });
      if (made) await this.tellMoment(id, 'made', made);
    }).then(judged));
    return status;
  }

  /**
   * Keeps a copy of ready reel `id` under `to` in the store, for adopt() to make reels of: what
   * it plays (its reel.json, recordings, picture and video) and nothing that is its own (its
   * status, its key, the notes it was made from). Gives what its status says of it, for whoever
   * keeps the copy to hand back to adopt(): { title, scenes, seconds, topic, missing, taught, facts, example }. Null
   * if it is not ready, or if what was copied would not play whole (a reel deleted while it was copied):
   * then nothing is left under `to`, so no part copy is ever kept (odd-data hunt S1, 18 Dec 2026).
   */
  async lend(id, to) {
    const status = await this.status(id);
    // nor is one its maker has changed: the words are theirs now, and nobody else is to be given them
    if (status?.state !== 'ready' || status.changed) return null;
    await this.card(id);   // its picture for a link, drawn now if nobody has asked for it yet
    const copied = new Map();
    for (const [name, key] of await this.files(id, status)) {
      if (name === 'status.json' || name === OWNER || name === NOTES || name === LOGO || name === LINES || OLD_CARDS.includes(name) || FILM_KINDS.some((kind) => name === FILMS[kind].file && (status[kind] !== 'ready' || status.end))) continue;   // a video that ends with somebody's own name is theirs
      const bytes = await this.store.get(key);
      if (!bytes) continue;
      await this.store.put(`${to}/${name}`, bytes);
      copied.set(name, bytes);
    }
    if (!wholeCopy(copied) || await this.reworded(id)) {   // or changed while it was copied
      await this.store.remove(to);
      return null;
    }
    return { title: status.title, scenes: status.scenes, seconds: status.seconds, ...(status.topic ? { topic: status.topic } : {}), ...(status.missing ? { missing: status.missing } : {}), ...(status.taught ? { taught: status.taught } : {}),
      ...(status.facts ? { facts: status.facts } : {}), ...(status.example ? { example: true } : {}) };   // for its page (helpOf in official.mjs)
  }

  /**
   * The video of reel `id` (or its upright one: `kind`) once it is made, for a copy kept of it (lend()): null if it has none, if it ends with its maker's
   * own name (ending.mjs), or if its maker has changed a line of it, as the words are theirs then (lend()): a line changed while
   * the video was being made was in the film everybody who asked the same was given (24 Dec 2026). What its status says is asked
   * for once the film is read, so none changed while it was read is given either.
   */
  async lendVideo(id, kind = 'video') {
    const film = (await this.filmed(id, kind)) ? await this.file(id, FILMS[kind].file) : null, status = film && await this.status(id);
    return status && !status.end && !status.changed ? film : null;
  }

  /**
   * True once whoever made reel `id` has changed a line of it, or is in the middle of it: the words are theirs then, and nobody
   * else is to be given them. Asked by whatever copies a reel's words for somebody else, and once they are read, never before
   * alone: what the line said is put in the store before the new one is (LINES), and `changed` in its status last of all, so a copy
   * made between the two had the new line in it and nothing to say so (24 Dec 2026).
   */
  async reworded(id) {
    return Boolean((await this.status(id))?.changed) || (await this.store.size(`reels/${id}/${LINES}`)) !== null;
  }

  /**
   * A reel of somebody's own from a copy kept under `from` (lend()): ready at once, with
   * nothing written, drawn or recorded, and nothing of the copy's copied: it is played from the copy (`copy` in its status,
   * file()), which is kept for good from now on (HANDED). `of` is what lend() said of the copy. `notes` are
   * what was asked for, kept for the reels after it to be told (chain()), and with `owned`
   * what comes back has a `key`, as begin() gives one. It has its own line in the day book,
   * as made from a kept copy, with what `kept` says of how it was found: { match, cents }
   * (entryOf in daybook.mjs). Null if no whole reel is kept there.
   *
   * With `reader` (a narrator's first name, or 'peter') it is the copy's scenes read afresh by them: nothing is written or
   * drawn, and the critic, who looked at its pictures when it was made, is not asked again, so it costs its reading alone.
   * Its scenes and pictures are the copy's, and its voice its own. It waits its turn to be recorded as any reel does. Throws a BusyError if too many reels are waiting for that reader.
   * With `spare`, the asker never chose that reader, so is not kept waiting for them: where they cannot read it, or have
   * read nothing in SPARE_WAIT, the copy is given as it is kept (asKept()).
   * `own` is what its maker's plan gives it, as for begin().
   * With `alongside`, the same scenes are being read by that reader for another reel already: this one is not lined up to be
   * read, costs nothing and keeps nobody out, and is given that reading as it comes (follow()).
   * With `words`, the copy's reel.json with lines of it put right (mends.mjs), it is that that is read, and is its own.
   * With `had`, a folder in the store with what that reader has read of it before, those lines are taken from there, and only the rest are read.
   * With `lasting` it is read for one of the answers' own pages, which plays it itself (Saved.readRest): nobody's reel, so it has no line in the day book, and no film.
   * `as` is what pressed() gave for the press it is handed out for: its id, and its key, as for begin().
   */
  async adopt(from, of, { notes = null, owned = false, kept = null, made = null, reader = null, spare = false, alongside = false, words = null, own = null, as = null, had = null, lasting = false } = {}) {
    if (reader && !alongside) this.mayWait(reader, own?.first === true);
    const there = (await this.store.list(from)).map((key) => key.slice(from.length + 1));
    if (!there.includes('reel.json') || !there.includes('audio/manifest.json')) return null;
    const status = { ...this.blank(String(of?.title ?? ''), reader ? 'queued' : 'ready', as?.id), scenes: of?.scenes ?? 0, seconds: of?.seconds ?? 0 };
    const id = status.id;
    let raw, who = reader;
    try {
      const [reel, manifest] = await Promise.all([this.store.get(`${from}/reel.json`), reader ? null : this.store.get(`${from}/audio/manifest.json`)]);
      if (!reel || (!reader && !manifest)) throw new Error('part of it has gone');   // the copy was being taken away: nothing of it is handed out
      raw = words ?? JSON.parse(reel);
      if (manifest) who = readerOf(JSON.parse(manifest));
      // kept for good from now on, as this reel is played from it
      if (!there.includes(HANDED)) await this.store.put(`${from}/${HANDED}`, JSON.stringify({ since: new Date(this.now()).toISOString() }));
    } catch (err) {
      this.log(`${id}: could not be made from the copy kept at ${from}: ${err.message}`);
      return null;
    }
    await this.#theirs(status, own);
    if (made?.phone) status.tall = true;
    if (lasting) status.lasting = true;
    if (reader && !alongside && had) status.had = had;   // fetched when its turn comes (run)
    const played = await this.#playedFrom(from, raw, (name) => there.includes(name), Boolean(status.end));
    status.copy = { from, voice: !reader, ...played.copy, ...(words ? { card: false } : {}) };
    if (words) await this.put(id, 'reel.json', JSON.stringify(words));
    if (!reader) {
      Object.assign(status, { longest: longestName(raw), longestSaid: longestSaid(raw) });
      for (const kind of FILM_KINDS) if (played.films[kind]) status[kind] = 'ready';
      if (this.videoAfterVoice && !played.films[ownFilm(status)]) status[ownFilm(status)] = 'queued';   // kept before that was made (Saved.later): this one has its own
    }
    if (who !== 'peter') status.narrator = who;   // so that the reel after it is read by them too
    if (reader) status.reread = true;
    if (reader && spare) status.spare = from;
    if (notes) await this.put(id, NOTES, JSON.stringify(notes.map(cutNote)));
    if (made) status.made = madeOf(made);
    const noted = this.noted(status, raw, { how: 'a kept copy', topic: of?.topic ?? null, kept });
    if (of?.missing?.length) status.missing = of.missing;
    // what it taught, as the copy's maker said; and it is from a question, as every reel handed out so is (saved.mjs)
    if (taughtOf(of?.taught)) status.taught = taughtOf(of.taught);
    status.from = { what: 'question' };
    // whether its facts stood when it was kept (factsStand), and what it is about, for its page (helpOf in official.mjs)
    if (of?.example) status.example = true;
    if (of?.facts) status.facts = of.facts;
    Object.assign(status, helpKept(notes ? helpAsked(notes.at(-1)) : null, { ...raw, topic: status.topic }));
    await this.save(status);
    const key = owned ? await this.keyFor(id, as?.key) : null;
    if (!lasting) await this.book(id, noted);
    if (reader && !alongside) this.enqueue(this.voiceJob(status));
    else if (status[ownFilm(status)] === 'queued') this.enqueue({ id, kind: ownFilm(status) });
    return key ? { ...status, key } : status;
  }

  /**
   * What a reel played from the copy kept at `from` (its reel.json `raw`, and whatever file `has(name)` is true of) has of it: { copy, films }, what its `copy` says of
   * that (fromCopy()), and which of the copy's films are its own too ({ video, upright }). None is where the reel has an ending (`end`) of its maker's own, nor
   * where it is from before its scenes were drawn again (FILMED_WITH), nor then is the copy's picture for a link: each is made afresh.
   */
  async #playedFrom(from, raw, has, end) {
    const drawn = this.drawnMark(raw), films = {};
    for (const [kind, { file, mark }] of Object.entries(FILMS)) films[kind] = !end && has(file) && (drawn === null || String(await this.store.get(`${from}/${mark}`)) === drawn);
    return { copy: { ...(end || (has(FILMS.video.file) && !films.video) ? { film: false } : {}), ...(films.upright ? { upright: true } : {}) }, films };
  }

  /**
   * True if film `kind` of reel `id`, of `status`, was made for the copy it is played from while it waited to be drawn here: it is that one then, and there
   * is nothing to draw. A thing to try pressed on forty phones in a minute was forty films else, all the same.
   */
  async #madeMeanwhile(id, status, kind) {
    const { copy } = status;
    if (!copy?.voice || copy.changed || status.changed || status.end || copy.film === false || await this.store.size(`${copy.from}/${FILMS[kind].file}`) === null) return false;
    const raw = await this.store.get(`${copy.from}/reel.json`);
    if (!raw || !(await this.#playedFrom(copy.from, JSON.parse(raw), (name) => name === FILMS[kind].file, false)).films[kind]) return false;
    await this.update(id, { [kind]: 'ready', [FILMS[kind].part]: undefined, [FILMS[kind].asked]: undefined, ...(kind === 'upright' ? { copy: { ...copy, upright: true } } : {}) });
    return true;
  }

  /**
   * Notes in `status`, of a reel about to be saved, what its maker's plan gives it (`own`, Door.ownOf): `first`, that it goes
   * before the others waiting to be read; and `end`, the ending of their own, with its logo beside it (LOGO). Kept with the
   * reel as they are now, so one changed or taken off later changes no reel made before.
   */
  async #theirs(status, own) {
    if (own?.first) status.first = true;
    if (!own?.end) return;
    const { logo = null, ...end } = own.end;
    if (logo) await this.put(status.id, LOGO, logo);
    status.end = { ...end, ...(logo ? { logo: true } : {}) };
  }

  /**
   * A key for reel `id` that nobody else has (`key`, where its press has one: pressed()). Only what it hashes to is kept: with it,
   * whoever was given it may delete the reel (owns()), and without it nobody may.
   */
  async keyFor(id, key = randomBytes(24).toString('base64url')) {
    await this.put(id, OWNER, createHash('sha256').update(key).digest('hex'));
    return key;
  }

  /**
   * The chain of reels that led to reel `id`, oldest first and `id` last: each reel was made
   * from the notes left on the one before it (begin() with `follows`). Each is { id, title,
   * scenes, notes }: its title, its scenes' titles and what is said in them, and the notes it
   * was made from (null for the first, which was made some other way). At most `most` reels,
   * the newest; a reel that has gone, or is not written, ends the chain there.
   *
   * What somebody typed is theirs. `mine`: whoever asks holds reel `id`'s key (owns()). The notes of a reel, and the reel before it, are
   * given only as far back as each reel was asked for by whoever held the key of the one before (`sameMaker`): the first that was not
   * is its title and scenes, as anybody with its link has them, and the chain ends there. So nobody is given them by making a reel
   * of their own from it first. A reel begun before `sameMaker` was kept counts as not (24 Dec 2026).
   */
  async chain(id, most, { mine = false } = {}) {
    const found = [], seen = new Set();
    for (let at = id, theirs = mine; at && found.length < most && !seen.has(at);) {
      seen.add(at);
      const status = await this.status(at), raw = status && status.state !== 'writing' && status.state !== 'failed' ? await this.reel(at) : null;
      if (!raw) break;
      // the notes it was made from, each cut to a note's length: a first reel's may be a whole transcript, which the chain need not carry
      const kept = theirs ? await this.store.get(`reels/${at}/${NOTES}`) : null;
      const notes = kept ? JSON.parse(kept).map(cutNote) : null;   // and a reel's kept before they were cut when kept
      found.unshift({
        id: at, title: String(raw.title ?? ''),
        scenes: (unchecked(raw, status.checked, status.language ?? 'english').scenes ?? []).map((scene) => ({ title: scene.title ?? '', say: scene.say ?? scene.caption ?? '', ...(scene.say && scene.caption && /\d|@/.test(scene.caption) ? { caption: scene.caption } : {}) })),
        notes
      });
      at = theirs ? status.follows ?? null : null;
      theirs = status.sameMaker === true;
    }
    return found;
  }

  /** True if `key` is the one begin() gave whoever began reel `id`. */
  async owns(id, key) {
    if (!isId(id) || typeof key !== 'string' || !key) return false;
    const kept = await this.store.get(`reels/${id}/${OWNER}`);
    if (!kept) return false;
    const mine = createHash('sha256').update(key).digest(), theirs = Buffer.from(kept.toString(), 'hex');
    return mine.length === theirs.length && timingSafeEqual(mine, theirs);
  }

  /**
   * Gives a reel started with begin() its scenes (parsed reel.json) and starts recording it.
   * Throws a ReelError, leaving the reel still waiting to be written, if they have problems.
   * `language` is the language its words are in, for the narrator to read it in: one of
   * `languages`, or English; `narrator` is who reads it: one of `narrators`, or Peter;
   * `searches` how many web searches its writer made, and `matched` what a
   * check of whether a reel was kept for a question that meant the same cost, in cents (alike.mjs), for the day book, and
   * `writer` who wrote it and what writing it cost ({ model, cents, from }: writeChecked in writer.mjs). Its facts are checked from
   * now on, while its pictures are found and it is recorded (checkFacts): against what is so, for what was `asked` and in what `place`, or against what it was made from (`given`). Null if the reel has gone, or is
   * no longer waiting for its scenes. A reel that looked something up on the web comes with `checked` (site/js/checked.js):
   * the day, and the pages its search gave it, which go in its status for its page, and in place of its last caption.
   * `careful(topic)` says whether it is a careful paper's (carefulOf in writer.mjs), kept in its status as `careful` for the reels made from it, as is `sent`, that somebody was sent it.
   */
  async write(id, given, { language = null, narrator = null, searches = 0, matched = 0, writer = null, asked = '', place = null, given: from = null, chosen = null, careful = null, letter = null } = {}) {
    // with the stage, the things the writer wished the library had come with the reel, and are kept apart from it
    // and what it is about (TOPICS in daybook.mjs), which is not part of the reel either
    // nor "general", which is the website writer's word that nothing in the reel is anybody's own (saved.mjs): kept in its status
    // nor "reach", its word of how far the answer holds (reach.mjs): kept in its status too
    // nor is "improves", which is the connector's: the writer reads of it in the guide, and now and then says it of a reel it is putting right
    // nor "checked", the website writer's word of what it looked up, and when (only the writer's: Claude's own is never passed on)
    // nor "taught", the website writer's one line of what the reel teaches, which its end says (taughtOf): kept in its status
    // nor "undone", its word of what was asked of the reel that none can do (UNDONE): kept in its status as `cannot`
    const takes = given !== null && typeof given === 'object' && !Array.isArray(given) && (Object.hasOwn(given, 'topic') || Object.hasOwn(given, 'general') || Object.hasOwn(given, 'reach') || Object.hasOwn(given, 'improves') || Object.hasOwn(given, 'checked') || Object.hasOwn(given, 'taught') || Object.hasOwn(given, 'undone') || (this.pictures !== 'cards' && Object.hasOwn(given, 'wishes')));
    // stopped by whoever asked for it while it was written (DELETE, Stop on its page): nothing more is drawn for it
    if ((await this.status(id))?.state !== 'writing') {
      this.notes.delete(id);
      this.drafts.delete(id);
      this.picks.delete(id);
      this.writing.delete(id);
      return null;
    }
    const { wishes = null, topic = null, general = null, reach = null, checked: said = null, taught = null, undone = null, ...rest } = takes ? given : {};
    delete rest.improves;
    const checked = checkedOf(said);
    if (takes && this.pictures === 'cards' && Object.hasOwn(given, 'wishes')) rest.wishes = wishes;   // not taken with the cards: the checks say so
    // the website's reels are all one format, the service's to name: one named wrongly ("pixelreel") is not written again for that
    const named = tidySaid(plainDashes(takes ? rest : given)), formatted = named !== null && typeof named === 'object' && !Array.isArray(named) ? { ...named, format: REEL_FORMAT } : named;
    // a scene that says what another said goes back to its writer before its pictures are found or a line of it read
    const repeated = repeats(formatted);
    if (repeated.length) throw new ReelError(repeated);
    const pictured = await this.pictured(formatted);
    // a slip in where things stand is mended here, rather than the whole reel written again (layout.mjs)
    const { missing, unplaced, stoodIn, drawing } = pictured, { raw: laid, steps } = laidOut(pictured.raw);
    if (unplaced.length) this.log(`${id}: no place called ${unplaced.join(', ')}, so its stage is plain`);
    if (pictured.narrowed?.length) this.log(`${id}: the kind the reel means, not a general picture: ${pictured.narrowed.join(', ')}`);
    const unmet = undoneOf(undone, this.languages);
    const raw = checked ? withChecked(laid, checked, this.languages.includes(language) ? language : 'english') : laid;
    if (steps.length) this.log(`${id}: laid out by the service: ${layoutInShort(steps)}`);
    const reel = this.check(raw);
    const status = await this.status(id);
    if (status?.state !== 'writing' || this.handed.has(id)) {
      this.writing.delete(id);
      return null;
    }
    this.landing.add(id);
    // only a draft that will be read has its facts checked: one the checks send back costs no check (its pictures took a moment)
    this.checkFacts(id, formatted, { asked, place, given: from, language: this.languages.includes(language) && language !== 'english' ? languageName(language) : null, taught: taughtOf(taught) });
    this.notes.delete(id);
    this.drafts.delete(id);
    this.picks.delete(id);
    const written = { ...status, ...this.measure(reel), state: 'queued' };
    if (language && language !== 'english' && this.languages.includes(language)) written.language = language;
    const reader = this.reader(narrator, written.language ?? null);
    if (reader !== 'peter') written.narrator = reader;
    if (drawing) written.drawing = drawing;
    // a few words that were somebody's own (writeChecked in writer.mjs), not a question: from their writing, as its end says, and kept for nobody else
    if (from?.own) written.from = { what: 'writing' };
    else {
      if (general === true && !unmet) written.general = true;   // one kept for others could not say what was not done
      if (REACHES.includes(reach)) written.reach = reach;
    }
    if (checked) written.checked = checked;
    if (taughtOf(taught)) written.taught = taughtOf(taught);
    if (unmet) written.cannot ??= unmet;
    if (this.checks.has(id)) written.facts = 'checking';
    if (reelTrouble(raw)) this.private.add(id);
    Object.assign(written, momentKept(this.moments.get(id)));
    if (this.uncounted.has(id)) { written.notCounted = true; delete written.counted; }
    this.letter(id, letter);
    this.website.set(id, { chosen, unread: Boolean(from?.unread) });
    await this.put(id, 'reel.json', JSON.stringify(raw));
    const noted = this.noted(written, raw, { how: 'website', wishes: this.pictures === 'cards' ? null : [...missing, ...Object.keys(stoodIn), ...unplaced, ...(Array.isArray(wishes) ? wishes : [])], topic, searches, kept: matched ? { cents: matched } : null, writer });
    if (careful?.(topic)) written.careful = true;
    if (from?.sent) written.sent = true;   // a letter somebody was sent, for a reel made again from it to be held to it as one (writeChecked in writer.mjs)
    // what it turned out to be about, by its own words: people type what they see, and its writer knows what that is
    if (written.from?.what === 'question') Object.assign(written, helpKept(status.help, { ...raw, topic: written.topic }));
    await this.save(written);
    const judged = await this.bookNew(id, noted, pictured);
    if (this.writing.get(id)?.first && !written.first) Object.assign(written, { first: true }, await this.update(id, { first: true }).catch(() => null));   // goFirst(), since it was read
    this.writing.delete(id);   // and waiting for its voice instead, in the same moment (full())
    this.landing.delete(id);
    this.during('what kind of moment a reel is', this.judge(id, 'made', wordsOfReel(raw), { given: wasGiven(written) }).then(judged));
    this.enqueue(this.voiceJob(written));
    return written;
  }

  /**
   * As this copy stops (server.finish): lets go of reel `id`, still being written, for the copy that takes over to write (takeOn()).
   * False where it is too late, as it is written and being saved. `back` has it be this copy's again, where nobody took it.
   */
  handOn(id, back = false) {
    if (back) return this.handed.delete(id);
    if (this.landing.has(id)) return false;
    this.handed.add(id);
    return true;
  }

  /** Takes on reel `id`, which the copy before was writing as it stopped (handOn()), to be written here from the start: its status, or null where it is not waiting for that. `beside` as in begin(), and `asked` what Claude had said there of what was typed (moment()). */
  async takeOn(id, { reader, beside = null, asked = null }) {
    const status = await this.status(id);
    if (status?.state !== 'writing' || this.made.has(id)) return null;
    this.made.add(id);   // this copy's now, which resume() leaves alone
    this.marked.set(id, Promise.resolve());   // its mark is there, put as it was begun: taken away once it is done
    if (beside) this.beside.set(id, beside);
    else this.writing.set(id, { reader, first: status.first === true });
    // what was heard of it is in no store till it is written: lost, its maker was told of nobody to ring, and it was named in the day book (25 Dec 2026)
    if (asked) this.moments.set(id, { ...this.moments.get(id), asked });
    if (tellsOfThem(asked) || troubleIn((await this.notesOf(id)).at(-1) ?? '')) this.private.add(id);
    return status;
  }

  /**
   * What the day book keeps of a reel (entryOf in daybook.mjs): never its words. `how` it was
   * made: by the connector or the website, and where from (`made` in its status, madeOf). Its topic, and the drawings it was missing, go in
   * `status` too, for counting on its page (site/js/count.js).
   */
  noted(status, raw, { how, wishes = null, topic = null, searches = 0, kept = null, writer = null }) {
    const whole = entryOf(raw, { how, wishes, topic, searches, kept, made: status.made ?? null, writer });
    // somebody's own trouble goes in no list: that a reel was made, and nothing of what it is about
    const entry = this.private.has(status.id) ? unnamed(whole) : whole;
    if (entry.topic !== 'unknown') status.topic = entry.topic;
    const gaps = gapsOf(entry);
    if (gaps.length) status.missing = gaps;
    return entry;
  }

  /** `line` as it may go in the log: of a reel about somebody's own trouble, that something happened to it, and none of what is in it, as a line may name a picture of it or quote its words. */
  hushed(line) {
    const at = /(?<![\w-])[\w-]{22}(?![\w-])/.exec(String(line));
    return at && this.private.has(at[0]) ? `${line.slice(0, at.index + 22)} (about somebody's own trouble: no more is said here)` : line;
  }

  /**
   * Has Claude say what kind of moment reel `id` is for whoever asked for it (`momentOf`, moment.mjs), from `words`: what was typed for it
   * ('asked'), or what it says itself once it is written ('made'), for one made from a photo, a paper or in Claude, and for whoever is
   * sent it, who is told nothing of what was typed; of one made from something `given`, by the plain rules too (filmTrouble). Kept in its status, once it is not being written. Never throws.
   */
  judge(id, by, words, { free = false, given = false } = {}) {
    return this.askOnce(id, by, async () => {
      const said = await this.kindOf(words, { made: by === 'made', given, free });
      if (said) await this.tellMoment(id, by, said);
    });
  }

  /** What kind of moment `words` tell of: by Claude, and of something `given`, by the plain rules too. Null where nobody can say. */
  async kindOf(words, { made = true, given = false, free = false } = {}) {
    const said = this.momentOf ? await this.momentOf(words, { made, given, free }) : null;
    if (!given || !this.momentOf || KINDS.includes(said)) return said;
    // a danger is one where Claude says so, or the plain words do of what it called ordinary. Told to leave at once is then no home lost, and somebody being hurt is heard all the same
    const kind = said && filmDanger({ scenes: [{ say: words }] }) ? DANGER : said, rule = filmTrouble(words);
    if (isFine(kind) && filmPromise(words)) return kind;   // a school's promise that nobody will be left out is nobody's cry, once Claude has read it and says so
    return rule && (kind !== DANGER || goesAway(rule, true)) ? rule : kind;
  }

  /**
   * Has `ask` find out and note what kind of moment reel `id` is, by what was 'asked' or by what was 'made' of it, unless that is known, or is being
   * asked already: one question of each is under way for a reel, and whoever comes meanwhile is given that one, and no question of their own. Where it
   * comes to nothing the next may ask again. A page opened as the answer was being kept asked once more (24 Dec 2026). Never throws.
   */
  askOnce(id, by, ask) {
    if (this.moments.get(id)?.[by]) return Promise.resolve();
    const one = `${id} ${by}`, under = this.judging.get(one);
    if (under) return under;
    const asking = ask().catch((err) => this.log(`${id}: what kind of moment it is could not be noted: ${err.message}`)).finally(() => this.judging.delete(one));
    this.judging.set(one, asking);
    return asking;
  }

  /** Notes what judge() was told of reel `id`. While it is written it is kept to hand, and goes in its status with the rest (write()). */
  async tellMoment(id, by, said) {
    const heard = by === 'asked' ? this.papers.get(id) : null;   // hearPaper
    // what a document tells stands where nothing was heard in what was typed; and, where who to ring for it opens with 999, over a danger or another trouble, whose card would not say so
    const told = heard && (!tellsOfThem(said) || (callsFirst(heard) && !callsFirst(said))) ? heard : said;
    this.moments.set(id, { ...this.moments.get(id), [by]: told });
    if (tellsOfThem(told)) this.private.add(id);
    for (let n = 0; n < 100 && this.landing.has(id); n++) await this.wait(50);   // its scenes are being saved this moment
    if ((await this.status(id))?.state !== 'writing') await this.update(id, momentKept(this.moments.get(id)));
  }

  /**
   * As a reel nobody was asked about is watched, one from before Claude was, or that it could not be asked about: asks now, by what was typed for
   * it and by what it says itself. Its page hears of it while it plays (hearAgain in watch.js). `status` may have been read before the answer was kept,
   * so what is known goes by what is to hand too (moment()). Where Claude is away still, it is asked again as the page asks, until it has answered:
   * never while an asking is under way, and each time only after twice as long (LATE_MS), however often its page asks. So it is where only what the reel
   * says is known: a question typed while Claude was down was "Your reel" on its maker's list for good (24 Dec 2026).
   */
  judgeLate(status) {
    const known = this.moment(status), late = this.unanswered.get(status.id);
    if (!this.momentOf || (known.made && known.asked) || this.judging.has(`${status.id} made`) || (this.judged.has(status.id) && !(late && this.now() >= late.from))) return;
    this.unanswered.delete(status.id);
    const look = async () => {
      const kept = await this.notesOf(status.id);
      // one of the site's own questions, and its reel, are known to be no trouble of anybody's. Claude was asked of each at every press, and an afternoon of one school's presses
      // could use up its day: nobody in trouble was heard by it from then till midnight (25 Dec 2026)
      if (await this.playful(this, status.id, status, () => kept)) {
        for (const by of ['asked', 'made']) if (!known[by]) await this.askOnce(status.id, by, () => this.tellMoment(status.id, by, ORDINARY));   // never over what a line its maker changed meanwhile was heard to say
        return;
      }
      const notes = known.asked ? [] : kept, reel = known.made ? null : await this.written(status.id);
      if (notes.length) await this.judge(status.id, 'asked', notes.at(-1), { free: true });
      if (reel) await this.judge(status.id, 'made', wordsOfReel(reel), { free: true, given: wasGiven(status) });
      const said = this.moment(status);
      if (said.made && (said.asked || !notes.length)) return;
      const times = (late?.times ?? 0) + 1;
      this.unanswered.set(status.id, { times, from: this.now() + LATE_MS * 2 ** (times - 1) });
    };
    const looking = look().then(() => (status.counted ? this.saidLate(status.id) : null)).catch((err) => this.log(`${status.id}: what kind of moment it is could not be asked: ${err.message}`));
    this.judged.set(status.id, looking);
    this.during('what kind of moment a reel is', looking);
  }

  /**
   * Reel `id` showed who to ring, and so is not counted as one of its maker's (Door.unlisted): kept with it, for a device without an account,
   * whose cookie counts them, and told to nobody but its maker. While it is written it is kept to hand, as its kind of moment is (tellMoment).
   */
  async uncount(id) {
    this.uncounted.add(id);
    for (let n = 0; n < 100 && this.landing.has(id); n++) await this.wait(50);
    if ((await this.status(id))?.state !== 'writing') await this.update(id, { notCounted: true, counted: undefined });
  }

  /** Whether the reel of `status` is one that is not counted (uncount). */
  isUncounted(status) {
    return Boolean(status?.notCounted) || this.uncounted.has(status?.id);
  }

  /** What is known of the moment reel `id`, just written, is, once Claude has read it and what was typed for it, or could not. */
  async judgedOnce(id) {
    await Promise.all(['asked', 'made'].map((by) => this.judging.get(`${id} ${by}`)));
    return this.moment(await this.status(id) ?? { id });
  }

  /**
   * Hears the `words` of a document that reel `id` is being made from (a Word document's, or a PDF's once its writer has read it) by the plain rules, as the box hears a paste
   * before it is sent: "my dad hits me", typed at the foot of a school's letter and sent as a file, was told to nobody but Claude, who may be away, or see only the letter (24 Dec 2026).
   * What is heard is told to its maker as what was asked, whatever is typed beside it, and to nobody who is sent it. Where the rules hear nothing in a page of somebody's own that Claude has not been shown
   * (`unread`: a PDF's, as a Word document's words go to it with what was typed), it is asked, once: the rules hear half of what is only hinted at.
   * And where they hear something in a paper that says I, me or my nowhere, it is asked before they are believed: "No food after midnight", in a clinic's leaflet, was somebody with nothing to eat. They stand
   * unless it is sure that nothing is wrong, so where it is late, away or not sure who to ring is there. `free` as in judge(). Never throws.
   */
  async hearPaper(id, words, { unread = false, free = false } = {}) {
    try {
      const rule = await inTurns(readTrouble(words)), heard = rule && rule !== 'talk' && !await inTurns(readPromise(words)) ? rule : null;
      const ask = this.momentOf && (heard ? ofNobodysOwn(words) : unread && ownPage(words)), said = ask ? await this.momentOf(words, { free }) : null;
      const kind = heard && !isFine(said) ? heard : said;
      if (!tellsOfThem(kind)) return;
      this.papers.set(id, kind);
      await this.tellMoment(id, 'asked', this.moments.get(id)?.asked ?? null);
    } catch { /* nobody is told by this, and its film is still read */ }
  }

  /**
   * Holds `words`, a letter somebody was sent, to show beside each scene of reel `id` where the letter says it (slipsOf). Nothing of a letter is kept
   * (the privacy page): it is held here, in no store, until a minute after its reel is handed over ready (`handed`), and never for longer than LETTER_MS.
   */
  letter(id, words, { handed = false } = {}) {
    const held = this.letters.get(id);
    if (handed ? !held || held.handed : !words) return;
    if (!handed) this.letters.set(id, { words, scenes: null, slips: null, handed: false });
    else held.handed = true;
    setTimeout(() => this.letters.delete(id), handed ? HANDED_MS : LETTER_MS).unref?.();
  }

  /** Where that letter says what each of the `scenes` of reel `id` does, a slip or null for each, or null with no letter: for whoever made it alone, and never of somebody's own trouble. */
  slipsOf(id, scenes) {
    const held = this.private.has(id) ? null : this.letters.get(id);
    if (!held) return null;
    const as = JSON.stringify(scenes.map(({ title, caption, say }) => [title, caption, say]));
    const letter = held.scenes !== as && isLetter(held.words);
    if (held.scenes !== as) Object.assign(held, { scenes: as, slips: quotesFor(scenes, held.words, held.read ??= readPaper(held.words)).map((slip) => slip && { ...slip, ...(letter ? { letter: true } : {}) }) });   // asked every second or two, and put right as its facts are checked
    return held.slips;   // none by now is said too, so that a page takes away what it had
  }

  /** What is known of the moment reel `status` is: { asked, made }, each what judge() was told, or undefined. */
  moment(status) {
    return { asked: status.momentAsked, made: status.momentMade, ...this.moments.get(status.id) };
  }

  /** True for reel `status` where what was asked, or the cartoon it became, was said to be somebody's own trouble. */
  troubled(status) {
    const { asked, made } = this.moment(status);
    return [asked, made].some((kind) => kind && !isFine(kind));
  }

  /** Whether reel `id` may be named to its owner: one that was made, nobody's own trouble, as far as is known, and Claude, where there is one to ask, has said what kind of moment its film is. */
  async bookable(id) {
    const status = await this.status(id);
    return status?.state !== 'failed' && !this.private.has(id) && (!this.momentOf || Boolean(this.moment(status ?? { id }).made));
  }

  /**
   * Notes reel `id`, just written, in the day book (`entry`, as noted() gave it), tells the site's owner of it, and notes what it `lacked` (pictured()) on the list of pictures wanted. Where Claude is still to say what
   * kind of moment it is, the line says at once that a reel was made, and the rest is done by what this gives back, to be called once Claude has been asked: a photographed letter after an overdose was named there,
   * and on their phone, before anybody had read its film (25 Dec 2026). Where Claude could not say, it is never named: the reels are still all counted. Never throws.
   */
  async bookNew(id, entry, lacked) {
    if (!this.momentOf || this.private.has(id)) {
      if (!this.private.has(id)) await this.want(lacked);
      await this.book(id, entry);
      return () => {};
    }
    await this.bookLine(id, unnamed(entry));
    return async () => {
      const named = await this.bookable(id).catch(() => false);
      this.booked(named ? entry : unnamed(entry));
      if (!named) return;
      await this.want(lacked);
      const { title, topic, things, own, wishes, writer } = entry;
      await this.bookMore(id, 'what it is about', (line, status) => {
        if (status?.state !== 'failed') Object.assign(line, { title, topic, things, own, wishes }, writer ? { writer } : {});   // or it has failed since, and its line was left nameless (forget)
      });
    };
  }

  /** Notes reel `id` in the day book (daybook.mjs), as noted() gave it, and tells the site's owner. Never throws. */
  book(id, entry) {
    this.booked(entry);
    return this.bookLine(id, entry);
  }

  async bookLine(id, entry) {
    try {
      const status = await this.status(id), day = dayOf(Date.parse(status?.created ?? '') || this.now());
      await this.store.put(`${DAYBOOK}/${day}/${id}.json`, JSON.stringify({ id, at: new Date(this.now()).toISOString(), ...entry }));
    } catch (err) {
      this.log(`${id}: could not be noted in the day book: ${err.message}`);
    }
  }

  /** Adds what the critic made of reel `id` to its line in the day book. Never throws. */
  async bookLook(id, looked) {
    const named = await this.bookable(id).catch(() => false);   // what it wished for says what the reel is about
    const entry = await this.bookMore(id, "the critic's look", (line) => {
      line.critic = { faults: looked.faults.length, mended: looked.mended, wishes: named ? [...new Set((looked.wishes ?? []).map(plainName).filter(Boolean))].slice(0, 5) : [] };
    });
    const gaps = entry ? gapsOf(entry) : [];
    if (gaps.length) await this.update(id, { missing: gaps });   // what the critic found missing is counted too
  }

  /**
   * Starts checking the facts of reel `id`, whose words are `raw` (facts.mjs), where there is anything to check them with: what
   * comes of it is in `checks` until the job that records the reel takes it (takeFacts). One that is not a reel is left to
   * the checks that turn it away, and is started only once the reel has passed them (write), so a draft sent back is never checked.
   */
  checkFacts(id, raw, options) {
    this.checks.delete(id);
    if (!this.facts || !Array.isArray(raw?.scenes) || !raw.scenes.length || raw.scenes.some((scene) => typeof scene?.say !== 'string' && typeof scene?.caption !== 'string')) return;
    const check = { back: false, found: null };
    check.answer = Promise.resolve().then(() => this.facts(raw, { id, ...options })).catch((err) => {
      this.log(`${id}: its facts could not be checked: ${err.message}`);
      return null;
    }).then((found) => Object.assign(check, { back: true, found }));
    this.checks.set(id, check);
  }

  /**
   * Takes what the fact check found of reel `id` (checkFacts): { raw, words }, `raw` the reel that puts it right in the place of its
   * reel.json's `raw` as it is by now, and `words` the words it took (mendsOf in facts.mjs), or null where nothing in it changes. What its status says of its facts is then known, and its line in the day
   * book has what the check did. `before` is the reel before anybody looked at its pictures (asPictured). A scene whose mended words the service would not take stays as it was written, and the reel is unchecked.
   */
  async takeFacts(id, raw, check, before = null) {
    this.checks.delete(id);
    const status = await this.status(id);
    if (!status) return null;
    const found = check?.found ?? null;
    let facts = !found || found.refused ? 'unchecked' : 'passed', mended = null, took = null;
    if (found?.words.length) {
      const withThem = (words) => {
        const so = withWords(asPictured(raw, before, words, this.bank), words);
        return status.checked ? withChecked(so, status.checked, status.language ?? 'english') : so;   // its last caption is the service's own
      };
      const takes = (words) => {
        const so = withThem(words);
        try {
          this.check(so);
        } catch (err) {
          if (!(err instanceof ReelError)) throw err;
          this.log(`${id}: with its facts put right (scene ${words.map((one) => one.scene).join(', ')}) it would not do: ${err.problems.length} ${err.problems.length === 1 ? 'problem' : 'problems'}`);
          return false;
        }
        [mended, took] = [so, words];
        return true;
      };
      if (!takes(found.words)) {
        // then a scene at a time: one that will not do took every other with it (25 Dec 2026). Where only the words on its picture will not go there, what is said is put right all the same
        facts = 'unchecked';
        for (const { shows, ...one } of found.words) {
          if (shows && takes([...took ?? [], { ...one, shows }])) continue;
          if (Object.keys(one).length > 1) takes([...took ?? [], one]);
        }
      } else if (facts === 'passed') facts = 'mended';
    }
    // and what its end says it taught, where that was put right, or is not so; and whether it was judged by itself and may stand alone in big letters (`stands`: endJudged, letterend.js)
    const judged = typeof found?.stands === 'boolean', line = taughtOf(found?.taught), stands = found?.stands === true && ['passed', 'mended'].includes(facts) && !(mended && (filmDanger(mended) || [filmTrouble, weighsHeavy, sad].some((hears) => hears(wordsOfReel(mended)))));   // the worst of a letter may be what the check put in it, after Claude said what kind it is
    await this.update(id, { facts, ...((mended || judged) && line ? { taught: line } : judged && typeof found.taught === 'string' ? { taught: undefined } : {}), ...(stands ? { stands } : {}) });
    await this.bookMore(id, 'the fact check', (entry) => { entry.facts = { found: facts, questioned: found?.questioned ?? 0, mended: took?.length ?? 0, cents: found?.cents ?? 0 }; });
    return mended ? { raw: mended, words: took } : null;
  }

  /**
   * Says in the log, on one line, what each check did for new reel `id`: "checks: <id> pictures=yes facts=no chosen=off voice=yes".
   * `true` is yes: it worked on this reel. `false` is no: it should have and did not, whatever the reason. `null` is off: there is no
   * such check here, or not for a reel made this way. The job that records a reel says it, not the checks, so that one which fails
   * without a word is seen all the same: whoever watches the service counts the noes (the picture check's went unseen on 23 Dec 2026).
   */
  sayChecks(id, did) {
    this.website.delete(id);
    this.log(`checks: ${id} ${Object.entries(did).map(([what, so]) => `${what}=${so === null ? 'off' : so ? 'yes' : 'no'}`).join(' ')}`);
  }

  /** Changes the line of reel `id` in the day book (`change` is given it), for what is only known after it was noted: `what` says what it was, for the log. One after another, as each reads it and writes it back. Never throws. */
  bookMore(id, what, change) {
    const turn = (this.booking.get(id) ?? Promise.resolve()).then(async () => {
      try {
        const status = await this.status(id), key = `${DAYBOOK}/${dayOf(Date.parse(status?.created ?? '') || this.now())}/${id}.json`;
        const entry = JSON.parse(await this.store.get(key));
        change(entry, status);
        await this.store.put(key, JSON.stringify(entry));
        return entry;
      } catch (err) {
        this.log(`${id}: ${what} could not be noted in the day book: ${err.message}`);
        return null;
      }
    }).finally(() => { if (this.booking.get(id) === turn) this.booking.delete(id); });
    this.booking.set(id, turn);
    return turn;
  }

  /** What reel `id` was asked for with, as kept (begin()): its notes, each cut to a note's length, or none. Private: never told, nor anything worked out from them, to anybody without its key. */
  async notesOf(id) {
    if (this.asked.has(id)) return this.asked.get(id);
    return notesIn(await this.store.get(`reels/${id}/${NOTES}`).catch(() => null));
  }

  /**
   * Gives up on a reel started with begin(), saying why in words for whoever is waiting on its page; `paused` if no reel
   * could be made for anyone just then (the Claude API turned the service itself away), so its page offers the ready ones;
   * `givenBack` if it is not counted as one of its maker's reels, as it failed through no doing of theirs (door.mjs);
   * `wont` where its writer would not write it: 'back' if that went back as its maker's one of those that day, 'kept' if it did not (Door.refused);
   * `unread` if the page it was given would not open, or had nothing in it to make one of, so its maker's box can say that of the link and of no other (settleAsked, site/js/notes.js);
   * `given` where what it was given could not be read at all, whatever the page says of it, as the site's owner has that counted (FAILED, numbers.mjs);
   * `plain` unless `error` is its writer's own words, which may say again what was asked (whyNot()).
   */
  async fail(id, error, { paused = false, givenBack = false, wont = null, unread = false, given = false, plain = true } = {}) {
    this.writing.delete(id);
    this.beside.delete(id);
    this.notes.delete(id);
    this.drafts.delete(id);
    this.picks.delete(id);
    this.checks.delete(id);
    this.website.delete(id);
    if (this.handed.has(id)) return;
    await this.tell(id, async () => {
      if (this.writing.has(id) || this.beside.has(id) || (await this.status(id))?.state !== 'writing') return;   // the same press may have begun it again meanwhile
      await this.update(id, { state: 'failed', error, ...(plain ? { plain: true } : {}), ...(paused ? { paused: true } : {}), ...(givenBack ? { givenBack: true } : {}), ...(wont ? { wont } : {}), ...(unread ? { unread: true } : {}), ...(given ? { given: true } : {}) });
    });
  }

  /**
   * Has the store keep how reel `id` ended, as `say` writes it. Where the store cannot take it just then, it is told again behind, until it can: it was
   * told once, so a reel that failed while the store was in trouble said for good that it was being made, and whoever waited at its page waited for
   * nothing, till another copy of the service woke (24 Dec 2026).
   */
  async tell(id, say) {
    try {
      await say();
    } catch (err) {
      if (this.stopped) throw err;
      this.log(`${id}: the store could not take how it ended, and is told again until it can: ${err.message}`);
      this.during('how a reel ended', this.untilTaken(say, this.againMs)).then(() => this.log(`${id}: the store has how it ended now`),
        (last) => this.log(`${id}: the store was not told how it ended: ${last.stack ?? last}`));
    }
  }

  /**
   * Does `work`, which the store has a part in, again and again until it is done, first after `ms`: the store may be out of reach for minutes. What is
   * still not done after AGAIN_FOR_MS, or as this copy stops, is left to the next (resume()), and so is what no wait can mend: something kept that cannot be read.
   */
  async untilTaken(work, ms = 0) {
    for (const from = this.now(); ; ms = Math.min(ms * 2 || this.againMs, AGAIN_MOST_MS)) {
      if (ms) await new Promise((ok) => { setTimeout(ok, ms).unref(); });
      try {
        return await work();
      } catch (err) {
        if (this.stopped || err instanceof SyntaxError || this.now() - from > AGAIN_FOR_MS) throw err;
      }
    }
  }

  /**
   * Notes how far the writing of a reel started with begin() has got: { title, scenes, done, tone, real },
   * its name once it has one, how many scenes are written, those written whole, and what its writer says of it, if anything. Kept in
   * memory only, for its page to show while it waits (progress(), sketches()): it changes many
   * times a second, and matters to nobody once the reel is written.
   */
  note(id, { title = null, scenes = 0, done = [], tone = null, real = null }) {
    const before = this.notes.get(id);
    this.notes.set(id, { title, scenes, done, tone, soon: before?.soon ?? null });
    if (done.length && done.length !== before?.done.length) this.sketch(id, title, done, { tone, real });
    if (done.length >= SOON && (before?.done.length ?? 0) < SOON) this.during('what kind of moment a reel is, so far', this.judgeSoon(id, title, [...done]));
  }

  /**
   * Has Claude say what kind of moment reel `id` is from its first scenes, `done`, while the rest are written: only one made from something given, whose
   * own words are all there is to go by. For whoever has the page open alone, which shows nothing of it until somebody has said: a letter's reel is not
   * judged whole until it is written, and that was most of the wait (24 Dec 2026). What the whole of it says has the last word, and one with a word
   * anywhere in those scenes that weighs heavy (weighsHeavy) waits for that. Never throws.
   */
  async judgeSoon(id, title, done) {
    try {
      if (!this.momentOf || weighsHeavy(JSON.stringify([title, done])) || !wasGiven(await this.status(id))) return;
      if (!noSignYet(await this.kindOf(wordsOfReel({ title, scenes: done }), { given: true }))) return;
      const note = this.notes.get(id);
      if (note) note.soon = { many: done.length, was: JSON.stringify([title, done]) };
    } catch (err) {
      this.log(`${id}: what kind of moment its first scenes are could not be asked: ${err.message}`);
    }
  }

  /**
   * How many of the first scenes of reel `id`, still being written, may be shown: those that were judged and nothing wrong seen in, and none after them,
   * as nobody has read those (a school's letter about the end of term told in its fourth what a child had said at home: 24 Dec 2026). And only while they
   * are the very ones that were judged: another writer who starts it again has others.
   */
  fineSoFar(id) {
    const { title, done, soon } = this.notes.get(id) ?? {};
    return soon && JSON.stringify([title, done.slice(0, soon.many)]) === soon.was ? soon.many : 0;
  }

  /** What is written so far of reel `id` ({ title, scenes }), or of the one it was begun beside, or null: for its page to say who to ring while it waits (helpOf in official.mjs). */
  draftOf(id) {
    const note = this.notes.get(this.beside.get(id) ?? id);
    return note?.done.length ? { title: note.title ?? '', scenes: note.done } : null;
  }

  /** Forgets how far the writing of a reel had got (note()), for a reel another writer starts again (writeChecked in writer.mjs). */
  unnote(id) {
    this.drafts.delete(id);   // but not its picks: what was asked is the same
    if (this.notes.has(id)) this.notes.set(id, { title: null, scenes: 0, done: [] });
  }

  /**
   * Notes the pictures Claude chose for what a reel still being written was asked for (`names`, the best first: hints.picked in hints.mjs), for its page to show
   * until there is a scene to draw (picksOf). They are chosen for its writer anyway, so they cost nothing more. Never throws.
   */
  async pick(id, names) {
    if (!this.bank || this.pictures === 'cards') return;
    try {
      const picks = await picksOf(names, (name) => this.bank.find(name));
      if (picks && this.writing.has(id)) this.picks.set(id, picks);
    } catch (err) {
      this.log(`${id}: the pictures that fit it could not be found for its page: ${err.message}`);
    }
  }

  /**
   * Gives the scenes of a reel still being written that are written whole (`done`) the
   * pictures the bank has for what they name, as the written reel will have them, for its page
   * to draw while it waits (sketches()), told as its writer says (`said`: { tone, real }). Never throws: without them the page draws none.
   */
  async sketch(id, title, done, said = {}) {
    try {
      const given = tidySaid(plainDashes({ title: title ?? 'A pixel reel', ...(said.tone ? { tone: said.tone } : {}), ...(said.real ? { real: said.real } : {}), scenes: done }));
      const raw = this.bank && this.pictures !== 'cards' ? (await this.bank.fill(given)).raw : given;
      // the most scenes kept: a fill begun later may end sooner, and the reel may be written by now. Each is laid out as it
      // will play (layout.mjs), so a walk onto something is never seen while it waits and then mended
      // (and none of a writer that has since given the reel up: unnote)
      if ((this.notes.get(id)?.done.length ?? -1) >= done.length && done.length > (this.drafts.get(id)?.scenes.length ?? 0)) this.drafts.set(id, sketchOf(laidOut(raw).raw));
    } catch (err) {
      this.log(`${id}: its scenes so far could not be given their pictures: ${err.message}`);
    }
  }

  /**
   * The pictures of a reel that is not ready, as far as they are known, for its page to draw
   * while it waits: { mark, scenes, drawings }, each scene's title, caption and picture, the
   * drawings they name, and a mark that changes whenever they do. While it is written, those of
   * the scenes written whole so far, and before the first, the pictures that fit what was asked (pick()); once it is written, all of them, as the critic and the
   * drawer leave them. Null when none are known. Those that only fit what was asked are for whoever asked (`mine`): there is nothing of the reel yet.
   */
  async sketches(id, state, { mine = true } = {}) {
    if (state === 'writing') { const as = this.beside.get(id) ?? id; return this.drafts.get(as) ?? (mine ? this.picks.get(as) : null) ?? null; }
    if (state !== 'queued' && state !== 'recording') return null;
    try {
      return sketchOf(await this.reel(id));
    } catch {
      return null;   // not written whole, or gone
    }
  }

  /**
   * In how many seconds `many` reels waiting for the voice at `kind` (slotOf) will have had theirs, by how far apart the last few were
   * done; null until enough have been. With the voice's letters gone for the month, 47 waited behind Peter, the last for
   * half an hour, told only how many were before them (launch day F10, 23 Dec 2026).
   */
  lineIn(kind, many) {
    const last = this.readings[kind];
    return last.length < READINGS ? null : many * last.reduce((sum, each) => sum + each, 0) / last.length;
  }

  /**
   * How far a reel that is not ready has got, for its page to show: { written, title, tone } (how
   * many scenes Claude has written so far, the reel's name once it has one, and whether its writer says it is grave or calm) while it is
   * being written; { ahead, readyIn } (how many reels have their voice before it, and in how many seconds it may be played, where
   * the last few say: lineIn) while it waits to be recorded;
   * or nothing. How far the recording itself has got is kept in the reel's status
   * (`recorded`, of `lines`).
   */
  progress(id) {
    id = this.beside.get(id) ?? id;   // one begun beside another is as far on as that one
    const note = this.notes.get(id);
    if (note) return { written: note.scenes, ...(note.title ? { title: note.title } : {}), ...(note.tone ? { tone: note.tone } : {}) };
    const job = this.queue.find((each) => each.id === id && each.kind === 'voice');
    if (!job) return {};
    const kind = this.slotOf(job), line = this.queue.filter((each) => this.slotOf(each) === kind);
    const ahead = line.indexOf(job) + (this.busy(kind) >= this.atOnce[kind] ? 1 : 0), wait = ahead ? this.lineIn(kind, ahead) : null;   // one of those in hand, to be done first
    return { ahead, ...(wait ? { readyIn: Math.ceil(wait + (this.usualFirstLine() ?? 0)) } : {}) };
  }

  /**
   * Where a reel is up to, or null if there is no such reel. A reel made when reels were
   * deleted after 30 days still carries the day it was to go (`expires`): it is kept like
   * any other, so that day is never handed on.
   */
  async status(id) {
    if (!isId(id) || this.removed.has(id)) return null;
    const bytes = await this.store.get(`reels/${id}/status.json`);
    if (!bytes) return null;
    const status = JSON.parse(bytes);
    delete status.expires;
    if (tellsOfThem(status.momentAsked) || tellsOfThem(status.momentMade)) this.private.add(id);
    return status;
  }

  /** The longest of the words under the pictures of a reel that is made (longestSaid): one made before 25 Dec 2026 has it nowhere but in the reel. */
  async longestSaid(id, status) {
    if (typeof status.longestSaid === 'string') return status.longestSaid;
    try { return longestSaid(JSON.parse(await this.file(id, 'reel.json', status))); } catch { return null; }
  }

  /**
   * The reel.json a reel was made from, parsed, or null. A slip in where the things of its stages stand is mended as it is read
   * (laidOut), as one written now is mended when it is written: a reel made before the service mended them, or before the
   * player held a stage to a rule it holds now, plays where it can, its page, picture and video alike, and nothing is written.
   * It shows too the pictures it was made wanting that the bank has since (shown()), and each scene in the weather it is about (inWeather());
   * and words under a picture that were put right since are right in it (mends.mjs).
   */
  async written(id, status = undefined) {
    const bytes = await this.file(id, 'reel.json', status);
    return bytes ? laidOut(this.inWeather(id, await this.shown(id, this.mended.captioned(JSON.parse(bytes)), status))).raw : null;
  }

  /** The mark of the drawn answers that reel.json `raw` is watched with (answers.mjs), or null where it has none. */
  drawnMark(raw) {
    try { return this.pictures === 'cards' ? null : this.answers.mark(raw); } catch { return null; }
  }

  /**
   * Reel `id` as it is watched: as written() has it, with the scenes there is a drawn answer for drawn so (answers.mjs), each timed
   * to its recording. Never what is written back to the store, so a drawing put right, or taken away, is so in every reel. Where anything fails, as written() has it.
   */
  async reel(id) {
    const raw = await this.written(id);
    return this.#drawnOver(id, raw, () => this.manifest(id));
  }

  async #drawnOver(id, raw, manifest) {
    try {
      return raw && this.drawnMark(raw) !== null ? this.answers.over(raw, await manifest()) : raw;
    } catch (err) {
      this.log(`${id}: its drawn answers could not be put in: ${err.message}`);
      return raw;
    }
  }

  /**
   * All that whoever watches reel `id` is sent of it, `status` its own: `raw`, as written() has it; `reel`, as reel() does; its `manifest`, and its `cast`.
   * Each file is asked of the store once, and both together: one after another, and some twice, a reel that was ready took thirteen asks to begin (24 Dec 2026).
   */
  async watched(id, status) {
    const [raw, manifest] = await Promise.all([this.written(id, status), this.manifest(id, status)]);
    return { raw, manifest, reel: await this.#drawnOver(id, raw, () => manifest), cast: this.#castOf(raw) };
  }

  /**
   * Who and what was in reel `id` before its scenes were drawn again, for the bow at its end (bow.js): a drawn answer is one big picture, with
   * nobody in it to come back on. Null for a reel with none, whose own scenes say so.
   */
  async cast(id, status = undefined) {
    return this.#castOf(await this.written(id, status));
  }

  #castOf(raw) {
    if (!raw || this.drawnMark(raw) === null) return null;
    return { scenes: raw.scenes.map(({ say, caption, picture }) => ({ say, caption, picture })), ...(raw.drawings ? { drawings: raw.drawings } : {}) };
  }

  /**
   * Reel `id`'s reel.json, `raw`, with each scene in the weather it is about, as one written now has it (weathered in bank.mjs): in
   * reels made before, penguins stood on ice in sunshine. Nothing is written, so the reel kept is as it was made. Where anything fails, `raw` as it is.
   */
  inWeather(id, raw) {
    if (!this.bank?.findPlace || this.pictures === 'cards') return raw;
    try {
      return weathered(raw, this.bank);
    } catch (err) {
      this.log(`${id}: the weather of its scenes could not be looked at: ${err.message}`);
      return raw;
    }
  }

  /**
   * Reel `id`'s reel.json, `made`, with the pictures it was made wanting (`missing` in its status) that the bank has drawn since, in
   * place of what stood in for them (wishedFor in bank.mjs): its plain cards, or a thing of the player's own labelled as one, as a
   * reel made before the service handed reels the bank's pictures has, a person labelled "Bee". A card for somebody ("police") shows
   * them, as a reel written now does. A country's flag is the bank's own of today (flagsNow). Where anything fails, the rest as it is.
   */
  async shown(id, made, status = undefined) {
    if (!this.bank?.find || this.pictures === 'cards') return made;
    let raw = made;
    try {
      const flags = new Map();
      for (const name of Object.keys(made?.drawings ?? {})) if (name.startsWith('flag-')) flags.set(name, await this.bank.find(name));
      raw = flagsNow(made, { find: (name) => flags.get(name) ?? null });
      const cards = plainCards(raw), labels = [];
      for (const scene of Array.isArray(raw?.scenes) ? raw.scenes : []) {
        for (const th of scene?.picture?.type === 'stage' && Array.isArray(scene.picture.things) ? scene.picture.things : []) if (typeof th?.label === 'string') labels.push(th.label, th.label.trim().split(/\s+/).at(-1));   // a label names a thing by its last word too (wishedFor)
      }
      const wished = labels.length ? (status === undefined ? await this.status(id) : status)?.missing ?? [] : [];
      if (!cards.length && !wished.length) return raw;
      const found = new Map();
      for (const text of new Set([...cards, ...labels, ...wished].filter((text) => typeof text === 'string'))) found.set(text, await this.bank.find(text));
      return wishedFor(raw, { find: (text) => found.get(text) ?? null, barredAs: (key) => this.bank.barredAs?.(key) ?? false }, wished).raw;
    } catch (err) {
      this.log(`${id}: the pictures it was made wanting could not be looked for: ${err.message}`);
      return raw;
    }
  }

  /** The recordings' manifest, or null until the voice is recorded. `status` is the reel's, where the caller has it (file()). */
  async manifest(id, status = undefined) {
    const bytes = await this.file(id, 'audio/manifest.json', status);
    return bytes ? JSON.parse(bytes) : null;
  }

  /**
   * File `name` of reel `id` (such as 'reel.json', 'video.mp4' or 'audio/<clip>.mp3'), or null: its own, or where it was handed
   * out from a kept copy and has none of its own, the copy's (fromCopy). `status` is its status, where the caller has it.
   */
  async file(id, name, status = undefined) {
    if (!isId(id) || this.removed.has(id)) return null;
    const its = this.store.get(`reels/${id}/${name}`);
    // the copy's is asked for beside it where it is known to have one: a reel handed out from a copy has few files of its own, so each was waited for twice
    const copied = async (of) => (fromCopy(of?.copy, name) ? this.store.get(`${of.copy.from}/${name}`) : null);
    if (status === undefined) return (await its) ?? copied(await this.status(id));
    const theirs = copied(status);
    theirs.catch(() => {});   // it matters only where there is none of its own
    return (await its) ?? theirs;
  }

  /** Every file reel `id` plays from, by name, with the key it is kept under: its own, and those of the copy it was handed out from that it has none of its own of (file()). */
  async files(id, status = undefined) {
    const found = new Map((await this.store.list(`reels/${id}`)).map((key) => [key.slice(`reels/${id}/`.length), key]));
    const copy = (status === undefined ? await this.status(id) : status)?.copy;
    for (const key of fromCopy(copy, 'reel.json') ? await this.store.list(copy.from) : []) {
      const name = key.slice(copy.from.length + 1);
      if (fromCopy(copy, name) && !found.has(name)) found.set(name, key);
    }
    return found;
  }

  /**
   * A reel's own picture for a link sent in a message, as a PNG: drawn the first time it is
   * asked for and kept with the reel. A link can be sent before its voice is recorded: then nobody knows how long it lasts, so it is
   * drawn without that, and not kept. It is drawn from the reel as it was written, whose things are what it shows, and not from the big
   * pictures of its drawn answer (answers.mjs). Null if there is no such reel, or its picture cannot be drawn.
   */
  async card(id) {
    const status = await this.status(id);
    if (!status || status.state === 'writing') return null;   // nothing to draw until it is written
    const kept = await this.file(id, CARD, status);
    if (kept) return kept;
    const ready = status.state === 'ready';
    if (!ready && this.earlyCards.has(id)) return this.earlyCards.get(id);
    const raw = await this.written(id);
    if (!raw) return null;   // one that could not be written has nothing to draw either
    try {
      const png = Buffer.from(await this.picture(raw, { seconds: ready ? status.seconds : null, bank: this.bank?.committed }));
      if (ready) await this.put(id, CARD, png);   // not if it was deleted meanwhile
      else this.earlyCards.set(id, png);
      if (ready || this.earlyCards.size > EARLY_KEPT) this.earlyCards.delete(ready ? id : this.earlyCards.keys().next().value);
      return png;
    } catch (err) {
      this.log(`${id}: its picture could not be drawn: ${err.stack ?? err}`);
      return null;
    }
  }

  /**
   * What a player can have of a reel whose voice is still being recorded, so it need not wait
   * for the last line: the reel with its pictures timed (to each line's recording, or to a
   * guess at it), the recordings so far, a guess at how long each line still to come will
   * last and in how many seconds it will be there (`guesses`), and `playable`: whether a player that starts now would stay behind
   * the recorder (ahead.mjs), with every picture it is waiting for drawn (drawMissing). A
   * reel that could be played but for its pictures has `drawing`: how many it is waiting
   * for; one that could not be played yet for its voice has `readyIn`, in how many seconds it
   * could be, where the recorder's pace says (secondsToStart). Null until there is a recording to play.
   */
  async early(id) {
    const status = await this.status(id);
    const manifest = status?.state === 'recording' ? await this.manifest(id, status) : null;
    if (!manifest?.clips?.length) return null;
    const raw = await this.reel(id), reel = reelFromData(raw), clipFor = clipLookup(manifest);
    const lines = reel.scenes.map((scene) => {
      const clip = clipFor(scene);
      return { text: scene.say, seconds: clip?.seconds || peterMs(scene.say) / 1000, said: clip?.said, ready: Boolean(clip) };
    });
    // how long the recorder has taken over each second of speech so far, and how long it has been at the line in hand
    const pace = status.spoken > 0 ? (status.spokenAt - status.since) / 1000 / status.spoken : NaN;
    const spent = (this.now() - (status.spokenAt ?? status.since ?? this.now())) / 1000;
    const timed = paceReel(raw, { clips: lines.map((line) => ({ text: line.text, file: 'guess', seconds: line.seconds, said: line.said })) });
    const times = readyTimes(lines, pace, { spent });   // and in how many seconds each will be there, for a player that reads quicker than usual
    const guesses = lines.flatMap(({ text, seconds, ready }, i) => (ready ? [] : [{ text, seconds: Math.round(seconds * 100) / 100, ...(times[i] === null ? {} : { readyIn: Math.ceil(times[i] * 10) / 10 }) }]));
    // a reel whose pictures are still being drawn is not played yet: it would open on the cards that stand for them
    const ahead = staysAhead(lines, pace, { spent }), waits = ahead ? status.drawing?.names?.length ?? 0 : 0;
    const soon = ahead ? null : secondsToStart(lines, pace, { spent });
    return { reel: timed, clips: manifest.clips, guesses, playable: ahead && !status.drawing, ...(waits ? { drawing: waits } : {}), ...(soon > 0 ? { readyIn: Math.ceil(soon) } : {}) };
  }

  /**
   * Changes what is said in scene `scene` (from 1) of ready reel `id` to `say`, where it says `was`, as whoever made it asks (the
   * service knows it is them: owns()). The reel keeps its address, so every link to it says the new line from then on.
   *
   * Nothing else in it moves: the other scenes are kept to the letter, and only this line is read, by whoever read the rest,
   * never by another. What the scene shows follows its words (withLine, and what the check says of the rest), and its picture is
   * timed to the new reading. The words are read for harm first (`lines`, createLineCheck in line.mjs), as a new reel's are, and
   * where that cannot be done nothing is changed. One put back to what it said before is as it was, at no cost (LINES).
   * Its picture for a link and its video say every line, so they are made again. Old recordings stay in the store: somebody half
   * way through hears the reel out as it began.
   *
   * What kind of moment it is, is read afresh too: "my dad hits me", put in a reel about a cup of tea, told nobody who to ring (24 Dec 2026).
   *
   * Resolves to { reel, clips, changed, scene, taught, checked } as it now is, and `moment`, the kind of trouble it now tells of, for its maker's page, or throws a LineError that says why not, with nothing changed.
   */
  change(id, asked) {
    const turn = (this.changing.get(id) ?? Promise.resolve()).then(() => this.#change(id, asked));
    const after = turn.catch(() => {}).then(() => { if (this.changing.get(id) === after) this.changing.delete(id); });
    this.changing.set(id, after);
    return turn;
  }

  async #change(id, { scene: number, say: given, was }) {
    const status = await this.status(id);
    if (!status) throw new LineError('This reel has gone.', { status: 404 });
    if (status.state !== 'ready') throw new LineError('It can be changed once it is made.', { status: 409 });
    if (this.left.has(id)) throw new LineError(NOT_NOW, { status: 503 });   // the next copy has it: nothing written here would be kept (put())
    const asItIs = JSON.parse(await this.file(id, 'reel.json', status)), raw = unchecked(asItIs, status.checked, status.language ?? 'english'), at = number - 1, before = raw.scenes[at];
    if (!Number.isInteger(number) || !before) throw new LineError('There is no such line.', { status: 400 });
    const said = String(before.say ?? before.caption ?? ''), say = tidyLine(given);
    if (!say) throw new LineError('Write what it should say.', { status: 400 });
    const manifest = (await this.manifest(id, status)) ?? { clips: [] };
    const now = (reel, clips, { changed = null, taught = null, checked = null, moment = null }) => ({ reel, clips, changed, scene: number, taught, checked, ...(moment ? { moment } : {}) });
    // it says so already: asked for again by somebody whose answer was lost on the way, it was refused as another page's change, for ever (24 Dec 2026)
    if (say === tidyLine(said)) return now(asItIs, manifest.clips, status);
    // another page of theirs has changed it since this one was opened: what they see is not what they would be changing
    if (typeof was === 'string' && tidyLine(was) !== tidyLine(said)) throw new LineError('This line has been changed since. Look at it again.', { status: 409 });

    // what it said before, put back: just as it was, picture and all, with the recording it had
    const kept = JSON.parse((await this.store.get(`reels/${id}/${LINES}`)) ?? '[]'), back = kept.findLast((one) => one.scene === number && tidyLine(one.was.say ?? one.was.caption) === say);
    let after, clip;
    const as = kept.find((one) => one.made)?.made.says;   // each line that is not as it was made is its maker's own, this one and those before it
    const lines = raw.scenes.map((scene, i) => (i === at ? say : lineIn(scene))), theirs = lines.flatMap((line, i) => ((as ? line !== as[i] : i === at && !back) ? [i + 1] : []));
    await this.judging.get(`${id} made`);   // what is being asked of it as it was made, first
    const again = back && Boolean(await this.file(id, `audio/${back.clip.file}`, status));   // its recording is there
    if (!again && (await this.voiceRest(status.narrator ?? null))) throw new LineError(noNewLines(status.narrator), { status: 503 });   // before Claude is asked of its words, which costs
    const heard = this.#heardAfresh(status, raw, lines, { theirs, now: number });   // while the line is read aloud, so that nobody waits for it
    if (again) ({ was: after, clip } = back);
    else {
      after = await this.#checkedLine(id, raw, at, { said, say });
      clip = await this.#readLine(id, status, raw, after, manifest.clips);
      after = after.picture ? { ...after, picture: pacePicture(unpacedPicture(after.picture), say, clip.seconds, clip.said) } : after;
    }
    let next = { ...raw, scenes: raw.scenes.map((scene, i) => (i === at ? after : scene)) };
    // as it was made, kept with the first line changed and handed on with each since: once every line is back, so is what it says it was checked on and
    // what its end says it taught, as the pages it was checked on did say these words (24 Dec 2026)
    const made = kept.find((one) => one.made)?.made ?? (status.changed ? null : { says: asItIs.scenes.map(lineIn), last: asItIs.scenes.at(-1).caption, taught: status.taught ?? null, checked: status.checked ?? null });
    const whole = made !== null && next.scenes.every((scene, i) => lineIn(scene) === made.says[i]);
    if (whole) next = { ...next, scenes: next.scenes.map((scene, i, { length }) => (i === length - 1 && made.checked ? { ...scene, caption: made.last } : scene)) };
    const taught = whole ? made.taught : status.taught ? swapped(status.taught, swapsIn(said, say)) : null, checked = whole ? made.checked : null;
    const says = new Set(next.scenes.map((scene) => String(scene.say ?? scene.caption).trim())), old = manifest.clips.find((one) => one.text === said.trim());
    const clips = [...manifest.clips.filter((one) => says.has(one.text) && one.text !== clip.text), clip];
    const then = await this.status(id);
    if (!then) throw new LineError('This reel has gone.', { status: 404 });   // deleted meanwhile
    if (old) kept.push({ scene: number, was: before, clip: old });
    await this.put(id, LINES, JSON.stringify(kept.slice(-LINES_KEPT).map(({ made: _, ...one }, i) => (i || !made ? one : { ...one, made }))));
    // whoever asks for it between these two finds every line it says in the recordings, before and after
    await this.put(id, 'audio/manifest.json', JSON.stringify({ ...manifest, clips: [...clips, ...(old && !says.has(old.text) ? [old] : [])] }));
    // from here it says the new line, so the rest is done until the store takes it: left half way, the press after was told that it was done, and the video went
    // on saying the old one (25 Dec 2026)
    await this.untilTaken(async () => {
      await this.put(id, 'reel.json', JSON.stringify(next));
      await this.put(id, 'audio/manifest.json', JSON.stringify({ ...manifest, clips }));
      for (const name of SAYS_IT_ALL) await this.store.remove(`reels/${id}/${name}`);
    });
    const reel = reelFromData(next), clipFor = clipLookup({ clips });
    const changed = (status.changed ?? 0) + 1;
    // each film it had, or was to have, is made again
    const had = FILM_KINDS.filter((kind) => then[kind] && then[kind] !== 'none'), films = !this.videoAfterVoice ? [] : had.length ? had : [ownFilm(status)];
    await this.untilTaken(() => this.update(id, {
      changed, checked: checked ?? undefined, longest: longestName(next), longestSaid: longestSaid(next), seconds: Math.round(timeline(reel.scenes.map((scene) => narrationMs(scene, clipFor(scene)))).total / 1000),
      ...(status.copy ? { copy: { ...status.copy, changed: true } } : {}),
      // what its end says it taught, where that says what the line did
      ...(taught ? { taught } : {}),
      ...Object.assign({}, ...FILM_KINDS.map((kind) => ({ [kind]: films.includes(kind) ? 'queued' : kind === 'video' ? 'none' : undefined, [FILMS[kind].part]: undefined })))
    }));
    for (const kind of films) {
      const inHand = [...this.active].find((job) => job.id === id && job.kind === kind);
      if (inHand) inHand.again = true;   // one being drawn, or put in the store, as it was is drawn again after (work())
      else this.enqueue({ id, kind });
    }
    this.log(`${id}: scene ${number} was ${back ? 'put back as it was' : 'changed'} by whoever made it`);
    const momentLines = await heard, kind = gravest([momentLines.film, ...Object.values(momentLines.lines)]) ?? undefined;
    this.moments.set(id, { ...this.moments.get(id), made: kind });
    if (tellsOfThem(kind)) this.private.add(id);
    await this.untilTaken(() => this.update(id, { momentLines, momentMade: kind }));
    const moment = makersMoment(this.moment(await this.status(id) ?? { id }), status);
    return now(next, clips, { changed, taught, checked, moment: tellsOfThem(moment) ? moment : null });
  }

  /**
   * What is heard in `raw`, the reel of `status`, once its scenes say `lines`, those of `theirs` (their numbers) written by its maker and `now` the one changed: { film, lines: { [scene]: kind } }.
   * What it told of as it was made nothing takes back, and what a line of theirs told of goes only as that very line is changed again or put back: heard afresh in the whole of it, who to
   * ring went off the page as another scene was changed to something ordinary (24 Dec 2026). A line is heard by the plain rules, else by Claude, by itself, as something typed ("I wear long
   * socks so that games does not see" is a story to it in a reel about tea), and with all the rest where nothing else there tells of trouble. Where nobody can say, what was known stays. Never throws.
   */
  async #heardAfresh(status, raw, lines, { theirs, now }) {
    const made = this.moment(status).made ?? null, had = status.momentLines ?? { film: made, lines: {} }, film = had.film ?? (made === gravest(Object.values(had.lines)) ? null : made);
    const ask = (words, how) => this.kindOf(words, how).catch(() => null), plainly = (n) => [troubleIn(lines[n - 1])].find((kind) => kind && kind !== 'talk');
    const heard = Object.fromEntries(theirs.map((n) => [n, plainly(n) ?? (n === now ? null : had.lines[n])]).filter(([, kind]) => kind));
    const alone = theirs.filter((n) => !heard[n]), last = theirs.includes(now) ? now : theirs.at(-1), whole = last && ![film, ...Object.values(heard)].some(tellsOfThem);
    const [all, ...each] = await Promise.all([
      whole ? ask(wordsOfReel({ ...raw, scenes: lines.map((say) => ({ say })) }), { made: true, given: wasGiven(status) }) : null,
      ...alone.map((n) => ask(lines[n - 1], { made: false }))
    ]);
    // a danger is one, though a reel is watched after: smoke in one about fire safety costs a card nobody needs, and "Dad is asleep in the car in the garage with it running" was only `unsure` (24 Dec 2026)
    alone.forEach((n, i) => { const kind = each[i] ?? had.lines[n]; if (kind) heard[n] = kind; });
    if (all) heard[last] = gravest([heard[last], all]);
    return { film, lines: heard };
  }

  /**
   * What the lines of reel `id` said before whoever made it changed them, for them to put back whenever they come: { [scene, from 1]: words }, those
   * that say something else now. The service kept them all along, and only the page they were changed on knew it (24 Dec 2026).
   */
  async linesWere(id, reel) {
    const kept = JSON.parse((await this.store.get(`reels/${id}/${LINES}`)) ?? '[]');
    const were = Object.fromEntries((kept.find((one) => one.made)?.made.says ?? []).map((words, i) => [i + 1, words]));
    for (const { scene, was } of kept) were[scene] ??= lineIn(was);   // changed before a reel was kept as it was made
    return Object.fromEntries(Object.entries(were).filter(([scene, words]) => reel.scenes[scene - 1] && lineIn(reel.scenes[scene - 1]) !== words));
  }

  /** Scene `at` of reel `raw` saying `say` in the place of `said`, with what it shows, once it has been read for harm (`lines`): or a LineError. */
  async #checkedLine(id, raw, at, { said, say }) {
    const { scene } = withLine(raw.scenes[at], say);
    const whole = (one) => ({ ...raw, scenes: raw.scenes.map((each, i) => (i === at ? one : each)) });
    if (countWords(say) > LIMITS.sayWords) throw new LineError(`That is ${countWords(say)} words, and a scene has room for ${LIMITS.sayWords}. Make it shorter.`);
    const fits = (one) => { try { this.check(whole(one)); return true; } catch (err) { if (err instanceof ReelError) return false; throw err; } };
    // what it shows is what may not fit (a caption grown past its room): then it shows what it did, which the check may still mend
    const start = fits(scene) ? scene : { ...raw.scenes[at], say };
    if (!fits(start)) throw new LineError('That is too much for one reel. Make it shorter.');
    const found = await this.lines?.(raw, { id, at, was: said, scene: start });
    if (!found) throw new LineError(NOT_NOW, { status: 503 });
    if (!found.ok) throw new LineError(TURNED_AWAY[found.kind] ?? TURNED_AWAY.other, { kind: found.kind });
    const { shows = null, ...mend } = found.mend;
    // the words under the picture are never the old line's, whatever the check made of them
    const old = (caption) => leftBehind(caption, said, say), own = old(start.caption) ? { ...start, caption: captionOf(say) } : start;
    if (old(mend.caption)) delete mend.caption;
    const picture = shows && start.picture ? { picture: reworded(start.picture, (words) => (Object.hasOwn(shows, words) ? shows[words] : words)) } : {};
    return [{ ...own, ...mend, ...picture }, { ...own, ...mend }, own, start].find(fits);
  }

  /** The recording of the one line `scene` says ({ text, file, seconds }), by whoever reads reel `id` and at the pace of its other recordings (`clips`), put with those: or a LineError where they cannot read it now. */
  async #readLine(id, status, raw, scene, clips) {
    const dir = await mkdtemp(join(tmpdir(), 'pixelreel-line-')), voice = NARRATORS[status.narrator ?? null] ?? null;
    let letters = 0;
    try {
      // with the reel's own drawings (the bank's pictures): a scene that shows one is no reel without it, and no line in it could be changed
      await writeFile(join(dir, 'reel.json'), JSON.stringify({ format: raw.format, title: raw.title, ...(raw.drawings ? { drawings: raw.drawings } : {}), scenes: [scene] }));
      await mkdir(join(dir, 'audio'));
      await writeFile(join(dir, 'audio', 'manifest.json'), JSON.stringify({ clips: clips.filter(({ text }) => text !== scene.say) }));   // which says how fast they are read (paceFor in scripts/voices.mjs)
      const got = await this.record(dir, (line) => this.log(`${id}: ${line}`), (_done, _of, _clip, billed = 0) => { letters += billed; if (billed > 0) this.readAway(); }, {
        language: status.language ?? null, voice, spare: true,   // no other reads it for them: one line in another voice would stand out
        onAway: (why) => { letters += why?.characters ?? 0; if (why?.empty) this.cannotAway(why); }   // billed for it with no voice in it
      });
      const clip = got?.unread ? null : JSON.parse(await readFile(join(dir, 'audio', 'manifest.json'), 'utf8')).clips.find((one) => one.seconds > 0);
      if (!clip) throw new LineError(this.voiceRests ? noNewLines(status.narrator) : NOT_NOW, { status: 503 });
      await this.put(id, `audio/${clip.file}`, await readFile(join(dir, 'audio', clip.file)));
      return { text: clip.text, file: clip.file, seconds: clip.seconds, ...(clip.said ? { said: clip.said } : {}) };
    } catch (err) {
      if (err instanceof LineError) throw err;
      this.log(`${id}: a changed line could not be read: ${err.stack ?? err}`);
      throw new LineError(NOT_NOW, { status: 503 });
    } finally {
      if (letters > 0) this.spend(letters * SPEECHIFY_CENTS, { reel: id });
      await rm(dir, { recursive: true, force: true });
    }
  }

  /**
   * Asks for a reel's MP4 (or its upright one: `kind`), which somebody is now waiting for: one not made yet is made next, after any asked for before it,
   * and before every one that is only made because its voice is. Does nothing if it is made, being made, or the voice is
   * not ready yet. With `waiting` false nobody is, yet: it is lined up with those.
   */
  async requestVideo(id, kind = 'video', { waiting = true } = {}) {
    let status = await this.status(id);
    if (!status) return null;
    const { asked } = FILMS[kind], is = status[kind] ?? 'none', yes = waiting ? { asked: true, ...(status.first ? { first: true } : {}) } : {}, says = waiting ? { [asked]: true } : {};
    if (status.state === 'ready' && (is === 'none' || is === 'failed')) {
      status = await this.update(id, { [kind]: 'queued', ...says }) ?? status;
      this.enqueue({ id, kind, ...yes });
    } else if (status.state === 'ready' && is === 'queued' && waiting && !status[asked]) {
      const job = this.queue.find((each) => each.id === id && each.kind === kind);
      if (job) {
        this.queue.splice(this.queue.indexOf(job), 1);
        this.enqueue({ ...job, ...yes });
        status = await this.update(id, says) ?? status;   // so that it keeps its place after a restart
      }
    }
    return status;
  }

  /** Resolves once reel `id` has no video (or upright one: `kind`) waiting to be made or being made: true if it has one. */
  async filmed(id, kind = 'video') {
    for (;;) {
      const job = this.queue.find((each) => each.id === id && each.kind === kind);
      const inHand = [...this.active].find((each) => each.id === id);   // its voice may be in hand still, which lines its video up
      if (!job && !inHand) return (await this.status(id))?.[kind] === 'ready';
      await (job ?? inHand).over;
    }
  }

  /** Deletes a reel now: nobody can open it from here on, and all that is kept of it goes, however often that must be asked for. True if there was one. */
  async remove(id) {
    if (!isId(id) || !(await this.store.get(`reels/${id}/status.json`)) || this.removed.has(id)) return false;   // looked at last, so that two at once are one
    this.removed.add(id);
    // with no mark nothing would finish it, so it is not begun, and whoever asked is told, to ask again
    await this.store.put(`${GOING}/${id}`, '1').catch((err) => { this.removed.delete(id); throw err; });
    this.writing.delete(id);
    this.beside.delete(id);
    this.letters.delete(id);
    this.website.delete(id);
    this.ended(id);
    for (const job of this.queue.filter((each) => each.id === id)) job.end();
    this.queue = this.queue.filter((job) => job.id !== id);
    await this.clear(id);
    return true;
  }

  /**
   * Takes what reel `status`, which could not be made, was asked with out of the store, and the scenes written of it: all but its status, for its page, and its
   * key. Its page lets go of the key as it says so, and nothing deletes a reel by time, so the first of whatever was pasted was kept for good with nobody
   * left who could delete it (25 Dec 2026). One Claude sent (create()) was made from no notes and is left as it is: whoever asked for it there has its key still.
   * Its status, too, lets go of all but what its page says (FAILED_KEEPS): its title said what a letter was about. The country goes, but where its page says who to ring, as that
   * is another number in another country. Its line in the day book is left with nothing of it but that one was asked for. Its mark goes last, so that a copy stopped half way leaves the rest to the next (resume()).
   */
  async forget(id, status) {
    if (status?.quiet) return;   // the service's own: whoever began it takes it away, or the next copy does (resume)
    if (status?.made?.way !== 'connector') {
      const { paused = false } = status ?? {}, from = status?.from?.what ? { what: status.from.what } : null;
      // asked of the store itself: notesOf takes one that does not answer for no notes. A paper by itself has none, and its scenes say what it said
      const asked = notesIn(await this.store.get(`reels/${id}/${NOTES}`));
      if (paused && asked.length) {   // its page offers the reel kept ready that is nearest to them (server.mjs), for as long as this copy runs
        this.asked.set(id, asked);
        if (this.asked.size > ASKED_KEPT) this.asked.delete(this.asked.keys().next().value);
      }
      const now = await this.status(id);
      if (now) {
        const told = helpOf(now) ?? helpSent(now), keeps = told ? [...FAILED_KEEPS, ...HELP_KEEPS] : FAILED_KEEPS;
        await this.update(id, {
          ...Object.fromEntries(Object.keys(now).filter((name) => !keeps.includes(name)).map((name) => [name, undefined])),
          title: WRITING_TITLE, video: 'none', ...(from ? { from } : {}), made: madeOf({ ...now.made, ...(told ? {} : { place: null }) }), ...(now.typed || typedBeside(now, asked) ? { typed: true } : {}),
          ...(told && now.copy && !now.facts ? { facts: 'passed' } : {})   // as one kept before copies said so stands (helpOf)
        });
        if (now.scenes) await this.bookMore(id, 'that it could not be made', (line) => Object.assign(line, unnamed(line), { place: 'unknown' }));
      }
      const all = (await this.store.list(`reels/${id}`)).map((key) => key.slice(`reels/${id}/`.length)).filter((name) => !['status.json', OWNER].includes(name));
      for (const name of all) await this.store.remove(`reels/${id}/${name}`);
    }
    await this.unmark(id);
  }

  /** Takes all there is of a deleted reel `id` out of the store, its status first, as with no status nobody can open it; what will not go now is asked for again in a while. */
  async clear(id) {
    try {
      await this.store.remove(`reels/${id}/status.json`);
      await this.store.remove(`reels/${id}`);
      this.marked.delete(id);
      await this.store.remove(`${MAKING}/${id}`);
      await this.store.remove(`${GOING}/${id}`);
    } catch (err) {
      this.log(`${id}: deleted, but not all of it has gone yet, so it is asked for again: ${err.stack ?? err}`);
      await this.store.put(`${GOING}/${id}`, '1').catch(() => {});   // it may have been cleared before, and this be a file that landed since
      setTimeout(() => this.during('the rest of a deleted reel', this.clear(id)), GOING_AGAIN_MS).unref();
    }
  }

  /**
   * As the service wakes: picks up what a copy before it left in the store (resume), `after` ms on, once that copy has surely
   * gone. Until then a reel the store says is being written, recorded or drawn is that copy's: a deploy wakes this one first,
   * and the one it replaces goes on writing and recording until it has stopped, failing itself what it cannot finish and giving
   * its visitor their go back (server.finish). After a crash, the reels it was making wait that long more. `after` may be a
   * promise instead, for the tests: the old copy has gone once it resolves. Resolves with what resume() gives, or null if this
   * copy was told to stop first, which leaves the reels to the next. A reel deleted here meanwhile is deleted again first, as
   * the old copy, which was never told, may have been writing to it at that moment; and so is one that was being deleted when the
   * copy before this stopped (GOING).
   */
  async wake(after = HANDOVER_MS) {
    let timer;
    await Promise.race([
      typeof after === 'number' ? new Promise((ok) => { timer = setTimeout(ok, after); }) : after,
      new Promise((ok) => { this.waking = ok; })   // stop() ends the wait
    ]);
    clearTimeout(timer);
    this.waking = null;
    if (this.stopped) return null;
    const going = await this.store.list(GOING).catch((err) => { this.log(`could not see which reels were being deleted: ${err.stack ?? err}`); return []; });
    for (const id of going.map((key) => key.slice(GOING.length + 1)).filter(isId)) this.removed.add(id);
    for (const id of this.removed) await this.clear(id);
    return this.untilTaken(() => this.resume());   // the store may be in trouble at this very moment, and nothing else picks them up
  }

  /**
   * Takes away what a job that is over has put in reel `id`, where the reel was deleted meanwhile through another copy of the
   * service, as it can be during a deploy: its maker was told that it had gone, and its video, read aloud, was in the store
   * for good (24 Dec 2026). A reel that is there has its status, whatever else it lacks, so nothing else is gone by.
   */
  async afterDeleted(id) {
    try {
      if (!this.removed.has(id) && !(await this.store.get(`reels/${id}/status.json`))) await this.store.remove(`reels/${id}`);
    } catch (err) {
      this.log(`${id}: could not see whether it was deleted while it was worked on: ${err.stack ?? err}`);
    }
  }

  /**
   * After a restart: queues again every job that was waiting or under way. A reel that was
   * still being written cannot be picked up, so whoever is waiting on it is told. Only once the
   * copy that was making them has gone (wake): before, this would fail a reel it is still writing,
   * and record twice one it is recording. A reel begun here, or picked up before, is this copy's
   * own, and left alone. Returns how many jobs it queued again and how many reels it failed, for the log.
   *
   * Only the reels marked as not finished are looked at (MAKING), however many reels are kept; a mark whose reel is done, or
   * has gone, is taken away. The first start after the marks began looks at every reel, as the copy before left none, marks
   * each it picks up, and then says that every unfinished reel has its mark (MAKING_SINCE).
   */
  async resume() {
    let queued = 0, failed = 0;
    const every = !(await this.store.get(MAKING_SINCE));
    const ids = every ? await this.store.folders('reels') : (await this.store.list(MAKING)).map((key) => key.slice(MAKING.length + 1)).filter(isId);
    let trouble = null;   // one that the store will not do now keeps no other waiting: they are gone on with, and then it is tried again (goOn)
    for (const id of ids) {
      try {
        if (this.made.has(id)) continue;
        if (!every && !this.marked.has(id)) this.marked.set(id, Promise.resolve());   // its mark is there: taken away once it is done
        const status = await this.status(id);
        // done, or gone: nothing to pick up, and its mark, if it has one, is left over from a copy stopped between the two
        if (!unfinished(status)) {
          if (!every) await (status?.state === 'failed' ? this.forget(id, status) : this.unmark(id));   // or it failed, and what it was asked with is there still
          continue;
        }
        // one the service was making for itself: whatever was waiting to keep it has gone with the restart, and will make it again
        if (status.quiet) { await this.remove(id); continue; }
        if (status.state === 'writing') {
          // the copy that was writing it ended without a word, which was no doing of its maker's: given back as in unheard(), and only once
          const { counted = null } = status, back = Boolean(counted && (await this.update(id, { counted: undefined })) && (await this.giveBack(counted, id)));
          await this.fail(id, RESTARTED_SAYS, { givenBack: back });
          failed++;
          continue;
        }
        await this.goOnWith(status);
        queued++;
      } catch (err) {
        trouble ??= err;
        this.log(`${id}: could not be gone on with just now: ${err.stack ?? err}`);
      }
    }
    if (trouble) throw trouble;
    if (every) await this.store.put(MAKING_SINCE, JSON.stringify({ since: new Date(this.now()).toISOString() }));
    return { queued, failed };
  }

  /** Records, or films, the reel of `status`, whose words are kept, from here on. */
  async goOnWith(status) {
    const { id } = status;
    this.made.add(id);   // this copy's now: looked at again, it is left alone, as it is being made here
    await this.mark(id);   // marked, if the copy before did not, so that a stop before it is done leaves it for the next
    if (status.state === 'queued' || status.state === 'recording') this.enqueue(this.voiceJob(status));
    else for (const kind of FILM_KINDS) if (inTheMaking(status, kind)) this.enqueue({ id, kind, ...(status[FILMS[kind].asked] ? { asked: true, ...(status.first ? { first: true } : {}) } : {}) });
  }

  /** Goes on with reel `id`, which a copy that has been replaced leaves to this one (stop()): false where there is nothing of it to do, or it is in hand here. */
  async pickUp(id) {
    const status = await this.status(id);
    if (!unfinished(status) || status.state === 'writing' || [...this.queue, ...this.active].some((job) => job.id === id)) return false;
    if (status.quiet) { await this.remove(id); return false; }   // as resume() does: whatever waited to keep it is in the other copy
    await this.goOnWith(status);
    return true;
  }

  /** Makes reel `id` here after all, which was left to another copy that did not take it: from the start, once whatever was in hand of it here is over, as nothing that kept is there. */
  async takeBack(id) {
    // its film is lined up as its voice ends, so it is looked at again until there is nothing
    for (let jobs; (jobs = [...this.queue, ...this.active].filter((job) => job.id === id && this.left.has(id))).length;) await Promise.all(jobs.map((job) => job.over));
    this.left.delete(id);
    return this.pickUp(id);
  }

  /** Puts reel `id`'s mark in MAKING, unless this copy has (or is putting it): resolves once it is there. */
  mark(id) {
    if (!this.marked.has(id)) {
      const put = this.store.put(`${MAKING}/${id}`, '1').catch((err) => {
        if (this.marked.get(id) === put) this.marked.delete(id);   // tried again at the next change
        throw err;
      });
      this.marked.set(id, put);
    }
    return this.marked.get(id);
  }

  /** Takes reel `id`'s mark in MAKING away. */
  async unmark(id) {
    this.marked.delete(id);
    await this.store.remove(`${MAKING}/${id}`);
  }

  /**
   * Starts no more jobs: resolves once those in hand are done. resume() picks up the rest on the next start; or, with `passOn` (id),
   * the copy that takes over is asked to at once (pickUp()), for each job waiting and each there would be from now on.
   */
  async stop(passOn = null) {
    this.stopped = true;
    this.passOn ??= passOn;
    this.waking?.();
    const waiting = this.queue;
    this.queue = [];
    for (const job of waiting) { this.pass(job); job.end(); }
    await Promise.all([...this.active].map((job) => job.over));
  }

  /** Starts jobs again, after stop(). */
  goOn() {
    this.stopped = false;
    this.passOn = null;
    this.next();
  }

  /** Leaves `job` to the copy that takes over, where there is one to ask (stop()): once what is being written of the reel's status is, as a video is lined up before it says that one is due. */
  pass(job) {
    const { passOn } = this;
    if (!passOn) return;
    const asked = this.during('a reel left to the next copy', Promise.resolve(this.turns.get(job.id)).then(() => passOn(job.id)).catch((err) => this.log(`${job.id} could not be left to the next copy: ${err.stack ?? err}`)).then(() => { this.passing.delete(asked); }));
    this.passing.add(asked);
  }

  /** Leaves the jobs in hand too, part done: nothing more of them is kept from here, so the copy that takes them over does each from the start. */
  async letGo() {
    await Promise.all([...this.active].filter((job) => !this.left.has(job.id)).map(async (job) => {
      await this.changing.get(job.id);   // a line of it being changed is changed whole first
      if (!this.stopped) return;   // and by then the traffic may be here again (goOn): it is made here, as nobody takes back what is left after that
      this.left.add(job.id);
      await this.turns.get(job.id);
      this.pass(job);
    }));
  }

  /** Resolves once whatever was to be left to the next copy has been, or could not be, and no line is half changed: stopped between the two, its maker was told that it was done, and its video said the old one. */
  async passed() {
    await Promise.all(this.changing.values());
    while (this.passing.size) await Promise.all(this.passing);
  }

  /** Resolves once every queued job is done. */
  async idle() {
    while (this.active.size) await Promise.all([...this.active].map((job) => job.over));
  }

  /**
   * Keeps reel `status` as it is, with its mark in MAKING in step: put before a status that is not finished is written, and
   * taken away only once one that is has been, so a stop between the two never leaves an unfinished reel that resume()
   * cannot find, only a mark that it clears.
   */
  async save(status) {
    const making = unfinished(status);
    if (making && !this.removed.has(status.id)) await this.mark(status.id);
    await this.put(status.id, 'status.json', JSON.stringify(status, null, 2));
    if (making || !this.marked.has(status.id) || status.state === 'failed') return;   // one that failed has its mark until what it was asked with has gone (forget())
    // its status is there by now, whatever becomes of its mark: a video that was ready was said to have failed, as its mark would not go just then (25 Dec 2026)
    await this.unmark(status.id).catch((err) => {
      this.marked.set(status.id, Promise.resolve());   // asked for again as its status is next written, or by resume()
      this.log(`${status.id}: its mark could not be taken away just then: ${err.message}`);
    });
  }

  /**
   * Keeps file `name` of reel `id`, unless the reel has been deleted. Reading a reel's status
   * and writing it back, or checking it is still there and then writing, takes a moment, and a
   * delete can land in it: so a file that lands as the reel is deleted is deleted with it, and
   * nothing of a deleted reel comes back, half there and failed.
   */
  async put(id, name, bytes) {
    if (this.removed.has(id) || this.left.has(id)) return;
    await this.store.put(`reels/${id}/${name}`, bytes);
    if (this.removed.has(id)) await this.clear(id);
  }

  /**
   * Changes some of a reel's status, unless the reel has been deleted meanwhile, and gives it as it is then (null if it has
   * gone). One change to a reel after another, as each reads the status and writes it back: two at once, a video asked for
   * as it begins to be drawn, say, would lose one of them.
   */
  update(id, changes) {
    const turn = (this.turns.get(id) ?? Promise.resolve()).then(async () => {
      if (this.removed.has(id) || this.left.has(id)) return null;
      const bytes = await this.store.get(`reels/${id}/status.json`);
      if (!bytes) return null;
      const status = { ...JSON.parse(bytes), ...changes };
      // it is theirs to keep, or given back; but where nobody could say yet what kind of moment it is, it may still not be to count (judgeLate)
      if (changes.state === 'failed' || (changes.state === 'ready' && (status.momentMade || !this.momentOf))) delete status.counted;
      await this.save(status);
      if (changes.state === 'ready' || changes.state === 'failed') { this.ended(id); this.settled(id); }
      if (changes.state === 'failed') {
        this.failed(changes.error === VOICE_FAILED.error ? 'voice' : changes.given ? 'given' : 'writing', status);
        this.during('what a reel that could not be made was asked with', this.untilTaken(() => this.forget(id, status)).catch((err) => this.log(`${id}: what it was asked with could not be taken away: ${err.stack ?? err}`)));
      }
      return status;
    });
    const after = turn.catch(() => {}).then(() => { if (this.turns.get(id) === after) this.turns.delete(id); });
    this.turns.set(id, after);
    return turn;
  }

  /** The job of recording reel `status`: who reads it says where (slotOf), and a change to another reel waits for that one. */
  voiceJob({ id, narrator = null, quiet = false, first = false, improves = null }) {
    return { id, kind: 'voice', narrator, ...(quiet ? { quiet: true } : {}), ...(first ? { first: true } : {}), ...(improves ? { improves } : {}) };
  }

  /** Which of AT_ONCE a job is one of: a video, or a reel read here, or away by Speechify (here, while Speechify cannot: Peter reads it). */
  slotOf(job) {
    if (isFilm(job.kind)) return 'video';
    return NARRATORS[job.narrator]?.engine === 'speechify' && this.now() >= this.noAway ? 'away' : 'here';
  }

  /** Speechify could not read a reel: they are lined up for this machine's voice for a while, longer where it turned the `account` away. */
  cannotAway({ account = false, empty = false } = {}) {
    this.noAway = Math.max(this.noAway, this.now() + (empty ? EMPTY_AWAY_MS : account ? ACCOUNT_AWAY_MS : AWAY_MS));
    if (!empty) return;
    this.restsUntil = this.noAway;
    this.voiceEmpty = true;
    this.#keepRest(() => this.store.put(VOICE_RESTS, JSON.stringify({ until: this.restsUntil })));
  }

  /** Speechify read a line, so there are letters again: but one that comes while nobody asks was asked for before the account said no, and says nothing of now. */
  readAway() {
    if (this.voiceRests || !this.voiceEmpty) return;
    this.voiceEmpty = false;
    this.log("Speechify's letters are back");
    this.#keepRest(() => this.store.remove(VOICE_RESTS));
  }

  /** Where the letters were used up a day ago or more, has the usual narrator read one short line, so that the pages know whether there are any again. Never throws. */
  async askAgain() {
    await this.voiceRest();
    if (!this.voiceEmpty || this.now() < this.restsUntil - EMPTY_AWAY_MS + ASKS_AGAIN_MS) return;
    try {
      const letters = await this.oneLine(ONE_LINE, NARRATORS[this.usual]);
      if (letters > 0) this.spend(letters * SPEECHIFY_CENTS);
      this.readAway();
    } catch (err) {
      if (err.billed) this.spend(err.billed * SPEECHIFY_CENTS);
      this.log(`Speechify was asked whether it has letters again: ${err.message}`);
      if (err.status === 402) this.cannotAway({ account: true, empty: true });
    }
    await this.restKept;   // written down before the service may sleep, or its next start asks again
  }

  /** Writes down what is known of the letters, each after the last, so that none lands late. */
  #keepRest(write) {
    this.restKept = (this.restKept ?? Promise.resolve()).then(write).catch((err) => this.log(`whether Speechify has letters could not be kept: ${err.message}`));
    this.during('whether Speechify has letters', this.restKept);
  }

  /** Whether nobody asks Speechify just now, as this start of the service knows it (voiceRest()). */
  get voiceRests() {
    return this.now() < this.restsUntil;
  }

  /** voiceRests, once what an earlier start of the service was told has been read from the store; never of a `narrator` who reads here. Never throws: what cannot be read is asked of Speechify, as before. */
  async voiceRest(narrator = this.usual) {
    if (NARRATORS[narrator]?.engine !== 'speechify') return false;
    this.restKnown ??= (async () => {
      const { until } = JSON.parse(String(await this.store.get(VOICE_RESTS) ?? '{}')) ?? {};
      if (!Number.isFinite(until) || until > this.now() + EMPTY_AWAY_MS) return;
      this.voiceEmpty = true;
      this.restsUntil = Math.max(this.restsUntil, until);
      this.noAway = Math.max(this.noAway, until);
    })().catch((err) => this.log(`whether Speechify has letters could not be read: ${err.message}`));
    await this.restKnown;
    return this.voiceRests;
  }

  /** How many jobs of one kind (slotOf) are keeping its place busy now. */
  busy(kind) {
    return [...this.active].filter((job) => job.slot === kind).length;
  }

  /** Reel `id`'s job that is in hand, if one is. */
  hand(id) {
    return [...this.active].find((job) => job.id === id) ?? null;
  }

  /** True if `narrator` (by first name) could begin to read a reel over Speechify this moment: nobody is waiting, and Speechify is not known to be failing. */
  freeNow(narrator) {
    return this.slotOf({ kind: 'voice', narrator }) === 'away' && this.busy('away') < this.atOnce.away && !this.queue.some((job) => job.kind === 'voice' && this.slotOf(job) === 'away');
  }

  /**
   * Gives reel `id`, being read afresh for somebody who never chose that reader (adopt()), the recording of the copy it was
   * made from, kept at `from`, with its pictures as they are timed to that: it is ready then. Where `from` is a kept copy
   * (saved/), it is played from it, as one handed out as it is kept is (adopt()), and nothing of it is copied; where it is
   * another reel (`reels/<id>`, read alongside, Saved.alongside), whose maker may delete it, its files are copied. False if that
   * copy has gone.
   */
  async asKept(id, from) {
    const leader = from.startsWith('reels/') ? from.slice('reels/'.length) : null;
    const of = leader ? await this.status(leader) : null;
    if (leader && (!of || of.changed)) return false;   // its maker has changed what it says since: this one is read for itself
    const there = leader ? await this.files(leader) : new Map((await this.store.list(from)).map((key) => [key.slice(from.length + 1), key]));
    // the video is not taken where either has an ending of its maker's own (ending.mjs): this one has its own made
    const mine = await this.status(id), end = Boolean(mine?.end), film = !end && !of?.end;
    const names = [...there.keys()].filter((name) => name === 'reel.json' || (film && FILM_FILES.includes(name)) || name.startsWith('audio/'));
    if (!names.includes('reel.json') || !names.includes('audio/manifest.json')) return false;
    const files = await Promise.all((leader ? names : ['audio/manifest.json']).map(async (name) => [name, await this.store.get(there.get(name))]));
    const manifest = files.find(([name]) => name === 'audio/manifest.json')?.[1];
    if (!manifest || !files.every(([, bytes]) => bytes)) return false;
    if (leader && await this.reworded(leader)) return false;   // or while it was read here
    if (leader) {
      for (const [name, bytes] of files) await this.put(id, name, bytes);
      this.checks.delete(id);   // it is in leader's words by now
    } else {
      // what was read of it afresh before it gave way, so that the copy's voice and timing are what it plays
      await this.store.remove(`reels/${id}/audio`);
      await this.store.remove(`reels/${id}/reel.json`);
    }
    const played = leader ? null : await this.#playedFrom(from, JSON.parse(await this.store.get(there.get('reel.json'))), (name) => there.has(name), end);
    const who = readerOf(JSON.parse(manifest)), has = (kind) => (played ? played.films[kind] : names.includes(FILMS[kind].file));
    const own = ownFilm(await this.status(id)), missing = this.videoAfterVoice && !has(own);
    const ready = this.update(id, { ...VOICE_DONE, narrator: who === 'peter' ? undefined : who, ...stoodIn(of, mine), video: has('video') ? 'ready' : 'none', upright: has('upright') ? 'ready' : undefined, ...(missing ? { [own]: 'queued' } : {}), ...(of ? { facts: of.facts, seconds: of.seconds, ...(of.taught ? { taught: of.taught } : {}) } : { copy: { from, voice: true, ...played.copy } }) });
    if (missing) this.enqueue({ id, kind: own });   // lined up before it reads ready, as at the end of a voice job
    await ready;
    return true;
  }

  /**
   * Gives reel `id`, made to be read alongside reel `leader` (adopt() with `alongside`), as much of leader's reading as is
   * recorded, so that it may be played as early as leader may (early()). `had` are the recordings it has already, and is
   * added to. Leader's state: once it is no longer being recorded, nothing is given.
   */
  async follow(id, leader, had) {
    const status = await this.status(leader);
    if (status?.state !== 'recording') return status?.state ?? null;
    const manifest = await this.manifest(leader, status);
    if (!manifest?.clips?.length) return status.state;
    for (const clip of manifest.clips) {
      if (had.has(clip.file)) continue;
      const bytes = await this.file(leader, `audio/${clip.file}`, status);
      if (!bytes) return status.state;   // being taken away: the next look will say
      await this.put(id, `audio/${clip.file}`, bytes);
      had.add(clip.file);
    }
    await this.put(id, 'audio/manifest.json', JSON.stringify({ clips: manifest.clips }));
    const { recorded, lines, since, spoken, spokenAt } = status;
    await this.update(id, { state: 'recording', recorded, lines, since, spoken, spokenAt, ...stoodIn(status, await this.status(id)) });
    return status.state;
  }

  /**
   * True if too many reels are waiting for `narrator` (by first name) to read one more: `maxQueue` for each read at once.
   * Only visitors' reels count: those waiting for a voice, and those still being written here (`writing`), which will
   * be in a moment. Counted only once written, 80 pressed in the same second were all let in, the last to hear its first
   * line nearly 8 minutes later, when "try again in a few minutes" had been the promise (launch crowd, 18 Dec 2026).
   * A video makes a file of what plays already, and the service's own reels wait behind
   * everybody's, so neither keeps anybody out: 20 videos nobody had asked for once shut the door on the next visitor.
   * One that goes `first` (enqueue) waits only for the others that do, so only they are counted for it.
   */
  full(narrator, first = false) {
    return this.over(narrator, first) >= 0;
  }

  /** How many more reels wait for `narrator` than may: 0 with the line just full, below it with room. */
  over(narrator, first = false) {
    const kind = this.slotOf({ kind: 'voice', narrator });
    const waiting = this.queue.filter((job) => job.kind === 'voice' && !job.quiet && (!first || job.first) && this.slotOf(job) === kind).length;
    const written = [...this.writing.values()].filter((one) => (!first || one.first) && this.slotOf({ kind: 'voice', narrator: one.reader }) === kind).length;
    return waiting + written - this.maxQueue * this.atOnce[kind];
  }

  /** Throws a BusyError if too many reels are waiting for `narrator`, saying when there may be room for one more. */
  mayWait(narrator, first = false) {
    if (this.full(narrator, first)) throw new BusyError(this.lineIn(this.slotOf({ kind: 'voice', narrator }), this.over(narrator, first) + 1));
  }

  /**
   * Puts a job in the queue: every visitor's voice first, as someone is waiting to watch it, and before the others' those of
   * members whose plan says so (`first`, Door.ownOf), though nothing in hand is stopped for one; then the videos somebody has
   * asked for, those of such members' reels first too; then the voices of reels the service makes for itself (`quiet`), and last the videos nobody is waiting for,
   * each only a file of what plays already.
   */
  enqueue(job) {
    // one waiting or in hand already is never done twice at once
    if (this.stopped) { this.pass(job); return; }
    if ([...this.queue, ...this.active].some((j) => j.id === job.id && j.kind === job.kind)) return;
    const rank = (j) => (j.kind === 'voice' ? (j.quiet ? 4 : j.first ? 0 : 1) : j.asked ? (j.first ? 2 : 3) : 5);
    job.lined ??= this.now();
    job.over ??= new Promise((ok) => { job.end = ok; });   // once it is done, or will not be
    const before = this.queue.findIndex((j) => rank(j) > rank(job));
    if (before < 0) this.queue.push(job);
    else this.queue.splice(before, 0, job);
    this.next();
  }

  /** Has reel `id`, not read yet, made first from here on: a member whose plan says so waits for it too, beside whoever it was begun for (`beside`, begin()). */
  async goFirst(id) {
    const being = this.writing.get(id);
    if (being) { being.first = true; return; }   // its words are to be kept yet, and it is lined up so as they are (write()): its status is left to that, as two changing it at once could each undo the other
    const status = await this.status(id);
    if (!status || status.first || status.state !== 'queued') return;
    await this.update(id, { first: true });
    const job = this.queue.find((each) => each.id === id && each.kind === 'voice' && !each.first);
    if (!job) return;
    this.queue.splice(this.queue.indexOf(job), 1);
    this.enqueue({ ...job, first: true });
  }

  /** True if `job` may be started beside those in hand. */
  mayStart(job) {
    const kind = this.slotOf(job);
    if (this.busy(kind) >= this.atOnce[kind]) return false;
    // a change to an earlier reel borrows its recordings, so that one is recorded first
    if (job.improves && [...this.active, ...this.queue].some((j) => j.id === job.improves && j.kind === 'voice')) return false;
    // a video nobody is waiting for leaves the processor to a voice on this machine, which somebody is
    return !isFilm(job.kind) || job.asked || (!this.busy('here') && !this.queue.some((j) => this.slotOf(j) === 'here'));
  }

  /** Starts every job that may be started, in the queue's order. */
  next() {
    for (let i = 0; i < this.queue.length;) {
      if (this.mayStart(this.queue[i])) this.start(this.queue.splice(i, 1)[0]);
      else i++;
    }
  }

  /** Does `job`, keeping its place (`slot`) busy until it is done, or gives it up sooner (giveWay). */
  start(job) {
    job.slot = this.slotOf(job);
    this.active.add(job);
    this.during(isFilm(job.kind) ? 'a video' : 'a voice', job.over);
    this.run(job).catch((err) => this.log(`job ${job.kind} ${job.id}: could not say it failed: ${err.stack ?? err}`)).then(() => {
      this.active.delete(job);
      if (job.again) this.enqueue({ id: job.id, kind: job.kind, ...(job.asked ? { asked: true } : {}), ...(job.first ? { first: true } : {}) });
      this.next();   // before it says it is over, so that idle() sees what it started
      job.end();
    });
  }

  /** Lets the next in line begin while `job`, whose lines are read, is finished off with nothing but waiting left to do. */
  giveWay(job) {
    const at = this.now(), kind = job.slot;
    this.readings[kind] = [...this.readings[kind], (at - Math.max(job.lined, this.readAt[kind])) / 1000].slice(-5);
    this.readAt[kind] = at;
    job.slot = null;
    this.next();
  }

  /** Copies a reel's files out of the store into a folder of its own, for the tools that work on folders. */
  async checkOut(id) {
    const dir = await mkdtemp(join(tmpdir(), 'pixelreel-job-'));
    for (const [name, key] of await this.files(id)) {
      if (name === 'status.json' || FILM_FILES.includes(name) || CARDS.includes(name) || name === OWNER) continue;
      await mkdir(join(dir, name, '..'), { recursive: true });
      // its words as they are read (reel()): mended where they need it, for the video to play what the page does
      const raw = name === 'reel.json' ? await this.reel(id) : null;
      await writeFile(join(dir, name), raw ? JSON.stringify(raw) : await this.store.get(key));
    }
    return dir;
  }

  /**
   * Draws the pictures reel `id` is waiting for (`drawing`, as pictured() gave it) while it is
   * recorded, each as wide as its `room` at most. Each takes the place of the card that stood for it; one that is known without
   * its name is kept in the bank for every later reel; and a name that turns
   * out to be a person becomes the outline of one, and gives its drawing place to the next
   * name in `drawing.more`: a place is for a thing that is drawn. Gives { inTime, pictures }: `inTime` resolves once
   * every picture is drawn and looked at, or the reel has waited as long as DRAW allows
   * (drawer.mjs), after which it may be played. What goes in is only a picture that has been
   * checked (known without its name, or drawn again, told what it was taken for), so one still
   * being checked when the wait is up keeps its card until the finished reel. One not
   * drawn at all keeps its card. `pictures` are the
   * best there are so far, by name, late ones too: the finished reel has those. Never
   * throws. `inTurn(work, what)` runs work that changes the reel after whatever else is
   * changing it.
   */
  drawMissing(id, drawing, inTurn) {
    // a reel being drawn as the service changed may still say how much drawing it was given (`effort`): it is drawn the one way
    const pictures = {};
    if (!this.drawer || !drawing?.names?.length) return { inTime: Promise.resolve(), pictures };
    const asked = [...drawing.names], more = [...(drawing.more ?? [])];
    // once the reel stops waiting it plays on without what is still being drawn, so nothing is drawn again for it (drawer.mjs)
    let given = false;
    const waited = this.wait(DRAW.wait * 1000).then(() => { given = true; });
    /** Draws `name` in one of the reel's drawing places; a person gives the place to the next in line. */
    const draw = async (name) => {
      let person = false;
      try {
        // never one nobody has checked goes in: an ion taken for "a lion" was shown as one (flow round 1216c)
        const room = drawing.room?.[name];
        const made = await this.drawer(name, { ...(room ? { room } : {}), given: () => given });
        if (made?.person) { pictures[name] = 'person'; person = true; }
        if (!made?.picture) return;
        pictures[name] = made.picture;
        // and every one that is known without its name is kept for the next reel that names it: only a name somebody not told
        // it said by themselves is kept (docs/bank.md), so a fair picture of a thing nobody names from a picture alone is not
        if (made.known && !made.fair) await this.bank.keep({ ...made.picture, name, seen: made.seen });
      } catch (err) {
        this.log(`${id}: ${name} could not be drawn: ${err.stack ?? err}`);
      } finally {
        if (person && more.length) {
          const next = more.shift();
          asked.push(next);
          await draw(next);
        }
      }
    };
    const all = Promise.all(drawing.names.map((name) => draw(name)));
    const inTime = Promise.race([all, waited]).then(() => inTurn(async () => {
      const raw = await this.written(id);
      if (!raw || !(await this.status(id))) return;   // deleted meanwhile
      if (Object.keys(pictures).length) await this.put(id, 'reel.json', JSON.stringify(this.fitted(id, raw, pictures)));
      const late = asked.filter((name) => !Object.hasOwn(pictures, name));
      if (late.length) this.log(`${id}: not drawn in time, or not at all: ${late.join(', ')}`);
      if (more.length) this.log(`${id}: no place left to draw ${more.join(', ')}: ${DRAW.most} a reel`);
      await this.update(id, { drawing: undefined });
    }, 'put its drawn pictures in'));
    return { inTime, pictures };
  }

  /**
   * Reel `id` (`raw`) with the pictures drawn for it in place of what stood for them, so far as
   * it still plays (withPicturesThatFit in bank.mjs): a drawing too wide to stand where its card
   * stood has it or its neighbour step aside, or else is drawn narrower, and the service's log says which.
   */
  fitted(id, raw, pictures) {
    const { raw: fitted, moved, shrunk, unfit } = withPicturesThatFit(raw, pictures);
    for (const step of moved) this.log(`${id}: ${stepInWords(step)}, to make room for ${step.name}`);
    for (const { name, from, to } of shrunk) this.log(`${id}: ${name} is drawn ${to} across, not ${from}, to fit where it stands`);
    for (const name of unfit) this.log(`${id}: ${name} keeps what stood for it: its drawing does not fit where it stands`);
    return fitted;
  }

  /**
   * Says reel `id` cannot be heard, as its voice could not be recorded. That was no doing of its maker's, so what it was
   * counted against (begin()) is given back first: a member lost one of the ten they had paid for, a free account one of its
   * two, and a visitor told to try again was asked to sign in (bug hunt, 24 Dec 2026). It is taken out of the status before it
   * is given back, so that it is given back once, whatever goes wrong after.
   */
  async unheard(id) {
    const { counted = null, givenBack = false } = (await this.status(id)) ?? {};
    let back = givenBack;
    if (counted && (await this.update(id, { counted: undefined, givenBack: true }))) back = await this.giveBack(counted, id);
    await this.update(id, { ...VOICE_FAILED, givenBack: back || undefined });
  }

  /**
   * Does a job, and if anything goes wrong outside the recording or the video itself (the store failing as the job
   * begins, say), says the reel or its video failed: the job is gone from the queue, so a reel left waiting would
   * wait for ever, and its page with it.
   */
  async run(job) {
    try {
      await this.work(job);
    } catch (err) {
      this.log(`job ${job.kind} ${job.id} failed: ${err.stack ?? err}`);
      await this.tell(job.id, async () => {
        if ([...this.queue, ...this.active].some((one) => one !== job && one.id === job.id && one.kind === job.kind)) return;   // begun again meanwhile
        const status = await this.status(job.id);
        if (job.kind === 'voice' && ['queued', 'recording'].includes(status?.state)) await this.unheard(job.id);
        else if (inTheMaking(status, job.kind)) await this.update(job.id, filmFailed(job.kind));
      });
    } finally {
      await this.afterDeleted(job.id);
    }
  }

  async work(job) {
    const { id, kind } = job;
    const status = await this.status(id);
    if (!status) return;
    if (kind === 'voice' && status.improves) {
      // a change to an earlier reel: that one is recorded by now, so the lines the two share need not be said again
      const lines = reelFromData(await this.reel(id)).scenes.map((scene) => scene.say);
      const kept = await this.borrow(status.improves, id, lines);
      await this.update(id, { improves: undefined, kept: kept || undefined });
    }
    if (kind === 'voice' && status.had) {
      const kept = await this.borrowKept(status.had, id, reelFromData(await this.reel(id)).scenes.map((scene) => scene.say)).catch((err) => { this.log(`${id}: what was read before could not be had, so all of it is read: ${err.message}`); return 0; });
      await this.update(id, { had: undefined, kept: kept || undefined });
    }
    // its facts are checked as it waits its turn: what was wrong and is known by now is put right before a word is read
    const check = kind === 'voice' && status.facts === 'checking' ? this.checks.get(id) ?? { back: true, found: null } : null;   // none: the service started again since
    let facts = check?.back ? await this.takeFacts(id, await this.written(id), check) : null;   // the words it put right: { raw, words }
    let taken = !check || check.back;   // whether what it found is in the reel by now, or nothing more is to be found
    if (facts) await this.put(id, 'reel.json', JSON.stringify(facts.raw));
    if (isFilm(kind) && await this.#madeMeanwhile(id, status, kind)) return;
    const dir = await this.checkOut(id);
    try {
      if (kind === 'voice') {
        const since = this.now();
        await this.update(id, { state: 'recording', since });
        // How far the recording has got, for whoever is waiting to watch; and each line's recording
        // as it is made, with how fast they are coming, so a player can start before the last one
        // (early). Kept one after another, so none lands after "ready".
        let progress = Promise.resolve();
        let lost = false;   // whether it could not be read: then nothing more of it is put there, as a picture put right after that brought a whole letter back (25 Dec 2026)
        const inTurn = (work, what) => (progress = progress.then(() => (lost ? null : work())).catch((err) => this.log(`${id}: could not ${what}: ${err.stack ?? err}`)));
        const sofar = [...((await this.manifest(id))?.clips ?? [])];   // a change to an earlier reel starts with the lines it kept
        let spoken = 0, first = true, given = false;   // `given`: whoever waits has the copy as it was kept, so nothing more of this reading goes in
        // the pictures the bank lacked are drawn while Peter records (drawMissing)
        const drawn = this.drawMissing(id, status.drawing, inTurn);
        // a reel with its pictures put right is kept with the words as they are: the fact check may have mended those since it was looked at
        const keepPictures = (raw) => {
          let now = raw;
          // its words as they were put right may not go on a picture put right since (a sum nobody knows, on a number that counts up to it): then the pictures give way, as no reel may be lost to them
          if (facts) {
            now = withWords(asPictured(raw, looksAt, facts.words, this.bank), facts.words);
            if (status.checked) now = withChecked(now, status.checked, status.language ?? 'english');
            try { this.check(now); } catch (err) {
              if (!(err instanceof ReelError)) throw err;
              this.log(`${id}: its words as they were put right do not go on its new pictures, so those stay out: ${err.problems.join('; ')}`);
              now = facts.raw;
            }
          }
          return this.put(id, 'reel.json', JSON.stringify(now));
        };
        // and then a picture that shows something else than the words mean is put right (swap.mjs), and the critic looks at the
        // pictures as they then are, still while Peter records: pictures only, so the recording stands (critic.mjs)
        // (not at a kept reel read afresh by somebody else, adopt(): they looked when that was made)
        let stoodIn = false;   // whether Peter read it for a narrator who could not
        let righted = null, dropped = false, looksAt = null;   // what the first of them made of it, for where the critic's answer comes too late, and whether either did
        const looking = (this.swapper || this.critic) && this.pictures !== 'cards' && !status.reread
          ? drawn.inTime.then(async () => {
            const written = looksAt = await this.written(id);
            if (!written) return null;
            const raw = this.swapper ? keptStill(written, (await this.swapper(written, { id, troubled: async () => this.private.has(id) || this.troubled(await this.status(id) ?? { id }) })).raw) : written;   // a dark scene shows only still things
            righted = { written, looked: { raw } };
            // shown at once: whoever plays it while it is recorded has each from the next scene on (takePictures in site/js/reels.js)
            if (raw !== written) inTurn(() => (dropped ? null : keepPictures(raw)), 'put its pictures right');
            if (!this.critic) return righted;
            const looked = await this.critic(raw, { id });
            const seenAs = keptStill(raw, looked.raw);   // and so are these, though the fact check may still be out
            if (seenAs !== raw) inTurn(() => (dropped ? null : keepPictures(seenAs)), 'put its pictures right');
            return { written, looked: { ...looked, raw: seenAs } };
          }).catch((err) => { this.log(`${id}: its pictures could not be looked at: ${err.message}`); return righted; })
          : null;
        let begun;
        const beginning = new Promise((ok) => { begun = ok; });   // its first line
        const onLine = (done, of, clip = null) => {
          if (given) return;
          begun();
          inTurn(async () => {
            if (!(await this.status(id))) return;   // deleted meanwhile: nothing of it is put back
            if (clip?.file && clip.seconds > 0) {
              if (first) this.firstLines = [...this.firstLines, (this.now() - since) / 1000].slice(-5);   // how long the first line took (firstLineIn)
              first = false;
              await this.put(id, `audio/${clip.file}`, await readFile(join(dir, 'audio', clip.file)));
              sofar.push({ text: clip.text, file: clip.file, seconds: clip.seconds, ...(clip.said ? { said: clip.said } : {}) });
              spoken += clip.seconds;
              await this.put(id, 'audio/manifest.json', JSON.stringify({ clips: sofar }));
            }
            await this.update(id, { recorded: done, lines: of, since, spoken, spokenAt: this.now() });
          }, `note line ${done}`);
        };
        /** Reads the lines of the folder's reel that have no recording in it yet: `heard` is told of each as onLine is. */
        const read = async (heard, part = false) => {
          let letters = 0;   // what Speechify billed: as each line is read, so that it is counted however the reading ends
          try {
            // deleted since its job began: nothing is read for nobody (read as a reel with no reader, Peter once read the whole of it)
            const now = await this.status(id);
            if (!now) return;
            let reader = now.narrator ?? null;   // Peter, once Speechify could not read a line of it
            await progress;
            // one with every line read by them already asks nobody, and keeps its voice
            const rests = (await this.voiceRest(reader)) && (await hasUnread(dir, NARRATORS[reader]));
            if (rests && !status.spare) {   // the month's letters are used up: Peter from the first line, with nobody asked and nothing waited for
              this.log(`${id}: Speechify's letters are used up, so Peter reads it`);
              stoodIn = true;
              if (job.slot === 'away') job.slot = 'here';
              await this.update(id, { narrator: undefined, stoodFor: reader });
              reader = null;
            }
            const each = (done, of, clip, billed = 0) => { letters += billed; if (billed > 0) this.readAway(); return heard(done, of, clip); };
            // told at once, not when Peter has read it all: until then the reels after it were lined up for Speechify too, three more
            // of them begun, and twice as many again let in to wait as Peter's line takes. From here on it is one of Peter's
            const onAway = (why) => {
              letters += why?.characters ?? 0;   // billed for a line that had no voice in it
              this.cannotAway(why);
              if (job.slot === 'away' && !status.spare) job.slot = 'here';
              // and so is its page, which said it was "adding Harper's voice" all the while Peter read (25 Dec 2026)
              if (!status.spare) this.during('who reads a reel after all', this.update(id, { narrator: undefined, stoodFor: reader }).catch((err) => this.log(`${id}: who reads it could not be kept yet: ${err.message}`)));
            };
            const recording = rests && status.spare ? Promise.resolve({ unread: true }) : this.record(dir, (line) => this.log(`${id}: ${line}`), each, { language: status.language ?? null, voice: NARRATORS[reader] ?? null, ...(status.spare ? { spare: true } : {}), ...(part ? { part } : {}), ...(NARRATORS[reader]?.engine === 'speechify' ? { onAway } : {}) });
            const late = {}, wait = status.spare ? Promise.race([beginning, this.wait(SPARE_WAIT * 1000).then(() => late)]) : null;
            const recorded = wait && (await Promise.race([recording, wait])) === late ? { unread: true, late: true } : await recording;
            if (recorded?.unread) {   // nobody chose this reader, so nobody waits for Peter instead: it is given as it was kept
              given = true;
              await progress;
              if (recorded.late) this.log(`${id}: ${languageName(reader)} had read nothing in ${SPARE_WAIT}s, so it is given as it was kept`);
              else this.cannotAway();
              const kept = !(await this.status(id)) || (await this.asKept(id, status.spare));
              if (recorded.late) await recording.catch(() => {});   // it writes in this job's folder until it is done
              if (!kept) throw new Error(`the copy kept at ${status.spare} has gone`);
              return GIVEN;
            }
            letters = Math.max(letters, recorded?.characters ?? 0);
            if (recorded?.peter) {   // Speechify could not read it: Peter did, and will the next until it can
              stoodIn = true;
              this.cannotAway();
              await this.update(id, { narrator: undefined, stoodFor: reader });   // whoever asked for them is told, and they are asked again if it is changed
            } else if (NARRATORS[reader]?.engine === 'speechify' && !this.voiceRests) this.noAway = 0;
          } finally {
            if (letters > 0) this.spend(letters * SPEECHIFY_CENTS, { reel: id });
            await progress;
          }
        };
        const hasRead = (line) => sofar.some(({ text }) => text === line);
        /** Notes a line read once every line had been: its recording, and that it is there. */
        let shut = false;   // once the reel is ready, a line read again that comes late is let go
        const noteAgain = (_done, _of, clip = null) => {
          inTurn(async () => {
            if (shut || !clip?.file || !(await this.status(id))) return;
            await this.put(id, `audio/${clip.file}`, await readFile(join(dir, 'audio', clip.file)));
            sofar.push({ text: clip.text, file: clip.file, seconds: clip.seconds, ...(clip.said ? { said: clip.said } : {}) });
            await this.put(id, 'audio/manifest.json', JSON.stringify({ ...(await this.manifest(id)), clips: sofar }));
          }, 'note a line read again');
        };
        /**
         * Reads what somebody who heard a line as it was in reel `was` is told of it (withPutRight), once the reel is whole: by whoever read the rest, or by nobody. No reel waits for it more
         * than TELL_WAIT, changes its voice for it or is lost to it.
         */
        const tellAgain = async (was) => {
          const told = withPutRight(facts.raw, was, hasRead, { language: status.language, kinds: check.found?.kinds });
          if (told === facts.raw) return;
          try {
            const now = await this.status(id);
            if (!now || (await this.voiceRest(now.narrator ?? null))) return;
            await writeFile(join(dir, 'reel.json'), JSON.stringify(told));
            const ask = () => this.record(dir, (line) => this.log(`${id}: ${line}`), (done, of, clip, billed = 0) => { if (billed) this.spend(billed * SPEECHIFY_CENTS, { reel: id }); return noteAgain(done, of, clip); }, { language: status.language ?? null, voice: NARRATORS[now.narrator] ?? null, spare: true, onAway: (why) => { if (why?.empty) this.cannotAway(why); } });
            if ((await ask())?.unread && !shut) { await this.wait(2000); if (!shut && !this.voiceRests) await ask(); }   // turned away for a moment: once more
            await progress;
            if (!shut && (await this.status(id))) await this.put(id, 'audio/manifest.json', await readFile(join(dir, 'audio', 'manifest.json')));
          } catch (err) { this.log(`${id}: what was put right could not be told again: ${err.message}`); }
        };
        let telling = null;
        const keepVoice = async () => {
          // the list of them last: a recording is there before anybody is told of it
          for (const name of (await readdir(join(dir, 'audio'))).sort((a, b) => (a === 'manifest.json') - (b === 'manifest.json'))) {
            await this.put(id, `audio/${name}`, await readFile(join(dir, 'audio', name)));
          }
        };
        try {
          if (check && !check.back) {
            // While the fact check is out, the lines are read one at a time, so that what it finds wrong in a line not read yet is
            // put right before it is read. Nothing waits for it: the first scene is read at once, and each after it as before.
            const whole = JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8')), lines = new Set(whole.scenes.map((s) => s.say ?? s.caption)).size;
            let count = 0;
            const heard = (_done, _of, clip) => onLine(++count, Math.max(count, lines), clip);
            for (let upTo = 1; !check.back && upTo < whole.scenes.length && prefixPlays(whole, upTo); upTo++) {
              await writeFile(join(dir, 'reel.json'), JSON.stringify({ ...whole, scenes: whole.scenes.slice(0, upTo) }));
              await read(heard, true);
              if (!(await this.status(id))) return;   // deleted while it was recording
            }
            if (check.back) {
              taken = true;
              facts = await this.takeFacts(id, await this.written(id), check, looksAt);
              if (facts) await this.put(id, 'reel.json', JSON.stringify(facts.raw));
            }
            await writeFile(join(dir, 'reel.json'), JSON.stringify(facts?.raw ?? whole));
            await read(heard);
            if (facts) telling = () => tellAgain(whole);
          } else if ((await read(onLine)) === GIVEN) return;   // a kept reel read afresh for somebody who chose nobody, given as it was kept
          this.giveWay(job);   // the voice is free for the next reel: this one waits only for its critic, and perhaps the fact check
          if (!(await this.status(id))) return;   // deleted while it was recording
          await keepVoice();
          await drawn.inTime;
          await progress;
          // a fact check that has not answered by now is waited for as long as the critic is, and no longer
          const checked = taken ? null : Promise.race([check.answer, this.wait(FACTS_WAIT * 1000)]);
          // the critic has had the whole recording to look; a slow answer is not waited for long, and is dropped when it comes
          const late = {};
          const seen = looking && Promise.race([looking, this.wait(CRITIC_WAIT * 1000).then(() => late)]);
          // what the fact check found wrong once every line was read is put right now, and only those lines are read again,
          // before the reel is ready: so before it is kept for anybody, or made a video of. Whoever watched it as it was
          // recorded heard them as they were written. And before the pictures are waited for: a reel played while it is made said a sum
          // that had been known to be wrong for 12 seconds (25 Dec 2026). Pictures that come after are given the words as they are by then (keepPictures).
          if (checked) {
            await checked;
            if (!check.back) this.during('a check that came too late', check.answer);
            if (!check.back) this.log(`${id}: the fact check did not answer within ${FACTS_WAIT}s of the voice, so the reel stands as it was written, and is kept for nobody else`);
            const was = JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8'));
            facts = await this.takeFacts(id, await this.written(id), check, looksAt);
            if (facts) {
              await writeFile(join(dir, 'reel.json'), JSON.stringify(facts.raw));
              await read(noteAgain);
              if (!(await this.status(id))) return;   // deleted meanwhile
              // in its turn, and with the pictures put right meanwhile: a right one went back to the wrong one until the critic had answered (25 Dec 2026)
              let lost = null;
              await inTurn(() => (righted && righted.looked.raw !== righted.written ? keepPictures(righted.looked.raw) : this.put(id, 'reel.json', JSON.stringify(facts.raw))).catch((err) => { lost = err; }), 'put its facts right');
              if (lost) throw lost;
              await keepVoice();
              telling = () => tellAgain(was);
            }
          }
          const told = telling?.();   // while the pictures are still being looked at
          const answer = seen && (await seen);
          if (answer === late) this.log(`${id}: the critic did not answer within ${CRITIC_WAIT}s of the voice, so its pictures stand as they were ${righted && righted.looked.raw !== righted.written ? 'put right before it looked' : 'written'}`);
          dropped = answer === late;
          if (dropped) this.during('a check that came too late', looking);   // what it cost is counted all the same
          await progress;
          const { written = null, looked = null } = (answer === late ? righted : answer) ?? {};
          if (looked?.faults?.length) this.log(`${id}: the critic found ${looked.faults.length}: ${looked.faults.join(' | ')}`);
          if (looked && looked.raw !== written) await keepPictures(looked.raw);
          if (looked?.faults) await this.bookLook(id, { faults: looked.faults ?? [], mended: looked.raw !== righted.looked.raw, wishes: looked.wishes });
          if (told) await Promise.race([told, this.wait(TELL_WAIT * 1000)]);
          shut = true;
          await progress;
          // now the voice has a length, the pictures are timed to it: the page, the player in the chat and the video all play this.
          // A picture that was drawn too late to wait for is in by now, more often than not: it goes in too.
          const manifest = await this.manifest(id), raw = paceReel(this.fitted(id, await this.written(id), drawn.pictures), manifest);
          await this.put(id, 'reel.json', JSON.stringify(raw));
          const reel = reelFromData(raw), clipFor = clipLookup(manifest);
          const seconds = Math.round(timeline(reel.scenes.map((s) => narrationMs(s, clipFor(s)))).total / 1000);
          // and its video straight after, for whoever wants to send it as a file, or paste its link where a video is shown
          const then = await this.status(id), film = ownFilm(then), video = this.videoAfterVoice && !then?.lasting && ['none', 'failed', undefined].includes(then?.[film]);
          // its video is lined up before anyone can read that it is ready, so that whoever asks for it then finds it waiting
          // (requestVideo); the video's own changes to the status still come after this one, as a reel's are made in turn (update)
          this.voiced();
          const ready = this.update(id, { ...VOICE_DONE, seconds, longest: longestName(raw), longestSaid: longestSaid(raw), ...(video ? { [film]: 'queued' } : {}) });
          if (video) this.enqueue({ id, kind: film });
          await ready;
          if (!status.reread) {   // a kept reel read afresh was checked when it was made
            const site = this.website.get(id);
            this.sayChecks(id, {
              pictures: this.critic && this.pictures !== 'cards' ? Array.isArray(looked?.wishes) : null,   // only a critic that has looked says what it wishes for
              facts: !this.facts || site?.unread ? null : check ? check.back && Boolean(check.found) : site ? false : null,   // one made through the connector is Claude's own, and not checked
              chosen: site?.chosen ?? null,
              voice: !stoodIn
            });
          }
        } catch (err) {
          if (this.removed.has(id)) return;   // deleted under it: there is nothing left to say failed
          this.log(`${id}: recording failed: ${err.stack ?? err}`);
          lost = true;
          await progress;
          await this.unheard(id);
          if (!status.reread) this.sayChecks(id, { voice: false });
        }
      } else {
        const { file, part: drawnPart, asked } = FILMS[kind];
        await this.update(id, { [kind]: 'making', [drawnPart]: 0 });
        // how much of it is drawn, for the page waiting to share it: kept a tenth at a time, one after another, so none lands after "ready"
        let progress = Promise.resolve(), told = 0;
        const onPart = (part) => {
          if (!(part >= told + 0.1) || part >= 1) return;
          const now = told = Math.floor(part * 10) / 10;
          progress = progress.then(() => this.update(id, { [drawnPart]: now })).catch((err) => this.log(`${id}: could not note the video's progress: ${err.stack ?? err}`));
        };
        try {
          const out = join(dir, file);
          try {
            // about somebody's own trouble, as Claude or the plain rules heard it, nothing plays at its end, whatever else is so of it, and it opens on none of its words
            const how = this.private.has(id) || this.troubled(status) ? { still: true } : await this.playful(this, id, status) ? { wound: true } : {};
            await this.video(dir, out, onPart, { language: status.language ?? null, ...(status.end ? { end: status.end } : {}), ...how, ...(kind === 'upright' ? { upright: true } : {}) });
          } finally {
            await progress;
          }
          const now = await this.status(id);
          if (!now) return;   // deleted as it was drawn, by this copy of the service or another
          if (now.state === 'failed') {   // or it failed after all, as the store would not have it said that it was ready: its film would say the letter that has gone
            await this.update(id, { [kind]: 'none', [drawnPart]: undefined, [asked]: undefined });
            return;
          }
          if (now.changed !== status.changed) {   // a line of it was changed as it was drawn: what was drawn says the old one
            job.again = true;
            await this.update(id, { [kind]: 'queued', [drawnPart]: undefined });
            return;
          }
          await this.put(id, file, await readFile(out));
          const done = await this.update(id, { [kind]: 'ready', [drawnPart]: undefined, [asked]: undefined });
          if (done?.state === 'failed') {   // or it failed as it was put there
            await this.store.remove(`reels/${id}/${file}`);
            await this.update(id, { [kind]: 'none' });
          } else if (done && done.changed !== status.changed) {   // or as it was put there: it was ready, saying the old line for good (25 Dec 2026)
            job.again = true;
            await this.update(id, { [kind]: 'queued' });
            await this.store.remove(`reels/${id}/${file}`);
          }
        } catch (err) {
          if (this.removed.has(id)) return;
          this.log(`${id}: video failed: ${err.stack ?? err}`);
          await this.update(id, filmFailed(kind));
        }
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
