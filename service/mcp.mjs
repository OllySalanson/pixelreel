// The Pixel Reel connector: an MCP server whose tools let Claude (or any MCP client) make a
// reel from scenes, see how it is getting on, get its MP4 and delete it. Each request gets
// a fresh server over the stateless Streamable HTTP transport, so nothing is held between
// calls except the reels themselves.
import { readFileSync } from 'node:fs';
import { pageHtml } from '../scripts/page.mjs';
import { PICTURE_NOTES, REEL_FORMAT, reelSchema } from '../src/format.js';
import { ICON_GROUPS } from '../src/icons.js';
import { HAIRS, PICTURES, SKINS, TABLE_MAX } from '../src/pictures.js';
import { ONLY, PEOPLE, THING_GROUPS, WEARS } from '../src/library.js';
import { CAST, LINES, LIQUIDS, MARKS, MOVES, PLACES, SPOTS, STAGE_MAX, STAINS } from '../src/stage.js';
import { QUIET } from '../src/grave.js';
import { ReelError } from '../src/reel.js';
import { APP_WORDS, LANG_CODES, languageNamed } from '../src/words.js';
import { clockTime } from '../src/timing.js';
import { bankPlaces } from './bank.mjs';
import { AIM, USUAL } from './depth.mjs';
import { connector } from './libraries.mjs';
import { dayFullSays, LIMITS } from './limits.mjs';
import { voiceHold } from './money.mjs';
import { EMERGENCY } from './emergency.mjs';
import { OWN_CASE, promptList, promptMessages, QUESTION, WHAT_TO_PUT_IN } from './prompts.mjs';
import { BusyError, byAccent, languageName, SINCE_THE_CARDS, unchecked, whyNot } from './reels.mjs';
import { STILL_SO } from './rules.mjs';
import { TOPICS } from './daybook.mjs';
import { LASTING, lastingOf } from './lasting.mjs';
import { LETTERS } from './letter-pages.mjs';
import { tillFile, WATCH } from './site.mjs';

/** The player shown inside the chat (an MCP App), and how hosts are told to show it. */
export const PLAYER_URI = 'ui://pixelreel/player.html';
const APP_MIME = 'text/html;profile=mcp-app';
/** How long whoever looks a page up waits for its last lines to be begun on, in ms (readsRest in server.mjs): they are begun all the same. */
const READS_MS = 3000;
const SHOWS_PLAYER = { ui: { resourceUri: PLAYER_URI } };

/** The in-chat player page for a service at `baseUrl`. Built once per address, as it never changes. */
const players = new Map();

/** The icon carried inside the connector's own answer, so a host can show it without fetching anything (Claude's directory asks for a PNG of 64 to 128 pixels, under 10 KB). */
const INLINE_ICON = `data:image/png;base64,${readFileSync(new URL('../site/art/icon-128.png', import.meta.url)).toString('base64')}`;
export function playerHtml(baseUrl) {
  if (!players.has(baseUrl)) {
    // the page's own words for while a reel is recorded, in every language a reel can be in, then the page's side of the protocol
    const bridge = `window.pixelreelAppWords = ${JSON.stringify(APP_WORDS).replace(/</g, '\\u003c')};\nwindow.pixelreelLangCodes = ${JSON.stringify(LANG_CODES)};\n${readFileSync(new URL('./app-bridge.js', import.meta.url), 'utf8')}`;
    players.set(baseUrl, pageHtml({ title: 'Pixel Reel', app: { service: baseUrl, bridge } }));
  }
  return players.get(baseUrl);
}

const ID_INPUT = {
  type: 'object',
  additionalProperties: false,
  required: ['id'],
  properties: { id: { type: 'string', description: "The reel's id, as make_reel gave it, or the reel's link." } }
};

/**
 * Where a reel can be deleted by whoever has not got its key to hand. The tool says so of itself, and not only when a wrong key is sent: asked in a new
 * chat, a real Claude has no key, so it never calls the tool, and told the person to paste a key they had never heard of (24 Dec 2026).
 */
const NO_KEY = 'The key is only in the chat where the reel was made, and it can be deleted there. One made on the website is under Your reels there, on the device it was made on. Or whoever made it can write to hello@pixelreel.pro.';

/** delete_reel's input: the reel, and the key make_reel gave whoever made it, without which nobody may delete it. */
const DELETE_INPUT = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'key'],
  properties: {
    id: ID_INPUT.properties.id,
    key: { type: 'string', description: 'The reel\'s delete key, as make_reel gave it to whoever made the reel.' }
  }
};

/**
 * A reel's id from what a person or Claude has to hand: the id itself, or the reel's link (https://.../r/<id>, with or without more after it,
 * and the full stop or bracket of the sentence it was in: a reel that was there "may have been deleted", 24 Dec 2026).
 */
export function reelId(given) {
  const said = typeof given === 'string' ? given.trim() : '';
  return /\/r\/([A-Za-z0-9_-]{22})(?![A-Za-z0-9_-])/.exec(said)?.[1] ?? /^[<("']*([A-Za-z0-9_-]{22})[>)"'.,;:!?]*$/.exec(said)?.[1] ?? said;
}

/**
 * One of the website's own reels (its examples and its lasting pages, at /watch/<name>), from what Claude was given:
 * its name, or null. They are not made reels, so they have no id, but their scenes are as good
 * a start for a new reel as any.
 */
export function exampleOf(given) {
  const name = /\/watch\/([a-z0-9-]+)(?![A-Za-z0-9_-])/.exec(typeof given === 'string' ? given.trim() : '')?.[1];
  return [...WATCH, ...LASTING, ...LETTERS].includes(name) ? name : null;
}

/**
 * One of the website's own reels (a name exampleOf gave), as it is written in reels/, or the words of a lasting page, whose link Claude was told
 * "may have been deleted" until 25 Dec 2026. Where there is a `till`, the one that says what Pixel Reel costs, as its page plays.
 */
function exampleReel(name, till = false) {
  const page = lastingOf(name), path = `/reels/${name}/reel.json`;
  if (page) return { format: REEL_FORMAT, title: page.question, scenes: page.scenes };
  return JSON.parse(readFileSync(new URL(`..${till ? tillFile(path) : path}`, import.meta.url), 'utf8'));
}

/**
 * `raw`, a reel sent to be made, with the pictures it names that only the website's own examples have: one begun from an example
 * (get_reel gives its scenes) names them all, and what the bank has the bank hands over (Reels.pictured). Without this the rest
 * were plain cards with a name on them: a volcano cut open, two twins and their ships (24 Dec 2026).
 */
async function withExamples(raw, bank) {
  const named = new Set(JSON.stringify(Array.isArray(raw?.scenes) ? raw.scenes : []).match(/(?<="(?:is|what|on|place)":")[a-z0-9-]+(?=")/g)), lacked = {};
  for (const [name, drawn] of Object.entries(Object.assign({}, ...WATCH.map((example) => exampleReel(example).drawings)))) {
    if (named.has(name) && !(await bank?.find(name)) && !bank?.findPlace(name)) lacked[name] = drawn;
  }
  return Object.keys(lacked).length ? { ...raw, drawings: { ...lacked, ...raw.drawings } } : raw;
}

/**
 * A kept reel as make_reel takes it: without the timings the service gave its pictures, or the pictures it handed it. Nor a scene drawn whole, cell by
 * cell, which nobody writes: The Big Bang came to 600,000 letters, three times over, and more than make_reel takes (25 Dec 2026).
 */
function asWritten(given) {
  const raw = { ...given };
  delete raw.drawings;   // nor the pictures the service handed it: its stages name them, and they are handed over again (Reels.pictured, withExamples)
  return {
    ...raw,
    scenes: raw.scenes.map((scene) => {
      if (!scene.picture) return scene;
      const { picture: { ...picture }, ...bare } = scene;
      if (picture.type === 'drawn') return bare;
      for (const key of TIMING) delete picture[key];
      if (Array.isArray(picture.moves)) picture.moves = picture.moves.map((move) => Object.fromEntries(Object.entries(move).filter(([key]) => key !== 'at')));
      return { ...scene, picture };
    })
  };
}

/** What Claude is told of `reel` (asWritten) where a scene of it has no picture. */
const unpictured = (reel) => (reel.scenes.some(({ picture }) => !picture) ? ', and with a picture you choose for each scene that has none here, as its own was drawn for it alone' : '');

/** What Claude is told when it connects, and at the top of make_reel: when a reel is wanted, and how to hand it over. */
const WHEN = 'Use it when someone asks for a pixel reel, or wants something explained so they can watch instead of read: ' +
  'a letter, a bill, a document, a web page, how something works, or the chat so far.';
const HAND_OVER = 'Many people who ask for a reel find reading hard work, so once it is made, answer in one or two short sentences, ' +
  'with the link on a line of its own. Do not list the scenes.';

/**
 * What Claude is told to picture a reel with (PIXELREEL_PICTURES): 'stage', where most scenes
 * show something happening on a stage built from the library, or 'cards', the ready-made cards
 * alone, exactly as Claude was told before the stage (test/fixtures/cards-told.json). Reels
 * already made with a stage play either way.
 */
export const PICTURE_MODES = ['stage', 'cards'];

/** What is said with a reel's problems once so many have been sent back that no more names are looked for first (LOOKS_PER_HOUR): somebody under a name we do not have is then a plain card, which "only a person wears anything" says nothing of. */
const SURE_SAYS = 'Pixel Reel cannot look for new names just now, so "is" has to be a name from reel_format: "person" for anybody.';

/** Pictures Claude is not told of: an image (no pictures from elsewhere, limits.mjs), a drawn answer (thousands of cells to a moment, for a program to give), and with cards, the stage and those that came after it. */
const untold = (pictures) => (pictures === 'cards' ? ['image', ...SINCE_THE_CARDS] : ['image', 'drawn']);

/** What the cards were told of a picture that has changed since: what it was said to be, and the fields it has now and had not then. */
const AS_CARDS = { title: { says: 'A big title dropping in over a night sky, with a line typed underneath.', since: ['scene'] } };

/** AIM's ranges (depth.mjs) as Claude is told them: "6 to 8". */
const [AIM_SCENES, AIM_WORDS, AIM_SECONDS, AIM_SAY] = [AIM.scenes, AIM.words, AIM.seconds, AIM.say].map((range) => range.join(' to '));

/** The timing fields, which a reel made here has no use for: the service times every picture to the voice (pacing.mjs). */
const TIMING = ['every', 'start', 'times'];

/**
 * The reel.json format as make_reel's input: the format's own schema, without the fields the
 * service sets itself, and saying what makes a reel good where Claude will read it as it writes.
 */
function reelInput(languages = [], narrators = [], pictures = 'stage', usual = 'peter') {
  const UNTOLD = untold(pictures);
  const reel = reelSchema();
  delete reel.$schema;   // a tool's input is a plain object schema
  delete reel.properties.images;   // no pictures from elsewhere (limits.mjs)
  reel.required = reel.required.filter((key) => key !== 'format');   // taken as read (make_reel)
  // the cards are told what they always were (test/fixtures/cards-told.json), here and below: how deep a reel goes is the stage's
  reel.properties.scenes.description = pictures === 'cards' ? 'Five to seven scenes, one idea each, in the order a person needs them: about 40 seconds in all. If the person asked for a number of scenes or a length, that many.'
    : `${AIM_SCENES} scenes, one idea each, in the order a person needs them, ${AIM_WORDS} spoken words in all: about ${AIM_SECONDS} seconds. If the person asked for a number of scenes or a length, that. Fewer only where there is truly less to say.`;
  reel.properties.scenes.maxItems = LIMITS.scenes;
  const scene = reel.$defs.scene.properties;
  if (pictures !== 'cards') {
    delete reel.properties.note;   // small print that the reel's own page, and its video, never show
    for (const fields of [reel.properties, scene]) fields.captions.description = 'plain shows each caption at once; typewriter types it out as the narrator speaks, in the chat and in the video. The reel\'s own page shows it at once either way, and marks the sentence being said.';
  }
  scene.title.description = 'One to three words.';
  scene.caption.description = 'One short sentence on screen, 12 words at most. Not the same words as say.';
  scene.say.description = pictures === 'cards' ? 'What Peter, the narrator, says: one or two short sentences, 12 to 25 words, written to be said aloud. Leave it out to read the caption aloud.'
    : `What Peter, the narrator, says: ${USUAL.say}, written to be said aloud, following on from the scene before. Leave it out to read the caption aloud.`;
  reel.$defs.picture.description = pictures === 'cards' ? 'A ready-made picture. Give every scene one, and mix them so the reel moves.'
    : 'A ready-made picture. Give every scene one: a stage for whatever can be seen happening, which is most scenes, and a card only for what a card is for.';
  reel.$defs.picture.oneOf = reel.$defs.picture.oneOf.filter((picture) => !UNTOLD.includes(picture.title));
  for (const picture of reel.$defs.picture.oneOf) for (const key of TIMING) delete picture.properties[key];
  if (pictures === 'cards') for (const key of ['tone', 'real']) delete reel.properties[key];   // GRAVE_ADVICE is the stage's
  if (pictures === 'cards') for (const picture of reel.$defs.picture.oneOf) {
    const then = AS_CARDS[picture.title];
    if (then) { picture.description = then.says; for (const key of then.since) delete picture.properties[key]; }
  }
  const stage = reel.$defs.picture.oneOf.find((picture) => picture.title === 'stage');
  if (stage) delete stage.properties.moves.items.properties.at;   // the service times every move to the voice
  // Claude names what stands on a stage, and draws none of it: the service hands the reel a picture for
  // every name the player lacks, from the picture bank or drawn then and there (bank.mjs, drawer.mjs).
  // So the reel's own drawings (src/format.js) are the service's to fill in, and are not told here.
  delete reel.properties.drawings;
  if (stage) {
    const thing = stage.properties.things.items.properties, move = stage.properties.moves.items.properties;
    thing.is = { type: 'string', maxLength: NAME_MAX, description: `What it is: ${CAST.join(', ')} (the cast), a person, a thing in the library, an icon, or any other everyday thing by its plain name, one to three words ("bee", "honey jar", "wind turbine").` };
    move.what = { type: 'string', maxLength: NAME_MAX, description: 'The thing that is sent, falls, rises, bursts out, is eaten or poured, is put on another or joins two, or that a thing changes into, named as "is" names a thing ("letter", "leaf"; rain, snow, confetti, water and milk by those words; for eat and put, the id of a thing on the stage too): never a person, but for change, or by their id for put.' };
    delete thing.rows;
    delete thing.colours;
    // a place by name, the bank's among them: the service hands the reel the bank's picture of it, as it does a thing's
    stage.properties.place = { enum: placesTold().map(([name]) => name), description: `Where it happens: ${placesTold().map(([name, says]) => `${name}: ${says}.`).join(' ')}` };
  }
  // what carries something along in a picture of ways is named as a thing on a stage is
  const ways = reel.$defs.picture.oneOf.find((picture) => picture.title === 'ways')?.properties.ways;
  if (ways) ways.items.properties.on = { type: 'string', maxLength: NAME_MAX, description: 'What carries it along, if anything: any everyday thing by its plain name ("train", "rocket").' };
  const beats = reel.$defs.picture.oneOf.find((picture) => picture.title === 'ways')?.properties;
  if (beats) beats.beat = { type: 'string', maxLength: NAME_MAX, description: 'A thing that beats once each time, by its plain name ("heart").' };
  // where Claude picks an icon, what an icon is for: left to itself it made an apple stand for cracking an egg
  for (const picture of reel.$defs.picture.oneOf) {
    if (picture.title === 'icons' || picture.title === 'flow') picture.description += ' Only for things that each have an icon of their own: for anything else (ingredients, steps in words) a list is the better picture.';
    for (const key of ['items', 'bad', 'good']) {
      const slot = picture.properties[key];
      if (slot?.items?.properties?.icon || slot?.properties?.icon) {
        picture.properties[key] = { ...slot, description: 'An icon must show the very thing its label names: a sun for the sun, not for "gentle heat". If no icon shows it, use a list instead. A person is shown as who they are: a woman as woman, not person or man.' };
      }
    }
  }
  if (languages.length) {
    reel.properties.language = {
      enum: ['english', ...languages],
      description: 'The language every word of the reel is written in, for Peter to read it in. Leave it out for English.'
    };
  } else {
    delete reel.properties.language;   // the format lets a reel name its language, but here only English can be read
  }
  if (narrators.length) {
    const all = [...new Set([usual, 'peter', ...narrators])], accents = byAccent(all);
    reel.properties.narrator = {
      enum: all,
      description: `Who reads the reel aloud. Leave it out for ${languageName(usual)}; set it only when the person asks for another voice.${pictures === 'cards' ? '' : ' With "improves", left out, it is read by whoever read that reel.'}${accents.length > 1 ? ` By accent: ${accents.map(([accent, names]) => `${accent}: ${names.join(', ')}`).join('; ')}.` : ''}`
    };
  }
  if (pictures !== 'cards') Object.assign(reel.properties, { topic: TOPIC_INPUT });
  reel.properties.improves = {
    type: 'string',
    description: 'To change a reel: the id of that reel, or its link. Send the whole reel again with the changes; the lines you leave word for word as they were keep their recordings, so it is ready sooner. If you do not have its scenes (it was made in another chat), get_reel gives them.' + (languages.length && pictures !== 'cards' ? ' Set "language" again if it is not in English.' : '')
  };
  return reel;
}

/** What the guide says about languages: `languages` are the ones besides English that Peter can read here. */
function languageAdvice(languages) {
  const elsewhere = 'write the reel in English, and tell the person so in their own language';
  if (!languages.length) return `Peter reads English only. If the person asked in another language, ${elsewhere}.`;
  return `Peter can also read ${languages.map(languageName).join(', ')}. For a reel in one of those, write every word of it in that language ` +
    `(titles, captions, what he says, the pictures' words) and set "language". In any other language, ${elsewhere}.`;
}

/** What the guide says about who reads: `narrators` are the ones besides Peter that may be asked for here, and `usual` who reads when nobody asks. */
function narratorAdvice(narrators, usual = 'peter') {
  const others = [...narrators, 'peter'].filter((narrator, i, all) => narrator !== usual && all.indexOf(narrator) === i);
  // where they have more than one accent, whose is whose, for a person who asks for an American
  const groups = byAccent(others), names = (list) => list.map(languageName).join(', ');
  const who = groups.length > 1 ? groups.map(([accent, list]) => `${names(list)} (${accent})`).join('; ') : names(others);
  return `The narrator is ${languageName(usual)}. If the person asks for a different voice, they can have ${who}: set "narrator". ` +
    'Do not offer the choice unless they ask about the voice.';
}

/** How long an answer Claude Code hands Claude whole from reel_format: past 50,000 characters it puts one in a file and shows the start, unless its tool says so. */
const GUIDE_ROOM = 120_000;

/** The tools, as tools/list shows them. `languages` are the ones besides English that Peter can read here, and `narrators` who else may read. */
export function toolList(languages = [], narrators = [], { pictures = 'stage', usual = 'peter' } = {}) {
  return [
    {
      name: 'reel_format',
      title: 'How to write a pixel reel',
      description: 'The full guide to writing a reel for make_reel, with a finished reel to learn from: what makes a good one, every ready-made picture and icon, and how to draw a sprite. Read it before your first reel.',
      inputSchema: { type: 'object', additionalProperties: false, properties: {} },
      annotations: { title: 'How to write a pixel reel', readOnlyHint: true, openWorldHint: false },
      ...(pictures === 'cards' ? {} : { _meta: { 'anthropic/maxResultSizeChars': GUIDE_ROOM } })
    },
    {
      name: 'make_reel',
      title: 'Make a pixel reel',
      // whoever reads is a warm British storyteller, not Peter, a name that meant nothing to the person who saw it and is the
      // voice's own, which is to change (15 Dec 2026); the cards keep their words exactly as before (test/fixtures/cards-told.json)
      description: (pictures === 'cards' ? 'Makes a pixel reel: a short pixel-art explainer that plays like a little cartoon, one idea a scene, read aloud by Peter, a warm recorded British narrator. '
        : 'Makes a pixel reel: a short pixel-art explainer that plays like a little cartoon, one idea a scene, read aloud by a warm recorded British storyteller. ') +
        `${WHEN}\n` +
        (pictures === 'cards' ? 'The reel is this tool\'s input: 5 to 7 scenes, about 40 seconds in all, or the number or length the person asked for. Each scene has a title, one short caption, what Peter says (12 to 25 plain words) and a picture. '
          : `The reel is this tool's input: ${AIM_SCENES} scenes, ${AIM_WORDS} spoken words, about ${AIM_SECONDS} seconds in all, or the number or length the person asked for. Each scene has a title, one short caption, what the narrator says (${AIM_SAY} plain words) and a picture. ` +
            'For a question: the answer, then why, step by step, one everyday comparison, and what follows from it. ') +
        (pictures === 'cards' ? 'Open on a title picture, mix the pictures, and label a picture\'s items with words Peter says, so each arrives as he says it. reel_format has the full guide and a finished reel.\n'
          : 'Open on the answer happening, not on a title card, and show each idea happening on a stage: a place, the people and things in it, and moves between them, each cued to the words the narrator says. reel_format has the full guide, the library and a finished reel.\n') +
        'To change a reel you made, send the whole reel again with "improves" set to its id: only the lines you changed are recorded again.\n' +
        // since the reel's page plays while it records too, the stage says so; the cards keep their words (test/fixtures/cards-told.json)
        (pictures === 'cards' ? 'It answers at once with a link. The reel can be played within seconds in the chat, where the player shows, while the rest of the voice is recorded; at the link it plays once the voice is finished, which takes about as long as the reel lasts. '
          : 'It answers at once with a link. The reel can be played within seconds, in the chat where the player shows or at the link, while the rest of the voice is recorded. ') +
        // with the stage, the description says what the tool does and leaves how to answer to its result, as Claude's directory asks;
        // the cards keep their words exactly as before (test/fixtures/cards-told.json)
        (pictures === 'cards' ? `Do not wait or check on it. ${HAND_OVER}` : 'There is no need to wait or check on it: the player and the page wait by themselves.'),
      inputSchema: reelInput(languages, narrators, pictures, usual),
      annotations: { title: 'Make a pixel reel', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
      _meta: SHOWS_PLAYER
    },
    {
      name: 'get_reel',
      title: 'Check on a pixel reel',
      description: 'Says whether a reel is still being recorded, ready to watch, or failed, with its links and its scenes. Takes the reel\'s id or its link. For when the person asks how a reel is getting on, or gives you the link of one to change: a reel you have just made plays by itself, so there is no need to check on it.',
      inputSchema: ID_INPUT,
      annotations: { title: 'Check on a pixel reel', readOnlyHint: true, openWorldHint: false },
      _meta: SHOWS_PLAYER
    },
    {
      name: 'get_reel_video',
      title: 'Get a pixel reel as a video',
      description: 'Asks for a ready reel as an MP4 file, to send where a web page will not go, such as WhatsApp. Making it takes about a minute; call again to get the link.',
      inputSchema: ID_INPUT,
      annotations: { title: 'Get a pixel reel as a video', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    },
    {
      name: 'delete_reel',
      title: 'Delete a pixel reel',
      description: `Deletes a reel and its recordings and video. Its links stop working. Only whoever made it can, with the key make_reel gave them. ${NO_KEY}`,
      inputSchema: DELETE_INPUT,
      annotations: { title: 'Delete a pixel reel', readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false }
    }
  ];
}

/** How to show people, in the guide: as they are, and never a man, or white, by default. */
const PEOPLE_ADVICE = `People are shown as who they are. woman, man, girl and boy are one person each, and an item can give them "skin" (${Object.keys(SKINS).join(', ')}) and "hair" (${Object.keys(HAIRS).join(', ')}), such as { "icon": "woman", "label": "Laura", "hair": "ginger" }. ` +
  'A woman, or anyone called she, is a woman; a girl a girl. Set skin and hair only from what you were told or were shown; otherwise leave them out, and each person gets a look of their own, the same in every scene for the same label. ' +
  'When you do not know who someone is, do not make them a man: use person (anyone at all, a plain outline), or people (a woman and a man) or children (a girl and a boy) for more than one. In what the narrator says, call each person what they call themselves: she, he or they.';

/** A finished reel for the guide: short, in Peter's voice, with the pictures mixed and a sprite worth drawing. */
export const EXAMPLE_REEL = {
  format: REEL_FORMAT,
  title: 'How to book a doctor\'s appointment',
  transition: 'wipe',
  scenes: [
    { title: 'See a doctor', caption: 'Booking is easier than it sounds.',
      say: 'Need to see a doctor? Booking an appointment is easier than it sounds.',
      picture: { type: 'title', text: 'SEE A DOCTOR', sub: 'How to book' } },
    { title: 'Three ways', caption: 'Ring up, go online, or walk in.',
      say: 'There are three ways to book. Ring up, go online, or just walk in and ask.',
      picture: { type: 'icons', heading: 'THREE WAYS', items: [{ icon: 'phone', label: 'Ring up' }, { icon: 'computer', label: 'Go online' }, { icon: 'house', label: 'Walk in' }] } },
    { title: 'Ring early', caption: 'Phone lines often open at eight.',
      say: 'If you ring, ring early. Many surgeries open their phone lines at eight in the morning.',
      picture: { type: 'big', text: '8 AM', sub: 'ring early' } },
    { title: 'Have ready', caption: 'Your name, your date of birth, and what is wrong.',
      say: 'Have a few things ready. Your name, your date of birth, and a word or two about what is wrong.',
      picture: { type: 'list', heading: 'HAVE READY', items: ['Your name', 'Date of birth', 'What is wrong'] } },
    { title: 'Write it down', caption: 'Write the time down straight away.',
      say: 'When they give you a time, don\'t trust your memory. Write it down, straight away.',
      picture: { type: 'compare', bad: { icon: 'question', label: 'Memory' }, good: { icon: 'calendar', label: 'Write it down' } } },
    { title: 'All booked', caption: 'Turn up a few minutes early.',
      say: 'And that\'s it. Turn up a few minutes early, and let them look after you.',
      picture: { type: 'sprite', label: 'ALL BOOKED', rows: [
        '.....kkkkkk.....',
        '....k......k....',
        '.kkkkkkkkkkkkkk.',
        'kwwwwwwwwwwwwwwk',
        'kwwwwwwrrwwwwwwk',
        'kwwwwwwrrwwwwwwk',
        'kwwwwrrrrrrwwwwk',
        'kwwwwrrrrrrwwwwk',
        'kwwwwwwrrwwwwwwk',
        'kwwwwwwrrwwwwwwk',
        'kwwwwwwwwwwwwwwk',
        '.kkkkkkkkkkkkkk.'
      ] } }
  ]
};

/** The example as the guide shows it: a scene a line, and the sprite's rows under each other so the drawing can be seen. */
function exampleJson(example = EXAMPLE_REEL) {
  const { scenes, ...rest } = example;
  const line = (scene) => {
    const rows = scene.picture.type === 'sprite' ? scene.picture.rows : null;
    const flat = JSON.stringify(scene);
    return rows ? flat.replace(JSON.stringify(rows), `[\n      ${rows.map((r) => JSON.stringify(r)).join(',\n      ')}\n    ]`) : flat;
  };
  return `${JSON.stringify(rest).slice(0, -1)},"scenes":[\n  ${scenes.map(line).join(',\n  ')}\n]}`;
}

/** The most letters in the name of a thing on a stage. */
const NAME_MAX = 40;

/**
 * The places a stage can be in, as [name, what it is like]: the player's own (PLACES in
 * src/stage.js), then those the picture bank has (bankPlaces), which the service hands the
 * reel (bank.mjs), then plain, for what happens nowhere in particular.
 */
function placesTold() {
  const own = Object.entries(PLACES).filter(([name]) => name !== 'plain'), banked = bankPlaces().map(({ name, says }) => [name, `${says[0].toUpperCase()}${says.slice(1)}`]);
  return [...own, ...banked, ['plain', PLACES.plain]].map(([name, says]) => [name, says.replace(/\.$/, '')]);
}

/** What Claude says the reel is about, broadly: one of TOPICS, so the admin can see what reels are made about, and never anything the person wrote. */
const TOPIC_INPUT = {
  enum: TOPICS,
  description: 'What the reel is about, broadly: the one of these that fits best, or "other".'
};

/** How to tell of real people and of deaths: what the reel says of itself (`real`, `tone`), and what the player then shows (src/grave.js). */
const GRAVE_ADVICE = [
  'Real people, and deaths:',
  '- Where somebody in the reel really lives or lived and the world knows them (Rosa Parks, a king, a singer), add "real" to the reel: the labels in it that are their names, such as ["Rosa Parks", "King"]. They are plain grey figures with their name, as nobody real is given a face by guesswork. Only if you are sure of both, give them their own "skin" and "hair", and they are drawn so; then give them "wears" only where one is what they are known in or was worn in their time (Marie Curie in a "period-dress", Malala in a "hijab"), never one that only comes near (a "winter-coat" is a modern parka). Never put in "real" anybody from somebody\'s own letter, family or work, or anybody made up. Where the reel is about people like that and nobody else (a birthday film, a colleague who is leaving, a new baby, a family\'s own story), its "real" is an empty list, [], and they are drawn as people, however long ago they were born.',
  `- Where the reel is about a genocide, slavery, a massacre, a famine, terror, a disaster, or a death that people living now remember or may be grieving, add "tone": "grave" to it. Then it has still, quiet pictures on one dark backdrop: people as grey figures, and ${[...QUIET].join(', ')}. A place is the map of it by name ("map-of-gaza", "map-of-poland"), as a plain "map" is a pretend one. Put one to three of those in a scene, each with a label that says something: any other thing is shown as its label alone, and no move is shown but a "count", whose number stands large over whoever it counts, so one move a stage is enough. No Reelie, no joke, and a list only of plain names or facts.`,
  '- Where it tells of older deaths and wrongs that are taught in school (Henry VIII\'s wives, the Black Death, the Titanic), of a life with a great wrong in it that is remembered for what they did all the same (Harriet Tubman, Malala), of a war or a quarrel between peoples that is still going on, or of what to do when somebody has died, add "tone": "calm" to it. It keeps its own pictures, with no tick, cross, cheer, confetti, burst or Reelie in them: use none. Where its words have to name a genocide, a massacre, a war crime or terror, those scenes, and often the whole reel, are shown as a grave one all the same, with no bubble and no flag: so put what each side says in a label ("Israel says: self-defence"), under a "person" for each.',
  '- Where whoever asks has lost somebody or their pet, or is about to, begin scene 1 with a few kind words to them, which neither suppose that the death has come nor say how they feel, and go straight on to what to do first. Show what they will need as it is, the papers, the phone and who to ring, with a plain "person" for each of them. Nobody smiles in it, nothing in it is a joke, and whoever is dying has no bubble.',
  '- Any other reel has no "tone", one about a scientist, an inventor, an artist or a thinker too (Darwin, Marie Curie, Confucius), though they died long ago.'
];

/** How to tell of what people argue over, fairly: from what readers on each side, a complaints editor and a teacher marked down (24 Dec 2026). */
const ARGUED_ADVICE = [
  'What people argue over (two peoples, a war, faith, politics, what is right):',
  '- Say what is settled plainly, with no other side to it (the Holocaust, a warming climate, an election that was counted, what the top court has ruled where whoever asks lives). Then say what the argument turns on, and leave the verdict on right and wrong to whoever watches.',
  '- Give each side the reason it would give first itself, in words its own people would nod at, and its answer to the other\'s best point: as much room, as many reasons and as vivid an example for one as for the other. Whoever refused, objected or voted against something had a reason too: say who they are and what it was.',
  '- Where two sides claim a place, say in a line what history each claim rests on.',
  '- Count alike. If the dead or the homeless of one side have a number, so have the other\'s, each with who counted it; if one side\'s are said to be civilians or children, so are the other\'s where it is so. A number, a vote or a date stands by itself, with no word that makes it large or small.',
  '- Tell it in the order it happened: who struck first at each step, and when people began to flee. No war just "follows", and nobody is said to have left after something they fled before. A list of dates has what befell each people in it, never one people\'s alone.',
  '- Say outright what is proved. Whose count it is belongs to the number alone ("about 1,200 people, by Israel\'s count"), never to the deed, as if it might not have happened. Where somebody is accused of a crime, say whether experts of neither side agree, or doubt it, not only that the accused deny it.',
  '- Name who did a thing: a government, an army, an armed group, never a whole people or faith, nor an armed group as if it spoke for its people.',
  '- Say how it stands now, not only how it began: who holds the land, who governs, what still goes on, and what each side\'s leaders say today, not what they used to. Use the plain word that courts and most countries use for it ("occupied"), and say who disputes it.',
  '- Show them alike too: people for both, never people for one and a sign or a building for the other. Stand them on a plain backdrop, or in the place itself as it is or its map, never in sunshine, somewhere cosy, or a scene that says what their people are like. Nobody begs, sulks or is proved wrong in a bubble, and nobody has a tick, a cross or a warning sign on them. A government is its own flag, by its name ("flag-israel"), or its own building, never another country\'s. A claim on a picture says whose it is ("Israel says: self-defence"), as the sound may be off.',
  '- No title says who wins it, and the last line asks the same of both sides: never one side\'s own question by itself, nor what whoever watches will conclude.'
];

/** What Claude is told about the stage: the one question, the rules, and the library. Built from the library itself, so it never drifts. */
function STAGE_GUIDE(draws) {
  return [
    'Pictures: show what is happening. This is a cartoon, so in every scene something happens that somebody with the sound off would see and understand. Before each picture ask: what is different at the end of this scene from how it began, and who or what did it? Show that on a stage: a place, two or three things, and what one of them does or what becomes of it. Most scenes are a stage. All of it is drawn as big as it fits, so stand things together: two in "left" and "right" or side by side, three in "left", "middle" and "right". "far-left" and "far-right" make everything small, so they are only for whoever comes in from the side, or for a fourth thing.',
    '- Somebody does something: have them do it. They walk up to it (walk), put it on, in or down (put), hand it over or post it (send), pour it, eat it, join it up, push it. "Send them a reading" is you walking to the meter, and the reading flying off to them.',
    '- Something happens to a thing: it happens to the thing itself, as Peter says it. It turns into another (change: put only the thing as it was on the stage, not what it becomes as well, and it becomes `what` as Peter says so), grows, shrinks away, fills (pour), bursts, catches fire (burn), breaks, shakes, spins, beats, crashes into another or lifts off (launch). Rain, snow, leaves, banknotes or confetti fall; steam or smoke rises. Where the question is about a thing that changes, show it change in the scene that says why: "finger" into "wrinkly fingers", or, where only its colour changes, the same thing by each colour, "green banana" into "brown banana", never into itself.',
    '- One thing makes another happen ("so", "because"): both halves in one scene, the cause as he says it and then what it does.',
    '- Two things differ: side by side, and on the same words different things happen to them: the ice on the metal tray becomes a puddle, and the ice on the wooden board stays ice.',
    '- Something travels: send it across (a letter flies from the bank to the house; money from you to the shop).',
    '- Something goes on another thing and stays there: put it on (a cloth on the stain, a plaster on a knee, a helmet on somebody, a lid on a pan), and somebody in bed or in a chair is put there too. Never send it, which flies across and is gone, nor leave it standing beside. Two things are connected by a lead, a rope or a pipe: join them (a red-lead and a black-lead each on its own, where they go to different places). What was put on, joined or stained in one scene still is in the next, until Peter says it is off: have it so there too.',
    '- Something is stopped: block it, and send the thing anyway, so it bounces back off the barrier.',
    '- Two sides fight, someone or something eats, a moon or a planet goes round (orbit), a new thing drops in (arrive), somebody goes (leave), people win (cheer).',
    '- It costs money: the money goes. Banknotes fly from you to them, or savings shrink; and the amount counts up, once, on the thing it belongs to.',
    '- Someone says a word or two: say, in a bubble. Someone rings somebody: a wave from one to the other, and what comes of it.',
    'Signs point at what happens, and are never all that happens: a mark (a tick, a cross, a clock), a pulse, a glow, a count, a meter, a flow of dots, a wave, a pile of coins. A stage where there is nothing but signs, or where things only drop in and stand in a row, is a notice board: give it something from the list above that happens, and then the sign on it if it still needs one. A choice is a tick on the one and a cross on the other, once each has done what makes it right or wrong.',
    'Put somebody in it. People watch people: a reel of nothing but buildings, papers and calendars is a catalogue, and nobody stays for one. In most scenes there is a person, and they do what Peter says or it happens to them: they open it, carry it over, ring up, sit down, get soaked, jump for joy. In a letter, or advice, it is "You", from the first scene to the last: it is your story. In a story it is whoever it happened to, dressed as they were, and they want something: the fox wants the grapes, jumps, and misses. In how a thing works it is somebody using it and seeing what it does. Whoever else is in it is somebody too, dressed for what they do: the judge, the woman from the council, the man at the desk, never only their building. But nobody stands at the side while Peter talks: whoever is there does something in that scene.',
    'What Peter tells them to look at, or says is on the screen, is in that very picture: never "look for two dots in the iron" over an iron with none, nor "the number on the screen" where none is written. If no picture there is has it, say it another way.',
    'Use a card only for what a card is for: a table for what really is a table (a timetable, the lines of a bill, prices, dates), and a letter with more than one amount or date in it has one, once, of two to four short rows, as people find what they must pay and by when at a glance in it; a list for steps in words that nothing can show; a big picture once at most, for the one number the reel turns on.',
    'Keep one cast, and let the place move with the story. The same people all through, so it reads as one story, and each scene where that part of it really happens, by the most exact place in the list: a letter lands at the house-front, money is paid at the post-office-counter or in the bank-hall, a case is heard in the courtroom, somebody is helped in the meeting-room. "home", "outside", "office" and "plain" are only for what happens nowhere better. No place comes in more than two scenes, unless it is the very thing the reel is about, such as a kitchen for a reel about bread: then what is in it changes instead. Reelie, the film reel who presents Pixel Reel, can stand at the side (far-left or far-right) and say a word or two in some scenes; never let Reelie stand for anything else.',
    ...GRAVE_ADVICE,
    ...ARGUED_ADVICE,
    `Words on a stage are labels only: ${STAGE_MAX.label} words at most under a thing, ${STAGE_MAX.say} in a bubble. Never a sentence in a picture: Peter says the sentences.`,
    'In a story of long ago or far away, show only what was there then, places too: a wooden ship, a harbour town of timber houses, a stone mill; never tower blocks, a modern hospital or a car. Confucius teaches by a pagoda, never a Greek temple.',
    'Use a thing only for what it really is: a house is a home, never a computer; a music note is music, never an answer. If the library has nothing that is the thing, name the thing itself: Pixel Reel has thousands more pictures by name, and ' + (draws ? 'draws any it lacks' : 'what it lacks is a plain card with its name') + '. Name it plainly, in one to three words, as a child would ("bee", "honey jar", "wind turbine"), and say what is special about it in its label ("Worker bee"). A label cannot show how a thing is: under a plain grey rock, "Wet stone" reads as a whetstone, and a clean rug labelled "Wine stain" has no wine on it: give the thing its "stain". Where it matters that a thing is wet, hot, broken, burning or lit, show that with a move too: rain falling from it (fall, what rain, on it), steam rising from it, or it breaks, burns or glows. Never a brand or a character, and never a person that way: people are below.',
    'Give every move a "cue": the words Peter says as it happens, copied from "say". The service times the move to them, so the letter flies as Peter says "sends a letter".',
    '',
    `A stage is { "type": "stage", "place", "things", "moves" }:`,
    `- place: where it happens, one of: ${placesTold().map(([name, says]) => `${name} (${says})`).join('; ')}.`,
    `- things: 1 to ${STAGE_MAX.things}, each { "id": a short name of its own, "is": what it is, "spot": ${Object.keys(SPOTS).join(', ')} }, one thing to a spot on the ground, and one more in the air above it with "up": true (a cloud, a letter on its way, a plane). Optional: "label" (${STAGE_MAX.label} words at most), "size": "big" (needs the spots either side clear, and not at either end), "flip": true to face the other way, "stain" (${Object.keys(STAINS).join(', ')}): a patch of it on the thing from the start, in every scene until it is off.`,
    `- People are ${Object.keys(PEOPLE).join(', ')} (person is an outline: anyone at all). A person takes "skin" (${Object.keys(SKINS).join(', ')}), "hair" (${Object.keys(HAIRS).join(', ')}) and "wears", which says what they do: ${Object.entries(WEARS).filter(([, w]) => w).map(([name, w]) => `${name} (${w.says})`).join(', ')}. Show people as who they are: a woman as woman, a man as man, an older person as older-woman or older-man. Set skin and hair only from what you were told; left out, each gets a look of their own, the same in every scene for the same label. When you do not know who someone is, use person, never a man by default.`,
    `- The library, by what things are about: ${Object.entries(THING_GROUPS).map(([group, names]) => `${group}: ${names.map((name) => (ONLY[name] ? `${name} (${ONLY[name]})` : name)).join(', ')}`).join('. ')}. Any icon (below) can stand on a stage too. And reelie. A thing with a note is only that: name any other kind plainly ("computer keyboard", "letter A", "ship's mast", "printing press", "tectonic plate", "greetings card", "river bank").`,
    '- Anything else, by its plain name: "is": "bee", "is": "tea bag", "is": "volcano". One thing a name, not a scene ("bee", not "bees round a hive").',
    `- moves: 1 to ${STAGE_MAX.moves}, in the order they happen, each { "do", "cue", ... }:`,
    ...Object.entries(MOVES).map(([name, m]) => `  - ${name} (${m.needs.join(', ')}): ${m.says}.`),
    `  "who", "on" and "from" are a thing's id; "to" is a thing's id (a spot for walk, a number for count, 0 to 1 for meter); "what" is a thing, named as "is" names one (or rain, snow or confetti, for fall; ${Object.keys(LIQUIDS).join(', ')}, for pour; the id of a thing on the stage, for eat and put; ${Object.keys(LINES).join(', ')}, for join; a person, for change alone); "with" is ${MARKS.join(', ')}.`,
    ''
  ];
}

/** Single scenes for the guide, what is said and what is seen: in each something happens that would be understood with the sound off. */
export const EXAMPLE_SCENES = [
  ['If you are happy with that, you needn\'t do a thing.', { type: 'stage', place: 'home', things: [{ id: 'you', is: 'person', spot: 'left', label: 'You' }, { id: 'chair', is: 'armchair', spot: 'middle' }, { id: 'tea', is: 'mug', spot: 'right' }], moves: [{ do: 'put', what: 'you', on: 'chair', cue: 'happy with that' }, { do: 'rise', on: 'tea', cue: 'needn\'t do' }] }],
  ['Miss one payment, and they can ask for the whole year at once.', { type: 'stage', place: 'house-front', things: [{ id: 'you', is: 'person', spot: 'left', label: 'You' }, { id: 'sum', is: 'bill', spot: 'right', label: 'All of it' }], moves: [{ do: 'fall', what: 'bill', cue: 'the whole year' }, { do: 'shake', who: 'you', again: true, cue: 'at once' }] }],
  ['You have a week to say no. After the nineteenth, it is too late.', { type: 'stage', place: 'post-office-counter', things: [{ id: 'day', is: 'calendar', spot: 'left', label: '12 May' }, { id: 'letter', is: 'letter', spot: 'right', label: 'Your no' }], moves: [{ do: 'change', who: 'day', what: 'calendar', label: '19 May', cue: 'the nineteenth' }, { do: 'burn', on: 'letter', cue: 'too late' }] }],
  ['Cut an onion and it lets out a gas, which gets in your eyes and makes them water.', { type: 'stage', place: 'kitchen', things: [{ id: 'knife', is: 'knife', spot: 'left' }, { id: 'onion', is: 'onion', spot: 'middle' }, { id: 'cook', is: 'man', wears: 'chef', spot: 'right' }], moves: [{ do: 'crash', who: 'knife', to: 'onion', cue: 'Cut an onion' }, { do: 'rise', on: 'onion', cue: 'lets out a gas' }, { do: 'fall', what: 'drop', on: 'cook', cue: 'makes them water' }] }],
  ['The king sent his ships to take the island. A storm got there first.', { type: 'stage', place: 'sea', things: [{ id: 'ship', is: 'sailing ship', spot: 'left', label: 'His fleet' }, { id: 'isle', is: 'island', spot: 'far-right' }], moves: [{ do: 'walk', who: 'ship', to: 'middle', cue: 'sent his ships' }, { do: 'fall', what: 'rain', cue: 'A storm' }, { do: 'break', who: 'ship', cue: 'got there first' }] }],
  ['A bee that has found flowers dances, and the others fly straight to them.', { type: 'stage', place: 'garden', things: [{ id: 'scout', is: 'bee', spot: 'left', up: true }, { id: 'other', is: 'bee', spot: 'middle', up: true }, { id: 'bloom', is: 'sunflower', spot: 'right' }], moves: [{ do: 'shake', who: 'scout', again: true, cue: 'dances' }, { do: 'send', what: 'bee', from: 'other', to: 'bloom', again: true, cue: 'fly straight' }, { do: 'leave', who: 'other', cue: 'to them' }] }],
];

/** What a question's reel says, a scene a line, for the guide: the answer, the cause step by step, a comparison and what follows from it (QUESTION in prompts.mjs), at AIM's length. */
export const EXAMPLE_ANSWER = [
  'Metal feels colder than wood because it pulls heat from your hand faster. Both are just as cold.',
  'Your skin can\'t tell how cold a thing is. It only feels how fast your own heat is leaving.',
  'Your hand is warmer than the kitchen. So when you touch something, heat flows out of you and into it.',
  'Metal sends that heat racing off down the spoon, the way a crowd pours out of a hall with every door open. So your fingers cool quickly.',
  'Wood lets heat out through one narrow door. The bit you touch warms up and stays warm, so your fingers hardly cool.',
  'So metal, which feels colder, melts an ice cube faster than wood does. It\'s just as quick to hand heat over.',
  'Try it tonight with a baking tray and a chopping board. It\'s the ice on the tray that goes first.'
];

/** What is seen over two of those lines, by their numbers, so that a question has pictures to go by, and not a letter's alone: each stage with something that happens to the thing itself. */
export const EXAMPLE_SEEN = [
  [3, { type: 'stage', place: 'kitchen', things: [
    { id: 'hand', is: 'hand', spot: 'left', label: 'Your hand' }, { id: 'spoon', is: 'spoon', spot: 'right', label: 'Cold spoon' }],
  moves: [{ do: 'glow', on: 'hand', cue: 'warmer than the kitchen' }, { do: 'send', what: 'flame', from: 'hand', to: 'spoon', again: true, cue: 'heat flows out' }, { do: 'glow', on: 'spoon', cue: 'into it' }] }],
  [6, { type: 'stage', place: 'kitchen', things: [
    { id: 'metal', is: 'ice-cube', spot: 'left', label: 'On metal' }, { id: 'wood', is: 'ice-cube', spot: 'right', label: 'On wood' }],
  moves: [{ do: 'change', who: 'metal', what: 'puddle', label: 'Gone already', cue: 'melts an ice cube faster' }, { do: 'shake', who: 'wood', cue: 'wood does' }] }]
];

/** A finished reel for the guide, with the stage: one cast and one place, each move on Peter's words. */
export const EXAMPLE_STAGE_REEL = {
  format: REEL_FORMAT,
  title: 'Your gas bill',
  transition: 'wipe',
  scenes: [
    { title: 'Your gas bill', caption: 'You owe £81, and they want a reading.',
      say: 'Your gas bill says you owe eighty one pounds, and it asks you for a meter reading.',
      picture: { type: 'stage', place: 'house-front', things: [
        { id: 'you', is: 'person', spot: 'left', label: 'You' }, { id: 'bill', is: 'bill', spot: 'right', size: 'big' }],
      moves: [{ do: 'arrive', who: 'bill', cue: 'Your gas bill' }, { do: 'count', on: 'bill', to: 81, before: '£', cue: 'you owe' }, { do: 'mark', on: 'bill', with: 'question', cue: 'meter reading' }] } },
    { title: 'It arrives', caption: 'The bill covers three months.',
      say: 'Every three months, the gas company sends you a bill for the gas you used.',
      picture: { type: 'stage', place: 'suburban-street', things: [
        { id: 'home', is: 'house', spot: 'left', label: 'Your home' }, { id: 'gas', is: 'man', wears: 'suit', spot: 'right', label: 'Gas company' }],
      moves: [{ do: 'send', what: 'bill', from: 'gas', to: 'home', cue: 'sends you a bill' }, { do: 'rise', on: 'home', cue: 'the gas you used' }] } },
    { title: 'You owe', caption: 'You paid less than you used.',
      say: 'You paid a hundred and eighty pounds over the three months, but used more gas than that covered.',
      picture: { type: 'stage', place: 'home', things: [
        { id: 'paid', is: 'coins', spot: 'left', label: 'You paid £180' }, { id: 'fire', is: 'fire', spot: 'right', label: 'Gas you used' }],
      moves: [{ do: 'send', what: 'coin', from: 'paid', to: 'fire', again: true, cue: 'You paid' }, { do: 'shrink', who: 'paid', cue: 'used more gas' }, { do: 'count', on: 'fire', to: 81, before: '£', after: ' more', cue: 'than that covered' }] } },
    { title: 'The lines', caption: 'What makes up the bill.',
      say: 'The gas came to two hundred and twenty, the standing charge to twenty nine, and VAT to twelve.',
      picture: { type: 'table', columns: ['What', 'Cost'], rows: [['Gas', '£219.91'], ['Standing charge', '£28.80'], ['VAT', '£12.44']] } },
    { title: 'Read the meter', caption: 'Send a real reading by 20 November.',
      say: 'The reading was a guess. Send them a real one by the twentieth, and the bill is put right.',
      picture: { type: 'stage', place: 'home', things: [
        { id: 'you', is: 'woman', spot: 'left', label: 'You' }, { id: 'meter', is: 'gas-meter', spot: 'middle' },
        { id: 'bill', is: 'bill', spot: 'right', label: 'Your bill' }],
      moves: [{ do: 'mark', on: 'meter', with: 'question', cue: 'was a guess' }, { do: 'send', what: 'document', from: 'meter', to: 'bill', cue: 'a real one' }, { do: 'mark', on: 'bill', with: 'tick', cue: 'put right' }] } },
    { title: 'Talk to them', caption: 'Hard to pay? Ring them.',
      say: 'Finding it hard to pay? Ring them. They can spread the cost, so don\'t wait.',
      picture: { type: 'stage', place: 'meeting-room', things: [
        { id: 'big', is: 'bill', spot: 'left', label: 'All at once' }, { id: 'gas', is: 'man', wears: 'suit', spot: 'right', label: 'Gas company' }],
      moves: [{ do: 'shake', who: 'big', cue: 'hard to pay' }, { do: 'say', who: 'gas', text: 'We can help', cue: 'Ring them' }, { do: 'change', who: 'big', what: 'coins', label: 'Bit by bit', cue: 'spread the cost' }] } }
  ]
};

/**
 * The guide reel_format returns: built from the pictures themselves, so it never drifts. `languages` are the ones besides English that Peter can read here.
 * `draws` says that a picture the bank lacks is drawn while the reel is recorded, as only PIXELREEL_DRAW=1 has it be: a writer told so where nothing is drawn names
 * things nobody has drawn, and gets plain cards (the website's was, from 16 to 24 Dec 2026).
 */
export function formatGuide(languages = [], narrators = [], { pictures: mode = 'stage', usual = 'peter', draws = false } = {}) {
  const UNTOLD = untold(mode), staged = mode !== 'cards';
  const pictures = Object.entries(PICTURES).filter(([type]) => !UNTOLD.includes(type) && type !== 'stage').map(([type, { fields }]) => {
    const then = staged ? null : AS_CARDS[type];
    const list = Object.entries(fields).filter(([key]) => !TIMING.includes(key) && !then?.since.includes(key)).map(([key, kind]) => `${key}${kind.endsWith('?') ? ' (optional)' : ''}`).join(', ');
    return `- ${type}: ${then?.says ?? PICTURE_NOTES[type]} Fields: ${list}.`;
  });
  return [
    `A reel is JSON: { "format": "${REEL_FORMAT}", "title": "...", "scenes": [ ... ] }, and optionally "intro" (shown before Play) and "transition".`,
    `Each scene has "title" (one to three words), "caption" (one short sentence on screen, 12 words at most), "say" (what the narrator says: ${staged ? USUAL.say : 'one or two short sentences, 12 to 25 words'}; leave it out to have the caption read) and "picture".`,
    '',
    'What makes a good reel:',
    ...(staged ? [
      `- It explains one thing properly, in under a minute: usually ${USUAL.scenes} scenes, each ${USUAL.say}. No need to count words: tell it as you would aloud. If the person asks for a number of scenes or a length ("three scenes", "under half a minute"), give them that, not more. A letter, a bill or a page takes no more than that, however long it is, and five scenes where little in it matters. Only where there is truly no more to say is a reel shorter: never pad it.`,
      '- It is one explanation, not a list of facts: one idea a scene, in the order a person needs them, each following from the one before ("so", "because", "but"). Every line tells them something. Leave out lines that only praise the thing ("It is clever"), say what is coming ("Let us see why") or say again what was said.'
    ] : ['- It is short: 5 to 7 scenes, about 40 seconds in all. If the person asks for a number of scenes or a length ("three scenes", "under half a minute"), give them that, not more. One idea a scene, in the order a person needs them. Leave out whatever does not change what they understand or do.']),
    '- It sounds like Peter, the narrator: warm, plain, British, a little dry. Short everyday words, written to be said aloud ("It isn\'t." "That\'s it."). No jargon unless the scene explains it.' + (staged ? ' Whole sentences with every small word left in ("the", "a", "and"), as one person tells another over a cup of tea: never clipped notes, and nothing a friend would not say. Each must make sense heard once, by somebody who cannot go back.' : ''),
    staged ? '- It opens on the answer happening, never on a title card or a word over a sky, for the reel\'s name is on the page already. The first scene is a stage with the very thing asked about on it, big, already doing what the first line says: the leaf going yellow, the ship tipping, the letter landing. It ends on what to do next, or the one thing to remember.'
      : '- It opens on a title picture, and ends on what to do next, or the one thing to remember.',
    `- It is honest: every claim is true to what the person gave you. For money, health or the law, say to check with whoever sent the original.${staged ? ` ${STILL_SO} ${OWN_CASE}` : ''}`,
    ...(staged ? [`- ${EMERGENCY}`] : []),
    '- It keeps private things private. Anyone with the link can watch, so when you explain someone\'s letter, bill or chat, leave out names, addresses and account or reference numbers unless they ask for them.',
    '- Plain dashes, no emoji.',
    `- ${languageAdvice(languages)}`,
    ...(narrators.length ? [`- ${narratorAdvice(narrators, usual)}`] : []),
    '',
    'What to put in, by what you are given:',
    ...(staged ? [QUESTION] : []).concat(Object.values(WHAT_TO_PUT_IN)).map((line) => `- ${line}`),
    '',
    // what a question's reel says, as words alone: the finished reel below is a letter's, and models write what they are shown
    ...(staged ? ['What a reel that answers a question sounds like, its words alone ("Why does metal feel colder than wood?"). Write your own: never use its words or its comparison.', ...EXAMPLE_ANSWER.map((say, i) => `${i + 1}. ${say}`), 'And what is seen over two of its lines:', ...EXAMPLE_SEEN.map(([line, picture]) => `${line}. ${JSON.stringify(picture)}`), ''] : []),
    ...(staged ? STAGE_GUIDE(draws) : []),
    ...(staged ? ['A few scenes, each as Peter says it and as it is seen: in every one something happens that somebody would understand with the sound off. Show yours as plainly, and with pictures of your own:', ...EXAMPLE_SCENES.map(([say, picture]) => `- "${say}" ${JSON.stringify(picture)}`), ''] : []),
    staged ? 'The cards, for what a card is for:' : 'Pictures (give every scene one, and mix them so the reel moves):',
    ...pictures,
    'Icons, by what they are about:',
    ...Object.entries(ICON_GROUPS).map(([group, names]) => `- ${group}: ${names.join(', ')}.`),
    'Pick the icon that means the thing, and keep labels to two or three words. If no icon means it, do not make one stand for it: use a list, a table or a sprite instead.',
    PEOPLE_ADVICE,
    'The pictures are timed to the voice for you. Label the items of a list, icons, flow or compare with words the narrator says, in the order they are said, and each one arrives as it is spoken. A table\'s rows do the same: say them in order, naming what is in each.',
    `A table is for what is set out in rows and columns: a timetable, a bill, prices, dates, opening hours. "rows" is 1 to ${TABLE_MAX.rows} rows, each a list of ${TABLE_MAX.minCols} to ${TABLE_MAX.cols} short cells, every row the same length, such as [["High Street", "9:05"], ["Station", "9:20"]]; "columns" gives a heading for each column. Keep a cell to a word or two, a time or an amount. Do not make icons stand for days, times or amounts: put them in a table.`,
    // a letter's web address split over two rows ("example-council.gov.uk", then "/pay") sends a reader to the wrong page; the cards keep what they were told (test/fixtures/cards-told.json)
    ...(staged ? [`A web address longer than a cell (${TABLE_MAX.cell} characters) goes whole in the scene's caption, and its cell just says where ("Website"): never split one address over two cells or rows.`] : []),
    'In a title or big picture, keep "text" short: a word or two in capitals, or a number. A big picture is for the one number or word the whole reel turns on (the amount to pay, the date): use it once at most, where that number is said, and not as the usual second scene.',
    'A sprite is drawn from rows of letters, one a pixel: k black, w white, r red, g green, b blue, y yellow, o orange, p purple, t teal, s S d skin (light, medium, deep), n brown, e grey, c cream, B R N G darker blue, red, brown, green, and . see-through. ' +
      'Draw one only to show the thing itself (the numbers on a meter, a volcano, someone doing what the reel is about), 12 to 24 pixels across, outlined in k, with every row the same length. If nobody would know what it is, use icons instead. ' +
      'A person in a sprite is drawn as the people icons are: who they are at a glance (a woman as a woman, such as with longer hair or a dress), and their skin and hair as you were told, or a mix when you were not.',
    '',
    'Transitions: cut (default), fade, dissolve, wipe, slide, blinds, iris, flash, star. One for the whole reel is plenty.',
    'To change a reel, call make_reel again with the whole reel and "improves" set to the earlier reel\'s id or link. Lines left word for word as they were keep their recordings, so change only what was asked for. For a reel from another chat, where you have only its link, get_reel gives its scenes.',
    `Limits here: at most ${LIMITS.scenes} scenes, ${LIMITS.sayWords} spoken words and ${LIMITS.captionChars} caption characters a scene, ${LIMITS.listItems} items in a picture, under ${LIMITS.minutes} minutes in all, and no images from elsewhere.`,
    'Reels are unlisted: only people with the link can watch. Each is kept until whoever made it deletes it.',
    '',
    'A finished reel, to show the shape and the voice (write your own; do not copy its words):',
    staged ? exampleJson(EXAMPLE_STAGE_REEL) : exampleJson()
  ].join('\n');
}

const text = (str) => ({ content: [{ type: 'text', text: str }] });
const failure = (str) => ({ ...text(str), isError: true });

/** The links for a reel. */
const links = (baseUrl, id) => ({ watch: `${baseUrl}/r/${id}`, video: `${baseUrl}/r/${id}/video.mp4` });

/** A tool result that says `words`, and carries `data` for clients that read data: some show Claude only that, so the words go in it too. */
/**
 * What a tool's result says of a reel, of all that its status keeps. Whoever has its link may ask after it, so only what is named here
 * is told: never where it was made from (madeOf in daybook.mjs), what was asked for, or which reel it was made from, whose own link
 * that would be (real-life F35, 24 Dec 2026).
 */
const TOLD = ['id', 'title', 'state', 'scenes', 'seconds', 'created', 'language', 'narrator', 'lines', 'recorded', 'kept', 'drawing', 'video', 'topic', 'missing', 'changed', 'key'];
const toldOf = (status) => ({ ...Object.fromEntries(TOLD.filter((name) => status[name] !== undefined).map((name) => [name, status[name]])), ...(status.state === 'failed' ? { error: whyNot(status) } : {}) });
const told = (words, data) => ({ ...text(words), structuredContent: { ...data, message: words } });

/** "1 scene" or "6 scenes". */
const scenesOf = (count) => `${count} ${count === 1 ? 'scene' : 'scenes'}`;

/** What is said of the reel another is a change to, while it is there: as the new one is made, and again as that is deleted. */
const stillUp = (earlier, baseUrl) => `The earlier reel, "${earlier.title}", is still at its own link, ${links(baseUrl, earlier.id).watch}. delete_reel removes it, with its own key, if the person no longer wants it.`;

/** Names as a sentence has them, as somebody writes them: "nectar drop, moon base or wyvern". */
const either = (names) => [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' or ').replaceAll('-', ' ');

/**
 * What is said of the things a reel names that there is no picture of (`lacks`, Reels.create), which are not drawn while anybody waits:
 * the guide said they were, and a reel of a wyvern came back with a dragon in it, or a card, and nobody was told (24 Dec 2026).
 */
function lackSays({ cards, standIns, places }) {
  return [
    cards.length && `There is no picture of ${either(cards)} yet, so a plain card with its name stands ${cards.length > 1 ? 'for each' : 'there'}.`,
    ...Object.entries(standIns).map(([name, picture]) => `In place of ${either([name])} is the nearest there is, ${either([picture])}.`),
    places.length && `There is no place called ${either(places)}, so that stage is plain.`,
    'Tell the person only if it matters to what the reel explains.'
  ].filter(Boolean).join(' ');
}

/** A reel's status in plain words, with its links, as a tool result; and, as it is made, the `earlier` one it is a change to, and whatever `also` was asked and is not so. While only Peter can read (`rests`, Reels.voiceEmpty) nobody else's voice is promised. */
function describe(status, baseUrl, { earlier = null, also = [], rests = false } = {}) {
  const { watch, video } = links(baseUrl, status.id);
  const about = `${scenesOf(status.scenes)}, about ${clockTime(status.seconds * 1000)}${status.language ? `, in ${languageName(status.language)}` : ''}`;
  // what is being done, which Claude passes on to the person, as their reel's page says it: its voice added, a narrator's
  // they chose by name; "Peter is recording" named someone they never met, and a storyteller recording was a real person
  // reading their text to a fresh marker (16 Dec 2026)
  const voice = status.narrator && !rests ? `${languageName(status.narrator)}'s voice` : 'its voice';
  // no sooner than is so: in another language its first lines are half a minute's work, and with others before it nobody can say, where all were told "within seconds" (25 Dec 2026)
  const where = `in the chat where the player shows or at ${watch}`;
  const plays = `It can be played ${status.language && !(status.recorded > 0) ? 'in about half a minute' : 'within seconds'}, ${where}, while the rest is recorded.`;
  const inTurn = `It plays by itself, ${where}, once its turn comes and its first lines are read.`;
  const said = {
    writing: `"${status.title}" is still being written. It plays by itself at ${watch}, as soon as it is written and its first lines are recorded.`,
    queued: `"${status.title}" is made (${about}) and waiting its turn: another reel is being recorded first. ${inTurn}\n${HAND_OVER} There is no need to check on it.`,
    recording: `"${status.title}" is made (${about}) and ${voice} is being added now${status.lines ? ` (${status.recorded} of ${status.lines} lines done)` : ''}. ${plays}\n${HAND_OVER} There is no need to check on it.`,
    ready: `"${status.title}" is ready: ${scenesOf(status.scenes)}, ${clockTime(status.seconds * 1000)}${status.language ? `, in ${languageName(status.language)}` : ''}${status.narrator ? `, read by ${languageName(status.narrator)}` : ''}. Watch it at ${watch}\n${HAND_OVER}`,
    failed: `"${status.title}" could not be made. ${whyNot(status) ?? ''}`.trim()
  }[status.state];
  const kept = status.kept && status.state !== 'ready' && status.state !== 'failed'
    ? `\n${status.kept} of its lines keep their recordings from the earlier reel, so it will be ready sooner.` : '';
  // said whatever was kept: a private letter's reel put in simpler words was deleted, "gone", and the first was still up (24 Dec 2026)
  const before = earlier ? `\n${stillUp(earlier, baseUrl)}` : '';
  const extra = status.state === 'ready' && status.video === 'ready' ? ` The video is at ${video}` : '';
  const others = [status.state === 'ready' && status.stoodFor && `${languageName(status.stoodFor)}'s voice could not be had when it was recorded, so Peter read it.`, ...also].filter(Boolean).map((line) => `\n${line}`).join('');
  // its delete key, only when it is made: nobody is ever told it again
  const key = status.key ? `; its delete key, for delete_reel, is ${status.key}` : '';
  return told(said + kept + before + extra + others + `\n(reel id ${status.id}${key}; kept until whoever made it deletes it, and only people with the link can watch.)`,
    { ...toldOf(status), watch, ...(status.video === 'ready' ? { video } : {}) });
}

/**
 * An MCP server for `reels` (a Reels), giving links on `baseUrl` (such as https://pixelreel.example).
 * `limits` ({ reels, videos, looks }, each a RateLimit) count what `client` (the caller's address) asks for. `reads(name)` is told of a lasting page about to be
 * played in the chat, to have what nobody has read of it read.
 */
export function createMcpServer({ reels, baseUrl, client = 'local', limits = null, money = null, till = false, reads = null, version = '0.1.0', log = (line) => console.error(line) }) {
  const { Server, CallToolRequestSchema, GetPromptRequestSchema, ListPromptsRequestSchema, ListResourcesRequestSchema, ListToolsRequestSchema, ReadResourceRequestSchema } = connector();
  const art = `${baseUrl}/site/art`;
  const server = new Server(
    {
      name: 'pixelreel', title: 'Pixel Reel', version, websiteUrl: baseUrl,
      description: 'Turns anything wordy into a short pixel-art cartoon, read aloud by a warm recorded narrator: for anyone who would rather watch than read.',
      icons: [{ src: INLINE_ICON, mimeType: 'image/png', sizes: ['128x128'] }, { src: `${art}/icon-192.png`, mimeType: 'image/png', sizes: ['192x192'] }, { src: `${art}/icon-512.png`, mimeType: 'image/png', sizes: ['512x512'] }]
    },
    {
      capabilities: { tools: {}, resources: {}, prompts: {} },
      instructions: `Pixel Reel makes short pixel-art explainers, read aloud by a warm recorded British narrator. ${WHEN} ` +
        `Write the reel with make_reel; reel_format has the full guide. ${HAND_OVER}`
    }
  );
  const languages = reels.languages ?? [], narrators = reels.narrators ?? [], pictures = reels.pictures ?? 'stage', usual = reels.usual ?? 'peter';
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolList(languages, narrators, { pictures, usual }) }));
  server.setRequestHandler(ListPromptsRequestSchema, async () => ({ prompts: promptList({ narrators, languages, usual }) }));
  server.setRequestHandler(GetPromptRequestSchema, async ({ params }) => {
    const prompt = promptMessages(params.name, params.arguments, { narrators, languages, usual });
    if (!prompt) throw new Error(`There is no prompt called ${params.name}`);
    return prompt;
  });
  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [{ uri: PLAYER_URI, name: 'player', title: 'Pixel Reel player', description: 'Plays a reel inside the chat.', mimeType: APP_MIME }]
  }));
  server.setRequestHandler(ReadResourceRequestSchema, async ({ params }) => {
    if (params.uri !== PLAYER_URI) throw new Error(`There is no resource ${params.uri}`);
    const origin = new URL(baseUrl).origin;
    return {
      contents: [{
        uri: PLAYER_URI,
        mimeType: APP_MIME,
        text: playerHtml(baseUrl),
        // it may ask the service whether a reel is ready, and play its recordings; nothing else
        _meta: { ui: { csp: { connectDomains: [origin], resourceDomains: [origin] }, prefersBorder: false } }
      }]
    };
  });
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
      return await callTool(request);
    } catch (err) {
      // never a bare "Internal error": say what happened and what to do, and keep the detail for the log
      log(`mcp: ${request.params?.name}: ${err.stack ?? err}`);
      return failure('Something went wrong on Pixel Reel\'s side, so this was not done. Try again in a minute. If it keeps happening, Pixel Reel may be down for a while.');
    }
  });
  /**
   * The arguments of make_reel, with a reel sent whole under "reel" (a JSON string, or an object)
   * taken as if it were sent as the arguments themselves: Claude sends it so when the tool's
   * schema was not yet in front of it (a chat with many connectors loads them as it needs them),
   * and a reel has no field called "reel" to mistake it for.
   */
  function unwrapped(args) {
    if (!('reel' in args) || 'scenes' in args) return args;
    const { reel, ...rest } = args;
    let given = reel;
    if (typeof given === 'string') {
      try { given = JSON.parse(given); } catch { return args; }
    }
    return given && typeof given === 'object' && !Array.isArray(given) ? { ...given, ...rest } : args;
  }
  /** The reel that the one of `status` is a change to, while it is still there. One that cannot be looked up is not named: what was asked for is done by then, and must never be said to have failed. */
  const earlierOf = async (status) => (status?.earlier ? reels.status(status.earlier).catch(() => null) : null);
  async function callTool({ params }) {
    const args = params.arguments ?? {};
    const id = reelId(args.id);   // the tools that take a reel take its id or its link
    switch (params.name) {
      case 'reel_format':
        return text(formatGuide(languages, narrators, { pictures, usual, draws: Boolean(reels.drawer) }));
      case 'make_reel': {
        const refused = limits?.reels.check(client);
        if (refused) return failure(`No more reels for now. ${refused}`);
        // counted before anything is waited for, or thirty asked for at one moment all pass the check; and taken back where no reel is made
        const counted = limits?.reels.count(client), back = () => limits?.reels.undo(counted);
        // and a look for its pictures, which is paid for whether or not a reel comes of it: past so many that none came of, a reel has to be right before they are looked for
        const sure = Boolean(limits?.looks?.check(client)), look = sure ? undefined : limits?.looks?.count(client);
        let held = null, wasted = false;
        try {
          // its voice and pictures are paid for, so what reading its words costs is held against the day's safety stop where there is one (money.mjs)
          held = money ? await money.hold(voiceHold(unwrapped(args).scenes)) : null;
          if (held?.refused) {
            back();
            return failure(held.refused === 'stop' ? dayFullSays(money.now()) : 'Pixel Reel is busy. Try again in a minute.');
          }
          // every reel made here is in the one format, so one that does not say is not sent back for it
          // not part of the reel: which earlier reel this one is a change to, the language it is in, and who reads it
          const { improves, language, narrator, ...reel } = unwrapped(args);
          // with the stage, the things Claude wished the library had: not part of the reel, and kept for the weekly sheet
          // and what it is about (TOPICS in daybook.mjs), for the day book and for counting
          const wishes = pictures === 'cards' ? null : reel.wishes, topic = pictures === 'cards' ? null : reel.topic;
          if (pictures !== 'cards') { delete reel.wishes; delete reel.topic; }
          const word = (value) => (typeof value === 'string' ? value : null);
          const from = word(improves) && reelId(improves), who = word(narrator)?.trim().toLowerCase();
          const made = await reels.create(await withExamples(reel.format === undefined ? { format: REEL_FORMAT, ...reel } : reel, reels.bank),
            { improves: from, language: typeof language === 'string' ? languageNamed(language) : null, narrator: who, wishes, topic: word(topic), owned: true, sure });
          if (held) money.bind(held.ticket, made.id);
          // whatever was asked and is not so, said as it is made: nobody looks for what they were never told is missing
          const earlier = await earlierOf(made), also = [
            who && who !== 'peter' && !made.narrator && `${languageName(who)} reads English only, so Peter reads this one. Tell the person so.`,
            earlier?.language && !made.language && `The earlier reel is in ${languageName(earlier.language)}, and this one names no language, so it is read as English. If it is in ${languageName(earlier.language)} too, send it again with "language" set.`,
            from && !made.earlier && `The reel it was to change, ${from}, is not there, so this is a new one.`,
            made.lacks && lackSays(made.lacks)
          ].filter(Boolean);
          return describe(made, baseUrl, { earlier, also, rests: reels.voiceEmpty === true });
        } catch (err) {
          back();   // only a reel that is made counts: one sent back to be fixed does not
          if (held) money.end(held.ticket);
          wasted = err?.looked === true;
          if (err instanceof ReelError) return failure(`This reel has problems. Fix them all, then call make_reel again:\n- ${err.problems.join('\n- ')}${sure ? `\n${SURE_SAYS}` : ''}`);
          if (err instanceof BusyError) return failure(err.message);
          throw err;
        } finally {
          if (look && !wasted) limits.looks.undo(look);
        }
      }
      case 'get_reel': {
        const example = exampleOf(args.id);
        if (example) {
          const reel = asWritten(exampleReel(example, till));
          // begun before the chat's player asks for it; a store that is slow to answer is not waited for
          if (LASTING.includes(example)) await Promise.race([reads?.(example), new Promise((ok) => { setTimeout(ok, READS_MS).unref(); })]);
          return told(`"${reel.title}" is one of Pixel Reel's own examples, at ${baseUrl}/watch/${example}. It cannot be changed, but its scenes can start a new reel: send them to make_reel with your changes (without "improves")${unpictured(reel)}:\n${JSON.stringify(reel)}`,
            { example, title: reel.title, watch: `${baseUrl}/watch/${example}`, reel });   // the player in the chat plays it by its name
        }
        const status = await reels.status(id);
        if (!status) return failure(`There is no reel with the id "${id}". It may have been deleted.`);
        const result = describe(status, baseUrl, { rests: reels.voiceEmpty === true }), raw = status.scenes ? await reels.written(id) : null;
        if (!raw) return result;
        // but not the last line the service puts on one of the website's ("Checked on 24 December 2026. From: GOV.UK."), which nothing sent back here has been
        // its scenes too, so a reel from another chat can be changed: Claude has only its link to go on there
        // with the language they are in and who reads them, which are not part of the reel and which its scenes alone do not say: sent
        // again without, a French reel was read by an English voice (24 Dec 2026). Not the usual narrator, who reads unless one is named
        const asked = status.stoodFor ?? status.narrator, reader = narrators.length && !status.language ? asked ?? 'peter' : asked;
        const reel = { ...asWritten(unchecked(raw, status.checked, status.language ?? 'english')), ...(status.language ? { language: status.language } : {}), ...(reader && reader !== usual && [...narrators, 'peter'].includes(reader) ? { narrator: reader } : {}) };
        const words = `${result.content[0].text}\nTo change it, send these scenes to make_reel with your changes and "improves": "${id}"${unpictured(reel)}:\n${JSON.stringify(reel)}`;
        return told(words, { ...result.structuredContent, reel });
      }
      case 'get_reel_video': {
        const example = exampleOf(args.id);
        if (example) return failure(`"${exampleReel(example).title}" is one of Pixel Reel's own examples, at ${baseUrl}/watch/${example}, and it has no video. For one, make a reel from its scenes (get_reel gives them), then ask for that reel's video.`);
        const before = await reels.status(id);
        if (before?.state === 'ready' && (before.video === 'none' || before.video === 'failed')) {
          const refused = limits?.videos.hit(client);
          if (refused) return failure(`No more videos for now. ${refused}`);
        }
        const status = await reels.requestVideo(id);
        if (!status) return failure(`There is no reel with the id "${id}".`);
        if (status.state === 'failed') return failure(`"${status.title}" could not be made, so it has no video.`);
        if (status.state !== 'ready') return text(`"${status.title}" is still being recorded. Ask for the video once it is ready.`);
        if (status.video === 'ready') return told(`The video of "${status.title}" is ready: ${links(baseUrl, status.id).video}`, { id: status.id, video: links(baseUrl, status.id).video });
        if (before.video === 'failed') return text(`The video of "${status.title}" could not be made last time, so it is being tried again. It takes about a minute; ask once more for the link, and if it still is not there, tell the person. The reel itself plays at ${links(baseUrl, status.id).watch}`);
        return text(`The video of "${status.title}" is being made. It takes about a minute; ask again for the link.`);
      }
      case 'delete_reel': {
        const example = exampleOf(args.id);
        if (example) return failure(`"${exampleReel(example).title}" is one of Pixel Reel's own examples, at ${baseUrl}/watch/${example}. It is part of the website, so it cannot be deleted.`);
        // having a reel's link is enough to watch it, never to delete it: only the key its maker was given will do
        if (await reels.owns(id, args.key)) {
          const status = await reels.status(id);
          await reels.remove(id);
          const earlier = await earlierOf(status);
          return text(`Deleted. Its links no longer work. Pixel Reel's last spare copy of it, its recordings and its video goes 7 days later.${earlier ? `\n${stillUp(earlier, baseUrl)}` : ''}`);
        }
        const status = await reels.status(id);
        if (!status) return failure(`There is no reel with the id "${id}".`);
        return failure(`Only whoever made "${status.title}" can delete it, with the key make_reel gave them, and that is not it. It has not been deleted. ${NO_KEY}`);
      }
      default:
        return failure(`There is no tool called ${params.name}.`);
    }
  }
  return server;
}
