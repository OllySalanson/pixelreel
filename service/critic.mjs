// The critic: before anyone watches a reel, its pictures are looked at. First the free checks,
// rules a computer can test in no time (a label too long to sit under its thing, a move whose
// cue Peter never says, a person who moves spot between scenes, a second sun, rings through a label, a label that says a
// thing is wet or hot when nothing shows it). Then one look: Claude is shown
// each scene drawn as it will play, once near the end of its line, with what Peter says, and mends any picture that shows
// the wrong thing, a thing standing for something it is not, or anything hard to read. It works
// while Peter records, and may change pictures only: never a word, so the recording stands.
// Every look costs money, so the service runs it only where it has a credential for the Claude
// API, with the stage switched on (PIXELREEL_PICTURES), and at most so many a day.
import { reelFromData, sameTwice } from '../src/format.js';
import { pictureProblems } from '../src/pictures.js';
import { ReelError } from '../src/reel.js';
import { PEOPLE } from '../src/library.js';
import { CAST, SKY, SPOTS } from '../src/stage.js';
import { addedUsage, AN_HOUR, keptSays, keptToHand, tokensIn } from './cached.mjs';
import { askWhole, centsOf } from './costs.mjs';
import { drawScenes } from './frames.mjs';
import { laidOut } from './layout.mjs';
import { claudeClient } from './libraries.mjs';
import { formatGuide } from './mcp.mjs';
import { spokenWords } from './pacing.mjs';
import { replyJson } from './try.mjs';
import { DayCap } from './limits.mjs';
import { STUCK } from './stuck.mjs';

/** The smallest a label is drawn at, and roughly how wide a letter of it is, in picture pixels. */
const LABEL_SIZE = 10, LETTER = 0.48;
const SPOT_GAP = SPOTS.left - SPOTS['far-left'];
/**
 * The bank's places with a sun, a moon or the Earth painted in them, which cannot give way to a reel's own as the
 * skies the player draws do (SKY in src/stage.js): the Earth beside outer space's own Earth makes two.
 */
export const PAINTED_IN = {
  sun: ['above-the-clouds', 'campsite', 'desert-dunes', 'heaven', 'kerala-backwaters', 'mars-surface', 'nile-river', 'oil-field', 'open-ocean', 'pyramid-site', 'rio-street', 'savanna-plain', 'snowy-forest', 'tropical-beach', 'tundra', 'waterhole', 'wildflower-meadow'],
  moon: ['dark-forest', 'haunted-mansion', 'night-beach', 'outer-space', 'rooftop', 'starry-night-sky'],
  Earth: ['moon-surface', 'outer-space']
};
/** The pictures that are each of them. */
const BODIES = { sun: SKY.sun.is, moon: SKY.moon.is, Earth: ['earth', 'world'] };

/** The words of `cue` that Peter must say, in order, for its move to be timed to them. */
const plainWords = (text) => spokenWords(text).map((w) => w.word);

/**
 * How a thing is that a move can show, by the words a label says it with: the moves that show it on thing `id`, the first
 * the one to add, and the things whose pictures are that way already (a cloud is wet, a sun hot), by a word of their
 * names. A label alone cannot: the bank's plain grey rock labelled "Wet stone", standing for the wet things wrinkly
 * fingers grip, was read as a whetstone, a stone for sharpening knives (20 Dec 2026), and reels written for real
 * questions put "Hot pan", "Collapsed building" and "Lit tree" under a plain pan, a whole block of flats and a dark tree.
 * A cloud labelled "Damp air" is left alone: rain from it would say it rains. So is a label that says it of something else
 * than the thing (its id or its picture, by name): the Earth labelled "Cracked shell" was broken to pieces by the critic,
 * which teaches that it fell apart.
 */
export const SHOWN_BY = [
  {
    words: ['wet', 'damp', 'soaked', 'soaking', 'soggy', 'dripping', 'drenched', 'sodden'], how: 'wet', shows: 'water drips from it',
    by: [(id) => ({ do: 'fall', what: 'rain', on: id })],
    already: ['cloud', 'clouds', 'fog', 'mist', 'steam', 'water', 'rain', 'sea', 'wave', 'waves', 'river', 'lake', 'pond', 'puddle', 'ocean', 'drop', 'droplet', 'droplets', 'pool', 'bath', 'shower', 'splash', 'dew', 'sweat', 'tear', 'tears', 'waterfall', 'fountain', 'swamp', 'marsh']
  },
  {
    words: ['hot', 'boiling', 'steaming', 'scalding', 'sizzling'], how: 'hot', shows: 'steam rises from it',
    by: [(id) => ({ do: 'rise', on: id }), (id) => ({ do: 'glow', on: id }), (id) => ({ do: 'burn', on: id })],
    already: ['fire', 'flame', 'flames', 'sun', 'lava', 'magma', 'volcano', 'campfire', 'bonfire', 'candle', 'steam']
  },
  {
    words: ['burning', 'blazing', 'alight', 'flaming'], how: 'burning', shows: 'flames catch on it',
    by: [(id) => ({ do: 'burn', on: id })],
    already: ['fire', 'flame', 'flames', 'campfire', 'bonfire', 'candle', 'torch']
  },
  {
    words: ['broken', 'cracked', 'smashed', 'shattered', 'collapsed', 'collapsing', 'crumbling'], how: 'broken', shows: 'it cracks and falls to pieces',
    by: [(id) => ({ do: 'break', who: id })],
    already: ['rubble', 'ruin', 'ruins', 'wreck', 'wreckage', 'debris', 'crack', 'pothole']
  },
  {
    words: ['lit', 'glowing', 'shining'], how: 'lit', shows: 'it lights up',
    by: [(id) => ({ do: 'glow', on: id }), (id) => ({ do: 'pulse', on: id })],
    already: ['lamp', 'bulb', 'lightbulb', 'light', 'lights', 'torch', 'candle', 'lantern', 'lighthouse', 'sun', 'star', 'stars', 'fire', 'flame', 'neon']
  }
];

/** Words a label may say beside how a thing is, and still be about that thing: "Warm and wet", "Very hot". */
const SAID_WITH = new Set(['a', 'an', 'the', 'and', 'very', 'so', 'too', 'still', 'all', 'now', 'warm', 'cold', 'it', 'its', 'is', 'gets', 'got', 'getting', 'gone', 'your', 'my', 'our', 'their']);

/** A word as one of a thing: "stones" is stone, "boxes" box. */
const oneOf = (word) => word.replace(/(?<=[^s])e?s$/, '');

/** Whether two pictures' names are one a kind of the other, by their words: a pine tree is a tree, an LED bulb is no lightbulb. */
const kin = (a, b) => {
  const words = (name) => name.split('-').map(oneOf);
  const [x, y] = [words(a), words(b)];
  return x.every((w) => y.includes(w)) || y.every((w) => x.includes(w));
};

/** Whether `move` (a stage's) shows thing `id` as `shown` (one of SHOWN_BY) says: rain over the whole stage wets everything on it. */
const shows = (move, shown, id) => shown.by.some((by) => {
  const wanted = by(id);
  return move?.do === wanted.do && (wanted.what === undefined || move.what === wanted.what)
    && ((move.on ?? move.who) === id || (wanted.do === 'fall' && move.on === undefined));
});

/**
 * The free checks: what is wrong with a reel's pictures that a rule can tell, as plain sentences
 * ("scene 3: ..."), for the critic to put right and for the log. Never a reason to turn a reel
 * away: the format's own checks do that. `widthOf(text, size)` measures a label.
 */
export function freeChecks(raw, { widthOf = (text, size) => text.length * size * LETTER, bank = null } = {}) {
  const found = sameTwice(raw), seen = new Map();
  (raw?.scenes ?? []).forEach((scene, i) => {
    const p = scene?.picture, where = `scene ${i + 1}`;
    if (p?.type !== 'stage' || !Array.isArray(p.things) || !Array.isArray(p.moves)) return;
    const said = plainWords(scene.say ?? scene.caption ?? '').join(' ');
    p.moves.forEach((m, n) => {
      if (m.cue === undefined) found.push(`${where}: move ${n + 1} (${m.do}) has no cue, so it comes in on a guess, not as Peter says it`);
      else if (!` ${said} `.includes(` ${plainWords(m.cue).join(' ')} `)) found.push(`${where}: the cue "${m.cue}" of move ${n + 1} (${m.do}) is not words Peter says in this scene, so it comes in on a guess`);
    });
    // a label must fit between its neighbours at the smallest size it is drawn
    const ground = p.things.filter((th) => th.label && !th.up && SPOTS[th.spot] !== undefined);
    for (const th of ground) {
      const near = ground.filter((o) => o !== th).map((o) => Math.abs(SPOTS[o.spot] - SPOTS[th.spot]));
      const room = Math.min(SPOT_GAP * 2 - 6, ...near.map((d) => d - 6));
      if (widthOf(th.label, LABEL_SIZE) > room) found.push(`${where}: the label "${th.label}" is too long to sit under "${th.id}" beside its neighbours; shorten it, or leave a spot between them`);
    }
    // a place with a sun, a moon or the Earth painted in it: a second one of it puzzles
    for (const th of p.things) {
      const body = Object.keys(BODIES).find((one) => BODIES[one].includes(th.is) && PAINTED_IN[one].includes(p.place));
      if (body) found.push(`${where}: the place "${p.place}" has ${body === 'Earth' ? 'the' : 'a'} ${body} in it already, so "${th.id}" makes two; choose a place without one (plain), or leave out "${th.id}"`);
      if (p.place === 'outside' && SKY.sun.is.includes(th.is) && !th.up) found.push(`${where}: "${th.id}" is a sun stood on the grass; put it up in the sky ("up": true), or choose a place with no grass (plain)`);
    }
    // a thing up on the wall or in the air has its label close under it, where its rings run through it
    for (const m of p.moves) {
      const on = m.do === 'pulse' ? p.things.find((th) => th.id === m.on) : null;
      if (on?.up && on.label) found.push(`${where}: the rings of the pulse on "${on.id}" run through its label "${on.label}", as it is up; stand it on the ground, or leave out its label or the pulse`);
    }
    // a label that says how a thing is, which its picture does not show and no move shows either: the move that would
    for (const th of p.things) {
      if (typeof th.label !== 'string' || typeof th.is !== 'string' || CAST.includes(th.is) || Object.hasOwn(PEOPLE, th.is)) continue;
      const words = (text) => text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
      const said = new Set(words(th.label)), named = new Set(words(th.is)), itself = new Set([...words(th.is), ...words(th.id)].map(oneOf));
      // "Wet stone" on a stone, "Hot pan" on a pan; never "Cracked shell" on the Earth or "Burning fuel" on a factory
      if ([...said].some((w) => !SHOWN_BY.some((shown) => shown.words.includes(w)) && !SAID_WITH.has(w) && !itself.has(oneOf(w)))) continue;
      for (const shown of SHOWN_BY) {
        const word = shown.words.find((w) => said.has(w));
        if (!word || [...shown.words, ...shown.already].some((w) => named.has(w)) || p.moves.some((m) => shows(m, shown, th.id))) continue;
        found.push(`${where}: "${th.id}" is labelled "${th.label}", but its picture (${th.is.replace(/-/g, ' ')}) does not look ${shown.how}, and a label cannot make it so. If the label says the ${th.is.replace(/-/g, ' ')} itself is ${shown.how}, show it with ${JSON.stringify(shown.by[0](th.id))} and a cue, so ${shown.shows}`);
      }
    }
    // a thing that stands in for another the picture bank has, by its label: a cow labelled "Ox", where the bank has an ox
    for (const th of p.things) {
      if (!bank || typeof th.label !== 'string' || typeof th.is !== 'string' || CAST.includes(th.is) || Object.hasOwn(PEOPLE, th.is)) continue;
      const other = bank.find(th.label);
      if (!other || other.name === th.is || kin(other.name, th.is)) continue;
      const is = th.is.replace(/-/g, ' '), stuck = Object.hasOwn(STUCK, other.name) ? `, always ${STUCK[other.name]}` : '';
      found.push(`${where}: "${th.id}", drawn as ${is}, is labelled "${th.label}", and the picture bank has ${other.says} by that name ("${other.name}"${stuck}). If what Peter says here means that${stuck ? ', and it is so in this scene' : ''}, swap its name for "${other.name}"; leave it where the label means something else, or names what the ${is} holds, makes or stands for`);
    }
    // the same person or thing, by its label, keeps its spot from scene to scene
    for (const th of p.things) {
      if (!th.label || th.up) continue;
      const before = seen.get(th.label.toLowerCase());
      if (before && before.spot !== th.spot && before.scene === i - 1) found.push(`${where}: "${th.label}" stood ${before.spot} in scene ${i} and stands ${th.spot} here; keep the same cast in the same spots`);
      seen.set(th.label.toLowerCase(), { spot: th.spot, scene: i });
    }
  });
  return found;
}

/** The guide's part about pictures: the stage, the library, the cards and the icons. */
function pictureRules() {
  const guide = formatGuide([], [], { pictures: 'stage' });
  return guide.slice(guide.indexOf('Pictures: show what is happening'), guide.indexOf('\nTransitions:'));
}

/** What the critic is told. */
const CRITIC = `You are the critic for Pixel Reel: short pixel-art explainers, one idea a scene, read aloud by Peter. You are shown each scene's picture as it will play, drawn once, near the end of its line, with what Peter says over it, then the whole reel as JSON. Many who watch find reading hard, so the pictures must explain by themselves.

Your job is to catch what a viewer would notice in the second or two a picture is on screen, and mend it with the smallest change. Most scenes are fine: say nothing about them.

A fault is only one of these:
- a thing that is not what Peter says it is, or stands for something it is not (a spanner for a compressor, a house for a computer, a cross on something that is not wrong);
- a thing with the right word but the wrong kind of thing for the scene: its label or name fits what Peter says, but the picture shows another thing that word can mean (a siren's flashing blue light in a scene about why the sky is blue, a traffic light for the red light of a sunset, a stingray for a ray of sunlight). Judge by what the picture shows, not by its name;
- a thing whose label says how it is (wet, hot, broken, burning, lit) while its picture shows it plain and no move shows it: a plain grey rock labelled "Wet stone", for the wet things wrinkly fingers grip, is read as a whetstone, a stone for sharpening knives;
- a thing standing in for another that its label names, where the picture bank has a picture of that one: a cow labelled "Ox", a jelly bean labelled "Joey", a spanner labelled "Sword" (the free checks name each, with what the bank's picture is);
- something a viewer cannot make out: floating where it should stand, overlapping, cut off, or a label running into another or crossed by rings or lines;
- a second of something the place shows already, such as a sun on the grass under the sky's own;
- a person shown as someone they are not, or the same person jumping spots between scenes for no reason;
- a speech bubble, or a thing, for something nobody in the reel has or does (a cake and "Happy birthday!" when nobody has a birthday).
Matters of taste are not faults. If you are not sure something is wrong, it is not.

How to mend:
- Mend, never replace. Keep the scene's place, its people, its things and its moves, and change the least that puts it right: swap the one wrong thing, move a thing to a free spot, or mend, add or drop one move.
- Every thing Peter talks about in a scene stays in its picture. Never turn a stage into a card, or a card into a stage.
- You may use only the library's things, the icons, the pictures this reel has already (the names in its "drawings") and the pictures the free checks name. If the right thing is not among them, leave the picture as it is and put the thing's plain name in "wishes": a near thing in its place is worse than what the writer chose.
- But a thing of the wrong kind for its scene (above) never stays, whether it stands on the stage (its "is") or a move sends it (its "what"): swap its name for a library thing, an icon or a picture this reel has that shows what the scene means, and if none does, for a few plain words that say what the scene means ("blue light", "sunbeams"), and give a thing that stands a short "label" too. The reel then shows the picture bank's picture of those words, if it has one, or else a plain card with them. Put those words in "wishes" too. A plain card with the right name teaches nothing wrong; the wrong kind of thing does.
- A thing whose label says how it is: keep the thing and its label, and add the move that shows it, cued to the words Peter says about it (the free checks name it): rain falling from it for wet, steam rising for hot, or it breaks, burns or glows. Only where the label says it of the thing the picture is: a factory labelled "Burning fuel" is not on fire, and the Earth labelled "Cracked shell" does not fall to pieces, so leave those as they are.
- A stand-in whose label names a picture the bank has: swap its name for that picture's where what Peter says means that thing, and keep its label. Leave it where the label means something else by the same word (tectonic plates are no dinner plates, a river's bank no bank for money) or names what the thing holds, makes or stands for (drums labelled "Music", a kettle labelled "Steam").
- Change pictures only: never a scene's title, caption or say, and never the number or order of the scenes.

Reply with one JSON object and nothing else: {"faults": ["scene 2: ...", ...], "pictures": [one entry for each scene, in order: for a scene you mend, its mended picture; for every other scene, its own picture copied exactly as it is], "wishes": [short names of things a picture needed that it could not have, such as "tube map"]}. If nothing is wrong, reply {"faults": [], "pictures": [], "wishes": []}.

${pictureRules()}`;

/** `line` as it is heard, to find a cue in. */
const heard = (line) => ` ${spokenWords(String(line ?? '')).map(({ word }) => word).join(' ')} `;

/** `list` where it is one, whatever else was answered for it: a stage whose "things" was no list lost the second try that would have mended it. */
const listed = (list) => (Array.isArray(list) ? list : []);
/** What a picture is made of, to tell whose it is: its place, its things, with their labels, and what they do. */
const partsOf = (picture) => (picture.type !== 'stage' ? new Set([JSON.stringify(picture)]) : new Set([picture.type, picture.place, ...listed(picture.things).flatMap((th) => [`is ${th?.is}`, `label ${th?.label}`]), ...listed(picture.moves).map((m) => `${m?.do} ${m?.on ?? m?.who ?? m?.from} ${m?.cue}`)].filter((part) => part && !String(part).endsWith('undefined'))));
const alike = (a, b) => { const [one, other] = [partsOf(a), partsOf(b)], both = [...one].filter((part) => other.has(part)).length; return both / (one.size + other.size - both); };
/**
 * The `pictures` it gave back for `scenes`, but those that are no scene's own, mended, as null. It copies out every one of them in order, and one left out or
 * said twice puts all that follow over the wrong words: such a picture is more another scene's than its own, and little like it or beside one that is moved the same way. Nor is a stage a card, or a card a stage.
 * What a stage's moves wait for says it best, whatever else was changed: its own scene's words, in more of them than any other scene's.
 */
function theirOwn(pictures, scenes) {
  const lines = scenes.map((scene) => heard(scene.say ?? scene.caption)), cuesIn = (picture, i) => listed(picture.moves).filter((move) => typeof move?.cue === 'string' && heard(move.cue).trim() && lines[i].includes(heard(move.cue))).length;
  const like = (i, j) => (pictures[i] && typeof pictures[i] === 'object' && scenes[j]?.picture ? alike(pictures[i], scenes[j].picture) : 0), nearer = (i, by) => like(i, i + by) > like(i, i);
  return pictures.map((picture, i) => {
    const was = scenes[i].picture;
    if (!picture || typeof picture !== 'object' || !was) return picture;
    if (picture.type === 'stage' && was.type === 'stage') {
      const cues = scenes.map((_, j) => cuesIn(picture, j)), most = Math.max(...cues);
      if (cues[i] < most) return null;
      if (most && cues[i] * 2 >= listed(picture.moves).length) return picture;
    }
    const moved = [-1, 1].some((by) => nearer(i, by) && (nearer(i - 1, by) || nearer(i + 1, by))), lost = like(i, i) < 0.5 && scenes.some((_, j) => like(i, j) > like(i, i));
    return moved || lost || (picture.type === 'stage') !== (was.type === 'stage') ? null : picture;
  });
}

/**
 * A reel's pictures put right by the critic's `reply`, with every word as it was: { mended } if
 * they will play, or { problems } saying why not. A slip in where things stand is mended here,
 * as it is in what the writer writes (laidOut in layout.mjs), rather than sent back. The
 * pictures and places of the picture bank it names are the reel's drawings already
 * (handedPictures).
 */
export function mendedReel(raw, reply, { partly = false } = {}) {
  let pictures = Array.isArray(reply?.pictures) ? reply.pictures : [];
  if (pictures.length !== raw.scenes.length) return { problems: [`"pictures" must have one picture for each of the ${raw.scenes.length} scenes, in order`] };
  const own = theirOwn(pictures, raw.scenes), astray = pictures.flatMap((picture, i) => (picture && !own[i] ? [i + 1] : []));
  // with `partly`, the last try, each such scene keeps the picture it had
  if (astray.length && !partly) return { problems: astray.map((n) => `picture ${n} is not scene ${n}'s own: "pictures" is one for each scene, in order, and each is that scene's own picture, mended or copied, for the words of that scene`) };
  pictures = own;
  const given = (i) => pictures[i] && typeof pictures[i] === 'object';
  const offered = laidOut({ ...raw, scenes: raw.scenes.map((scene, i) => (given(i) ? { ...scene, picture: pictures[i] } : scene)) }).raw;
  // with `partly`, each scene takes its mended picture only if that picture plays, and keeps its own otherwise
  const fits = (i) => given(i) && (!partly || !pictureProblems(offered.scenes[i].picture, Object.keys(raw.images ?? {}), offered.drawings ?? {}).length);
  const mended = { ...raw, ...(offered.drawings ? { drawings: offered.drawings } : {}), scenes: raw.scenes.map((scene, i) => (fits(i) ? offered.scenes[i] : scene)) };
  if (partly && mended.scenes.every((scene, i) => scene === raw.scenes[i])) return { problems: ['no mended picture would play'] };
  try {
    reelFromData(mended);
  } catch (err) {
    if (err instanceof ReelError) return { problems: err.problems };
    throw err;
  }
  return { mended };
}

/**
 * The critic's `reply` for reel `raw` with what its pictures name handed to them by `filled`
 * (fill in bank.mjs, or placesFilled): { reel, reply }, the reel with the drawings that hands it
 * and the reply with its pictures as they name them then. A stage moved to one of the bank's
 * places is handed that place; a thing swapped for a name the bank has a picture of is handed
 * that picture, and one it has none of a plain card with its label. A reply with no picture for
 * each scene is left for mendedReel to answer, and so is the reel when `filled` fails.
 */
export async function handedPictures(raw, reply, filled) {
  const pictures = Array.isArray(reply?.pictures) ? reply.pictures : [];
  if (pictures.length !== raw.scenes.length) return { reel: raw, reply };
  const given = (i) => pictures[i] && typeof pictures[i] === 'object';
  let handed;
  try {
    handed = await filled({ ...raw, scenes: raw.scenes.map((scene, i) => (given(i) ? { ...scene, picture: pictures[i] } : scene)) });
  } catch {
    return { reel: raw, reply };
  }
  if (!Array.isArray(handed?.scenes) || handed.scenes.length !== raw.scenes.length) return { reel: raw, reply };
  return {
    reel: handed.drawings ? { ...raw, drawings: handed.drawings } : raw,
    reply: { ...reply, pictures: pictures.map((picture, i) => (given(i) ? handed.scenes[i].picture : picture)) }
  };
}

/**
 * A critic: look(raw) draws reel `raw` (reel.json, parsed), runs the free checks, shows Claude
 * the frames, and resolves to { raw, faults, wishes }: the reel with its pictures mended, or as it was
 * when nothing needed mending or the reply would not do. It never throws: whatever goes wrong,
 * the reel goes on as it was. `perDay` bounds how many looks a day there are; `log` is told what
 * each cost. `filled` hands a reel what its pictures name from the picture bank (fill in
 * bank.mjs, which may be async), so the critic may move a stage to one of its places, or swap
 * a thing of the wrong kind for its picture of the right one, or a plain card (handedPictures).
 * `bank` is createBank's, whose find answers at once, for the free checks.
 */
export function createCritic({ client = claudeClient({ timeout: 120_000, maxRetries: 1 }), model = 'claude-haiku-5-5', effort = 'low', perDay = 100, filled = (reel) => reel, bank = null, spend = () => {}, counter = null, now = () => Date.now(), log = () => {} } = {}) {
  const cap = new DayCap({ perDay, counter, now });   // counted in `counter` (a Tally's, tally.mjs), which outlasts a restart
  async function look(raw, { id = '' } = {}) {
    let checks = [], first = null;
    try {
      checks = freeChecks(raw, { bank });
    } catch (err) {
      log(`critic: ${id} the free checks failed, so it is looked at without them: ${err.message}`);   // they only help the look, and never stop it
    }
    if (!cap.take()) { log(`critic: ${id} not looked at: ${perDay} looks today already`); return { raw, faults: checks }; }
    try {
      // one frame a scene, near the end of its line, at its own size: Claude Haiku looking once found as much as
      // looking twice at twice the size, for a fraction of Claude Sonnet's price (the effort lab, 15 Dec 2026)
      const scenes = await drawScenes(raw);
      const content = [];
      scenes.forEach((scene, i) => {
        content.push({ type: 'text', text: `Scene ${i + 1}, "${raw.scenes[i].title}". Peter says: "${raw.scenes[i].say ?? raw.scenes[i].caption}"` });
        for (const frame of scene.frames) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: frame.toBuffer('image/png').toString('base64') } });
      });
      content.push({ type: 'text', text: `${checks.length ? `The free checks found:\n- ${checks.join('\n- ')}\n\n` : ''}The reel, as JSON:\n${JSON.stringify(raw)}` });
      const messages = [{ role: 'user', content }];
      let took = null, answered = '';
      let faults = [], mended = null, problems = [], wishes = [];
      for (let round = 1; round <= 2; round++) {
        // the same words for every reel, kept to hand by the API (cached.mjs) for an hour, not five minutes: on the live site a
        // third of the critic's looks came between five minutes and an hour after the one before (its log, 22 Nov to 16 Dec 2026)
        const response = await askWhole(client, { model, max_tokens: 12000, output_config: { effort }, system: keptToHand(CRITIC, AN_HOUR), messages }, (cents) => spend(cents, { reel: id || null }));
        took = addedUsage(took, response.usage); answered = response.model;
        spend(centsOf(response.usage, model), { reel: id || null });   // what each look cost, for the front door's money (money.mjs)
        const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
        const reply = replyJson(text);
        if (round === 1) faults = Array.isArray(reply.faults) ? reply.faults.filter((f) => typeof f === 'string') : [];
        if (Array.isArray(reply.wishes)) wishes = reply.wishes.filter((w) => typeof w === 'string').slice(0, 5);
        if (!faults.length) break;
        const offer = await handedPictures(raw, reply, filled);
        ({ mended = null, problems = [] } = mendedReel(offer.reel, offer.reply));
        // the second time, every picture that plays is kept, and a scene whose picture still would not keeps its own
        if (!mended && round === 2) ({ mended = null } = mendedReel(offer.reel, offer.reply, { partly: true }));
        if (mended || round === 2) break;
        ({ mended: first = null } = mendedReel(offer.reel, offer.reply, { partly: true }));   // what is good in it stands, if the second never comes
        // one chance to put its pictures right, as the writer has
        messages.push({ role: 'assistant', content: text }, { role: 'user', content: `Those pictures have problems. Fix every one, changing pictures only, and reply with the whole JSON again:\n- ${problems.join('\n- ')}` });
      }
      const kept = mended && problems.length ? `, all but ${problems.length === 1 ? 'one picture' : 'some pictures'} that would not do (${problems.slice(0, 3).join('; ')})` : '';
      log(`critic: ${id} ${tokensIn(took)} tokens in, ${took.output_tokens} out (${answered})${keptSays(took)}; ${faults.length} faults${faults.length && !mended ? `, but its pictures would not do (${problems.slice(0, 3).join('; ')}), so the reel stays as it was` : kept}`);
      return { raw: mended ?? first ?? raw, faults, wishes };
    } catch (err) {
      log(`critic: ${id} could not look: ${err.message}`);
      return { raw: first ?? raw, faults: checks };
    }
  }
  // what decides what it makes of a reel's pictures (saved.mjs)
  look.made = { told: CRITIC, model, effort };
  return look;
}
