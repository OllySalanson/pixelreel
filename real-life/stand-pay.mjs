#!/usr/bin/env node
// The whole website as a first-time visitor meets it, on this machine, at no cost:
//   node scripts/flow-stand.mjs [port]            (default 8790)
// Make it right here is on, with a stand-in for Claude and one for Peter, so a reel can be
// made, waited for, watched, sent and come back to, as on pixelreel.pro, without paying for a
// reel or loading a voice model. The stand-in "writes" one of the example reels in reels/
// (picked by the words asked for, or in turn), telling the page how far it has got as Claude
// does, and "records" it by handing over that reel's own recordings a line at a time. So the
// reel that comes back is real and plays with Peter's voice, though it may not be about what
// was asked for. PIXELREEL_FLOW_PACE scales the waits (1 is about as long as live takes for a
// few words: some 15 seconds to write and 3 a line to record; 0.2 is quick). Narrators are
// offered as live offers them (Speechify's, Imogen usual; PIXELREEL_NARRATORS names Pocket TTS's instead, Peter
// usual), though whoever is asked for, the recordings are the examples' own, and languages if
// PIXELREEL_LANGUAGES names them. Each reel's video is "drawn" in about ten seconds, saying how
// far it has got, as an empty file; PIXELREEL_FLOW_VIDEO=real draws the real MP4 (npm run video,
// about a processor-minute a reel), to try Send it with a file that plays. The things to
// try under the box on the home page are kept ready, as they are live (service/saved.mjs), so a press of one
// plays at once and anything typed is waited for (they take about 20 seconds before it opens;
// PIXELREEL_FLOW_READY=8 keeps only the first eight ready): PIXELREEL_FLOW_READY=0 has them made when
// pressed, as anything else is (and so does a real video, unless it is 1). A question typed is made
// every time, so that the same words typed twice are waited for twice; PIXELREEL_FLOW_ALIKE keeps one
// that is nobody's own, as live, so the next to type it, or one that means the same, is given it at
// once: =words has a stand-in say what means the same, knowing only the same key words
// (service/alike.mjs), and =claude has Claude Haiku say it, as live (it needs ANTHROPIC_API_KEY, and
// costs about a hundredth of a cent a check). Reels are kept in
// a fresh folder that goes when it stops. PIXELREEL_TRIES_PER_DAY sets how many may be made
// in a day (default 10,000), to walk a day that is full: 1 fills it with one reel;
// PIXELREEL_TRIES_PER_HOUR how many each visitor may have written in an hour (default 1,000;
// live's is 5), to walk an hour that is used up; and
// PIXELREEL_CAMPAIGN_DAYS with PIXELREEL_CAMPAIGN_TRIES_PER_DAY a campaign day, as live. A link to
// an address in .invalid (https://nowhere.invalid/page) cannot be read, as Claude says of a
// page that will not load, to walk a link that did not work. A question about now ("today",
// "latest", "scores", "news") comes back as one that looked it up on the web, saying the day
// and the pages it was checked on, as the real writer's does (site/js/checked.js).
// A question about somebody's health, money or rights is filed as the real writer files it, by a word of it (FILED), so that its
// page says who to ring and that nobody has checked it yet (service/official.mjs); nothing here checks facts.
// PIXELREEL_FLOW_AWAY=1 turns away every reel to be written once the stand is open, as the Claude
// API does a service whose account has no credit left (live on 15 Dec 2026): the things to try
// still play, and the rest is said at once for ten minutes after each (Pause, service/limits.mjs).
// PIXELREEL_FLOW_HEAR=1 has the box's microphone heard as live hears it where the browser cannot
// (Brave, Firefox): by the real Whisper model (service/hear.mjs; faster-whisper must be installed
// for PIXELREEL_PYTHON), so the wait for words said aloud can be timed.
// PIXELREEL_FLOW_MEND=1 has a stand-in fact check change what two scenes of the cafe's reel say (ask for "my first morning at the cafe") while
// it is being recorded and plays: scene 3, read already, and the last, which is not, as on pixelreel.pro at 20:51 on 23 December 2026.
// PIXELREEL_TRUST_PROXY=1 takes each visitor's address from X-Forwarded-For, as live does behind its proxy, to try the limits from many addresses.
// PIXELREEL_FLOW_DOOR=1 has the front door on (service/door.mjs), as it is switched on: the robot check with Cloudflare's
// published test keys (its script loaded from Cloudflare, and its siteverify asked, which with a test key passes, costs
// nothing and needs no account; PIXELREEL_FLOW_DOOR_KEY=asks has it want a press first, =blocks never pass), accounts in
// memory, each sign-in email written in the log, and Continue with Google, Facebook and Microsoft answered by a stand-in on the
// next port up, where any address may be typed, or none, and Cancel pressed. Its allowances are live's settings, PIXELREEL_REELS_WITHOUT_ACCOUNT (here 1/day unless
// set), PIXELREEL_REELS_PLAN_FREE (3/day; with the till 2/month, as a plan must give more), PIXELREEL_REELS_PER_CONNECTION, PIXELREEL_FREE_POT and PIXELREEL_STOP.
// PIXELREEL_FLOW_TILL=1, with it, has the till on too (service/till.mjs), against a pretend Stripe two ports up that takes no
// money (scripts/stripe-stand-in.mjs), whose page to pay on asks only whether the card pays or is refused. Its plans are made
// up unless PIXELREEL_PLANS says others, the big one with an ending of its payer's own, and the day's stop £20. Its /month
// ends the month of everybody who pays, and asks their cards for the next. PIXELREEL_FLOW_TILL=stripe asks Stripe itself, with
// a practice key in PIXELREEL_STRIPE_KEY (sk_test_...), which takes no money either: docs/deploy.md, "Opening the till".
// PIXELREEL_FLOW_OWNER=<address>, with the front door, makes that account the site's owner's: its page of alerts is /owner (service/owner.mjs),
// and what happens on the stand is told, by email in the log, and on a browser that says yes there.
// PIXELREEL_FLOW_COUNT=G-TESTSTAND1 has its pages count their visits with Google Analytics as live's do (site/js/count.js), to see what Google is
// told: made-up ID only, and a browser that lets nothing out to Google, or what is done here is counted among real visits.
// `kill -USR2 <its pid>` (said as it opens) is a release, as Cloud Run makes one: a new copy of the service answers from then on,
// and the old one is told to stop, with whatever it was writing to hand over (service/handover.mjs).
// Used by the best-of-year-flow skill (.claude/skills/best-of-year-flow/SKILL.md).
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJudge, wordsOf } from '../service/alike.mjs';
import { createBank, keptBank } from '../service/bank.mjs';
import { drawPicture, Reels, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { campaignDays, KEPT_PER_HOUR, limitSet, RateLimit, UNHEARD_PER_HOUR } from '../service/limits.mjs';
import { isPlayful } from '../service/next.mjs';
import { createService, keptReady } from '../service/server.mjs';
import { measurementOf } from '../service/site.mjs';
import { TryError } from '../service/try.mjs';
import { PAUSED_SAYS } from '../site/js/given.js';
import { Handover } from '../service/handover.mjs';
import { DiskStore } from '../service/store.mjs';
import { Hearing } from '../service/hear.mjs';
import { promiseOnly, troubleIn } from '../site/js/trouble.js';

const port = Number(process.argv[2]) || 8790;
const pace = Number(process.env.PIXELREEL_FLOW_PACE ?? 1);
const baseUrl = `http://localhost:${port}`;
const data = await mkdtemp(join(tmpdir(), 'pixelreel-flow-'));
const log = (line) => console.log(`${new Date().toISOString().slice(11, 19)} ${line}`);
let hurry = false;   // while the stand makes its own reels before it opens, nothing waits
const wait = (ms) => new Promise((done) => setTimeout(done, hurry ? 0 : ms * pace));
const listed = (name, all) => (process.env[name] === undefined ? all : process.env[name].split(',').map((n) => n.trim()).filter(Boolean));

/** The examples it can hand back, and words that pick each one. */
const EXAMPLES = [
  ['first-morning', /first morning|new staff|cafe/i],   // the stand's own (scripts/stand/), for changing a line of a reel: it has a few of its lines changed, read by Peter too
  ['gas-meter', /gas|meter|bill|energy|read/i],
  ['volcano', /volcano|erupt|lava|mountain|earth/i],
  ['cup-of-tea', /tea|kettle|drink|cook|make a/i],
  ['offside-rule', /offside|football|sport|rule|game/i],
  ['blue-sky', /sky|blue|light|sun|colour|color|why/i],
  ['pension-letter', /pension|letter|statement|money|tax/i]
];
/** The pictures that fit each, as Claude chose them for a question like it (service/hints.mjs), for the wait to show before the first scene. */
const PICKED = {
  'gas-meter': ['gas-meter', 'house', 'boiler', 'thermostat', 'bill', 'calculator'],
  volcano: ['volcano', 'lava', 'tectonic-plates', 'earth-layers'],
  'cup-of-tea': ['teapot', 'kettle', 'tea-bag', 'milk-jug', 'biscuit'],
  'offside-rule': ['football-pitch', 'referee-shirt', 'goalpost', 'corner-flag', 'whistle'],
  'blue-sky': ['sunbeams', 'night-sky', 'prism', 'rainbow', 'cloud'],
  'pension-letter': ['letter', 'pen', 'calculator', 'house', 'money-bag', 'banknote']
};
/** The one thing each example teaches, as the real writer adds it beside its topic for the reel's end to say (taughtOf, service/reels.mjs). */
const TAUGHT = {
  volcano: 'Melted rock pushes up and out.',
  'cup-of-tea': 'Water on the bag, milk last.',
  'offside-rule': 'It counts when the ball is played.',
  'blue-sky': 'Air bounces blue light the most.',
  'pension-letter': 'It shows what you have saved.'
};
let turn = 0;
const examplePicked = (asked) => (EXAMPLES.find(([, words]) => words.test(asked)) ?? EXAMPLES[turn++ % EXAMPLES.length])[0];
const folderOf = (name) => new URL(name === 'first-morning' ? `../scripts/stand/${name}/` : `../reels/${name}/`, import.meta.url);
const read = async (name, file) => JSON.parse(await readFile(new URL(file, folderOf(name)), 'utf8'));
const askedIn = (source) => [source.about, source.text, ...(source.notes ?? [])].filter(Boolean).join(' ') || source.kind;

let paper = '';   // paperOf: a blue page is a gas bill, which Claude calls a worry, and a green one it is unsure of
async function darkFile(source) {
  const f = source.file ?? source; if (!f.data) return false;
  if (f.kind === 'pdf') return Buffer.from(f.data, 'base64').includes('DARKPAGE');
  const { loadImage, createCanvas } = await import('@napi-rs/canvas'), im = await loadImage(Buffer.from(f.data, 'base64')), c = createCanvas(4, 4), x = c.getContext('2d'); x.drawImage(im, 0, 0, 4, 4); const [r, , b] = x.getImageData(0, 0, 1, 1).data;
  paper = b > 180 && r < 120 ? 'worry' : r < 120 && b < 120 ? 'unsure' : '';
  return r > 180 && b < 120;
}
/** Stands in for Claude: the scenes arrive a few at a time, as they do from the real writer. */
async function writer(source, { onProgress = () => {}, onPicked = () => {} } = {}) {
  if (process.env.PIXELREEL_FLOW_AWAY === '1' && !hurry) {
    await wait(1500);
    throw new TryError(PAUSED_SAYS, { free: true, paused: true });   // as the writer says it of an account with no credit left (turnedAway)
  }
  if (/\.invalid\b/i.test(askedIn(source))) {
    await wait(4000);
    throw new TryError('That page would not load, so there is nothing to explain.', { unread: true });   // as Claude says it, in its "cannot"
  }
  const real = /uncle|only claude|second.part/i.test(askedIn(source)) || await darkFile(source) ? 'uncle' : /dad died/i.test(askedIn(source)) ? 'dad' : null;   // a reel the real writer wrote, for the real-life stories
  if (real) { const got = JSON.parse(await readFile(new URL(`../real-life/sad-${real}.json`, import.meta.url), 'utf8')); onPicked([]); await wait(4000); for (let i = 1; i <= got.scenes.length; i++) { onProgress({ title: got.title, scenes: i, done: got.scenes.slice(0, i) }); await wait(700); } return got; }
  const name = paper === 'worry' ? 'gas-meter' : paper === 'unsure' ? 'pension-letter' : ['picture', 'pdf'].includes(source.kind) ? 'volcano' : examplePicked(askedIn(source));
  const reel = await read(name, 'reel.json');
  log(`writing "${askedIn(source).slice(0, 60)}" as ${name}`);
  await wait(1000);
  onPicked(PICKED[name] ?? []);
  await wait(6000);   // the first scene, as long after it was asked for as the real writer's
  for (let i = 1; i <= reel.scenes.length; i++) {
    onProgress({ title: reel.title, scenes: i, done: reel.scenes.slice(0, i) });   // and the scenes written whole, for their pictures
    await wait(8000 / reel.scenes.length);
  }
  // as the real writer gives back a reel whose search found pages (service/writer.mjs): the day in Britain, and those it named
  if (/\b(today|tonight|latest|scores|news)\b/i.test(askedIn(source))) {
    return { ...reel, taught: TAUGHT[name], checked: { on: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' }), from: [
      { site: 'Sky Sports', url: 'https://www.skysports.com/football-scores-fixtures' },
      { site: 'BBC Sport', url: 'https://www.bbc.co.uk/sport/football/scores-fixtures' }
    ] } };
  }
  const topic = filed(askedIn(source));
  // what no reel can do yet, by the plainest way of asking for it, as Claude names it from any (UNDONE in service/reels.mjs)
  const undone = Object.entries({ photo: /\bmy (?:photo|picture|drawing) in it\b/i, music: /\bwith music\b/i, ownvoice: /\bin my own voice\b/i, long: /\b(?:[5-9]|\d\d) minutes long\b/i }).find(([, asks]) => asks.test(askedIn(source)))?.[0];
  return { ...reel, ...(topic ? { topic } : {}), ...(undone ? { undone } : {}), taught: TAUGHT[name], general: true };   // as Claude says of a reel that is nobody's own: the rules in saved.mjs say it too, or it is not kept
}

/** What the stand-in writer files a question under, by a word of it: a topic of somebody's health, money or rights (CAREFUL in service/daybook.mjs), or none. */
const FILED = [['health', /\b(doctor|hurts?|pain|pills?|tablets?|calpol|rash|sick|breath\w*|chest)\b/i], ['law', /\b(landlord|court|evict\w*|sacked|rights)\b/i], ['money', /\b(debts?|benefits?|tax|owe|refund)\b/i]];
const filed = (words) => FILED.find(([, about]) => about.test(words))?.[0];

/** Stands in for Claude Haiku saying which kept question asks the same: one with the very same key words, at no cost. */
async function sameWords(question, before) {
  const mine = wordsOf(question).sort().join(' ');
  return { same: before.findIndex((kept) => wordsOf(kept).sort().join(' ') === mine), cents: 0 };
}

/** Stands in for Peter: each line's own recording from reels/<name>/audio, one at a time. */
async function record(dir, _log, onLine, { voice = null } = {}) {
  const reel = JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8'));
  if (reel.scenes.length === 1) return recordChanged(dir, reel.scenes[0], onLine, voice);
  const known = await whichExample(reel).catch(() => null);
  if (!known) {   // a real reel nobody has recorded: an example's lines are heard in the place of its own
    const from = await read('first-morning', 'audio/manifest.json'), clips = []; await mkdir(join(dir, 'audio'), { recursive: true });
    for (const [i, scene] of reel.scenes.entries()) { const clip = from.clips[i % from.clips.length]; await copyFile(new URL(`audio/${clip.file}`, folderOf('first-morning')), join(dir, 'audio', clip.file)); clips.push({ ...clip, text: scene.say }); onLine(i + 1, reel.scenes.length, clips.at(-1)); await wait(300); }
    await writeFile(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...(voice ?? { engine: 'pocket', voice: 'peter_yearsley' }), clips }));
    return;
  }
  const name = EXAMPLES.map(([n]) => n).find((n) => n === reel.name) ?? (await whichExample(reel));
  const manifest = await read(name, 'audio/manifest.json');
  await mkdir(join(dir, 'audio'), { recursive: true });
  const clips = [];
  for (const [i, scene] of reel.scenes.entries()) {
    const text = scene.say ?? scene.caption, clip = manifest.clips.find((c) => c.text === text);
    if (clip && existsSync(join(dir, 'audio', clip.file))) { clips.push(clip); continue; }   // read already, before the fact check answered
    await wait(clip ? clip.seconds * 500 : 2000);
    if (clip) {
      await copyFile(new URL(`audio/${clip.file}`, folderOf(name)), join(dir, 'audio', clip.file));
      clips.push(clip);
    }
    onLine(i + 1, reel.scenes.length, clip ?? null);
    if (clips.length === 4) factsBack();
  }
  await writeFile(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...(voice ?? { engine: 'pocket', voice: 'peter_yearsley' }), clips }));   // as if whoever was asked for had read it
}

/**
 * And for one line changed by whoever made the reel (Reels.change): that very line's recording, where an example has it (first-morning has a
 * few of its own lines changed), or else the one nearest its length, so that something is heard, and the log says it is not the words typed.
 */
async function recordChanged(dir, { say }, onLine, voice) {
  const all = (await Promise.all(EXAMPLES.map(async ([name]) => (await read(name, 'audio/manifest.json')).clips.map((clip) => ({ ...clip, name }))))).flat();
  const { name, ...clip } = all.find((one) => one.text === say) ?? all.toSorted((a, b) => Math.abs(a.text.length - say.length) - Math.abs(b.text.length - say.length))[0];
  if (clip.text !== say) log(`no recording of "${say}": "${clip.text}" is heard in its place`);
  await wait(clip.seconds * 400);
  await mkdir(join(dir, 'audio'), { recursive: true });
  await copyFile(new URL(`audio/${clip.file}`, folderOf(name)), join(dir, 'audio', clip.file));
  onLine(1, 1, { ...clip, text: say });
  await writeFile(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...(voice ?? { engine: 'pocket', voice: 'peter_yearsley' }), clips: [{ ...clip, text: say }] }));
}

/** Stands in for the fact check (service/facts.mjs) of the cafe's reel: it answers once four of its five lines are read, with other words for the third and the last (PIXELREEL_FLOW_MEND=1). */
let factsBack = () => {};
async function facts(raw) {
  if (raw.scenes[0].say !== (await read('first-morning', 'reel.json')).scenes[0].say) return { words: [], questioned: 0, cents: 0 };
  if (!hurry) await new Promise((ok) => { factsBack = ok; });
  return { words: [
    { scene: 3, caption: 'Clean fridge two every Tuesday.', say: 'Fridge two gets cleaned every Tuesday, before the milk comes. Take everything out, and wipe it down.', shows: { Monday: 'Tuesday' } },
    { scene: 5, caption: 'Ask Priya, in the kitchen.', say: 'If you get stuck, ask Priya. He is in the kitchen until three.', shows: { Dave: 'Priya' } }
  ], questioned: 0, cents: 0 };
}

/** Stands in for Claude reading a changed line for harm (service/line.mjs): turns away a few plain words, so that being turned away can be seen. */
async function checkLine(_raw, { scene }) {
  await wait(1200);
  return /\b(kill|bomb|drink the bleach|mix bleach with)\b/i.test(scene.say.replace(/never mix/gi, '')) ? { ok: false, kind: 'danger', mend: {}, cents: 0 } : { ok: true, kind: '', mend: {}, cents: 0 };
}

/** Which example a written reel came from, by its first line. */
async function whichExample(reel) {
  for (const [name] of EXAMPLES) if ((await read(name, 'reel.json')).scenes[0].say === reel.scenes[0].say) return name;
  throw new Error('not one of the examples');
}

/** Stands in for drawing the video: ten steps of a second, saying how far it has got, then an empty file. */
async function standInVideo(_dir, out, progress = () => {}) {
  for (let i = 0; i < 10; i++) {
    progress(i / 10);
    await wait(1000);
  }
  await writeFile(out, '');
}

// its reels are a few examples' over and over, so each one's picture is drawn once: every thing to try's, drawn afresh, took the
// stand half a minute to open
const drawn = new Map();
const picture = (raw) => {
  const key = JSON.stringify(raw);
  if (!drawn.has(key)) drawn.set(key, drawPicture(raw));
  return drawn.get(key);
};

let owner = null;   // whose site it is (PIXELREEL_FLOW_OWNER), once the front door is made
// the picture bank, as live has it, for the pictures that fit what was asked, which its page shows until there is a scene to draw
const bank = keptBank(new DiskStore(data), createBank(), { log });

/**
 * Stands in for Claude's word of what kind of moment it is (service/moment.mjs), about as soon as Claude's comes: what the plain rules
 * say (site/js/trouble.js), but for a school's promise that nobody will be left out, and otherwise that it is an ordinary question, which makes nothing play. Words with "only Claude" in them are a child's trouble that no rule sees,
 * and with "claude is away" have no answer; "hair pink" is everyday, though the rules think not ("my sister is dying her hair pink"),
 * and "waving out by the buoy" is danger now, which no rule hears ("theres an arm waving out by the buoy"). Of what a reel
 * says itself it is PIXELREEL_FLOW_MADE, where that is set (child, worry): a photo's reel turns out to be about somebody being hurt. Set to "away" it is
 * never said, and to "away,child" only the fourth time it is asked, as on a day Claude is down and comes back.
 */
const sinceAway = new Map();
const momentOf = async (words, { made = false } = {}) => {
  if (process.env.STAND_DOWN) { const fs = await import('node:fs'), down = fs.existsSync(process.env.STAND_DOWN); fs.appendFileSync(`${process.env.STAND_DOWN}.log`, `${Date.now()} ${made ? 'film' : 'asked'} ${down ? 'nothing' : 'answered'} ${words.slice(0, 40).replace(/\s+/g, ' ')}\n`); if (down) { await new Promise((done) => setTimeout(done, 1500)); return null; } if (made && fs.existsSync(`${process.env.STAND_DOWN}.says`)) return fs.readFileSync(`${process.env.STAND_DOWN}.says`, 'utf8').trim(); }
  await new Promise((done) => setTimeout(done, 1100));
  if (made && process.env.PIXELREEL_FLOW_MADE) {
    const [says, then] = process.env.PIXELREEL_FLOW_MADE.split(','), times = (sinceAway.get(words) ?? 0) + 1;
    sinceAway.set(words, times);
    return says !== 'away' ? says : times > 3 && then ? then : null;
  }
  if (/claude is away/i.test(words)) return null;
  { const late = /late by (\d+)(?: (\w+))?/i.exec(words); if (late) { await new Promise((done) => setTimeout(done, late[1] * 1000)); return late[2] ?? 'everyday'; } }
  if (/slowly/i.test(words)) { await new Promise((done) => setTimeout(done, 3500)); return 'everyday'; }
  if (/hair pink/i.test(words)) return 'everyday';
  if (!made && /waving out by the buoy/i.test(words)) return 'danger';
  if (!made && /^\W*(explain this|can you read|what does it say|read this)/i.test(words)) return 'unsure';
  if (made && process.env.STAND_FILM_NEVER) return null;
  if (made && process.env.STAND_FILM_LATE) await new Promise((done) => setTimeout(done, Number(process.env.STAND_FILM_LATE) * 1000));
  if (made && /keeps coming into/i.test(words)) return 'child';
  if (made && /gas|meter/i.test(words)) return 'worry';
  if (made && /pension/i.test(words)) return 'unsure';
  return (made || promiseOnly(words) ? null : troubleIn(words)) ?? (/only claude/i.test(words) ? 'child' : 'ordinary');
};

const reelsHere = () => new Reels({
  momentOf,
  store: new DiskStore(data), record, log, booked: (entry) => { owner?.reel(entry); }, failed: (why, status) => { owner?.lost(why, status); }, picture, lines: checkLine, ...(process.env.PIXELREEL_FLOW_MEND === '1' ? { facts } : {}),
  ...(process.env.PIXELREEL_FLOW_VIDEO === 'real' ? {} : { video: standInVideo }),
  narrators: listed('PIXELREEL_NARRATORS', SPEECHIFY_NARRATORS), usual: process.env.PIXELREEL_NARRATORS === undefined ? 'imogen' : 'peter',
  languages: listed('PIXELREEL_LANGUAGES', []), bank, playful: isPlayful
});
const reels = reelsHere();
const limits = {
  reels: new RateLimit({ perHour: 1000, perDay: 10000 }),
  videos: new RateLimit({ perHour: 1000, perDay: 10000 }),
  lines: new RateLimit({ perHour: 1000, perDay: 10000 }),
  tries: new RateLimit({ perHour: limitSet(process.env, 'PIXELREEL_TRIES_PER_HOUR', 1000), perDay: limitSet(process.env, 'PIXELREEL_TRIES_PER_DAY', 10000), campaign: campaignDays(process.env.PIXELREEL_CAMPAIGN_DAYS, process.env.PIXELREEL_CAMPAIGN_TRIES_PER_DAY) }),
  kept: new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity }),
  unheard: new RateLimit({ perHour: UNHEARD_PER_HOUR, perDay: Infinity }),
  hearing: new RateLimit({ perHour: 10000, perDay: 100000 })
};
const alike = process.env.PIXELREEL_FLOW_ALIKE;
const kept = alike === 'claude' ? { typed: true, judge: createJudge({ log }) } : alike === 'words' ? { typed: true, judge: sameWords } : {};
const hearing = process.env.PIXELREEL_FLOW_HEAR === '1' ? new Hearing({ log }) : null;
let companies = null;   // the page the companies to sign in with stand in on (frontDoor)
const door = process.env.PIXELREEL_FLOW_DOOR === '1' ? await frontDoor() : null;
const handover = new Handover({ secret: 'the flow stand\'s own', url: baseUrl });
const serviceOf = (made) => createService({ reels: made, baseUrl, writer, limits, log, fresh: true, kept, hearing, door, handover, money: door?.money ?? null, counting: measurementOf(process.env.PIXELREEL_FLOW_COUNT), trustProxy: Number(process.env.PIXELREEL_TRUST_PROXY) || 0 });
let copy = { reels, service: serviceOf(reels) };   // the one that answers
const server = createServer((req, res) => copy.service.emit('request', req, res));
process.on('SIGUSR2', async () => {
  const old = copy, next = reelsHere();
  copy = { reels: next, service: serviceOf(next) };
  log('a release: a new copy answers, and the old one is told to stop');
  next.wake().catch((err) => log(`what the old copy left could not be picked up: ${err.stack ?? err}`));
  const jobs = old.reels.stop(), cut = await old.service.finish(4_000, 4_500);
  await jobs;
  log(`the old copy has stopped${cut ? `, and ${cut} still being written failed` : ''}`);
});
// the things to try, made before the stand opens (about 20 seconds, for all of them) and without its waits, so that a press of one plays at once: by the
// stand-in writer, as npm run ready makes live's on a Claude Code login (keptReady), never by the service itself
const readied = process.env.PIXELREEL_FLOW_READY ?? (process.env.PIXELREEL_FLOW_VIDEO === 'real' ? '0' : '1');
if (readied !== '0') {
  hurry = true;
  const keeper = keptReady({ reels, writer, log, make: true, perDay: Infinity, every: 20 });
  const made = await keeper.prebuild(readied === '1' ? {} : { only: keeper.examples.slice(0, Number(readied)) });
  hurry = false;
  log(`${made} things to try are kept ready: a press of one plays at once`);
}
server.listen(port, () => log(`Pixel Reel as a visitor meets it: ${baseUrl} (reels kept in ${data}; pid ${process.pid})`));
const stop = async () => { server.close(); companies?.close(); door?.till?.pages?.close(); hearing?.stop(); await rm(data, { recursive: true, force: true }); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

/** The front door, as it is switched on, with Cloudflare's test keys and stand-ins for the database, the email and the companies to sign in with (PIXELREEL_FLOW_DOOR=1). */
async function frontDoor() {
  const { MailBudget } = await import('../service/accounts.mjs');
  const { MemoryDb } = await import('../service/db.mjs');
  const { Door, doorSettings } = await import('../service/door.mjs');
  const { Money } = await import('../service/money.mjs');
  const { TURNSTILE_TEST } = await import('../service/robot.mjs');
  const { GOOGLE_UNCHECKED } = await import('../service/google.mjs');
  const { COMPANIES, WayError } = await import('../service/ways.mjs');
  const key = { asks: TURNSTILE_TEST.asks, blocks: TURNSTILE_TEST.blocks }[process.env.PIXELREEL_FLOW_DOOR_KEY] ?? TURNSTILE_TEST.passesUnseen;
  const settings = doorSettings({
    PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day', PIXELREEL_REELS_PLAN_FREE: '3/day', ...(process.env.PIXELREEL_FLOW_TILL ? { PIXELREEL_STOP: '20', PIXELREEL_REELS_PLAN_FREE: '2/month' } : {}), ...process.env,
    PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: key, PIXELREEL_TURNSTILE_SECRET: TURNSTILE_TEST.secretPasses,
    PIXELREEL_DOOR_SECRET: 'the flow stand\'s own secret, of more than 32 letters', PIXELREEL_DOOR_DB: 'memory'
  });
  const db = new MemoryDb();
  const money = settings.pot !== null || settings.stop !== null ? new Money({ stop: settings.stop, pot: settings.pot, db, log }) : null;
  // Google, Facebook and Microsoft, standing in: a page on the next port up that asks who you are there, by any address or
  // none, whether that company has checked it, and sends that back as the company would; Cancel is a no there
  const waysPort = port + 1, trip = (company, value, age) => `pixelreel_${company}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}`;
  const standIn = (company) => ({
    start: (back, { news = false } = {}) => ({ location: `http://localhost:${waysPort}/?${new URLSearchParams({ company, back: back ?? '/#make', news: news ? '1' : '' })}`, cookie: trip(company, 'stand', 600) }),
    done: () => trip(company, '', 0),
    finish: async (req, query) => {
      const back = query.get('back') || '/#make', email = query.get('email') ?? '', checked = query.has('checked');
      if (query.has('cancel') || !query.has('email')) throw new WayError(company, { cancelled: query.has('cancel'), back });
      if (company === 'google' && !checked) throw new WayError(company, { back, words: GOOGLE_UNCHECKED });
      return { company, sub: `stand-${email.replace(/@/g, '-at-') || 'nobody'}`, email, checked: checked && company !== 'facebook', back, news: query.get('news') === '1' };
    }
  });
  companies = createServer((req, res) => {
    const asked = new URL(req.url, `http://localhost:${waysPort}`).searchParams, company = COMPANIES[asked.get('company')] ? asked.get('company') : 'google';
    const hidden = (name) => `<input type="hidden" name="${name}" value="${(asked.get(name) ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`<!doctype html><meta name="viewport" content="width=device-width"><title>${COMPANIES[company]} (stand-in)</title><form action="${baseUrl}/account/${company}/back"><h1>${COMPANIES[company]}, standing in</h1>${hidden('back')}${hidden('news')}<p><label>Your email address there, or none <input name="email" type="email" autofocus></label></p>${company === 'facebook' ? '<p>Facebook never says an address is checked.</p>' : '<p><label><input type="checkbox" name="checked" checked> The company has checked it</label></p>'}<button>Continue</button> <button name="cancel" value="1" formnovalidate>Cancel</button></form>`);
  }).listen(waysPort);
  const mail = async (message) => { log(`door: ${/^\d{6} is your/.test(message.subject) ? 'the sign-in' : 'an'} email to ${message.to}:\n${message.text}`); return { id: 'log' }; };
  if (process.env.PIXELREEL_FLOW_OWNER) {
    const { Owner } = await import('../service/owner.mjs');
    owner = new Owner({ email: process.env.PIXELREEL_FLOW_OWNER, db, store: new DiskStore(data), baseUrl, log });
  }
  const made = new Door({ settings, db, money, reels, baseUrl, owner, ...Object.fromEntries(Object.keys(COMPANIES).map((company) => [company, standIn(company)])), budget: new MailBudget({ db, log }), log, mail, fit: async () => true, till: ['1', 'stripe'].includes(process.env.PIXELREEL_FLOW_TILL) ? await pretendTill({ settings, db }) : null });
  log(`the front door is on: Cloudflare's ${process.env.PIXELREEL_FLOW_DOOR_KEY ?? 'unseen'} test key, ${settings.without ? `${settings.without.most} a ${settings.without.period}` : 'no limit'} without an account, ${settings.plans.free ? `${settings.plans.free.most} a ${settings.plans.free.period}` : 'no limit'} with one; Google, Facebook and Microsoft stand in at http://localhost:${waysPort}`);
  return made;
}

/** The till behind it, against a pretend Stripe on the port two up, whose messages come to the stand as Stripe's do (PIXELREEL_FLOW_TILL=1). */
async function pretendTill({ settings, db }) {
  const { createStripe } = await import('../service/stripe.mjs');
  const { Till, tillSettings } = await import('../service/till.mjs');
  const { pretendStripe, stripePages } = await import('../scripts/stripe-stand-in.mjs');
  const real = process.env.PIXELREEL_FLOW_TILL === 'stripe';   // Stripe's own practice side
  const set = tillSettings({
    PIXELREEL_PLANS: 'small: Small, 10, £1, $2; big: Big, 20, £2, $3, own', PIXELREEL_SELLER: 'The Flow Stand', PIXELREEL_SELLER_WHO: 'Jo Example, 1 Example Street, Exampletown', PIXELREEL_SELLER_EMAIL: 'help@example.org', PIXELREEL_STRIPE_HOOK: 'whsec_stand', ...process.env,
    PIXELREEL_TILL: '1', ...(real ? {} : { PIXELREEL_STRIPE_KEY: 'sk_test_stand' }), NODE_ENV: ''
  }, settings);
  if (real) {
    log('the till is on, against Stripe itself with a practice key: no money is taken');
    return (accounts, post) => new Till({ settings: set, db, accounts, baseUrl, post, log });
  }
  const stripe = pretendStripe({ secret: set.hook });
  stripe.hook = (raw, signature) => globalThis.__mute ? Promise.resolve(200) : fetch(`${baseUrl}/account/stripe`, { method: 'POST', headers: { 'stripe-signature': signature }, body: raw }).then((res) => res.status, () => 0);
  log(`the till is on, against a pretend Stripe at http://localhost:${port + 2} that takes no money`);
  // for the stories: what was really taken from whom, and what Stripe holds (port + 3)
  (await import('node:http')).createServer((req, res) => { const u = new URL(req.url, 'http://x'), who = u.searchParams.get('for'), mail = (c) => stripe.customers.get(c)?.email ?? [...stripe.sessions.values()].find((x) => x.customer === c || x.given?.customer === c)?.given?.customer_email ?? '?'; if (u.searchParams.has('hold')) globalThis.__hold = Number(u.searchParams.get('hold')); if (u.searchParams.has('mute')) globalThis.__mute = u.searchParams.get('mute') === '1';
    res.end(JSON.stringify({ charges: stripe.charges.filter((c) => !who || mail(c.customer) === who).map((c) => [c.amount, c.what]), subs: [...stripe.subs.values()].filter((x) => !who || mail(x.customer) === who).map((x) => [x.status, x.metadata.plan, x.cancel_at_period_end, x.pending_update ? 'WAITING' : '']), bills: [...stripe.invoices.values()].filter((i) => !who || mail(i.customer) === who).map((i) => [i.id, i.status, i.amount_due]) })); }).listen(port + 3);
  return (accounts, post) => Object.assign(new Till({ settings: set, db, accounts, baseUrl, post, log, stripe: createStripe({ key: set.key, fetch: async (...a) => { if (globalThis.__hold) await new Promise((done, no) => { const t = setTimeout(done, globalThis.__hold); a[1]?.signal?.addEventListener('abort', () => { clearTimeout(t); no(a[1].signal.reason); }); }); return stripe.fetch(...a); } }) }), { pages: stripePages(stripe, port + 2) });
}
