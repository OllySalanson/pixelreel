// The stage: a ready-made picture that shows something happening, not a sign for it. A place,
// a few things standing in it, and moves between them, each move landing on the words the
// narrator says: a letter flies from the bank to the house, a barrier rises, coins pile up.
// Plain data, like every other picture, so it is checked before it is played and nothing in
// it ever runs. Pure: no DOM. pictures.js draws it and checks it; pacing.mjs times its moves.
import { ICONS } from './icons.js';
import { PEOPLE, personRows, THINGS, WEARS } from './library.js';
import { PALETTE } from './palette.js';

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const INK = '#1a1a1a', CREAM = '#ebeac5', LIGHT = '#fdf6e3', GOLD = '#ffcc4d', TEAL = '#55d6be';
const RED = '#d63a3a', GREEN = '#3fa34d', NAVY = '#13203a';

/** Where the ground is, in picture pixels: things stand on it, and their labels sit under it. */
export const GROUND = 146;
/** Where a thing in the air has its feet. */
export const AIR = 62;

/** The places a stage can be, and what each is like, for whoever chooses one. */
export const PLACES = {
  home: 'Indoors at home: a wall, a window and a wooden floor.',
  office: 'An office: a big window over the town, and a carpet.',
  surgery: 'A doctors\u2019 surgery or a hospital: a pale wall with a red cross, and a clean floor.',
  shop: 'Inside a shop: shelves of goods along the back.',
  school: 'A classroom: a blackboard and a wooden floor.',
  kitchen: 'A kitchen: tiles, cupboards and a worktop along the back.',
  bedroom: 'A bedroom at night: a window with the moon, and a rug.',
  cafe: 'A cafe: a counter, a menu board and a striped awning.',
  park: 'A park: trees, a path and a bench along the back.',
  festival: 'A festival field: tents, flags and a stage far off, at dusk.',
  station: 'A railway station: the platform edge, a clock and a train shelter.',
  outside: 'Outdoors by day: sky, sun and green hills.',
  street: 'A street by day: houses along the back and a pavement.',
  night: 'Outdoors at night: stars, a moon and dark hills.',
  sea: 'The seaside: sky, a strip of sand and the sea.',
  plain: 'A plain dark blue, for things that have no place.'
};

/**
 * A place a reel brings of its own, from the picture bank (docs/bank.md): a drawing as big as the
 * whole picture, at the one pixel size (three picture pixels to one of its own), drawn behind
 * the things. Its first column and row sit just off the picture's edge, so its row 49 starts on
 * the ground (GROUND) and its row 21 where a thing in the air has its feet (AIR).
 */
export const PLACE_SIZE = { cols: 107, rows: 61, scale: 3, x: -1, y: -1 };

/** True for one of a reel's own drawings that is a place: as big as the whole picture (PLACE_SIZE), not a thing. */
export const isPlaceDrawing = (d) => isPlain(d) && Array.isArray(d.rows) && d.rows.length === PLACE_SIZE.rows && d.rows.every((r) => typeof r === 'string' && r.length === PLACE_SIZE.cols);

/** The reel's own drawings that are things, by name: those that are places (isPlaceDrawing) left out. */
const thingsOf = (drawn) => Object.fromEntries(Object.entries(drawn).filter(([, d]) => !isPlaceDrawing(d)));

/** True for a place a stage can be: one of PLACES, or one of the reel's own drawings that is a place. */
export const isPlaceName = (name, drawn = {}) => typeof name === 'string' && (Object.hasOwn(PLACES, name) || (Object.hasOwn(drawn, name) && isPlaceDrawing(drawn[name])));

/** The spots a thing can stand in, left to right, and their middles. */
export const SPOTS = { 'far-left': 36, left: 98, middle: 160, right: 222, 'far-right': 284 };
const SPOT_NAMES = Object.keys(SPOTS);
const SPOT_WIDTH = 62;
/** How far two things side by side may run into each other, in picture pixels, before it shows. */
const OVERLAP = 6;

/** How big a thing is drawn: picture pixels to one of its drawing's. One size of pixel throughout, and a big thing a little bigger. */
export const SIZES = { medium: 3, big: 4 };

/** The cast who come back in every reel: Reelie, the film reel who presents. The people are in the library (woman, man, ...). */
export const CAST = ['reelie'];

/** What each move shows, and what it takes, for whoever writes a stage (and for the checks). */
export const MOVES = {
  arrive: { says: 'a thing drops in: it is not there until now', needs: ['who'] },
  send: { says: 'something small flies from one thing to another: a letter, money, a message (again: true sends it again and again)', needs: ['what', 'from', 'to'] },
  flow: { says: 'a steady stream of dots from one thing to another: power, data or money moving all the time', needs: ['from', 'to'] },
  wave: { says: 'a sound wave from one thing to another: a voice, a call', needs: ['from', 'to'] },
  block: { says: 'a red barrier rises between two things: nothing passes, and anything sent between them bounces back', needs: ['from', 'to'] },
  pile: { says: 'coins pile up beside a thing, as many as count (1 to 10): what it costs, small or tall', needs: ['on', 'count'] },
  meter: { says: 'a bar over a thing fills to `to` (0 to 1): waiting, progress, how full', needs: ['on'] },
  count: { says: 'a number over a thing counts up to `to`, with `before` (such as £) and `after` (such as " days")', needs: ['on', 'to'] },
  mark: { says: 'a badge pops up on a thing: tick, cross, question, warning, lock, clock, heart or star', needs: ['on', 'with'] },
  pulse: { says: 'rings spread out from a thing: it is ringing, working, switched on', needs: ['on'] },
  say: { says: 'a speech bubble over a thing, four words at most', needs: ['who', 'text'] },
  walk: { says: 'a thing walks to a free spot (or one whose thing has left)', needs: ['who', 'to'] },
  leave: { says: 'a thing fades away', needs: ['who'] },
  // what happens to a thing, or across the whole stage: the events
  fall: { says: 'many of `what` fall from the sky, or from `on` (a cloud, a tree), until the scene ends: rain, snow or confetti (what: rain, snow, confetti), leaves (leaf), money (banknote)', needs: ['what'] },
  rise: { says: 'puffs of steam or smoke rise from a thing until the scene ends: a kettle boils, a chimney smokes, water evaporates; with `what`, that rises instead (bubble, music note)', needs: ['on'] },
  grow: { says: 'a thing grows up from nothing to its full size: a plant, a tree, a new building (it is not there until now)', needs: ['who'] },
  shrink: { says: 'a thing shrinks away to nothing: ice melting, a candle burning down, savings running out', needs: ['who'] },
  burst: { says: 'a thing bursts with a flash and a bang: a firework, a volcano erupting, an explosion; with `what`, it throws that out (water drops for a splash); again: true for one burst after another', needs: ['on'] },
  launch: { says: 'a thing lifts off and flies up out of the picture: a rocket on its fire and smoke, a plane taking off', needs: ['who'] },
  burn: { says: 'flames catch on a thing and burn until the scene ends: a house on fire, paper catching light, a campfire', needs: ['on'] },
  break: { says: 'a thing cracks and falls to pieces: a glass smashing, a window breaking, a screen cracking', needs: ['who'] },
  shake: { says: 'a thing shakes hard: an earthquake, a sneeze, a cough, a phone buzzing; again: true shakes it again and again', needs: ['who'] },
  crash: { says: 'a thing rushes into another with a bang, and both shake: a car crash, a collision, a tackle', needs: ['who', 'to'] },
  glow: { says: 'a thing lights up and shines until the scene ends: a bulb coming on, a lamp, a bright idea', needs: ['on'] },
  spin: { says: 'a thing turns round and round until the scene ends: a wheel, a gear, a fan, the Earth', needs: ['who'] },
  beat: { says: 'a thing throbs, bigger and smaller, until the scene ends: a heart beating', needs: ['who'] },
  cheer: { says: 'a thing jumps for joy, with stars over it, until the scene ends: someone winning, a crowd cheering (leave out who and every person on the stage cheers)', needs: [] }
};
/** The moves that bring a thing in (it is not there before), and those that take it away (it is not there after). */
export const BRINGS = new Set(['arrive', 'grow']);
export const TAKES = new Set(['leave', 'shrink', 'launch']);
/** What falls as the weather does, drawn as the weather is rather than as a picture: rain, snow and confetti, by the names a reel may give them. */
export const WEATHER = {
  rain: ['rain', 'raindrop', 'raindrops', 'rain-drop', 'rain-drops', 'water-drop', 'drop', 'droplet', 'drops'],
  snow: ['snow', 'snowflake', 'snowflakes', 'snow-flake', 'snow-flakes'],
  confetti: ['confetti']
};
/** The weather `name` falls as (rain, snow or confetti), however it is written, or null for anything else. */
export const weatherOf = (name) => {
  const plain = typeof name === 'string' ? name.trim().toLowerCase().replace(/[\s_]+/g, '-') : '';
  return Object.keys(WEATHER).find((kind) => WEATHER[kind].includes(plain)) ?? null;
};
/** The badges a mark can be. */
export const MARKS = ['tick', 'cross', 'question', 'warning', 'lock', 'clock', 'heart', 'star'];

/** The most things and moves a stage can have, the most words in a label and a bubble. */
export const STAGE_MAX = { things: 6, moves: 6, label: 3, say: 4, coins: 10 };

/** How long after the one before a move comes, when nobody has said when (the service sets `at` from the voice). */
const EVERY = 1.6, FIRST = 0.8;

const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/**
 * True for a name a thing can be: one of the cast, a person or a thing in the library, an icon,
 * or one of the reel's own drawings (`drawn`, the reel's "drawings" by name) that is not a place.
 */
export const isThingName = (name, drawn = {}) => CAST.includes(name) || Object.hasOwn(PEOPLE, name) || Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name) || (Object.hasOwn(drawn, name) && !isPlaceDrawing(drawn[name]));

/** How many letters must be added, dropped, changed or swapped with the next to make one word the other. */
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * The name the stage knows that `name` was most likely meant to be ("Kettles", "piggy bank",
 * "kettel": kettle, piggy-bank), or null when none is close.
 */
export function nearestThing(name, drawn = {}) {
  if (typeof name !== 'string') return null;
  const names = [...CAST, ...Object.keys(PEOPLE), ...Object.keys(THINGS), ...Object.keys(ICONS), ...Object.keys(thingsOf(drawn))];
  const plain = name.trim().toLowerCase().replace(/[\s_]+/g, '-');
  for (const tried of [plain, plain.replace(/e?s$/, ''), plain.replace(/s$/, '')]) if (names.includes(tried)) return tried;
  if (plain.length < 4) return null;
  let best = null, bestDistance = plain.length < 7 ? 2 : 3;
  for (const known of names) {
    const distance = editDistance(plain, known);
    if (distance < bestDistance) { best = known; bestDistance = distance; }
  }
  return best;
}

/**
 * The rows a thing is drawn from: the reel's own drawing of that name (`drawn`), or else the
 * library's, or the icon of that name. A reel that brings a drawing means it, so its own comes first.
 */
export function drawingOf(name, drawn = {}) {
  if (Object.hasOwn(drawn, name)) return isPlaceDrawing(drawn[name]) ? null : drawn[name];
  return PEOPLE[name] ?? THINGS[name] ?? (Object.hasOwn(ICONS, name) ? { rows: ICONS[name] } : null);
}

/** What a thing on a stage is drawn from: a person dressed as they are, or the reel's own drawing, the library's, or an icon's. */
const drawingFor = (th, drawn) => (Object.hasOwn(PEOPLE, th.is) ? { rows: personRows(th.is, th.wears ?? null) } : drawingOf(th.is, drawn));

/** How wide a thing is drawn, in picture pixels: 0 for one that cannot be drawn. */
export function thingWidth(th, drawn = {}) {
  const sc = SIZES[th.size] ?? SIZES.medium;
  if (CAST.includes(th.is)) return 14 * sc;
  const drawing = Array.isArray(th.rows) ? { rows: th.rows } : isThingName(th.is, drawn) ? drawingFor(th, drawn) : null;
  return drawing ? Math.max(0, ...drawing.rows.map((r) => String(r).length)) * sc : 0;
}

/**
 * The things on a stage that run into each other, as [left, right] pairs: things side by side
 * may be wide (a house, a bus), so long as they do not. Things in the air pass over those on
 * the ground; a thing with no spot is left out, for the checks to name.
 */
export function crowded(things, drawn = {}) {
  const placed = things.filter((th) => isPlain(th) && Object.hasOwn(SPOTS, th.spot))
    .map((th) => ({ layer: th.up ? 'air' : 'ground', x: SPOTS[th.spot], w: thingWidth(th, drawn), th }));
  const pairs = [];
  for (const a of placed) {
    for (const b of placed) {
      if (a.layer === b.layer && a.x < b.x && (a.w + b.w) / 2 > b.x - a.x + OVERLAP) pairs.push([a.th, b.th]);
    }
  }
  return pairs;
}

/** The keys a thing and each move may have. */
const THING_KEYS = ['id', 'is', 'rows', 'colours', 'spot', 'up', 'size', 'label', 'flip', 'skin', 'hair', 'wears'];

/** The most rows, and letters in a row, of a thing a reel draws itself. */
export const OWN_MAX = { rows: 24, cols: 24 };

/**
 * A reel's own named drawings (its "drawings"): the most rows and letters in a row of one, which
 * is as big as the library's own are drawn, how many a reel may carry, and how many of those
 * may be places (PLACE_SIZE), which are far bigger.
 */
export const DRAWN_MAX = { rows: 26, cols: 30, count: 24, places: 4 };

/** A name one of a reel's own drawings can have: as the library's are, small letters, numbers and dashes. */
const DRAWN_NAME = /^[a-z][a-z0-9-]{0,39}$/;

/** What a thing on a stage is drawn from: the thing's own rows, or the reel's drawing of that name, the library's or an icon's. */
const thingDrawing = (th, drawn) => (Array.isArray(th.rows) ? { rows: th.rows, colours: th.colours ?? null } : drawingFor(th, drawn));
const MOVE_KEYS = ['do', 'cue', 'at', 'who', 'what', 'from', 'to', 'on', 'count', 'with', 'text', 'before', 'after', 'again'];

/**
 * Everything wrong with a stage picture, as messages for whoever wrote it, beyond its being an
 * object: [] when it can be played. `looks` checks a person's skin and hair (pictures.js), and
 * `drawn` is the reel's own drawings by name, which a thing may be and a move may send.
 */
export function stageProblems(p, looks = () => [], drawn = {}) {
  const own = Object.keys(thingsOf(drawn)), places = Object.keys(drawn).filter((name) => isPlaceDrawing(drawn[name]));
  const problems = [];
  if (!isPlaceName(p.place, drawn)) problems.push(`picture.place must be one of: ${Object.keys(PLACES).join(', ')}${places.length ? `, or one of this reel's own places (${places.join(', ')})` : ''}`);
  if (!Array.isArray(p.things) || p.things.length < 1 || p.things.length > STAGE_MAX.things) {
    return [...problems, `picture.things must be a list of 1 to ${STAGE_MAX.things} things, such as [{ "id": "bank", "is": "bank", "spot": "left" }]`];
  }
  const ids = new Set(), taken = new Map();
  p.things.forEach((th, i) => {
    const where = `picture.things[${i}]`;
    if (!isPlain(th)) { problems.push(`${where} must be an object such as { "id": "bank", "is": "bank", "spot": "left" }`); return; }
    for (const key of Object.keys(th)) if (!THING_KEYS.includes(key)) problems.push(`${where}: a thing takes ${THING_KEYS.join(', ')}, not ${key}`);
    if (!isText(th.id)) problems.push(`${where} needs an id of its own, a short name the moves can use`);
    else if (ids.has(th.id)) problems.push(`${where}: "${th.id}" is the id of another thing too; give each thing an id of its own, for the moves to name it by`);
    ids.add(th.id);
    if (th.rows !== undefined || th.colours !== undefined) {
      problems.push(...ownProblems(th, where));
    } else if (isPlaceName(th.is, drawn) && !isThingName(th.is, drawn)) problems.push(`${where}: "${th.is}" is a place, not a thing to stand on a stage: make it the stage's place`);
    else if (!isThingName(th.is, drawn)) problems.push(`${where}: "${th.is}" is not something the stage can draw${nearestThing(th.is, drawn) ? ` (did you mean "${nearestThing(th.is, drawn)}"?)` : ''}; it can draw ${CAST.join(', ')}, the people and things in the library, and the icons${own.length ? `, and this reel's own drawings (${own.join(', ')})` : ''}`);
    if (!Object.hasOwn(SPOTS, th.spot)) { problems.push(`${where}.spot must be one of: ${SPOT_NAMES.join(', ')}`); return; }
    if (th.up !== undefined && typeof th.up !== 'boolean') problems.push(`${where}.up must be true or false`);
    if (th.flip !== undefined && typeof th.flip !== 'boolean') problems.push(`${where}.flip must be true or false`);
    if (th.rows !== undefined && th.is !== undefined) problems.push(`${where}: a thing is one from the library ("is") or drawn by the reel ("rows"), not both`);
    if (th.wears !== undefined && (!Object.hasOwn(PEOPLE, th.is) || !Object.hasOwn(WEARS, th.wears))) problems.push(`${where}.wears: only a person wears anything, and it is one of: ${Object.keys(WEARS).join(', ')}`);
    if (th.size !== undefined && !Object.hasOwn(SIZES, th.size)) problems.push(`${where}.size must be one of: ${Object.keys(SIZES).join(', ')}`);
    if (th.label !== undefined && (!isText(th.label) || words(th.label) > STAGE_MAX.label)) problems.push(`${where}.label must be ${STAGE_MAX.label} words at most`);
    problems.push(...looks(th, where));
    // two things in one spot stand on each other
    const key = `${th.up ? 'air' : 'ground'} ${th.spot}`;
    if (taken.has(key)) problems.push(`${where}: "${th.id}" stands where "${taken.get(key).id}" does; give it a spot of its own`);
    else taken.set(key, th);
  });
  for (const [a, b] of crowded([...taken.values()], drawn)) {
    const aw = thingWidth(a, drawn), bw = thingWidth(b, drawn);
    problems.push(`picture.things: "${a.id}" and "${b.id}" are too wide to stand ${SPOTS[b.spot] - SPOTS[a.spot] === SPOT_WIDTH ? 'side by side' : 'so close'}; leave a spot between them${aw > SPOT_WIDTH || bw > SPOT_WIDTH ? ', as a wide thing such as a house or a bus needs' : ''}`);
  }
  if (!Array.isArray(p.moves) || p.moves.length < 1 || p.moves.length > STAGE_MAX.moves) {
    return [...problems, `picture.moves must be a list of 1 to ${STAGE_MAX.moves} moves, so the picture shows something happening`];
  }
  p.moves.forEach((m, i) => {
    const where = `picture.moves[${i}]`;
    if (!isPlain(m)) { problems.push(`${where} must be an object such as { "do": "send", "what": "letter", "from": "bank", "to": "home" }`); return; }
    const spec = MOVES[m.do];
    if (!spec) { problems.push(`${where}.do must be one of: ${Object.keys(MOVES).join(', ')}`); return; }
    for (const key of Object.keys(m)) if (!MOVE_KEYS.includes(key)) problems.push(`${where}: a move takes ${MOVE_KEYS.join(', ')}, not ${key}`);
    for (const key of spec.needs) if (m[key] === undefined) problems.push(`${where}: a ${m.do} needs "${key}"`);
    for (const key of ['who', 'from', 'on']) if (m[key] !== undefined && !ids.has(m[key])) problems.push(`${where}.${key} must be the id of one of the things (${[...ids].join(', ')})`);
    if (m.to !== undefined) {
      if (m.do === 'walk') { if (!Object.hasOwn(SPOTS, m.to)) problems.push(`${where}.to must be a spot: ${SPOT_NAMES.join(', ')}`); }
      else if (m.do === 'meter') { if (typeof m.to !== 'number' || m.to < 0 || m.to > 1) problems.push(`${where}.to must be a number from 0 to 1`); }
      else if (m.do === 'count') { if (typeof m.to !== 'number' || !Number.isFinite(m.to) || m.to < 0 || m.to > 1e9) problems.push(`${where}.to must be a number`); }
      else if (!ids.has(m.to)) problems.push(`${where}.to must be the id of one of the things (${[...ids].join(', ')})`);
    }
    if (m.from !== undefined && m.from === m.to) problems.push(`${where}: a ${m.do} goes from one thing to another, not to itself`);
    if (m.do === 'cheer' && m.who === undefined && !p.things.some((th) => isPlain(th) && isSomeone(th))) problems.push(`${where}: a cheer with no "who" is everyone on the stage cheering, and nobody is on it: name the thing that cheers, or put people on the stage`);
    if (m.do === 'crash' && m.who !== undefined && m.who === m.to) problems.push(`${where}: a crash is one thing running into another, not into itself`);
    if (m.what !== undefined && !(m.do === 'fall' && weatherOf(m.what)) && (typeof m.what !== 'string' || !drawingOf(m.what, drawn) || Object.hasOwn(PEOPLE, m.what))) problems.push(`${where}.what must be a thing in the library or an icon, such as letter or money${own.length ? `, or one of this reel's own drawings (${own.join(', ')})` : ''}`);
    if (m.with !== undefined && !MARKS.includes(m.with)) problems.push(`${where}.with must be one of: ${MARKS.join(', ')}`);
    if (m.count !== undefined && (!Number.isInteger(m.count) || m.count < 1 || m.count > STAGE_MAX.coins)) problems.push(`${where}.count must be a whole number from 1 to ${STAGE_MAX.coins}`);
    if (m.text !== undefined && (!isText(m.text) || words(m.text) > STAGE_MAX.say)) problems.push(`${where}.text must be ${STAGE_MAX.say} words at most`);
    for (const key of ['before', 'after']) if (m[key] !== undefined && (typeof m[key] !== 'string' || [...m[key]].length > 8)) problems.push(`${where}.${key} must be a few letters, such as "£" or " days"`);
    if (m.cue !== undefined && !isText(m.cue)) problems.push(`${where}.cue must be the words the narrator says as it happens`);
    if (m.at !== undefined && (typeof m.at !== 'number' || !Number.isFinite(m.at) || m.at < 0)) problems.push(`${where}.at must be a number of seconds`);
    if (m.again !== undefined && typeof m.again !== 'boolean') problems.push(`${where}.again must be true or false`);
  });
  problems.push(...walkProblems(p.moves, taken));
  return problems;
}

/**
 * Walks that end where another thing stands, so the two are drawn on top of each other and
 * their labels run together. `taken` is where each thing starts ("ground left" to the thing);
 * the moves are taken in order, a walk moving its thing and a leave freeing its spot.
 */
function walkProblems(moves, taken) {
  const at = new Map([...taken].map(([key, th]) => [th.id, key])), problems = [];
  moves.forEach((m, i) => {
    if (!isPlain(m)) return;
    const from = at.get(m.who);
    if (TAKES.has(m.do) && from) at.delete(m.who);
    if (m.do !== 'walk' || !from || !Object.hasOwn(SPOTS, m.to)) return;
    const to = `${from.split(' ')[0]} ${m.to}`, there = [...at].find(([id, key]) => key === to && id !== m.who)?.[0];
    if (there) problems.push(`picture.moves[${i}]: "${m.who}" walks to ${m.to}, where "${there}" stands; walk it to a free spot, or have "${there}" leave first`);
    else at.set(m.who, to);
  });
  return problems;
}

/** What is wrong with a drawing a reel brings (a thing's own, or one of its named drawings): its rows and their letters, `max` at most. */
function ownProblems(th, where, max = OWN_MAX) {
  const rows = th.rows, own = isPlain(th.colours) ? Object.keys(th.colours) : [];
  if (!Array.isArray(rows) || !rows.length || rows.length > max.rows || !rows.every((r) => typeof r === 'string' && r.length > 0 && r.length <= max.cols)) {
    return [`${where}.rows must be 1 to ${max.rows} rows of 1 to ${max.cols} letters, such as ["..kk..", ".kyyk."]`];
  }
  const problems = [];
  if (new Set(rows.map((r) => r.length)).size > 1) problems.push(`${where}.rows must all be the same length, or the drawing breaks where one is not`);
  if (th.colours !== undefined && !(isPlain(th.colours) && Object.entries(th.colours).every(([k, c]) => [...k].length === 1 && k !== '.' && typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)))) {
    problems.push(`${where}.colours must be letters and the colours they stand for, such as { "h": "#6b3e2e" }`);
  }
  const odd = rows.join('').split('').find((ch) => ch !== '.' && !Object.hasOwn(PALETTE, ch) && !own.includes(ch));
  if (odd) problems.push(`${where}.rows uses "${odd}", which is not a palette letter: add it to colours`);
  return problems;
}

/**
 * Everything wrong with a reel's own named drawings (its "drawings": { name: { rows, colours } }),
 * as messages for whoever wrote it: [] when every one can be drawn. A reel brings a drawing
 * for a thing the library does not have, once, and names it wherever a scene needs it.
 */
export function drawingsProblems(drawn) {
  if (!isPlain(drawn)) return ['drawings must be drawings by name, such as { "bee": { "rows": ["..kk..", ".kyyk."] } }'];
  const names = Object.keys(drawn), problems = [], places = names.filter((name) => isPlaceDrawing(drawn[name]));
  if (names.length > DRAWN_MAX.count) problems.push(`drawings: a reel carries ${DRAWN_MAX.count} drawings at most, and this has ${names.length}`);
  if (places.length > DRAWN_MAX.places) problems.push(`drawings: a reel carries ${DRAWN_MAX.places} places at most, and this has ${places.length} (${places.join(', ')})`);
  for (const name of names) {
    const where = `drawings.${name}`, d = drawn[name];
    if (!DRAWN_NAME.test(name)) problems.push(`drawings: "${name}" cannot be a drawing's name; use small letters, numbers and dashes, such as "honey-jar"`);
    else if (CAST.includes(name) || Object.hasOwn(PEOPLE, name)) problems.push(`${where}: ${name} is one of the cast or the people, who are drawn as who they are; give the drawing a name of its own`);
    else if (!isPlain(d)) problems.push(`${where} must be { "rows": [...] }, with "colours" for any letters of its own`);
    else {
      for (const key of Object.keys(d)) if (key !== 'rows' && key !== 'colours') problems.push(`${where}: a drawing takes rows and colours, not ${key}`);
      if (isPlaceDrawing(d)) problems.push(...ownProblems(d, where, PLACE_SIZE), ...(d.rows.some((r) => r.includes('.')) ? [`${where}: a place is behind everything, so none of it is see-through: give every "." a colour`] : []));
      else problems.push(...ownProblems(d, where, DRAWN_MAX).map((problem) => problem.replace(/(rows must be 1 to \d+ rows of 1 to \d+ letters)/, `$1 (or, for a place, exactly ${PLACE_SIZE.rows} rows of ${PLACE_SIZE.cols})`)));
    }
  }
  return problems;
}

/** When each move starts: its own `at`, or one after another when nobody has said. */
export function moveTimes(moves) {
  let last = FIRST - EVERY;
  return moves.map((m) => {
    last = typeof m.at === 'number' ? m.at : Math.round((last + EVERY) * 100) / 100;
    return last;
  });
}

// ---------------------------------------------------------------------------------------
// The places

/** Each run of one letter along each row of a place the reel brings, as [colour, x, y, w], worked out once a drawing. */
const placeRuns = new WeakMap();

/**
 * Draws a place the reel brings (isPlaceDrawing) to fill the picture, one rectangle for each
 * run of a colour along a row rather than one a pixel, as it is drawn every frame.
 */
function ownPlace(px, d) {
  if (!placeRuns.has(d)) {
    const runs = [], { scale: sc, x: x0, y: y0 } = PLACE_SIZE;
    d.rows.forEach((row, j) => {
      for (let i = 0; i < row.length;) {
        let end = i + 1;
        while (end < row.length && row[end] === row[i]) end++;
        runs.push([d.colours?.[row[i]] || PALETTE[row[i]] || row[i], x0 + i * sc, y0 + j * sc, (end - i) * sc]);
        i = end;
      }
    });
    placeRuns.set(d, runs);
  }
  for (const [c, x, y, w] of placeRuns.get(d)) px.rect(c, x, y, w, PLACE_SIZE.scale);
}

/**
 * Draws the place `kind` behind the things: one of PLACES, or one of the reel's own drawings
 * (`drawn`) that is a place. `moon` false leaves the night sky's own moon out, for a reel that brings one.
 */
function place(t, px, kind, { moon = true, drawn = {} } = {}) {
  const { W, H } = px;
  if (Object.hasOwn(drawn, kind) && isPlaceDrawing(drawn[kind])) ownPlace(px, drawn[kind]);
  else if (kind === 'night') {
    px.sky('#0b1220', '#2f5d8a'); px.stars(t); if (moon) px.moon(284, 24);
    px.hills('#1f3b5e', GROUND + 4, 22, 0, 2);
    // grass in the dark, green so dark clothes and the hills behind stand apart from it
    px.rect('#1f3d2e', 0, GROUND, W, H - GROUND); px.rect('#2d5540', 0, GROUND, W, 2);
    for (let x = 6; x < W; x += 22) px.rect('#2d5540', x + ((x / 22) % 3) * 3, GROUND + 6 + ((x / 22) % 4) * 6, 3, 2);
  } else if (kind === 'sea') {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4);
    px.rect('#2a80bc', 0, GROUND - 22, W, 22);
    for (let x = 0; x < W; x += 16) px.rect('#6ab4e0', x + Math.round(Math.sin(t * 2 + x / 20) * 2), GROUND - 18 + ((x / 16) % 3) * 5, 8, 2);
    // the sand, and where the sea runs up it: a band of wet sand and a line of foam that comes and goes
    px.rect('#e8c98a', 0, GROUND, W, H - GROUND); px.rect('#c9a66a', 0, GROUND - 3, W, 5);
    for (let x = 0; x < W; x += 2) {
      const reach = Math.round(1.5 + 1.5 * Math.sin(x / 9 + t * 1.5) + Math.sin(x / 23 - t));
      px.rect('#eef6f9', x, GROUND - 3 - reach, 2, 2);
    }
  } else if (kind === 'home') {
    px.rect('#4d3f63', 0, 0, W, GROUND); px.rect('#3a2f4a', 0, 0, W, 6);
    for (let x = 12; x < W; x += 24) px.rect('#58496f', x, 6, 2, GROUND - 26);
    px.rect('#3a2f4a', 0, GROUND - 20, W, 20); px.rect('#5e4d78', 0, GROUND - 21, W, 2);
    px.window(250, 8, 44, 26, '#8fd3ff'); px.rect('#b9e6ff', 252, 10, 18, 10); px.rect(INK, 271, 8, 2, 26); px.rect(INK, 250, 20, 44, 2);
    // curtains, a sill and a picture on the wall, so it reads as a room somebody lives in
    px.rect('#a33a4a', 240, 6, 8, 34); px.rect('#a33a4a', 296, 6, 8, 34); px.rect('#7a2a38', 240, 6, 64, 2); px.rect('#8a5a34', 246, 34, 52, 3);
    px.rect(INK, 28, 12, 34, 24); px.rect('#e8c98a', 30, 14, 30, 20); px.rect('#3fa34d', 31, 26, 28, 7); px.rect('#8fd3ff', 31, 15, 28, 11); px.circle(GOLD, 50, 20, 3);
    px.rect('#7a4a24', 0, GROUND, W, 3); px.rect('#5a3418', 0, GROUND + 3, W, H - GROUND - 3);
    for (let x = 0; x < W; x += 40) px.rect('#4a2a12', x, GROUND + 3, 1, H - GROUND - 3);
  } else if (kind === 'street') {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 10, 4);
    // houses two storeys tall, taller than the people in front, each with a door onto the pavement
    const foot = GROUND - 22;
    for (const [x, w, top, c] of [[0, 70, 24, '#c49a86'], [70, 60, 10, '#d1ad8c'], [130, 76, 28, '#bf9282'], [206, 62, 14, '#cda489'], [268, 52, 22, '#c49a86']]) {
      px.rect('#6b5a55', x, top - 1, w, foot - top + 1); px.rect(c, x + 1, top, w - 2, foot - top);
      px.rect('#8a6f66', x, top - 3, w, 3);
      // the windows upstairs, kept above where a label up high is written
      for (const wy of top <= 12 ? [18, 38] : [38]) for (let wx = x + 9; wx < x + w - 12; wx += 18) { px.rect('#6b5a55', wx - 1, wy - 1, 10, 14); px.rect('#cfe6f2', wx, wy, 8, 12); }
      const door = x + Math.round(w / 2) - 7;
      px.rect('#6b5a55', door - 1, foot - 29, 16, 29); px.rect('#5a3418', door, foot - 28, 14, 28); px.rect(GOLD, door + 10, foot - 15, 2, 2);
      for (const wx of [x + 6, x + w - 18]) if (wx + 12 < door || wx > door + 15) { px.rect('#6b5a55', wx - 1, foot - 25, 14, 14); px.rect('#cfe6f2', wx, foot - 24, 12, 12); }
    }
    // the pavement, from the houses to the kerb, where people stand; the road beyond it
    px.rect('#a9a9a9', 0, foot, W, GROUND + 16 - foot); px.rect('#c4c4c4', 0, foot, W, 2);
    for (let x = 20; x < W; x += 40) px.rect('#999999', x, foot + 2, 1, GROUND + 14 - foot);
    px.rect('#8a8a8a', 0, GROUND + 16, W, 3); px.rect('#4a4a52', 0, GROUND + 19, W, H - GROUND - 19);
    for (let x = 8; x < W; x += 40) px.rect(LIGHT, x, H - 7, 20, 2);
  } else if (kind === 'office') {
    px.rect('#c9d3dc', 0, 0, W, GROUND); px.rect('#b4c0cb', 0, GROUND - 22, W, 22); px.rect('#9fadba', 0, GROUND - 23, W, 1);
    // a long window over the town, high on the wall
    px.rect(INK, 20, 8, 280, 46); px.rect('#8fd3ff', 21, 9, 278, 44);
    for (const [x, w, h] of [[24, 30, 26], [58, 22, 36], [84, 40, 20], [128, 26, 32], [158, 34, 24], [196, 24, 38], [224, 40, 22], [268, 28, 30]]) {
      px.rect('#6f87a3', x, 53 - h, w, h);
      for (let wy = 56 - h; wy < 50; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 6) px.rect('#cfe6f2', wx, wy, 3, 3);
    }
    for (const x of [94, 160, 226]) px.rect(INK, x, 8, 2, 46);
    px.rect('#5d6f86', 0, GROUND, W, H - GROUND); px.rect('#4f5f74', 0, GROUND, W, 2);
  } else if (kind === 'surgery') {
    px.rect('#d7eee6', 0, 0, W, GROUND); px.rect('#bfe0d4', 0, GROUND - 26, W, 26); px.rect('#9fcbbb', 0, GROUND - 27, W, 1);
    // the red cross on the right of the wall, clear of anything up high in the middle
    px.rect(INK, 252, 12, 24, 24); px.rect(LIGHT, 253, 13, 22, 22); px.rect(RED, 261, 16, 6, 16); px.rect(RED, 256, 21, 16, 6);
    px.rect(INK, 22, 12, 46, 30); px.rect('#c8925a', 23, 13, 44, 28);
    for (const [x, y, c] of [[27, 16, LIGHT], [44, 17, '#ffe08a'], [30, 28, '#8fd3ff'], [48, 29, LIGHT]]) px.rect(c, x, y, 13, 9);
    px.rect('#e9ecef', 0, GROUND, W, H - GROUND); px.rect('#c9ced6', 0, GROUND, W, 2);
    for (let x = 0; x < W; x += 20) px.rect('#d5dae0', x, GROUND + 2, 1, H - GROUND - 2);
  } else if (kind === 'shop') {
    px.rect('#f1e2c6', 0, 0, W, GROUND);
    for (const x of [6, 310]) px.rect('#6a4426', x, 10, 4, GROUND - 30);
    for (const y of [16, 44]) {
      px.rect('#8a5a34', 6, y + 18, W - 12, 4); px.rect(INK, 6, y + 22, W - 12, 1);
      for (let x = 12, n = 0; x < W - 22; n++) {
        const c = ['#d63a3a', '#3fa34d', '#1f4e9c', '#ffcc4d', '#ff8c2a', '#8e5bd6'][(n * 5 + y) % 6], kind = (n * 7 + y / 4) % 3;
        if (kind === 0) {   // a tin, its label round its middle
          px.rect(INK, x, y + 8, 12, 10); px.rect(c, x + 1, y + 9, 10, 9); px.rect(LIGHT, x + 1, y + 12, 10, 3); x += 14;
        } else if (kind === 1) {   // a box, a panel on its front
          px.rect(INK, x, y + 2, 12, 16); px.rect(c, x + 1, y + 3, 10, 15); px.rect(LIGHT, x + 3, y + 6, 6, 6); x += 14;
        } else {   // a bottle, its neck and cap
          px.rect(INK, x + 2, y + 2, 4, 5); px.rect(c, x + 3, y + 3, 2, 3); px.rect(INK, x, y + 6, 8, 12); px.rect(c, x + 1, y + 7, 6, 11); px.rect(LIGHT, x + 2, y + 9, 2, 5); x += 10;
        }
      }
      for (let x = 20; x < W - 20; x += 36) px.rect(LIGHT, x, y + 19, 6, 2);   // price tags on the shelf's edge
    }
    px.rect('#e3cfa8', 0, GROUND - 20, W, 20); px.rect('#cdb68a', 0, GROUND - 21, W, 1);
    for (let x = 0; x < W; x += 16) for (let y = GROUND; y < H; y += 16) px.rect((x + y - GROUND) / 16 % 2 ? '#dde1e8' : '#f4f4ee', x, y, 16, 16);
  } else if (kind === 'school') {
    px.rect('#efe3c4', 0, 0, W, GROUND); px.rect('#d8c49a', 0, GROUND - 22, W, 22); px.rect('#bba57a', 0, GROUND - 23, W, 1);
    px.rect('#7a4a24', 70, 8, 180, 50); px.rect('#24533a', 74, 12, 172, 42);
    for (const [x, y, w] of [[84, 18, 40], [84, 26, 64], [84, 34, 30], [170, 20, 52], [176, 30, 36], [168, 40, 44]]) px.rect('#cfe3d6', x, y, w, 2);
    px.rect('#7a4a24', 64, 58, 192, 4);
    px.rect('#a36a3a', 0, GROUND, W, H - GROUND); px.rect('#8a5a34', 0, GROUND, W, 2);
    // floorboards, their ends staggered, so it reads as a floor and not a panelled wall
    for (let x = 0; x < W; x += 32) { px.rect('#8a5a34', x, GROUND + 2, 1, H - GROUND - 2); px.rect('#8a5a34', x, GROUND + 16 + ((x / 32) % 3) * 6, 32, 1); }
  } else if (kind === 'kitchen') {
    const top = GROUND - 38;   // the worktop, at a grown-up's hip
    px.rect('#f1ead8', 0, 0, W, GROUND);
    for (let y = 40; y < top - 1; y += 8) for (let x = (y / 8) % 2 ? 0 : 4; x < W; x += 8) px.rect('#e2d9c2', x, y, 7, Math.min(7, top - 1 - y));
    for (let x = 8; x < W - 8; x += 52) { px.rect(INK, x, 6, 46, 28); px.rect('#7fb3a0', x + 1, 7, 44, 26); px.rect('#6a9a88', x + 22, 7, 2, 26); px.rect(INK, x + 18, 18, 2, 4); px.rect(INK, x + 26, 18, 2, 4); }
    px.rect(INK, 0, top - 1, W, 1); px.rect('#c9ced6', 0, top, W, 4); px.rect('#9aa3ad', 0, top + 4, W, 1);
    px.rect('#7fb3a0', 0, top + 5, W, GROUND - top - 5); px.rect('#5e8f7d', 0, GROUND - 5, W, 5);
    for (let x = 0; x < W; x += 40) { px.rect(INK, x, top + 5, 1, GROUND - top - 10); px.rect(INK, x + 15, top + 10, 10, 2); }
    px.rect('#d8cfb8', 0, GROUND, W, H - GROUND);
    for (let x = 0; x < W; x += 16) for (let y = GROUND; y < H; y += 16) if ((x + y - GROUND) / 16 % 2) px.rect('#cbc1a6', x, y, 16, 16);
  } else if (kind === 'bedroom') {
    px.rect('#3c4a7a', 0, 0, W, GROUND); px.rect('#34406b', 0, GROUND - 20, W, 20);
    px.window(36, 10, 60, 46, '#13203a'); px.circle('#fdf6e3', 76, 26, 7); px.circle('#13203a', 79, 24, 6);
    for (const [x, y] of [[46, 18], [58, 40], [88, 46], [50, 32]]) px.rect(LIGHT, x, y, 1, 1);
    px.rect(INK, 65, 10, 2, 46); px.rect(INK, 36, 32, 60, 2);
    px.rect(INK, 230, 12, 40, 30); px.rect('#ffcc4d', 231, 13, 38, 28); px.rect('#3fa34d', 236, 28, 28, 10); px.circle('#d63a3a', 250, 22, 4);
    px.rect('#5a3a6a', 0, GROUND, W, H - GROUND); px.rect('#7a4a8a', 60, GROUND + 6, 200, H - GROUND - 12);
    for (let x = 64; x < 256; x += 8) px.rect('#9a6aaa', x, H - 10, 4, 2);
  } else if (kind === 'cafe') {
    px.rect('#f3e6cf', 0, 0, W, GROUND);
    for (let x = 0; x < W; x += 20) { px.rect(x % 40 ? '#d63a3a' : LIGHT, x, 0, 20, 14); }
    px.rect(INK, 0, 14, W, 1);
    for (let x = 0; x < W; x += 20) px.rect(x % 40 ? '#d63a3a' : LIGHT, x + 4, 15, 12, 4);
    px.rect(INK, 200, 26, 96, 50); px.rect('#24333a', 201, 27, 94, 48);
    for (const [y, w] of [[34, 60], [44, 48], [54, 70], [64, 40]]) { px.rect('#e8e2d0', 208, y, w, 2); px.rect(GOLD, 284, y, 6, 2); }
    px.rect(INK, 20, 30, 40, 40); px.rect('#8fd3ff', 21, 31, 38, 38); px.rect(INK, 39, 30, 2, 40); px.rect(INK, 20, 49, 40, 2);
    px.rect('#8a5a34', 0, GROUND - 36, W, 36); px.rect('#a36a3a', 0, GROUND - 38, W, 3); px.rect(INK, 0, GROUND - 39, W, 1);
    for (let x = 12; x < W; x += 32) px.rect('#7a4c2a', x, GROUND - 32, 20, 26);
    px.rect('#b5654a', 0, GROUND, W, H - GROUND); px.rect(INK, 0, GROUND, W, 1);
    for (let x = 0; x < W; x += 20) px.rect('#9c5340', x, GROUND + 1, 1, H - GROUND - 1);
    for (let y = GROUND + 12; y < H; y += 12) px.rect('#9c5340', 0, y, W, 1);
  } else if (kind === 'park') {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4);
    px.hills('#5ab45a', GROUND - 18, 14, 0, 3);
    for (const [x, r] of [[24, 18], [92, 14], [228, 20], [318, 15]]) { px.rect('#6a4a24', x - 2, GROUND - 40, 5, 26); px.circle(INK, x, GROUND - 46, r + 1); px.circle('#2a7a35', x, GROUND - 46, r); px.circle('#3fa34d', x - 3, GROUND - 49, r - 5); }
    px.rect('#3fa34d', 0, GROUND - 14, W, 14);
    px.rect(INK, 140, GROUND - 26, 44, 3); px.rect('#a36a3a', 141, GROUND - 25, 42, 1); px.rect(INK, 140, GROUND - 20, 44, 3); px.rect(INK, 143, GROUND - 17, 2, 6); px.rect(INK, 179, GROUND - 17, 2, 6);
    px.rect('#d8c49a', 0, GROUND, W, H - GROUND); px.rect('#c4ad7e', 0, GROUND, W, 2);
    px.rect('#2a7a35', 0, GROUND + 20, W, H - GROUND - 20);
  } else if (kind === 'festival') {
    px.sky('#2a2a5a', '#e0785a'); px.stars(t);
    // the main stage far off, its lights swinging
    px.rect(INK, 118, 52, 84, 46); px.rect('#2b2b33', 120, 54, 80, 42); px.rect('#13203a', 126, 62, 68, 34);
    // its deck and the scaffold under it, down to the field, so it stands on the ground and does not hang in the sky
    px.rect(INK, 112, 96, 96, 6); px.rect('#2b2b33', 114, 97, 92, 4);
    for (const x of [124, 188]) {
      px.rect(INK, x, 102, 8, GROUND - 118); px.rect('#4a4a58', x + 1, 102, 6, GROUND - 118);
      for (let y = 102; y < GROUND - 22; y += 8) { px.line(INK, x + 1, y, x + 6, y + 7); px.line(INK, x + 6, y, x + 1, y + 7); }
    }
    for (let i = 0; i < 3; i++) { const sx = 136 + i * 24, sw = Math.round(Math.sin(t * 1.6 + i) * 10); px.line(['#ffcc4d', '#55d6be', '#ff7eb6'][i], sx, 62, sx + sw, 94); }
    for (const [x, c] of [[20, '#d63a3a'], [60, '#8e5bd6'], [250, '#ffcc4d'], [290, '#3fa34d']]) {
      px.rect(INK, x - 14, GROUND - 30, 28, 1);
      for (let k = 0; k < 14; k++) px.rect(c, x - k, GROUND - 30 + k, 2 * k + 1, 1);
    }
    px.line(INK, 0, 36, W, 44);
    for (let x = 8; x < W; x += 18) { const y = 36 + Math.round(x * 8 / W); px.rect(['#d63a3a', '#ffcc4d', '#1f4e9c', '#3fa34d'][(x / 18 | 0) % 4], x, y + 1, 7, 5); }
    px.rect('#3a7a35', 0, GROUND - 16, W, 16); px.rect('#2a5a28', 0, GROUND, W, H - GROUND); px.rect('#4a8a40', 0, GROUND, W, 2);
  } else if (kind === 'station') {
    px.sky('#7a9ab8', '#c8d8e6');
    px.rect(INK, 0, 26, W, 3); px.rect('#24476b', 0, 22, W, 4);
    for (let x = 20; x < W; x += 70) px.rect('#24476b', x, 26, 4, GROUND - 26);
    px.rect(INK, 159, 29, 2, 6);   // the rod the clock hangs from
    px.circle(INK, 160, 46, 11); px.circle(LIGHT, 160, 46, 10); px.rect(INK, 159, 39, 2, 8); px.rect(INK, 159, 45, 6, 2); px.rect(INK, 159, 34, 2, 2);
    // the track at the back, then the platform's edge and its yellow line, and the platform people stand on, well back from it
    px.rect('#6a6458', 0, GROUND - 22, W, 12);
    for (let x = 0; x < W; x += 12) px.rect('#5a5448', x, GROUND - 17, 6, 3);
    px.rect('#8a8478', 0, GROUND - 19, W, 1); px.rect('#8a8478', 0, GROUND - 13, W, 1);
    px.rect(INK, 0, GROUND - 10, W, 1); px.rect('#e8e2d0', 0, GROUND - 9, W, 2); px.rect('#f2e12b', 0, GROUND - 7, W, 2);
    px.rect('#c8c2b0', 0, GROUND - 5, W, H - GROUND + 5);
    for (let x = 0; x < W; x += 24) px.rect('#b4ae9c', x, GROUND + 2, 1, H - GROUND - 2);
    px.rect('#b4ae9c', 0, GROUND + 16, W, 1);
  } else if (kind === 'plain') {
    px.rect(NAVY, 0, 0, W, H);
    for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) px.rect('#1a2b47', x, y, 1, 1);
    // a floor a little lighter than the wall, its edge plain, so feet are seen to stand on something
    px.rect('#1d2c4a', 0, GROUND, W, H - GROUND); px.rect('#3a5f8f', 0, GROUND, W, 2);
  } else {
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4); px.circle(GOLD, 284, 26, 11); px.circle('#ffe08a', 282, 24, 5);
    px.hills('#3fa34d', GROUND + 4, 18, 0, 3);
    px.rect('#2a7a35', 0, GROUND, W, H - GROUND); px.rect('#4cb55a', 0, GROUND, W, 2);
  }
}

// ---------------------------------------------------------------------------------------
// The cast

/** Reelie, the film reel who presents, standing with feet on `feet`. The same Reelie as the showreel's. */
function reelie(px, cx, feet, r, t, talking) {
  const cy = Math.round(feet - r - 1), step = 0;   // standing still
  for (const side of [-1, 1]) {
    const fx = Math.round(r * 0.45);
    px.rect(INK, cx + side * fx - 4, cy + r - 4 - step, 8, 6);
    px.rect('#46566e', cx + side * fx - 3, cy + r - 3 - step, 6, 3);
  }
  px.circle(INK, cx, cy, r);
  px.circle('#8094ab', cx, cy, r - 1);
  px.circle('#cfdbe7', cx - 1, cy - 1, r - 2);
  px.circle('#aebfd1', cx, cy, r - 3);
  for (let k = 0; k < 5; k++) {
    const a = t * 1.5 + (k * 2 * Math.PI) / 5 - Math.PI / 2;
    px.circle('#2b3a52', cx + Math.cos(a) * r * 0.67, cy + Math.sin(a) * r * 0.67, Math.max(1, Math.round(r * 0.15)));
  }
  const hub = Math.max(5, Math.round(r * 0.46)), e = Math.max(1, Math.round(hub / 6));
  px.circle(INK, cx, cy, hub + 1);
  px.circle(GOLD, cx, cy, hub);
  px.rect('#ffe08a', cx - Math.round(hub * 0.5), cy - hub + 1, Math.round(hub * 0.6), 1);
  const ex = Math.round(hub * 0.42), ey = Math.round(hub * 0.3), my = cy + Math.round(hub * 0.36), mw = Math.round(hub * 0.3);
  if ((t % 3.7) > 3.56) for (const x of [cx - ex, cx + ex]) px.rect(INK, x - e - Math.floor(e / 2), cy - ey + e, e * 3, e);
  else for (const x of [cx - ex, cx + ex]) px.rect(INK, x - Math.floor(e / 2), cy - ey, e, e * 2);
  if (talking && Math.floor(t * 8) % 2) { px.rect(INK, cx - mw, my - e, mw * 2 + 1, e * 3); px.rect(RED, cx - mw + e, my, mw * 2 + 1 - 2 * e, e); }
  else { px.rect(INK, cx - mw + e, my + e, mw * 2 + 1 - 2 * e, e); px.rect(INK, cx - mw, my, e, e); px.rect(INK, cx + mw, my, e, e); }
}

// ---------------------------------------------------------------------------------------
// Drawing a stage

/** A number from 0 to 1 that is always the same for the same `n`, for things scattered the same way every frame. */
const noise = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (k) => Math.max(0, Math.min(1, k));
const easeOut = (k) => 1 - (1 - k) ** 2;
/** A number for a thing's id, so what happens to it is scattered its own way. */
const seedOf = (id) => [...String(id)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);

/** How long each event takes, in seconds. */
const LASTS = { grow: 1.6, shrink: 1.6, rumble: 0.6, climb: 1.6, crack: 0.5, shatter: 0.9, shake: 0.8, rush: 0.45, hit: 0.3, back: 0.6 };

/** Whether thing `th` is a person or one of the cast, who cheer when a cheer names nobody. */
const isSomeone = (th) => CAST.includes(th.is) || Object.hasOwn(PEOPLE, th.is);

/** Where every thing is at time t: its middle, its box, whether it is there yet, how far it has faded, and what is happening to it (its pose). */
function layout(t, p, times, drawn) {
  const things = new Map();
  p.things.forEach((th, index) => {
    const sc = SIZES[th.size ?? 'medium'], cast = CAST.includes(th.is), drawing = cast ? null : thingDrawing(th, drawn), rows = drawing?.rows;
    const w = cast ? 14 * sc : Math.max(...rows.map((r) => r.length)) * sc, h = cast ? 15 * sc + 2 : rows.length * sc;
    things.set(th.id, { ...th, index, drawing, sc, w, h, x: SPOTS[th.spot], feet: th.up ? AIR : GROUND, from: 0, gone: Infinity, walking: false, events: [] });
  });
  p.moves.forEach((m, i) => {
    const at = times[i];
    if (m.do === 'cheer' && m.who === undefined) { for (const th of things.values()) if (isSomeone(th)) th.events.push({ do: 'cheer', at }); return; }
    const th = things.get(m.who ?? m.on);
    if (!th) return;
    if (m.do === 'arrive') th.from = at;
    if (m.do === 'leave') th.gone = Math.min(th.gone, at);
    if (m.do === 'walk' && t >= at) {
      const k = Math.min(1, (t - at) / 1.6), to = SPOTS[m.to];
      th.walking = k < 1;
      th.x = Math.round(th.x + (to - th.x) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
      if (to < th.x && th.walking) th.facing = -1;
    }
    if (['grow', 'shrink', 'launch', 'break', 'shake', 'crash', 'spin', 'beat', 'cheer', 'burst'].includes(m.do)) th.events.push({ do: m.do, at, again: m.again === true, into: m.to });
    if (m.do === 'crash' && things.has(m.to)) things.get(m.to).events.push({ do: 'hit', at: at + LASTS.rush });
  });
  for (const th of things.values()) {
    th.x = Math.max(2 + th.w / 2, Math.min(320 - 2 - th.w / 2, th.x));   // never past the picture's edge
    th.top = th.feet - th.h;
    th.cy = th.top + th.h / 2;
    const grows = th.events.find((e) => e.do === 'grow');
    if (grows) th.grows = grows.at;
  }
  for (const th of things.values()) th.pose = pose(t, th, things);
  return things;
}

/**
 * What is happening to thing `th` at time t, from its events: how far it is moved (dx, dy),
 * how big it is drawn (k, 1 as it is), how far it is turned (angle), how far it has broken
 * (broken, 0 to 1, or null), whether it is shaking, and whether it is seen at all, and its label.
 */
function pose(t, th, things) {
  const out = { dx: 0, dy: 0, k: 1, angle: 0, broken: null, shaking: false, shown: true, labelled: true };
  const f = Math.floor(t * 30), jitter = (amp, salt = 0) => Math.round((noise(f * 7 + th.index * 13 + salt) * 2 - 1) * amp);
  for (const e of th.events) {
    const since = t - e.at;
    if (e.do === 'grow') {
      if (since < 0) { out.shown = false; out.labelled = false; continue; }
      out.k *= easeOut(clamp01(since / LASTS.grow));
      if (since < LASTS.grow * 0.7) out.labelled = false;
    }
    if (since < 0) continue;
    if (e.do === 'shrink') {
      const k = clamp01(since / LASTS.shrink);
      out.k *= 1 - k * k;
      if (k >= 1) { out.shown = false; out.labelled = false; }
    } else if (e.do === 'launch') {
      const plane = th.w > th.h * 1.3, climb = since - (plane ? 0.2 : LASTS.rumble);
      if (climb < 0) { out.dx += jitter(1); continue; }
      out.labelled = false;
      const k = climb / LASTS.climb;
      if (plane) {
        const dir = th.flip ? -1 : 1;
        out.dx += Math.round(dir * k * k * 220);
        out.dy -= Math.round(Math.max(0, k - 0.25) ** 2 * 2.2 * (th.feet + 20));
      } else out.dy -= Math.round(k * k * (th.feet + 30));
      if (th.top + out.dy + th.h < 0 || th.x + out.dx + th.w / 2 < 0 || th.x + out.dx - th.w / 2 > 320) out.shown = false;
    } else if (e.do === 'break') {
      out.broken = clamp01(since / (LASTS.crack + LASTS.shatter));
      if (th.up && since > LASTS.crack) out.labelled = false;   // its pieces fall to the ground, and its label is not left in the sky
    } else if (e.do === 'shake' || e.do === 'hit') {
      const long = e.do === 'hit' ? 0.6 : LASTS.shake, now = e.again ? since % (long * 2) : since;
      if (now < long) { out.dx += jitter(3, 1); out.dy += jitter(1, 2); out.shaking = true; }
    } else if (e.do === 'crash') {
      const into = things.get(e.into);
      if (!into) continue;
      const dir = Math.sign(into.x - th.x) || 1, reach = into.x - dir * (into.w / 2 + th.w / 2 - 2) - th.x, { rush, hit, back } = LASTS;
      if (since < rush) out.dx += Math.round(reach * (since / rush) ** 2);
      else if (since < rush + hit) { out.dx += Math.round(reach); out.dy += jitter(1, 3); out.shaking = true; }
      else out.dx += Math.round(reach * (1 - easeOut(clamp01((since - rush - hit) / back))));
    } else if (e.do === 'burst') {
      if (th.up && !e.again && since >= 0.12) { out.shown = false; out.labelled = false; }   // a firework, a balloon: gone with a bang
    } else if (e.do === 'spin') {
      out.angle += (since / 1.4) * 2 * Math.PI;
    } else if (e.do === 'beat') {
      const c = since % 0.9, bump = (at) => Math.max(0, 1 - Math.abs(c - at) / 0.11);
      out.k *= 1 + 0.16 * Math.max(bump(0.06), 0.7 * bump(0.3));
    } else if (e.do === 'cheer') {
      out.dy -= Math.round(Math.abs(Math.sin(since * Math.PI * 2.2 + th.index * 0.9)) * 10);
    }
  }
  return out;
}

/**
 * Draws a drawing's rows made `k` times as big and turned by `angle` about the letter (ax, ay),
 * which stays where it is: each letter still `sc` pixels, so a thing growing or spinning keeps
 * the one pixel size, with fewer of them while it is small. (x, y) is where its top left would
 * be drawn as it is.
 */
function warped(px, rows, x, y, sc, flip, colours, k, angle, ax, ay) {
  if (k <= 0.02) return;
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), cos = Math.cos(angle), sin = Math.sin(angle);
  const reach = Math.ceil((angle ? Math.hypot(Math.max(ax, w - ax), Math.max(ay, h - ay)) : Math.max(ax, w - ax, ay, h - ay)) * k) + 1;
  for (let v = -reach; v < reach; v++) {
    for (let u = -reach; u < reach; u++) {
      const cx = u + 0.5, cy = v + 0.5, sx = (cos * cx + sin * cy) / k + ax, sy = (-sin * cx + cos * cy) / k + ay;
      const j = Math.floor(sy), i = Math.floor(sx);
      if (j < 0 || j >= h || i < 0 || i >= rows[j].length) continue;
      const ch = rows[j][flip ? rows[j].length - 1 - i : i];
      if (ch === '.' || ch === ' ') continue;
      px.rect(colours?.[ch] || PALETTE[ch] || ch, x + (ax + u) * sc, y + (ay + v) * sc, sc, sc);
    }
  }
}

/** A line of whole letters, `sc` pixels each, from letter (i0, j0) to (i1, j1) of a drawing at (x, y). */
function blockLine(px, c, x, y, sc, i0, j0, i1, j1) {
  const n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0), 1);
  for (let s = 0; s <= n; s++) px.rect(c, x + Math.round(i0 + ((i1 - i0) * s) / n) * sc, y + Math.round(j0 + ((j1 - j0) * s) / n) * sc, sc, sc);
}

/**
 * Draws a thing breaking, `k` of the way (0 to 1): a crack runs down it and across, then it
 * falls apart along the crack, in four pieces that tumble to the ground and lie there.
 * `whole(dx, dy)` draws the thing as it is, moved; `colours` and `flip` are its own.
 */
function breaking(px, th, k, x, y, whole, colours, flip) {
  const { sc } = th, rows = th.drawing.rows, cols = Math.max(...rows.map((r) => r.length)), seed = seedOf(th.id);
  // where the crack runs, row by row, and the row it runs across
  const crack = [];
  let at = Math.floor(cols / 2);
  for (let j = 0; j < rows.length; j++) { at = Math.max(1, Math.min(cols - 2, at + Math.round(noise(seed + j) * 2 - 1))); crack.push(at); }
  const across = Math.max(1, Math.round(rows.length * 0.45)), all = LASTS.crack + LASTS.shatter;
  const cracking = clamp01((k * all) / LASTS.crack);
  if (cracking < 1) {
    whole(0, 0);
    const down = Math.round(rows.length * Math.min(1, cracking * 1.4));
    for (let j = 0; j < down; j++) if (rows[j][crack[j]] !== '.') px.rect(INK, x + crack[j] * sc, y + j * sc, sc, sc);
    if (cracking > 0.5) {
      const reach = Math.round((cols / 2) * (cracking - 0.5) * 2), mid = crack[across];
      blockLine(px, INK, x, y, sc, mid, across, Math.max(0, mid - reach), across + 1);
      blockLine(px, INK, x, y, sc, mid, across, Math.min(cols - 1, mid + reach), across - 1);
    }
    return;
  }
  const s = clamp01((k * all - LASTS.crack) / LASTS.shatter), ground = th.up ? GROUND : th.feet;
  for (const [side, upper] of [[-1, true], [1, true], [-1, false], [1, false]]) {
    // the piece: its own letters, and nothing else
    const piece = rows.map((r, j) => [...r].map((ch, i) => ((upper ? j < across : j >= across) && (side < 0 ? i < crack[j] : i > crack[j]) ? ch : '.')).join(''));
    const used = [];
    piece.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') used.push([i, j]); }));
    if (!used.length) continue;
    const i0 = Math.min(...used.map(([i]) => i)), i1 = Math.max(...used.map(([i]) => i)), j0 = Math.min(...used.map(([, j]) => j)), j1 = Math.max(...used.map(([, j]) => j));
    const ax = Math.round((i0 + i1) / 2), ay = Math.round((j0 + j1) / 2), turn = side * (upper ? 0.6 + noise(seed + 70 + side) * 0.7 : 0.15 + noise(seed + 80 + side) * 0.2) * easeOut(s);
    const half = ((Math.abs(Math.cos(turn)) * (j1 - j0 + 1) + Math.abs(Math.sin(turn)) * (i1 - i0 + 1)) * sc) / 2;
    const drop = (ground - half - (y + (ay + 0.5) * sc)) * s * s, spread = (flip ? -side : side) * (upper ? 10 + noise(seed + 50 + side) * 10 : 3 + noise(seed + 60 + side) * 4) * easeOut(s);
    // a flipped thing is drawn the other way round, so its pieces are too
    const ix = flip ? cols - 1 - ax : ax;
    warped(px, piece, Math.round(x + spread), Math.round(y + Math.max(0, drop)), sc, flip, colours, 1, flip ? -turn : turn, ix, ay);
  }
}

/** A puff of steam (or of dark smoke): a soft circle with a grey edge, `r` big, faded by `level` (0 to 1). */
function puff(px, x, y, r, level, dark = false) {
  if (level <= 0 || r < 1) return;
  px.circle(`rgba(${dark ? '40,40,46' : '110,120,132'},${(0.6 * level).toFixed(2)})`, x, y, r + 1);
  px.circle(`rgba(${dark ? '92,92,100' : '236,240,244'},${(0.92 * level).toFixed(2)})`, x, y, r);
}

/** A comic bang: a bright star with points, `r` big, at x, y. */
function bang(px, x, y, r) {
  if (r < 2) return;
  for (const [c, grow] of [[INK, 2], ['#ff8c2a', 1], [GOLD, 0]]) {
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4 + Math.PI / 8, long = a % 2 ? 0.75 : 1.1;
      for (let s = 0; s <= 4; s++) px.circle(c, x + Math.cos(ang) * r * long * (0.45 + s * 0.14), y + Math.sin(ang) * r * long * (0.45 + s * 0.14), Math.max(1, (1 - s / 5) * r * 0.28) + grow);
    }
    px.circle(c, x, y, r * 0.6 + grow);
  }
  px.circle(LIGHT, x, y, Math.max(1, r * 0.3));
}

/** Flames over a thing, `k` of the way caught (0 to 1): tongues from low on it to well over its top, flickering, with dark smoke and sparks rising off them. */
function flames(t, px, th, k, x, y) {
  const base = Math.round(y + th.h * 0.62), tall = (th.h * 0.75 + 16) * k, seed = seedOf(th.id), step = 7;
  const tongues = Math.max(2, Math.round((th.w - 4) / step));
  // the smoke first, so the flames burn in front of it
  for (let n = 0; n < 5 && k > 0.3; n++) {
    const life = (t * 0.45 + n / 5) % 1;
    puff(px, Math.round(th.x + (noise(seed + n * 7) - 0.5) * th.w * 0.6 + Math.sin(life * 4 + n) * 5), Math.round(base - tall - 4 - life * 40), Math.round(4 + life * 7), (1 - life) * k, true);
  }
  for (let n = 0; n < tongues; n++) {
    const cx = x + 2 + (n + 0.5) * ((th.w - 4) / tongues), flick = 0.7 + 0.3 * Math.sin(t * 9 + n * 2.3 + seed) * Math.cos(t * 6.1 + n);
    const top = Math.round(base - tall * flick * (0.55 + 0.45 * noise(seed + n)) * (n === 0 || n === tongues - 1 ? 0.7 : 1)), h = base - top;
    if (h < 3) continue;
    for (let yy = top; yy < base; yy += 3) {
      const frac = (yy - top) / h, wide = 5 * Math.sqrt(frac) + 1;
      px.rect(RED, Math.round(cx - wide), yy, Math.round(wide * 2), 3);
      if (frac > 0.25) px.rect('#ff8c2a', Math.round(cx - wide * 0.65), yy, Math.max(1, Math.round(wide * 1.3)), 3);
      if (frac > 0.55) px.rect(GOLD, Math.round(cx - wide * 0.3), yy, Math.max(1, Math.round(wide * 0.6)), 3);
    }
  }
  // sparks rising off it
  for (let n = 0; n < 6 && k > 0.5; n++) {
    const life = (t * 0.8 + noise(seed + n * 3)) % 1, sx = x + noise(seed + n * 5) * th.w + Math.sin(t * 3 + n) * 3, sy = base - tall - life * 30;
    px.rect(life < 0.6 ? GOLD : '#ff8c2a', Math.round(sx), Math.round(sy), 2, 2);
  }
}

/**
 * The places where what lies behind a label is pale (a clean floor, a sunny sky, a light
 * wall), so a label there is written in ink with a light shadow, not cream with an ink one:
 * where ink stands out at least twice as well, as test/stage.test.js measures.
 */
export const PALE_BEHIND = {
  ground: new Set(['surgery', 'shop', 'kitchen', 'park', 'station', 'street', 'sea']),
  air: new Set(['office', 'surgery', 'shop', 'school', 'kitchen', 'cafe', 'park', 'station', 'outside', 'street', 'sea'])
};

/** How light a colour (#rgb or #rrggbb) is, as WCAG measures it, and how far apart two lightnesses are. */
function lightness(colour) {
  const hex = String(colour).replace('#', ''), full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Where a place the reel brings is pale behind a label (as PALE_BEHIND says of PLACES), worked out once a drawing. */
const paleOwn = new WeakMap();

/**
 * Whether a label `where` ('ground' or 'air') is written in ink on place `kind`: where what lies
 * behind it is pale. For one of the reel's own places, the middle lightness of the rows a label
 * is written on, right across, decides it, as test/stage.test.js measures PALE_BEHIND: ink where it
 * stands out at least twice as well as the label's light colour does.
 */
function paleBehind(kind, where, drawn) {
  const d = Object.hasOwn(drawn, kind) && isPlaceDrawing(drawn[kind]) ? drawn[kind] : null;
  if (!d) return PALE_BEHIND[where].has(kind);
  if (!paleOwn.has(d)) {
    const ink = lightness(INK), pale = {};
    for (const [at, top, light] of [['ground', GROUND + 4, CREAM], ['air', AIR + 3, LIGHT]]) {
      const behind = [];
      for (let j = Math.floor((top - PLACE_SIZE.y) / PLACE_SIZE.scale); j <= Math.floor((top + 9 - PLACE_SIZE.y) / PLACE_SIZE.scale); j++) {
        for (const letter of d.rows[j] ?? '') behind.push(lightness(d.colours?.[letter] || PALETTE[letter] || '#000000'));
      }
      behind.sort((a, b) => a - b);
      const mid = behind[behind.length >> 1] ?? 0;
      pale[at] = apart(mid, ink) >= 2 * apart(mid, lightness(light));
    }
    paleOwn.set(d, pale);
  }
  return paleOwn.get(d)[where];
}

/** The least gap between a label and the picture's edge. */
const LABEL_MARGIN = 3;

/** A thing's label: as big as fits between its neighbours, down to 10 pixels. */
function labelSize(px, label, room) {
  let size = 14;
  while (size > 10 && px.textW(label, size) > room) size -= 2;
  return size;
}

function drawThing(t, px, th, look, index) {
  if (t < th.from) return;
  const fade = th.gone === Infinity ? 0 : px.clamp((t - th.gone) / 0.6, 0, 1), pz = th.pose;
  if (fade >= 1 || !pz.shown) return;
  const drop = th.grows === undefined ? Math.round(px.tween(t, th.from + index * 0.12, 0.55, -th.feet - 8, 0, 'bounce')) : 0;
  const bob = th.walking ? -Math.abs(Math.round(Math.sin(t * 14) * 2)) : 0;
  const x = Math.round(th.x - th.w / 2) + pz.dx, y = th.top + drop + bob + pz.dy;
  // a shadow, so it stands on the ground: as wide as it is drawn, and none while it is up off it
  const shadow = Math.round((th.w - 8) * Math.min(1, pz.k));
  if (!th.up && drop === 0 && pz.dy > -6 && shadow > 0 && pz.broken === null) px.rect('rgba(0,0,0,0.25)', Math.round(th.x - shadow / 2) + pz.dx, th.feet - 1, shadow, 2);
  if (th.is === 'reelie') {
    const r = Math.round(th.w / 2) - 1, at = Math.round(th.x) + pz.dx, feet = th.feet + drop + bob + pz.dy;
    if (pz.k === 1) reelie(px, at, feet, r, t, true);
    else px.zoom(pz.k, at, th.up ? feet - r : feet, () => reelie(px, at, feet, r, t, true));
  } else {
    const drawing = th.drawing, own = th.rows ? null : look(th, index), flip = th.flip === true || th.facing === -1;
    const colours = own || drawing.colours ? { ...drawing.colours, ...own } : null;
    const whole = (dx, dy) => px.sprite(drawing.rows, x + dx, y + dy, th.sc, flip, colours);
    if (pz.broken !== null) breaking(px, th, pz.broken, x, y, whole, colours, flip);
    else if (pz.k !== 1 || pz.angle) {
      // grows and shrinks from its feet (or its middle, up in the air); turns about its middle
      const cols = Math.round(th.w / th.sc), rows = Math.round(th.h / th.sc), round = pz.angle !== 0 || th.up;
      warped(px, drawing.rows, x, y, th.sc, flip, colours, pz.k, pz.angle, Math.floor(cols / 2), round ? Math.floor(rows / 2) : rows);
    } else whole(0, 0);
  }
  if (fade > 0) px.dither('#13203a', x - 2, y - 2, th.w + 4, th.h + 4, fade);
}


/**
 * Many of `m.what` falling from the top of the picture, or from thing `from` (a cloud, a
 * tree), down to the ground, again and again until the scene ends, `since` seconds after the
 * move. Rain, snow and confetti are drawn as the weather is; anything else as its picture,
 * small, a heavy thing (taller than it is wide) falling fast and straight and a light one
 * drifting and turning.
 */
function falling(t, px, m, i, since, from, drawn) {
  const kind = weatherOf(m.what), drawing = kind ? null : drawingOf(m.what, drawn);
  if (!kind && !drawing) return;
  const cols = drawing ? Math.max(...drawing.rows.map((r) => r.length)) : 1, rowsN = drawing ? drawing.rows.length : 1;
  const heavy = kind === 'rain' || (drawing && rowsN > cols * 1.15), speed = kind === 'rain' ? 230 : heavy ? 140 : kind === 'snow' ? 34 : 44;
  const many = Math.round((kind === 'rain' ? 42 : kind ? 34 : 11) * (from ? 0.4 : 1));
  const left = from ? from.x - from.w / 2 - 4 : 0, wide = from ? from.w + 8 : 320;
  const top = from ? Math.round(from.up ? from.top + from.h * 0.7 : from.top + from.h * 0.3) : -10, span = GROUND - top + 10;
  for (let n = 0; n < many; n++) {
    const start = noise(n * 3.7 + i) * (heavy ? 0.5 : 1.6), go = since - start;
    if (go < 0) continue;
    const fallen = go * speed * (0.85 + 0.3 * noise(n * 1.3)), round = Math.floor(fallen / span), y = top + (fallen % span);
    const lane = left + ((n + noise(n + i * 7 + round * 3)) / many) * wide;
    const x = lane + (kind === 'rain' ? (y - top) * 0.12 : heavy ? 0 : Math.sin(go * 2.2 + n) * 6);
    if (kind === 'rain') {
      if (y > GROUND - 3) { px.rect('#cfe6f2', Math.round(x) - 2, GROUND - 2, 5, 1); continue; }   // a splash where it lands
      px.rect('#2f6fa8', Math.round(x), Math.round(y), 3, 9); px.rect('#9fd4f5', Math.round(x) + 1, Math.round(y) + 1, 1, 7);
    } else if (kind === 'snow') {
      px.rect('#9fb3c8', Math.round(x) - 2, Math.round(y) - 1, 5, 3); px.rect('#9fb3c8', Math.round(x) - 1, Math.round(y) - 2, 3, 5);
      px.rect(LIGHT, Math.round(x) - 1, Math.round(y), 3, 1); px.rect(LIGHT, Math.round(x), Math.round(y) - 1, 1, 3);
    } else if (kind === 'confetti') {
      const turn = Math.floor(go * 9 + n) % 3;
      px.rect(['#ffcc4d', '#55d6be', '#d63a3a', '#8e5bd6', '#ff8c2a', '#3fa34d'][n % 6], Math.round(x), Math.round(y), [4, 2, 1][turn], [1, 2, 4][turn]);
    } else {
      // small: two picture pixels to one of its own, and no more than 8 of them across
      const k = Math.min(1, 8 / Math.max(cols, rowsN));
      warped(px, drawing.rows, Math.round(x - cols), Math.round(y - rowsN), 2, n % 2 === 1, drawing.colours ?? null, k, heavy ? 0 : Math.sin(go * 3 + n) * 0.6, Math.floor(cols / 2), Math.floor(rowsN / 2));
    }
  }
}

/**
 * Draws what happens to thing `th` behind it (`behind`, true) or over it: the moves `on` it
 * whose pictures are not the thing itself (a glow, flames, a burst, puffs rising), and the
 * marks of what it does (a launch's fire and smoke, a shake's lines, a cheer's stars).
 */
function drawEvents(t, px, p, times, things, behind, drawn) {
  p.moves.forEach((m, i) => {
    const at = times[i], since = t - at;
    if (since < 0) return;
    const th = things.get(m.on ?? m.who);
    if (m.do === 'fall' && !behind) falling(t, px, m, i, since, th ?? null, drawn);
    if (m.do === 'cheer' && m.who === undefined) {
      if (!behind) for (const one of things.values()) if (isSomeone(one)) cheered(t, px, one, at);
      return;
    }
    if (!th || t < th.from || (th.grows !== undefined && t < th.grows)) return;
    const x = Math.round(th.x - th.w / 2) + th.pose.dx, y = th.top + th.pose.dy;
    if (m.do === 'glow' && behind) {
      const k = clamp01(since / 0.3), r = Math.round(Math.max(th.w, th.h) * 0.62 + 6), cx = Math.round(th.x), cy = Math.round(th.cy);
      for (const [rr, a] of [[r + 10, 0.16], [r + 3, 0.2], [r - 5, 0.24]]) px.circle(`rgba(255,226,110,${(a * k).toFixed(2)})`, cx, cy, rr);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4, from = r + 2, long = (6 + Math.round(2 * Math.sin(t * 6 + a))) * k;
        for (let s = 0; s < long; s += 3) px.rect(GOLD, Math.round(cx + Math.cos(ang) * (from + s)) - 1, Math.round(cy + Math.sin(ang) * (from + s)) - 1, 3, 3);
      }
    }
    if (m.do === 'rise' && behind) {
      // a picture rises fewer at a time and further, so each is seen by itself
      const drawing = m.what === undefined ? null : drawingOf(m.what, drawn), seed = seedOf(th.id), many = drawing ? 4 : 7, sway = drawing ? 9 : 6;
      for (let n = 0; n < many; n++) {
        const life = (since * 0.55 + n / many) % 1, born = since - life / 0.55;
        if (born < 0) continue;
        const px0 = th.x + (noise(seed + n) - 0.5) * th.w * (drawing ? 0.7 : 0.4) + Math.sin(life * 5 + n) * sway, py0 = th.top + 2 - life * (drawing ? 64 : 46);
        if (drawing) {
          // as small as what falls or bursts out: eight of its pixels at most, two to one, as a send's icon is
          const cols = Math.max(...drawing.rows.map((r) => r.length)), rowsN = drawing.rows.length, k = Math.min(1, 8 / Math.max(cols, rowsN));
          if (life < 0.85) warped(px, drawing.rows, Math.round(px0 - cols), Math.round(py0 - rowsN * 2), 2, false, drawing.colours ?? null, k, 0, Math.floor(cols / 2), rowsN);
        } else puff(px, Math.round(px0), Math.round(py0), Math.round(3 + life * 7), 1 - life);
      }
    }
    if (m.do === 'launch' && behind && th.pose.shown !== false) {
      const plane = th.w > th.h * 1.3, climbing = since > (plane ? 0.2 : LASTS.rumble), seed = seedOf(th.id);
      if (!plane) {
        // smoke billowing out along the ground (not where it starts up in the sky), then a trail behind it
        if (!th.up) for (let n = 0; n < 8; n++) {
          const k = clamp01(since / 1.2), side = n % 2 ? 1 : -1, spread = (8 + n * 5) * k;
          puff(px, Math.round(th.x + side * spread), th.feet - 4 - (n % 3) * 3, Math.round(4 + 5 * k), clamp01(1 - (since - 2.2) / 1.6));
        }
        if (climbing) for (let n = 0; n < 6; n++) puff(px, Math.round(th.x + Math.sin(n * 2 + seed) * 3), Math.round(th.feet + th.pose.dy + n * 12), 4 + n, clamp01(1 - (since - 1.2 - n * 0.15) / 1.8));
      } else if (climbing) for (let n = 0; n < 4; n++) puff(px, Math.round(x + (th.flip ? th.w + n * 6 : -n * 6)), Math.round(y + th.h * 0.6 + n * 2), 2 + n, clamp01(0.9 - n * 0.2));
    }
    if (behind) return;
    if (m.do === 'launch' && th.pose.shown !== false && th.w <= th.h * 1.3) {
      // its fire, under it
      const flick = 0.75 + 0.25 * Math.sin(t * 31), long = Math.round((since < LASTS.rumble ? 10 : 26) * flick), fx = Math.round(th.x) + th.pose.dx, fy = th.feet + th.pose.dy - 2;
      const half = Math.max(4, Math.round(th.w / 6));
      for (const [c, wide, k] of [[RED, half + 2, 1], ['#ff8c2a', half, 0.8], [GOLD, Math.max(2, half - 2), 0.55], [LIGHT, Math.max(1, half - 4), 0.3]]) {
        for (let yy = 0; yy < Math.round(long * k); yy += 3) { const w = Math.max(1, Math.round(wide * (1 - yy / (long * k + 1)))); px.rect(c, fx - w, fy + yy, w * 2, 3); }
      }
    }
    if (m.do === 'burn') flames(t, px, th, clamp01(since / 0.8), x, y);
    if (m.do === 'burst') bursting(px, m, th, since, drawn);
    if (m.do === 'crash' && since >= LASTS.rush && since < LASTS.rush + 1.2) {
      const into = things.get(m.to);
      if (!into) return;
      const dir = Math.sign(into.x - th.x) || 1, k = (since - LASTS.rush) / 0.5, hx = Math.round(into.x - dir * (into.w / 2)), hy = Math.round(Math.max(th.top, into.top) + Math.min(th.h, into.h) * 0.45);
      if (k < 1.4) bang(px, hx, hy, Math.round(20 * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 1.2)));
      // bits knocked off, flying up and falling to the ground
      for (let n = 0; n < 8; n++) {
        const tt = since - LASTS.rush, ang = -Math.PI / 2 + (noise(n * 5.3) - 0.5) * 2.4, v = 50 + noise(n * 2.9) * 50;
        const bx = hx + Math.cos(ang) * v * tt, by = Math.min(GROUND - 2, hy + Math.sin(ang) * v * tt + 160 * tt * tt);
        px.rect(INK, Math.round(bx) - 1, Math.round(by) - 1, 4, 4); px.rect(n % 2 ? '#c9ced6' : GOLD, Math.round(bx), Math.round(by), 2, 2);
      }
    }
    if ((m.do === 'shake' || m.do === 'crash') && th.pose.shaking && th.pose.shown) {
      // lines either side, as a thing shaking is drawn, as long as the thing is big
      const long = Math.round(Math.max(12, Math.min(26, th.h * 0.45)));
      for (const side of [-1, 1]) {
        for (const off of [4, 9]) {
          const h = off === 9 ? Math.round(long * 0.7) : long, lx = Math.round(th.x + th.pose.dx + side * (th.w / 2 + off)) - 1, ly = Math.round(th.cy - h / 2);
          px.rect(INK, lx - 1, ly - 1, 4, h + 2); px.rect(LIGHT, lx, ly, 2, h);
        }
      }
    }
    if (m.do === 'cheer') cheered(t, px, th, at);
    if (m.do === 'spin' && th.pose.shown) {
      // two curved arrows round it, going round with it, as a turning thing is drawn
      const r = Math.round(Math.max(th.w, th.h) / 2 + 6), cx = Math.round(th.x + th.pose.dx), cy = Math.round(th.cy + th.pose.dy), turn = th.pose.angle;
      for (const half of [0, Math.PI]) {
        for (let a = 0; a < 1.3; a += 0.12) { const ang = turn + half + a; px.rect(INK, Math.round(cx + Math.cos(ang) * r) - 2, Math.round(cy + Math.sin(ang) * r) - 2, 4, 4); }
        for (let a = 0; a < 1.3; a += 0.12) { const ang = turn + half + a; px.rect(LIGHT, Math.round(cx + Math.cos(ang) * r) - 1, Math.round(cy + Math.sin(ang) * r) - 1, 2, 2); }
        const tip = turn + half + 1.35, tx = Math.round(cx + Math.cos(tip) * r), ty = Math.round(cy + Math.sin(tip) * r);
        px.rect(INK, tx - 3, ty - 3, 7, 7); px.rect(LIGHT, tx - 2, ty - 2, 5, 5);
      }
    }
    if (m.do === 'beat' && th.pose.shown) {
      // short lines out from it on each beat, as a throbbing thing is drawn
      const c = since % 0.9;
      if (c < 0.18 || (c > 0.26 && c < 0.4)) {
        const cx = Math.round(th.x), cy = Math.round(th.cy), r = Math.round(Math.max(th.w, th.h) / 2 + 5);
        for (const ang of [-2.6, -3.14, 2.6, -0.55, 0, 0.55]) {
          for (let d = 0; d < 8; d += 2) px.rect(INK, Math.round(cx + Math.cos(ang) * (r + d)) - 2, Math.round(cy + Math.sin(ang) * (r + d)) - 2, 4, 4);
          for (let d = 0; d < 8; d += 2) px.rect(LIGHT, Math.round(cx + Math.cos(ang) * (r + d)) - 1, Math.round(cy + Math.sin(ang) * (r + d)) - 1, 2, 2);
        }
      }
    }
  });
}

/** Fireworks' colours, a pair to a burst. */
const SPARKS = [['#ffcc4d', '#fdf6e3'], ['#ff7eb6', '#ffcc4d'], ['#55d6be', '#fdf6e3'], ['#d63a3a', '#ffcc4d'], ['#8e5bd6', '#ff7eb6']];
/** What a burst on the ground throws out that comes with dark smoke: a volcano's or a blast's, not a bottle's spray. */
const FIERY = ['fire', 'flame', 'lava', 'magma', 'rock', 'ash', 'spark', 'coal'];

/**
 * A burst on thing `th`, `since` seconds after the move: in the air, a firework's ring of
 * sparks (and the thing is gone, as a firework or a balloon is); on the ground, a flash at
 * its top and a fountain thrown up from it, with dark smoke, as a volcano erupts. With
 * `m.what`, what is thrown out is that picture, small.
 */
function bursting(px, m, th, since, drawn) {
  const every = 2.2, now = m.again ? since % every : since, round = m.again ? Math.floor(since / every) : 0;
  if (now > 2.6) return;
  const air = th.up === true, cx = Math.round(th.x + th.pose.dx), cy = Math.round(air ? th.cy : th.top + 3);
  const drawing = m.what === undefined ? null : drawingOf(m.what, drawn), seed = seedOf(th.id) + round * 17;
  const cols = drawing ? Math.max(...drawing.rows.map((r) => r.length)) : 0, rowsN = drawing ? drawing.rows.length : 0, k = drawing ? Math.min(1, 8 / Math.max(cols, rowsN)) : 1;
  if (now < 0.4) bang(px, cx, cy, Math.round(Math.min(air ? 12 : 14, th.w / 2 + 4) * Math.min(1, now / 0.1) * (1 - Math.max(0, now - 0.2) / 0.25)));
  const many = drawing ? 10 : air ? 28 : 30, [c1, c2] = SPARKS[seed % SPARKS.length];
  for (let n = 0; n < many; n++) {
    const ang = air ? (n / many) * 2 * Math.PI + noise(seed + n) * 0.2 : -Math.PI / 2 + (noise(seed + n * 2.1) - 0.5) * 1.4;
    const v = air ? 150 + (n % 2) * 45 : 90 + noise(seed + n * 4.3) * 90, fall = air ? 18 : 150, life = air ? 1.5 : 1.1 + noise(seed + n) * 0.6;
    if (now > life) continue;
    // a firework's sparks fly out fast and hang; what a volcano throws flies up and falls back
    const out = (tt) => (air ? (1 - Math.exp(-3 * tt)) / 3 : tt), at = (tt) => [cx + Math.cos(ang) * v * out(tt), cy + Math.sin(ang) * v * out(tt) + fall * tt * tt];
    const [bx, by] = at(now);
    if (by > GROUND + 4) continue;
    if (drawing) { warped(px, drawing.rows, Math.round(bx - cols), Math.round(by - rowsN), 2, false, drawing.colours ?? null, k, 0, Math.floor(cols / 2), Math.floor(rowsN / 2)); continue; }
    if (air) {
      // a spark and its trail, flickering as it dies
      if (now > 0.9 && Math.floor(now * 20 + n) % 3 === 0) continue;
      for (const back of [0.16, 0.08]) { const [tx, ty] = at(Math.max(0, now - back)); px.rect(c2, Math.round(tx) - 1, Math.round(ty) - 1, 2, 2); }
      px.rect(n % 3 ? c1 : c2, Math.round(bx) - 2, Math.round(by) - 2, 4, 4);
    } else px.rect([RED, '#ff8c2a', GOLD, '#ff8c2a'][n % 4], Math.round(bx) - 1, Math.round(by) - 1, 4, 4);
  }
  // dark smoke rising after it, from the ground, where what bursts out is fire (a fizzy drink's spray has none)
  if (now > 0.25 && !air && (m.what === undefined || FIERY.includes(m.what))) for (let n = 0; n < 5; n++) {
    const up = (now - 0.25) * 16;
    puff(px, Math.round(cx + (n - 2) * 7 + Math.sin(now * 2 + n) * 2), Math.round(cy - up - (n % 2) * 5), Math.round(5 + (now - 0.25) * 5), clamp01(1 - (now - 0.25) / 2.2), true);
  }
}

/** A cheer's stars and confetti over thing `th`, from time `at`. */
function cheered(t, px, th, at) {
  if (!th.pose.shown) return;
  px.confetti(t, at, Math.round(th.x), th.top - 6, 18);
  const seed = seedOf(th.id);
  for (let n = 0; n < 3; n++) {
    const sx = Math.round(th.x + (n - 1) * (th.w / 2 + 2)), sy = Math.round(th.top + th.pose.dy - 8 - (n === 1 ? 6 : 0) + Math.sin(t * 5 + n + seed) * 2);
    if (Math.floor(t * 4 + n) % 3 !== 0) { px.rect(INK, sx - 3, sy - 1, 7, 3); px.rect(INK, sx - 1, sy - 3, 3, 7); px.rect(GOLD, sx - 2, sy, 5, 1); px.rect(GOLD, sx, sy - 2, 1, 5); }
  }
}

/**
 * Where a plate `w` by `h` (a meter, a count) goes for thing `th`: `rise` above its top, or,
 * where that is past the top of the picture (a thing up in the sky), beside it, on a side
 * inside the picture that no other of `things` is on, or else under its label: never over it.
 */
function plateAt(px, th, w, h, rise, things) {
  if (th.top - rise >= 2) return { x: px.clamp(Math.round(th.x - w / 2), 2, px.W - w - 2), y: th.top - rise };
  const y = Math.max(2, Math.round(th.cy - h / 2)), sides = [Math.round(th.x - th.w / 2 - 6 - w), Math.round(th.x + th.w / 2 + 6)];
  const clear = (x) => x >= 2 && x + w <= px.W - 2 && ![...things.values()].some((o) => o !== th && o.pose?.shown !== false &&
    o.x - o.w / 2 < x + w && o.x + o.w / 2 > x && o.top < y + h && o.feet > y);
  const side = sides.find(clear);
  if (side !== undefined) return { x: side, y };
  return { x: px.clamp(Math.round(th.x - w / 2), 2, px.W - w - 2), y: th.feet + 14 };
}

/** A small icon that flies from one thing to another; with a barrier between them, it bounces back off it. */
function flying(t, px, m, a, b, at, wall, drawn) {
  const takes = 1.4, since = t - at, k0 = m.again ? (since % (takes + 0.4)) / takes : since / takes;
  if (k0 < 0 || k0 > 1) return;
  let k = k0;
  if (wall) k = k0 < 0.5 ? k0 : 1 - k0;   // to the barrier, and back
  const drawing = drawingOf(m.what, drawn), w = Math.max(...drawing.rows.map((r) => r.length)) * 2, h = drawing.rows.length * 2;
  // it arcs over them, less high between things up in the sky, so it stays in the picture and off their labels
  const arc = Math.max(0, Math.min(30, Math.min(a.cy, b.cy) - h / 2 - 2));
  const x = px.lerp(a.x, b.x, k), y = px.lerp(a.cy, b.cy, k) - Math.sin(k * Math.PI) * arc;
  px.sprite(drawing.rows, Math.round(x - w / 2), Math.round(y - h / 2), 2, false, drawing.colours ?? null);
}

/**
 * Draws stage `p` at time t, with `look(thing, i)` giving a person's colours (personLook in
 * pictures.js) and `drawn` the reel's own drawings by name.
 */
export function drawStage(t, px, p, look = () => null, drawn = {}) {
  const times = moveTimes(p.moves), things = layout(t, p, times, drawn);
  const live = (i) => t >= times[i];
  const blocked = (m) => p.moves.some((o, j) => o.do === 'block' && live(j) &&
    ((o.from === m.from && o.to === m.to) || (o.from === m.to && o.to === m.from)));
  // a moon of the reel's own takes the sky's place, so there are never two
  place(t, px, p.place, { moon: !p.things.some((th) => th.is === 'moon'), drawn });

  // behind the things: streams and waves
  p.moves.forEach((m, i) => {
    if (!live(i)) return;
    const a = things.get(m.from), b = things.get(m.to), on = things.get(m.on);
    if (m.do === 'pulse' && on && t >= on.from) {
      // rings that spread and fade, kept inside the picture
      for (const lag of [0, 0.5]) {
        const k = ((t - times[i]) * 0.8 + lag) % 1, r = Math.round(Math.min(on.w / 2 + 3 + k * 14, on.x - 2, px.W - on.x - 2, GROUND - on.cy - 2));
        if (k < 0.85) px.ring(GOLD, Math.round(on.x), Math.round(on.cy), r, 2);
      }
    }
    if (!a || !b) return;
    if (m.do === 'flow') {
      for (let n = 0; n < 6; n++) {
        const k = ((t - times[i]) * 0.45 + n / 6) % 1, x = px.lerp(a.x, b.x, k), y = px.lerp(a.cy, b.cy, k);
        px.rect(INK, x - 3, y - 3, 6, 6); px.rect(TEAL, x - 2, y - 2, 4, 4);
      }
    } else if (m.do === 'wave') {
      // a wave back the other way, an answer to one already there, runs a little lower so both are seen
      const back = p.moves.some((o, j) => j < i && o.do === 'wave' && o.from === m.to && o.to === m.from) ? 10 : 0;
      const dir = Math.sign(b.x - a.x) || 1, x0 = a.x + dir * (a.w / 2 + 4), x1 = b.x - dir * (b.w / 2 + 4);
      const reach = px.clamp((t - times[i]) / 1.0, 0, 1), span = (x1 - x0) * reach;
      for (let d = 0; Math.abs(d) < Math.abs(span); d += dir * 4) {
        const k = d / (x1 - x0 || 1), y = px.lerp(a.cy, b.cy, k) + back, h = 3 + Math.round(Math.abs(Math.sin(t * 7 + d * 0.3)) * 10);
        px.rect(back ? TEAL : GOLD, x0 + d, Math.round(y - h / 2), 2, h);
      }
    }
  });

  // behind the things: a glow, puffs rising, a launch's smoke
  drawEvents(t, px, p, times, things, true, drawn);
  [...things.values()].forEach((th, i) => drawThing(t, px, th, look, i));
  // over the things, under the labels: what falls, flames, a burst, a bang, a shake's lines, a cheer's stars
  drawEvents(t, px, p, times, things, false, drawn);

  // the labels, each as big as fits between its neighbours and inside the picture
  const shown = [...things.values()].filter((th) => th.label && t >= th.from + 0.5 && th.gone === Infinity && th.pose.labelled);
  for (const th of shown) {
    const near = shown.filter((o) => o !== th && o.feet === th.feet).map((o) => Math.abs(o.x - th.x));
    const edges = [2 * (th.x - LABEL_MARGIN), 2 * (px.W - th.x - LABEL_MARGIN)];
    const room = Math.min(SPOT_WIDTH * 2 - 6, ...near.map((d) => d - 6), ...edges), size = labelSize(px, th.label, room);
    // one too long even at the smallest size goes onto more lines, and a line that still does
    // not fit at either end moves in from the edge
    // the pixel font's letters stand a little shorter than its size, so lines a size apart do not touch
    const y = th.up ? th.feet + 3 : GROUND + 4, most = Math.max(1, Math.floor((px.H - y) / size));
    const lines = px.textW(th.label, size) > room ? px.wrap(th.label, room, size) : [th.label];
    if (lines.length > most) lines.splice(most - 1, Infinity, lines.slice(most - 1).join(' '));   // never below the picture
    lines.forEach((line, i) => {
      const half = px.textW(line, size) / 2, x = Math.round(px.clamp(th.x, LABEL_MARGIN + half, px.W - LABEL_MARGIN - half));
      if (paleBehind(p.place, th.up ? 'air' : 'ground', drawn)) px.text(line, x, y + i * size, size, INK, 'center', LIGHT);
      else px.text(line, x, y + i * size, size, th.up ? LIGHT : CREAM, 'center', INK);
    });
  }

  // in front of the things: what flies, rises, piles up and is said
  p.moves.forEach((m, i) => {
    if (!live(i)) return;
    const at = times[i], a = things.get(m.from), b = things.get(m.to), th = things.get(m.on ?? m.who);
    if (m.do === 'send' && a && b) flying(t, px, m, a, b, at, blocked(m), drawn);
    if (m.do === 'block' && a && b) {
      const x = Math.round((a.x + b.x) / 2), h = Math.round(px.tween(t, at, 0.4, 0, 54, 'back')), top = GROUND - h;
      px.rect(INK, x - 5, top - 1, 10, h + 1); px.rect(RED, x - 4, top, 8, h);
      for (let y = top + 4; y < GROUND - 4; y += 10) px.rect(LIGHT, x - 4, y, 8, 3);
    }
    // nothing is shown on a thing that is not there: not come yet, gone, grown not yet, or shrunk, launched or burst away
    if (!th || t < th.from || t >= th.gone + 0.3 || th.pose.shown === false) return;
    if (m.do === 'pile') {
      // beside the thing, on whichever side has room
      const n = Math.min(m.count, Math.floor((t - at) / 0.3) + 1), x = th.x + th.w / 2 + 20 <= px.W ? Math.round(th.x + th.w / 2 + 4) : Math.round(th.x - th.w / 2 - 18);
      for (let c = 0; c < n; c++) { const y = th.feet - 5 - c * 5; px.rect(INK, x - 1, y - 1, 16, 6); px.rect(GOLD, x, y, 14, 4); px.rect('#c98a12', x, y + 3, 14, 1); }
    }
    if (m.do === 'meter') {
      const w = Math.max(44, th.w), { x, y } = plateAt(px, th, w, 7, 12, things);
      const k = px.tween(t, at, 2, 0, m.to ?? 1, 'linear');
      px.rect(INK, x - 1, y - 1, w + 2, 9); px.rect(LIGHT, x, y, w, 7); px.rect(GREEN, x, y, Math.round(w * k), 7);
    }
    if (m.do === 'count') {
      const v = px.tween(t, at, 1.4, 0, m.to, 'out'), whole = Number.isInteger(m.to);
      const shownV = whole ? String(Math.round(v)) : v.toFixed(2);
      // on a plate as wide as the number at its end, so it does not shift as it counts
      const end = `${m.before ?? ''}${whole ? m.to : m.to.toFixed(2)}${m.after ?? ''}`, w = px.textW(end, 20) + 12;
      const { x, y } = plateAt(px, th, w, 24, 28, things);
      px.window(x, y, w, 24, NAVY);
      px.text(`${m.before ?? ''}${shownV}${m.after ?? ''}`, x + w / 2, y + 2, 20, GOLD, 'center', INK);
    }
    if (m.do === 'mark') {
      if (px.tween(t, at, 0.3, 0, 1, 'back') < 0.5) return;
      const cx = px.clamp(Math.round(th.x + th.w / 2 - 2), 13, px.W - 13), cy = Math.max(13, th.top + 2);   // inside the picture
      px.circle(INK, cx, cy, 11); px.circle(LIGHT, cx, cy, 10);
      px.sprite(ICONS[m.with], cx - 8, cy - 8, 1);
    }
    if (m.do === 'say') {
      // a bubble lasts until the same thing says something else
      const next = p.moves.findIndex((o, j) => j > i && o.do === 'say' && o.who === m.who && live(j));
      if (next !== -1) return;
      const w = Math.min(140, px.textW(m.text, 12) + 10), x = px.clamp(Math.round(th.x - w / 2), 4, px.W - w - 4);
      px.bubble(m.text, x, Math.max(2, th.top - 28), 12, Math.round(th.x), LIGHT, '#202020', 130);
    }
  });
}
