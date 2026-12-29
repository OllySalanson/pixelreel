// The stage: a ready-made picture that shows something happening, not a sign for it. A place,
// a few things standing in it, and moves between them, each move landing on the words the
// narrator says: a letter flies from the bank to the house, a barrier rises, coins pile up.
// Plain data, like every other picture, so it is checked before it is played and nothing in
// it ever runs. Pure: no DOM. pictures.js draws it and checks it; pacing.mjs times its moves.
import { framed, GLIDES, seen, towards, WHOLE } from './camera.js';
import { between, boxesOf, calmed } from './calm.js';
import { ICONS } from './icons.js';
import { EYED, FACED, LEGS, PEOPLE, personRows, THINGS, WEARS } from './library.js';
import { PALETTE, thinned } from './palette.js';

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
  surgery: 'A doctors\u2019 surgery or a hospital: a pale wall with a green first aid sign, and a clean floor.',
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

/**
 * The library's and the bank's pictures of the moon and the sun: those that are it (`is`), and those that have it in
 * them (`shows`). A sky drawn here leaves its own out for a reel that brings one, so there are never two.
 */
export const SKY = {
  moon: {
    is: ['moon', 'full-moon', 'gibbous-moon', 'half-moon', 'crescent-moon', 'lunar-eclipse'],
    shows: ['moon-behind-cloud', 'moon-phases', 'earth-and-moon', 'tides', 'night-sky', 'rainy-night', 'crescent-and-star']
  },
  sun: {
    is: ['sun', 'solar-eclipse', 'solar-flare', 'sunspot', 'sun-layers'],
    shows: ['sun-behind-cloud', 'sun-and-showers', 'sunbeams', 'sunrise', 'sunset', 'sun-path', 'heatwave', 'desert', 'water-cycle', 'day-and-night', 'blue-light-ray', 'red-light-ray', 'earth-orbiting-sun', 'solar-system']
  }
};

/** True if stage `p` brings a moon or a sun (`body`) of its own, or one of its things turns into it. */
const brings = (p, body) => [...p.things.map((th) => th.is), ...p.moves.filter((m) => m.do === 'change').map((m) => m.what)]
  .some((is) => SKY[body].is.includes(is) || SKY[body].shows.includes(is));

/**
 * What a reel's opening title is drawn over: its first stage that is set somewhere, just as that scene opens, or null if it has
 * none. What comes in later is left out, and what hangs in the sky, where the title's words are; its labels are not drawn
 * (`shade`, drawStage), but kept, as who somebody is goes by theirs. So the words lift and the story starts where it stood.
 * It `opens`: they come on one after another (ENTERS), its people breathe, and the place slips by behind them (GLIDE), as a first picture in which nothing moved for 4 to 6
 * seconds was taken for one that had stuck (10 reels of 12, 23 Dec 2026).
 */
export function openingStage(scenes) {
  const pictures = scenes.map((s) => s.picture), said = pictures[(pictures[0]?.scene ?? 0) - 1];
  const stage = said?.type === 'stage' ? said : pictures.find((p) => p?.type === 'stage' && p.place !== 'plain');
  if (!stage) return null;
  const later = new Set(stage.moves.filter((m) => BRINGS.has(m.do)).map((m) => m.who));
  // a calendar's day is left off where the title, over it, does not name it: "Ends 17 January" stood over a 1
  const named = [pictures[0]?.text, pictures[0]?.sub].map(dayNamed), dated = (th) => (th.is === 'calendar' && dayNamed(th.label) && !named.includes(dayNamed(th.label)) ? { ...th, label: undefined } : th);
  const things = stage.things.filter((th) => !th.up && !later.has(th.id)).map(dated), there = (id) => things.some((th) => th.id === id);
  // what the scene puts on something, or joins, is so already: whoever wakes at 3am is in bed from the first, not stood beside it
  const stays = stage.moves.filter((m) => (m.do === 'put' && there(m.on) && (there(m.what) || !stage.things.some((th) => th.id === m.what))) || (m.do === 'join' && there(m.from) && there(m.to)));
  return { ...stage, things, moves: stays.map((m) => ({ ...m, at: -2 })), opens: true, arrives: true };
}

/** The spots a thing can stand in, left to right, and their middles. */
export const SPOTS = { 'far-left': 36, left: 98, middle: 160, right: 222, 'far-right': 284 };
const SPOT_NAMES = Object.keys(SPOTS);
const SPOT_WIDTH = 62;
/** How far two things side by side may run into each other, in picture pixels, before it shows. */
const OVERLAP = 6;
/** And how far whatever eats may, with what it eats: its nose is in the grass, or on the mouse. */
const AT_TABLE = 20;

/**
 * How big a thing is drawn: picture pixels to one of its drawing's. One size of pixel throughout, and a big thing a little bigger. What fits
 * in a hand is small beside a person, where the service brings it on (service/swap.mjs); no writer is told of it (format.js).
 */
export const SIZES = { small: 2, medium: 3, big: 4 };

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
  count: { says: 'a number over a thing, `to`, with `before` (such as £) and `after` (such as " days")', needs: ['on', 'to'] },
  mark: { says: 'a badge pops up on a thing: tick, cross, question, warning, lock, clock, heart or star', needs: ['on', 'with'] },
  pulse: { says: 'rings spread out from a thing: it is ringing, working, switched on', needs: ['on'] },
  say: { says: 'a speech bubble over a thing, four words at most', needs: ['who', 'text'] },
  walk: { says: 'a thing walks to a free spot (or one whose thing has left)', needs: ['who', 'to'] },
  leave: { says: 'a thing fades away', needs: ['who'] },
  // what happens to a thing, or across the whole stage: the events
  fall: { says: 'many of `what` fall from the sky, or from `on` (a cloud, a tree), until the scene ends: rain, snow or confetti (what: rain, snow, confetti), leaves (leaf), money (banknote)', needs: ['what'] },
  rise: { says: 'puffs of steam or smoke rise from a thing until something else happens: a kettle boils, a chimney smokes, water evaporates; with `what`, that rises instead (bubble, music note)', needs: ['on'] },
  grow: { says: 'a thing grows up from nothing to its full size: a plant, a tree, a new building (it is not there until now)', needs: ['who'] },
  shrink: { says: 'a thing shrinks away to nothing: ice melting, a candle burning down, savings running out', needs: ['who'] },
  burst: { says: 'a thing bursts with a flash and a bang: a firework, a volcano erupting, an explosion; with `what`, it throws that out (water drops for a splash); again: true for one burst after another', needs: ['on'] },
  launch: { says: 'a thing lifts off and flies up out of the picture: a rocket on its fire and smoke, a plane taking off', needs: ['who'] },
  burn: { says: 'flames catch on a thing and burn until the scene ends: a house on fire, paper catching light, a campfire', needs: ['on'] },
  break: { says: 'a thing cracks and falls to pieces: a glass smashing, a window breaking, a screen cracking', needs: ['who'] },
  shake: { says: 'a thing shakes hard: an earthquake, a sneeze, a cough, a phone buzzing; again: true shakes it again and again', needs: ['who'] },
  crash: { says: 'a thing rushes into another with a bang, and both shake: a car crash, a collision, a tackle', needs: ['who', 'to'] },
  glow: { says: 'a thing lights up and shines until the scene ends: a bulb coming on, a lamp, a bright idea', needs: ['on'] },
  spin: { says: 'a thing turns round and round until something else happens: a wheel, a gear, a fan, the Earth', needs: ['who'] },
  beat: { says: 'a thing throbs, bigger and smaller, until something else happens: a heart beating', needs: ['who'] },
  cheer: { says: 'a thing jumps for joy, with stars over it, until something else happens: someone winning, a crowd cheering (leave out who and every person on the stage cheers)', needs: [] },
  // what one thing does to another, or becomes
  fight: { says: 'two things rush at each other, clash and spring back, again and again until the scene ends or one of them does something else (cheers, leaves): a battle, a war, a boxing match, two rivals', needs: ['who', 'to'] },
  change: { says: 'a thing turns into `what` where it stands, so `what` is not one of the things too: a caterpillar into a butterfly, a boy into a man (what: man), one rock into another; with `wears` for a person who becomes somebody else, and `label` for what it is called from then on', needs: ['who', 'what'] },
  eat: { says: '`who` eats `what` in bites, until it is gone: a person eating bread, a cow eating grass (what: a thing on the stage by its id, which goes to its mouth, or any food by name; again: true eats one after another)', needs: ['who', 'what'] },
  pour: { says: 'a thing is tipped up over another and a stream runs from it, filling it up or running down it: tea from a pot into a cup, a watering can over a plant (a tap just runs; a person pours from a jug); with `what` when it is not water, such as milk, tea or sand', needs: ['from', 'to'] },
  orbit: { says: 'a thing goes round and round another until the scene ends, behind it and then in front: the Moon round the Earth, an electron round a nucleus', needs: ['who', 'to'] },
  push: { says: 'a pipe already full of marbles runs from one thing to another, and pushing one in at this end drops one out at the other at once: a full pipe, a queue, the push in an electric wire. The pipe is there from the start, before the push; again: true pushes one after another, and a push each way, both again: true, rocks them to and fro', needs: ['from', 'to'] },
  put: { says: '`what` is put on another thing and stays there: a cloth on a stain, a plaster on a knee, a lid on a pan, somebody into bed (what: a thing or a person on the stage by its id, or any thing by name)', needs: ['what', 'on'] },
  join: { says: 'a lead, a rope or a pipe runs from one thing to another and stays: a battery wired to a bulb, a boat tied to a post (what: cable, leads, red-lead, black-lead, rope, chain, pipe or hose)', needs: ['from', 'to'] }
};
/** The moves that bring a thing in (it is not there before), and those that take it away (it is not there after). */
export const BRINGS = new Set(['arrive', 'grow']);
export const TAKES = new Set(['leave', 'shrink', 'launch']);
/** The id of the thing that is gone once move `m` is done: the one that leaves, or the one that is eaten. Undefined for a move that takes nothing away. */
export const takenBy = (m) => (m.do === 'eat' ? m.what : TAKES.has(m.do) ? m.who : undefined);
/** Whether move `i` of `moves`, begun at their `times`, brings back a thing that has been on the stage and gone from it: the nurse who goes at noon and is back at six. */
export const isBack = (moves, times, i) => BRINGS.has(moves[i].do) && moves.some((m, j) => takenBy(m) === moves[i].who && (times[j] < times[i] || (times[j] === times[i] && j < i)));
/** Whether what move `i` did to somebody went with them: by time `t` they have left and are back, and the goodbye over their head, or the fire under a rocket, is not (isBack). */
const wentWith = (moves, times, t, i) => { const id = moves[i].on ?? moves[i].who; return id !== undefined && moves.some((m, j) => m.who === id && times[j] <= t && (times[j] > times[i] || (times[j] === times[i] && j > i)) && isBack(moves, times, j)); };
/** The id of the thing that leaves its own spot free once move `m` is done, other than by a walk: one that is gone (takenBy), or put on another. */
export const leftBy = (m) => (m.do === 'put' ? m.what : takenBy(m));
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
/**
 * What can be poured without a picture of it, by the words that name it, as [colour, the light on it,
 * its dark edge]: anything else pours in the colours of its own picture.
 */
export const LIQUIDS = {
  water: { colours: ['#4aa3df', '#d6f1fd', '#1f4e9c'], words: ['water', 'rain', 'rainwater', 'ice', 'sea'] },
  milk: { colours: ['#fdf6e3', '#ffffff', '#8fa3b8'], words: ['milk', 'cream', 'yoghurt', 'salt', 'sugar', 'flour'] },
  tea: { colours: ['#b5651d', '#eebd86', '#5a3218'], words: ['tea', 'teapot', 'broth', 'stock', 'soup'] },
  coffee: { colours: ['#6b3e1c', '#c99a66', '#2e1a0c'], words: ['coffee', 'chocolate', 'cocoa', 'gravy', 'cola'] },
  juice: { colours: ['#ff9a2a', '#ffe08a', '#a8541a'], words: ['juice', 'squash', 'lemonade', 'smoothie'] },
  wine: { colours: ['#a3243f', '#f0a0a8', '#4a0d1e'], words: ['wine', 'blood', 'sauce', 'ketchup'] },
  oil: { colours: ['#f2c230', '#fff0a8', '#94640f'], words: ['oil', 'honey', 'syrup', 'petrol', 'fuel', 'beer', 'custard', 'batter'] },
  sand: { colours: ['#dcc48c', '#fbeec8', '#8a6c3c'], words: ['sand', 'grain', 'rice', 'gravel', 'soil'] },
  concrete: { colours: ['#9aa3ad', '#dfe5ea', '#4a525c'], words: ['concrete', 'cement', 'plaster', 'mortar'] },
  lava: { colours: ['#ff8c2a', '#ffe08a', '#a3241a'], words: ['lava', 'magma', 'molten'] }
};
/** The liquid `name` pours as, however it is written ("Lukewarm water", "orange-juice"), by its last word that names one, or null. */
export const liquidOf = (name) => {
  if (typeof name !== 'string') return null;
  for (const word of name.toLowerCase().split(/[^a-z]+/).reverse()) for (const [kind, { words: named }] of Object.entries(LIQUIDS)) if (named.includes(word)) return kind;
  return null;
};
/** What a thing can be stained with, as [the patch, its rim]: what is poured (LIQUIDS), and mud, ink and mould. */
export const STAINS = {
  ...Object.fromEntries(['wine', 'coffee', 'tea', 'juice', 'oil', 'milk', 'water'].map((name) => [name, [LIQUIDS[name].colours[0], LIQUIDS[name].colours[2]]])),
  blood: ['#b01e1e', '#4a0808'], mud: ['#7a5230', '#3a2410'], ink: ['#24306e', '#0c1230'], mould: ['#4f6b4a', '#1e2c20']
};
/** The stain `name` is, however it is written ("red wine", "muddy"), or null. */
export const stainOf = (name) => {
  if (typeof name !== 'string') return null;
  const said = name.toLowerCase().split(/[^a-z]+/);
  return Object.keys(STAINS).find((kind) => said.includes(kind)) ?? (said.some((word) => ['mouldy', 'mold', 'mildew'].includes(word)) ? 'mould' : said.includes('muddy') || said.includes('dirt') ? 'mud' : said.includes('damp') || said.includes('wet') ? 'water' : null)
    ?? (Object.hasOwn(STAINS, liquidOf(name) ?? '') ? liquidOf(name) : null);
};
/**
 * What joins two things, by the words that name it: how thick it is, how far it hangs (0 for a pipe, which is stiff), and
 * the colours of each line of it, as [colour, the light on it]. Jump leads are two, red and black, and each may be shown
 * alone (`end`: the terminal it goes to, 0 the red one's and 1 the black one's): the black one goes on bare metal, where the
 * red one with it would be a short.
 */
const RED_LEAD = ['#d63a3a', '#ff9a8a'], BLACK_LEAD = ['#39414d', '#8b95a3'];
export const LINES = {
  cable: { thick: 2, hangs: 1, colours: [['#5b6675', '#aab4c0']], words: ['cable', 'cables', 'wire', 'wires', 'cord', 'flex', 'lead', 'plug', 'charger'] },
  leads: { thick: 2, hangs: 1, colours: [RED_LEAD, BLACK_LEAD], words: ['leads', 'jumper', 'jump'] },
  'red-lead': { thick: 2, hangs: 1, colours: [RED_LEAD], end: 0, words: [] },
  'black-lead': { thick: 2, hangs: 1, colours: [BLACK_LEAD], end: 1, words: [] },
  rope: { thick: 2, hangs: 1, colours: [['#b98a4e', '#ecca92']], words: ['rope', 'string', 'thread', 'ribbon', 'line', 'tape', 'leash', 'cotton'] },
  chain: { thick: 2, hangs: 1, colours: [['#8b95a3', '#e6ebf0']], links: true, words: ['chain', 'chains', 'links'] },
  pipe: { thick: 5, hangs: 0, colours: [['#8b95a3', '#dfe5ea']], words: ['pipe', 'pipes', 'tube', 'pipeline', 'duct', 'drain'] },
  hose: { thick: 3, hangs: 1, colours: [['#3f9a4a', '#a6e08a']], words: ['hose', 'hosepipe', 'tubing'] }
};
/** The line (LINES) `name` is, however it is written ("jump leads", "fuel-pipe"), or a cable for anything else. */
export const lineOf = (name) => {
  const said = String(name ?? '').toLowerCase().split(/[^a-z]+/), one = ['red', 'black'].filter((colour) => said.includes(colour));
  if (one.length === 1 && [...LINES.leads.words, ...LINES.cable.words, 'clip', 'clamp'].some((word) => said.includes(word))) return `${one[0]}-lead`;
  return ['leads', ...Object.keys(LINES)].find((kind) => LINES[kind].words.some((word) => said.includes(word))) ?? 'cable';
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
    if (Math.abs(plain.length - known.length) >= bestDistance) continue;   // two names are at least as far apart as one is longer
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
const drawingFor = (th, drawn) => (Object.hasOwn(PEOPLE, th.is) ? { rows: th.known?.you?.rows ?? personRows(th.is, th.wears ?? null, faceOf(th)) } : drawingOf(th.is, drawn));
/** The rows somebody's clothes are laid over: their own, but an outline has eyes and a mouth, or eyes alone beside a real person (`beside`), who has neither (samePeople in pictures.js). */
const faceOf = (th) => (!PEOPLE[th.is].outline || (th.grey && !th.beside) || th.known?.hushed ? PEOPLE[th.is].rows : th.beside ? EYED : FACED);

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
 * the ground; a thing with no spot is left out, for the checks to name. With the stage's `moves`,
 * a thing may stand closer to what it eats.
 */
export function crowded(things, drawn = {}, moves = []) {
  const eats = (a, b) => Array.isArray(moves) && moves.some((m) => isPlain(m) && m.do === 'eat' && m.who === a.id && [b.id, b.is].includes(m.what));
  const placed = things.filter((th) => isPlain(th) && Object.hasOwn(SPOTS, th.spot))
    .map((th) => ({ layer: th.up ? 'air' : 'ground', x: SPOTS[th.spot], w: thingWidth(th, drawn), th }));
  const pairs = [];
  for (const a of placed) {
    for (const b of placed) {
      if (a.layer === b.layer && a.x < b.x && (a.w + b.w) / 2 > b.x - a.x + (eats(a.th, b.th) || eats(b.th, a.th) ? AT_TABLE : OVERLAP)) pairs.push([a.th, b.th]);
    }
  }
  return pairs;
}

/** The keys a thing and each move may have. */
const THING_KEYS = ['id', 'is', 'rows', 'colours', 'spot', 'up', 'size', 'label', 'flip', 'skin', 'hair', 'wears', 'stain'];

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

/** The figures on a calendar's leaf, nought to nine: three letters across and five down, a figure's rows one after another. */
const FIGURES = ['kkkk.kk.kk.kkkk', '.k.kk..k..k.kkk', 'kkk..kkkkk..kkk', 'kkk..k.kk..kkkk', 'k.kk.kkkk..k..k', 'kkkk..kkk..kkkk', 'kkkk..kkkk.kkkk', 'kkk..k..k..k..k', 'kkkk.kkkkk.kkkk', 'kkkk.kkkk..kkkk'];
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY_OF_MONTH = new RegExp(`(?:^|\\s)(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\b|\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\w:.])`, 'gi');

/** The one day of the month a label names ("By 10 January", "Jan 5 2027"), or null: "28 days" and "April 2027" name none, "3 to 9 May" more than one, and "10 may come" is no date. */
export function dayNamed(label) {
  const text = String(label ?? ''), days = [...text.matchAll(DAY_OF_MONTH)].filter(([said]) => !/\b(?:may|march)\b/.test(said)).map((m) => Number(m[1] ?? m[2])), counts = text.split(/\D+/).filter((n) => n.length === 1 || n.length === 2);
  return days.length === 1 && counts.length === 1 && days[0] >= 1 && days[0] <= 31 ? days[0] : null;
}

const CALENDARS = new Map();
/** The library's calendar open at day `day`: its number on the leaf, where every day's calendar had the same small squares. Made once, as it is asked for at every frame. */
function calendarAt(day) {
  if (CALENDARS.has(day)) return CALENDARS.get(day);
  const { rows, colours = null } = THINGS.calendar, figures = [...String(day)].map((d) => FIGURES[d]), wide = figures.length * 4 - 1, left = Math.ceil((rows[0].length - wide) / 2);
  const open = {
    colours,
    rows: rows.map((row, y) => {
      if (y < 5 || y === rows.length - 1) return row;   // its rings, its red top and its foot
      const line = y > 5 && y < 11 ? figures.map((f) => f.slice((y - 6) * 3, (y - 5) * 3)).join('.').replaceAll('.', 'w') : '';
      return `k${line.padStart(left - 1 + line.length, 'w').padEnd(row.length - 2, 'w')}k`;
    })
  };
  CALENDARS.set(day, open);
  return open;
}

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], PAST = { quarter: 15, half: 30, five: 5, ten: 10, twenty: 20, 'twenty five': 25, 'twenty-five': 25, 5: 5, 10: 10, 20: 20, 25: 25 };
const THEN = { fifteen: 15, thirty: 30, 'forty five': 45, 'forty-five': 45 }, WORDED = `(${HOURS.join('|')})`, HOUR = `(1[0-9]|2[0-3]|0?[0-9]|${HOURS.join('|')})`, ALONE = '(?:^|[^\\w\u00a3$\u20ac.,:])', BY = '\\b(?:at|by|from|until|till|before|after|opens|shuts|closes|starts|ends)';
/** The ways a time is said, each with its hour and its minutes in what it finds. */
const TIMES = [
  [`\\b(half|quarter|five|ten|twenty(?:[ -]five)?) (past|to) ${HOUR}\\b`, ([, some, way, next]) => [next, (way === 'to' ? -1 : 1) * PAST[some]]],
  [`${ALONE}(5|10|20|25) past ${HOUR}\\b`, ([, some, next]) => [next, PAST[some]]],
  [`${ALONE}(\\d{1,2}):([0-5]\\d)(?![\\d:])`, ([, h, m]) => [h, m]],
  [`${ALONE}(\\d{1,2})\\.([0-5]\\d) ?[ap]\\.?m\\b`, ([, h, m]) => [h, m]],
  [`${BY} (\\d{1,2})\\.([0-5]\\d)(?![\\d.%])`, ([, h, m]) => [h, m]],
  [`\\b${WORDED} (fifteen|thirty|forty[ -]five)\\b`, ([, h, m]) => [h, THEN[m]]],
  [`${ALONE}${HOUR}(?: ?[ap]\\.?m\\b| ?o'clock\\b| in the (?:morning|afternoon|evening)\\b| at night\\b)`, ([, h]) => [h, 0]],
  [`${BY} (?:${WORDED}|(1[0-2]|0?[0-9]))(?=[,;!?]|\\.?$| (?:today|tonight|tomorrow|sharp|every|each|daily|on)\\b)`, ([, said, h]) => [said ?? h, 0]],
  ['(?:\\b(?:12|twelve) )?\\b(?:noon|midday|midnight)\\b', () => [0, 0]]
].map(([says, read]) => [new RegExp(says), read]);
const LENGTH = '(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|miles?|pages?)', SURE = /[ap]\.?m\b|o'clock|noon|midday|midnight/;
/** With these where a time stood in a label (the comma), it was none: the first of a span ("nine till five"), and a length or a number of things with a word said between ("in two days, at seven"). */
const SPAN = new RegExp(`\\b${WORDED} ?(?:to |past |by |till |until |and |or |- ?),|, ?(?:to|till|until|and|or|by|-) ?${WORDED}\\b|\\b(?:${WORDED}|an?|half an|working) ${LENGTH}\\b`), SPAN_TOO = new RegExp(`\\b${WORDED} ?,`);
/** And these, where nothing but the number says it is one: how long something takes, odds, and how much more or less. "Last bus 23:10", "Wake up at 7" and "Second dose at 8pm" are times. */
const LENGTHS = new RegExp(`, ?(?:working )?${LENGTH}\\b|, (?:left|long|to go|remaining|per|shot|favourite)\\b|\\b(?:ratio|odds|scale|score|chance|aged?|timer)\\b|\\b(?:lasts?|takes?|taking|about|nearly|lost|(?:rest|wait|hold|cook|bake|boil|simmer|soak|walk|run|sleep|leave) (?:it |them )?for) ,$`);
const BY_SO_MUCH = /\b(?:up|down|cut|late|early|ahead|behind|slow|fast|rose|fell|grew|won|lost) ,/, AWAKE = /\b(?:gets?|wakes?|be|sits?|picks?(?: \w+)?) up ,/;
const FEW = /^\D*\b(?:[1-4]|one|two|three|four) (?:in the|at night)/;

/** The one time of day a label names ("7am", "At seven", "Quarter to nine", "19:30"), as minutes past twelve on the clock's face, or null: "4 hours" and "Up to a day" name none, "9am to 5pm" more than one. */
export function timeNamed(label) {
  const text = String(label ?? '').toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim();
  for (const [says, read] of TIMES) {
    const found = says.exec(text);
    if (!found) continue;
    const rest = text.replace(found[0], ' , ').replace(/\b(?:each|every|same|next) (?:day|week|month)\b/g, ' ').replace(/\s+/g, ' ').trim(), [h, m] = read(found);
    if (/\d/.test(rest) || SPAN.test(rest) || TIMES.some(([another]) => another.test(rest))) return null;
    const by = found[0].trim().split(' ')[0];
    if (by !== 'at' && SPAN_TOO.test(rest)) return null;
    if (!SURE.test(found[0]) && (LENGTHS.test(rest) || (/^(?:by|from)$/.test(by) && BY_SO_MUCH.test(rest) && !AWAKE.test(rest)))) return null;
    if (by !== 'at' && !/\bat ,/.test(rest) && FEW.test(found[0])) return null;   // "One at night" is one tablet as likely
    if (by === 'from' && /\.\d/.test(found[0]) && !/\b(?:open|doors?|start)/.test(rest)) return null;   // "Tickets from 3.50"
    const at = (/^\d/.test(h) || h === 0 ? Number(h) : HOURS.indexOf(h)) * 60 + Number(m);
    return at < 24 * 60 ? (at + 720) % 720 : null;
  }
  return null;
}

const CLOCKS = new Map();
/** A clock's drawing with its hands at `at` minutes past twelve: every clock said three, over "At seven" too. The library's and the icon's, made once for each time. */
export function clockAt({ rows, colours = null }, at) {
  const kept = `${rows.length} ${at}`;
  if (CLOCKS.has(kept)) return CLOCKS.get(kept);
  const faces = rows.map((row) => row.replace(/^(\.*k+)(.*?)(k+\.*)$/, (_, edge, face, far) => `${edge}${face.replace(/k/g, 'w')}${far}`).split(''));
  const y0 = Math.floor((rows.length - 1) / 2), x0 = Math.floor((rows[0].length - 1) / 2), long = y0 - 2;
  for (const [turn, far] of [[(at % 60) / 60, long], [at / 720, long - 0.6]]) {
    for (let r = 0; r <= far; r += 0.2) faces[Math.round(y0 - r * Math.cos(turn * 2 * Math.PI))][Math.round(x0 + r * Math.sin(turn * 2 * Math.PI))] = 'k';
  }
  CLOCKS.set(kept, { colours, rows: faces.map((row) => row.join('')) });
  return CLOCKS.get(kept);
}

/** What a thing on a stage is drawn from: the thing's own rows, or the reel's drawing of that name, the library's or an icon's; and a calendar with a date for its label shows that day, and a clock with a time for its label that time. */
const thingDrawing = (th, drawn) => {
  if (Array.isArray(th.rows)) return { rows: th.rows, colours: th.colours ?? null };
  const day = th.is === 'calendar' && !th.flip && !Object.hasOwn(drawn ?? {}, 'calendar') ? dayNamed(th.label) : null;
  if (day) return calendarAt(day);
  const at = th.is === 'clock' && !th.flip && !Object.hasOwn(drawn ?? {}, 'clock') ? timeNamed(th.label) : null;
  return at === null ? drawingFor(th, drawn) : clockAt(THINGS.clock, at);
};
const MOVE_KEYS = ['do', 'cue', 'at', 'who', 'what', 'from', 'to', 'on', 'count', 'with', 'text', 'before', 'after', 'again', 'wears', 'label'];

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
    else if (!isThingName(th.is, drawn)) {
      const near = nearestThing(th.is, drawn);
      problems.push(`${where}: "${th.is.slice(0, 60)}" is not something the stage can draw${near ? ` (did you mean "${near}"?)` : ''}; it can draw ${CAST.join(', ')}, the people and things in the library, and the icons${own.length ? `, and this reel's own drawings (${own.join(', ')})` : ''}`);
    }
    if (!Object.hasOwn(SPOTS, th.spot)) { problems.push(`${where}.spot must be one of: ${SPOT_NAMES.join(', ')}`); return; }
    if (th.up !== undefined && typeof th.up !== 'boolean') problems.push(`${where}.up must be true or false`);
    if (th.flip !== undefined && typeof th.flip !== 'boolean') problems.push(`${where}.flip must be true or false`);
    if (th.rows !== undefined && th.is !== undefined) problems.push(`${where}: a thing is one from the library ("is") or drawn by the reel ("rows"), not both`);
    if (th.wears !== undefined && (!Object.hasOwn(PEOPLE, th.is) || !Object.hasOwn(WEARS, th.wears))) problems.push(`${where}.wears: only a person wears anything, and it is one of: ${Object.keys(WEARS).join(', ')}`);
    if (th.stain !== undefined && (!Object.hasOwn(STAINS, th.stain) || CAST.includes(th.is))) problems.push(`${where}.stain must be one of: ${Object.keys(STAINS).join(', ')}`);
    if (th.size !== undefined && !Object.hasOwn(SIZES, th.size)) problems.push(`${where}.size must be one of: ${Object.keys(SIZES).join(', ')}`);
    if (th.label !== undefined && (!isText(th.label) || words(th.label) > STAGE_MAX.label)) problems.push(`${where}.label must be ${STAGE_MAX.label} words at most`);
    problems.push(...looks(th, where));
    // two things in one spot stand on each other
    const key = `${th.up ? 'air' : 'ground'} ${th.spot}`;
    if (taken.has(key)) problems.push(`${where}: "${th.id}" stands where "${taken.get(key).id}" does; give it a spot of its own`);
    else taken.set(key, th);
  });
  for (const [a, b] of crowded([...taken.values()], drawn, p.moves)) {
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
    for (const key of spec.needs) if (m[key] === undefined) problems.push(`${where}: ${/^[aeiou]/.test(m.do) ? 'an' : 'a'} ${m.do} needs "${key}"`);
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
    if (m.do === 'fight' && m.who !== undefined && m.who === m.to) problems.push(`${where}: a fight is between two things, not a thing and itself`);
    if (m.do === 'orbit' && m.who !== undefined && m.who === m.to) problems.push(`${where}: an orbit is one thing going round another, not round itself`);
    for (const key of ['wears', 'label']) if (m[key] !== undefined && m.do !== 'change') problems.push(`${where}.${key}: only a change takes ${key}, for what the thing turns into`);
    if (m.do === 'put' && m.what !== undefined && m.what === m.on) problems.push(`${where}: a thing is put on another, not on itself`);
    if (m.do === 'change') problems.push(...changeProblems(m, where, drawn));
    else if ((m.do === 'put' && ids.has(m.what)) || (m.do === 'join' && Object.hasOwn(LINES, m.what))) { /* a thing on the stage, or what joins two */ }
    else if (m.do === 'eat' && ids.has(m.what)) {
      if (m.what === m.who) problems.push(`${where}: "${m.who}" cannot eat itself; "what" is what it eats`);
      else if (p.things.some((th) => isPlain(th) && th.id === m.what && isSomeone(th))) problems.push(`${where}: "${m.what}" is somebody, and nobody is eaten; "what" is food, or an animal's prey`);
    } else if (m.what !== undefined && !(m.do === 'fall' && weatherOf(m.what)) && !(m.do === 'pour' && liquidOf(m.what)) && (typeof m.what !== 'string' || !drawingOf(m.what, drawn) || Object.hasOwn(PEOPLE, m.what))) problems.push(`${where}.what must be a thing in the library or an icon, such as letter or money${own.length ? `, or one of this reel's own drawings (${own.join(', ')})` : ''}`);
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

/** What is wrong with what a change turns its thing into: a person (dressed as `wears` says), or a thing as a stage's things are, and the label it has from then on. */
function changeProblems(m, where, drawn) {
  const problems = [], own = Object.keys(thingsOf(drawn)), person = Object.hasOwn(PEOPLE, m.what);
  if (m.what !== undefined && !person && (typeof m.what !== 'string' || !drawingOf(m.what, drawn))) problems.push(`${where}.what must be what it turns into: a person, a thing in the library or an icon${own.length ? `, or one of this reel's own drawings (${own.join(', ')})` : ''}`);
  if (m.wears !== undefined && (!person || !Object.hasOwn(WEARS, m.wears))) problems.push(`${where}.wears: only a person wears anything, and it is one of: ${Object.keys(WEARS).join(', ')}`);
  if (m.label !== undefined && (!isText(m.label) || words(m.label) > STAGE_MAX.label)) problems.push(`${where}.label must be ${STAGE_MAX.label} words at most`);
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
    at.delete(leftBy(m));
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

/**
 * A reel's pictures, with what one stage left on something, or joined, already so when the next opens on it: whoever is in bed
 * is in bed still, and does not jump into it again at the start of every scene. Only a stage's first moves are asked, before
 * anything else happens in it (a cloth is put on afresh once water is poured), and only where something else moves after them.
 */
export function stillSo(pictures) {
  return pictures.map((p, i) => {
    const was = pictures[i - 1];
    if (p?.type !== 'stage' || was?.type !== 'stage') return p;
    // the same thing in both: by what it is, and by its label too where that alone would not tell (somebody, or one of two cars)
    const kind = (stage, id) => {
      const th = stage.things.find((one) => one.id === id), alike = th && (isSomeone(th) || stage.things.filter((one) => one.is === th.is).length > 1);
      return th ? `${th.is} ${alike ? th.label ?? '' : ''}` : `${id} `;
    };
    const said = (stage, m) => (m.do === 'put' ? `put ${kind(stage, m.what)} on ${kind(stage, m.on)}` : m.do === 'join' ? `join ${[m.from, m.to].map((id) => kind(stage, id)).sort().join(' and ')} with ${m.what ?? ''}` : null);
    const left = new Set(was.moves.filter((m, j) => m.do === 'join' || (m.do === 'put' && !was.moves.some((o, k) => k > j && (o.who === m.what || o.who === m.on || o.what === m.what)))).map((m) => said(was, m)));
    const times = moveTimes(p.moves), other = p.moves.findIndex((m) => !left.has(said(p, m)));
    if (other < 0) return p;
    const so = p.moves.map((m, j) => left.has(said(p, m)) && times[j] <= Math.min(...times.filter((_, k) => !left.has(said(p, p.moves[k])))));
    return so.includes(true) ? { ...p, moves: p.moves.map((m, j) => ({ ...m, at: so[j] ? -2 : times[j] })) } : p;
  });
}

/** What takes a thing off the stage, or makes another of it, so it is not there still when the next scene opens. */
const NOT_LEFT = new Set(['leave', 'launch', 'shrink', 'break', 'burst', 'change']);
/** The ids of the things on stage `p` that stand where stage `was`, before it in the same place, left them. */
function standing(p, was) {
  const back = (i, id) => was.moves.some((m, j) => j > i && BRINGS.has(m.do) && m.who === id);
  const left = was.things.filter((th) => !was.moves.some((m, i) => (NOT_LEFT.has(m.do) && m.who === th.id && !(TAKES.has(m.do) && back(i, th.id))) || (m.do === 'eat' && [th.id, th.is].includes(m.what))))
    .map((th) => ({ ...th, spot: was.moves.findLast((m) => m.do === 'walk' && m.who === th.id)?.to ?? th.spot }));
  const same = (a, b) => a.spot === b.spot && (a.up === true) === (b.up === true) && (a.is === b.is || (isSomeone(a) && isSomeone(b))) && (a.id === b.id || (a.label !== undefined && a.label === b.label));
  return p.things.filter((th) => left.some((one) => same(th, one))).map((th) => th.id);
}

/**
 * A reel's pictures, each stage in another place than the picture before it marked as arriving there, so the place shows itself
 * first (SETTLES), and each in the same place told who and what `stands` there already, so only what is new drops in: whoever
 * was there a moment ago dropping from the sky again, scene after scene, is a lot to follow for nothing said. `opens` is the
 * stage the reel's title is drawn over (openingStage), if it has one.
 */
export function arrivals(pictures, opens) {
  const stages = pictures.map((p, i) => (p?.type === 'stage' ? p : i === 0 ? opens : undefined));
  return pictures.map((p, i) => {
    if (p?.type !== 'stage') return p;
    if (stages[i - 1]?.place !== p.place) return { ...p, arrives: true };
    return { ...p, stands: standing(p, stages[i - 1]) };
  });
}

/**
 * A reel's pictures (arrivals), each stage told how far each thing that stands there already `was` stepped back (stepBack) as the
 * scene before it ended, so that a scene opens as the last one closed: a quiet thing snapping to its full colours at the change is
 * something to look at for nothing said. `ends` is how long each scene is seen, in seconds.
 */
export function carriedOn(pictures, ends, drawn = {}) {
  const told = [];
  pictures.forEach((p, i) => {
    const before = told[i - 1];
    told.push(p);
    if (!p?.stands?.length || before?.type !== 'stage') return;
    const left = [...layout(ends[i - 1], before, moveTimes(before.moves), drawn).values()], was = {};
    for (const id of p.stands) {
      const { label } = p.things.find((th) => th.id === id), one = left.find((th) => th.id === id) ?? left.find((th) => label !== undefined && th.label === label);
      if (one?.back) was[id] = one.back / BACK.far;
    }
    if (Object.keys(was).length) told[i] = { ...p, was };
  });
  return told;
}

// ---------------------------------------------------------------------------------------
// The places

/** Each place as it is drawn: clear and calm (calm.js), as boxes, and its calm colours row by row. Worked out once a place. */
const placesDrawn = new WeakMap(), ownDrawn = new Map();

/** A place the reel brings (isPlaceDrawing), as a grid of colours. */
function gridOf(d) {
  const letters = [...new Set(d.rows.join(''))], at = Object.fromEntries(letters.map((ch, i) => [ch, i]));
  return { w: PLACE_SIZE.cols, h: PLACE_SIZE.rows, cells: Int32Array.from(d.rows.join(''), (ch) => at[ch]), colours: letters.map((ch) => String(d.colours?.[ch] || PALETTE[ch] || INK)) };
}

/** The colour in the middle of a calm place's, over the `tall` rows above its ground, where things stand. */
function toneOf({ w, cells, colours }, ground, tall) {
  const seen = new Float64Array(colours.length), sum = [0, 0, 0], from = Math.max(0, Math.round(ground - tall)) * w, to = Math.round(ground) * w;
  for (let p = from; p < to; p++) seen[cells[p]]++;
  colours.forEach((c, i) => [1, 3, 5].forEach((at, j) => { sum[j] += (parseInt(c.slice(at, at + 2), 16) * seen[i]) / (to - from); }));
  return `#${sum.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}
/** Place `kind` as it is drawn: { boxes, calm, scale, x, y, tone }, where a cell of its grid is `scale` picture pixels and its first is at x, y, and what steps back in it goes towards `tone`. */
function drawnPlace(px, kind, { moon = true, sun = true, drawn = {} } = {}) {
  const d = Object.hasOwn(drawn, kind) && isPlaceDrawing(drawn[kind]) ? drawn[kind] : null, cache = d ? placesDrawn : ownDrawn, key = d ?? `${kind} ${moon} ${sun}`;
  if (!cache.has(key)) {
    const { scale, x, y } = d ? PLACE_SIZE : { scale: 1, x: 0, y: 0 }, clear = d ? gridOf(d) : px.cells((own) => place(own, kind, { moon, sun }));
    const calm = calmed(clear, { unit: PLACE_SIZE.scale / scale, ground: (GROUND - y) / scale, worn: LEGS });
    cache.set(key, { boxes: boxesOf(clear, calm), calm, scale, x, y, tone: toneOf(calm, (GROUND - y) / scale, 60 / scale) });
  }
  return cache.get(key);
}

/**
 * How a place shows itself when a reel comes to it: clear at first, and then it settles back (calm.js), from when the first
 * thing is on, `after` seconds at the soonest, over `takes` seconds. In the scenes after it in the same place it is calm from the start.
 */
const SETTLES = { after: 0.5, takes: 0.9, steps: 12 };
/** How far place `p` is in is settled at time t: 0 it is clear, 1 it is calm. */
function settled(t, p, things) {
  if (!p.arrives) return 1;
  const on = Math.min(...[...things.values()].map((th) => th.from)), k = clamp01((t - Math.max(SETTLES.after, Number.isFinite(on) ? on : 0)) / SETTLES.takes);
  return Math.round(k * k * (3 - 2 * k) * SETTLES.steps) / SETTLES.steps;
}

/** Draws place `kind` behind the things, `calm` 0 to 1 of the way settled. Given a `strip` ([from, to] across the picture), only what reaches into that is drawn. What is at its foot goes on `under` that by so many rows. */
function drawPlace(px, kind, calm, { strip = [-Infinity, Infinity], under = 0, ...sky }) {
  const { boxes, scale, x: x0, y: y0, calm: { h: foot } } = drawnPlace(px, kind, sky), mixed = new Map();
  for (const [clear, quiet, x, y, w, h] of boxes) {
    const left = x0 + x * scale;
    if (left >= strip[1] || left + w * scale <= strip[0]) continue;
    let colour = quiet;
    if (calm < 1) { const both = clear + quiet; colour = mixed.get(both) ?? between(clear, quiet, calm); mixed.set(both, colour); }
    px.rect(colour, left, y0 + y * scale, w * scale, h * scale + (y + h === foot ? under : 0));
  }
}

/**
 * Draws one of PLACES as clear as it was drawn, for drawnPlace to quieten: nothing in it moves, as what moves is what is looked at.
 * `moon` or `sun` false leaves the sky's own out, for a reel that brings one (SKY).
 */
function place(px, kind, { moon, sun }) {
  const { W, H } = px, t = 0;
  if (kind === 'night') {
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
    // the first aid sign on the right of the wall, clear of anything up high in the middle: white on green, as a red cross on
    // white is the Red Cross's own, by law, and means nobody may attack whoever bears it
    px.rect(INK, 252, 12, 24, 24); px.rect('#2f9a4a', 253, 13, 22, 22); px.rect(LIGHT, 261, 16, 6, 16); px.rect(LIGHT, 256, 21, 16, 6);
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
    px.window(36, 10, 60, 46, '#13203a'); if (moon) { px.circle('#fdf6e3', 76, 26, 7); px.circle('#13203a', 79, 24, 6); }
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
    px.sky('#4a90c2', '#a8d4ef'); px.clouds(t, 12, 4); if (sun) { px.circle(GOLD, 284, 26, 11); px.circle('#ffe08a', 282, 24, 5); }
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

/** How long after the one before it each thing comes on, in seconds, in the picture a reel opens on. */
const ENTERS = 0.8;
/**
 * How the picture a reel opens on goes slowly by, as from a camera moved along: over so many seconds
 * what stands in it goes this far, in picture pixels, or as far as the picture's edge lets it, and the
 * place behind it, further off, `far` as much (all of `alone`, with nothing standing there).
 */
const GLIDE = { takes: 10, things: 36, far: 0.4, alone: 14 };
/**
 * Which way that is: -1 left, 1 right. The place is drawn over itself, so the strip it uncovers at one edge shows
 * that edge again: the way that shows least of a join (a bath's end would show twice), or else the way with the most room.
 */
function glideTo(kind, drawn, room) {
  const rows = Object.hasOwn(PLACES, kind) ? null : (kind?.rows ?? drawn?.[kind]?.rows), strip = 5;
  const join = (seen) => (rows ? rows.filter(seen).length : 0);
  const left = join((r) => r.at(-1) !== r.at(-strip)), right = join((r) => r[0] !== r[strip - 1]);
  return left === right ? (room.left >= room.right ? -1 : 1) : left < right ? -1 : 1;
}
/** How far along that picture is at time t, in picture pixels: its `place`, and the `things` in front. */
function gliding(t, kind, things, drawn) {
  const all = [...things.values()], room = { left: Math.min(...all.map((th) => th.x - th.w / 2)) - 2, right: 318 - Math.max(...all.map((th) => th.x + th.w / 2)) };
  const dir = glideTo(kind, drawn, room), far = all.length ? Math.max(0, Math.min(GLIDE.things, dir < 0 ? room.left : room.right)) : GLIDE.alone / GLIDE.far;
  const gone = dir * far * clamp01(t / GLIDE.takes);
  return { place: Math.round(gone * GLIDE.far), things: Math.round(gone) };
}
/** How long a person's breath takes, in and out, in seconds: slow, as it goes with any subject, a sad one too. */
const BREATH = 2.4;
/** A person's rows as they breathe out: head and shoulders a row lower, over the waist, and their feet where they were. */
function breathedOut(rows) {
  const waist = Math.round(rows.length * 0.55);
  return ['', ...rows.slice(0, waist), ...rows.slice(waist + 1)];
}

/** How long each event takes, in seconds. */
const LASTS = { grow: 1.6, shrink: 1.6, rumble: 0.6, climb: 1.6, crack: 0.5, shatter: 0.9, shake: 0.8, rush: 0.45, hit: 0.3, back: 0.6, tremble: 0.25, turn: 1.35 };
/** A round of a fight: they draw back, rush, clash and spring back, and stand a moment before the next. */
const ROUND = { draw: 0.28, rush: 0.2, clash: 0.24, spring: 0.34, stand: 0.2 };
const ROUND_LASTS = Object.values(ROUND).reduce((a, b) => a + b, 0);
/** A meal: the food comes to the mouth, then a bite every so often, then a moment before the next helping. */
const MEAL = { come: 0.8, first: 1, every: 0.6, bites: 4, rest: 0.8 };
const MEAL_LASTS = MEAL.first + MEAL.every * (MEAL.bites - 1);
/** A pour: the thing is lifted over the other, tips, runs, tips back and goes home. */
const POUR = { lift: 0.7, tip: 0.35, run: 3.4, back: 0.9 };
const RUNS_FROM = POUR.lift + POUR.tip * 0.7, RUNS_TO = POUR.lift + POUR.tip + POUR.run, POUR_LASTS = RUNS_TO + POUR.back;
/**
 * The moment of a move that says what it is, in seconds from its start, which is where it is held
 * while the picture is held still (px.still in kit.js: less motion asked for, or before Play). At the
 * end of its scene a fight may be between two blows, and a meal eaten.
 */
const HELD = { fight: ROUND.draw + ROUND.rush + 0.1, eat: MEAL.first + 0.42, pour: RUNS_FROM + POUR.run * 0.7, launch: LASTS.rumble + LASTS.climb * 0.5, burst: 0.32 };
/** The pixel size of the last thing on the stage once it has shrunk, as what falls has: it stays, small, as an empty place shows nothing for the rest of its line (lastLeft). */
const STAYS = 2;
/** The moves held at their moment, and what takes a thing away from one (heldStill). */
const DEEDS = ['fight', 'change', 'eat', 'pour', 'orbit'], OVER = ['walk', 'leave', 'shrink', 'launch', 'break', 'burst', 'crash', 'cheer'];
/** The moves that end a fight, or an orbit, for the thing that makes them: it does something else with itself from then on. */
const ENDS = { fight: ['walk', 'leave', 'shrink', 'launch', 'break', 'crash', 'fight', 'orbit', 'cheer', 'eat', 'pour'], orbit: ['walk', 'launch', 'break', 'crash', 'fight', 'orbit', 'pour'] };

/** Thing `th`, where a fight, a pour or an orbit has taken it (its pose's `goes`), for what is drawn on it. */
function whereItIs(th) {
  if (th?.pose?.laid) { const w = th.w * th.pose.k, h = th.h * th.pose.k; return { ...th, w, h, top: th.feet - h, cy: th.feet - h / 2 }; }
  const goes = th?.pose?.goes;
  if (!goes) return th;
  const x = th.x + goes.dx, cy = th.cy + goes.dy;
  if (!th.pose.middle) return { ...th, x, cy, top: th.top + goes.dy };
  const w = th.w * th.pose.k, h = th.h * th.pose.k;
  return { ...th, x, cy, w, h, top: cy - h / 2 };
}

/** Whether thing `th` is drawn the other way round: turned to its food, or as its stage has it, or its walk. */
const isFlipped = (th) => th.turned ?? th.flip === true;

/** The player's own vehicles, and everything of its own that goes somewhere front first, its cat and its dog too: each is drawn facing right. */
const DRIVEN = ['car', 'van', 'bus', 'taxi', 'ambulance', 'train', 'plane', 'bike'];
export const GOES = new Set([...DRIVEN, 'cat', 'dog']);

/** Whether the reel brings the picture of thing `th` itself, which then faces left, as every animal and vehicle in the bank does. */
const isBrought = (th, drawn) => th.rows !== undefined || Object.hasOwn(drawn ?? {}, th.is);

/**
 * Whether thing `th` is drawn the other way round to face `other`: a picture the reel brings faces
 * left (isBrought), and the player's own (a car, a van) right. Nothing for a person, who faces us.
 */
const turnedTo = (th, other, drawn) => (isSomeone(th) || other.x === th.x ? undefined : isBrought(th, drawn) === other.x > th.x);

/** Whether a drawing is the same on both sides, as what faces us is, or is seen from above: it faces neither left nor right. */
function sameBothSides(rows) {
  const cols = Math.max(...rows.map((r) => r.length));
  let same = 0, all = 0;
  for (const r of rows) for (let i = 0; i < r.length; i++) if (r[i] !== '.' && r[i] !== ' ') { all++; if (r[cols - 1 - i] === r[i]) same++; }
  return same / all > 0.8;
}

/** What goes up on its own fire and smoke, by the words of its name; anything else that lifts off has neither (a cat that jumped had a rocket's flames under it, and so did two ducks, 23 Dec 2026). */
const ON_FIRE = ['rocket', 'rockets', 'missile', 'shuttle', 'spaceship', 'spacecraft', 'starship', 'soyuz', 'capsule', 'lander', 'booster', 'jet', 'firework', 'fireworks'];
/** And what leaves a little smoke behind it as it goes: whatever has an engine, and no bird. */
const HAS_ENGINE = [...ON_FIRE, ...DRIVEN, 'aeroplane', 'airplane', 'airliner', 'aircraft', 'biplane', 'seaplane', 'bomber', 'concorde', 'coach', 'lorry', 'truck', 'submarine'];
/**
 * How thing `th` lifts off: a wide one forward and then up, as a plane does; a tall one straight up on
 * its fire, or springing up and away the way it faces. `dir` is that way: 1 right, -1 left, 0 neither.
 */
function liftOff(th, drawn) {
  const wide = th.w > th.h * 1.3, fire = !wide && calledOneOf(th, ON_FIRE), upright = !wide && (fire || isSomeone(th) || sameBothSides(th.drawing.rows));
  return { wide, fire, dir: upright ? 0 : isBrought(th, drawn) === isFlipped(th) ? 1 : -1, rumble: fire ? LASTS.rumble : 0.2 };
}

/** Whether thing `th` is a person or one of the cast, who cheer when a cheer names nobody. */
export const isSomeone = (th) => CAST.includes(th.is) || Object.hasOwn(PEOPLE, th.is);

/**
 * Stage `p` and its moves' times, as it is held still: whoever fights, changes, eats, pours or goes
 * round something and then does something else, or goes, is held at the first of them, as one
 * picture cannot show both. Not where somebody else has taken the place they left.
 */
function heldStill(p) {
  const times = moveTimes(p.moves), after = (i, j) => times[j] > times[i] || (times[j] === times[i] && j > i);
  const taken = (id) => { const th = p.things.find((one) => one.id === id); return !th || p.things.some((o) => o !== th && o.spot === th.spot && (o.up === true) === (th.up === true)) || p.moves.some((m) => m.do === 'walk' && m.who !== id && m.to === th.spot); };
  const keeps = p.moves.map((m, j) => {
    const who = m.who ?? m.on;
    return !OVER.includes(m.do) || who === undefined || taken(who) || !p.moves.some((d, i) => DEEDS.includes(d.do) && after(i, j) && [d.who, d.from, d.to].includes(who));
  });
  // and one that lifts off is held on its way up, unless somebody else has its place
  return { p: { ...p, moves: p.moves.flatMap((m, j) => (keeps[j] ? [m.do === 'launch' && taken(m.who) ? { ...m, over: true } : m] : [])) }, times: times.filter((_, j) => keeps[j]) };
}

/** When whatever move `i` has things `ids` doing is over: the next move (ENDS) in which one of them does something else, or never. */
function overAt(moves, times, i, ids) {
  const next = moves.map((m, j) => (times[j] > times[i] && ENDS[moves[i].do].includes(m.do) && [m.who, m.do === 'pour' ? m.from : null, m.do === 'fight' || m.do === 'crash' ? m.to : null].some((id) => ids.includes(id)) ? times[j] : Infinity));
  return Math.min(Infinity, ...next);
}

/** The thing on the stage that an eat's `what` is (by its id, or else by what it is), or null for food that is not on it. */
const eatenOf = (m, things) => (m.what !== m.who && things.get(m.what)) || [...things.values()].find((th) => th.id !== m.who && th.is === m.what) || null;

/** Seconds between one thing landing on a stage and the next, so there is one to look at at a time, and how long before the first move it is in that it lands. */
const LANDS = 0.35, IN_TIME = 0.55;
/** When each thing on stage `p` comes on, if no move brings it: those that stand there already from the first, and the rest one after another. */
function landings(p, times) {
  let n = 0;
  return p.things.map((th) => {
    if (p.stands?.includes(th.id)) return -1;
    if (p.moves.some((m, i) => BRINGS.has(m.do) && m.who === th.id && !isBack(p.moves, times, i))) return 0;
    const first = Math.min(Infinity, ...times.filter((_, i) => ['who', 'on', 'from', 'to', 'what'].some((key) => p.moves[i][key] === th.id)));
    return Math.max(0, Math.min(LANDS * n++, first - IN_TIME));
  });
}

/** What goes on and on once it has begun, by itself or `again`, and how long it does so at the least. Not a fire or the rain, which are there until they are put out or stop, nor what two things do to each other. */
const GOES_ON = new Set(['pulse', 'wave', 'flow', 'glow', 'rise', 'spin', 'beat', 'cheer']), AGAIN = new Set(['send', 'shake', 'burst', 'eat', 'push']), SEEN = 1.2;
/**
 * How many seconds after it began move `i`, one that goes on and on, rests: once something else happens, so what moves is what is
 * being spoken of. It finishes the round it is in, or stands as it is. Never, for the last of them and for any other move.
 */
function restsAt(p, times, i) {
  const m = p.moves[i];
  if (!GOES_ON.has(m.do) && !(m.again && AGAIN.has(m.do))) return Infinity;
  return Math.max(SEEN, Math.min(Infinity, ...times.filter((at) => at > times[i])) - times[i]);
}
/** How far what is not being spoken of steps back, 0 to 1; how long it takes to, in seconds; how long after the move it comes forward again, so slowly that nobody is made to look; and how close together moves are that are spoken of together. */
const BACK = { far: 0.45, takes: 0.4, lasts: 3, returns: 2.5, steps: 12, together: 1 };
/**
 * Sets how far each thing has stepped `back` at time t: its colours go towards the place's (px.toned), so whoever watches is led to
 * what is being spoken of, which is what the last moves to begin are about, and then it all comes forward again. It can be seen
 * all the while, and nothing steps back before the first move, nor once what was spoken of has gone. A thing the voice names
 * (withNames, said.js) comes forward as its name is said, or stays there if that was a moment before, and nothing else moves for it.
 */
function stepBack(t, p, times, things) {
  const turns = [];
  for (const i of p.moves.map((_, n) => n).filter((n) => times[n] >= 0 && t >= times[n]).sort((a, b) => times[a] - times[b])) {
    const last = turns.at(-1), about = ['who', 'on', 'from', 'to', 'what'].map((key) => p.moves[i][key]).filter((id) => things.has(id));
    if (things.has(broughtBy(i))) about.push(broughtBy(i));
    if (last && times[i] - last.ends < BACK.together) { last.about.push(about); last.ends = times[i]; } else turns.push({ at: times[i], ends: times[i], about: [about] });
  }
  // what is on something, or has something on it, is spoken of with it
  const spoken = (turn) => {
    if (!turn || turn.about.some((ids) => !ids.length)) return null;   // of nobody by name, so of all of them: rain, or a cheer
    const ids = new Set(turn.about.flat());
    for (const th of things.values()) if (th.put && (ids.has(th.id) || ids.has(th.put.on.id))) ids.add(th.id).add(th.put.on.id);
    return [...ids].some((id) => things.get(id).pose.shown && things.get(id).gone === Infinity) ? ids : null;
  };
  const [before, last] = [turns.at(-2), turns.at(-1)], now = spoken(last), was = spoken(before), k = last ? clamp01((t - last.at) / BACK.takes) : 0;
  const left = (turn, at) => 1 - clamp01((at - turn.ends - BACK.lasts) / BACK.returns);   // of how far that turn put them back
  // how far back a turn has a thing at a time: not at all once the voice has named it, since that turn or a moment before
  const forward = (id, since, at) => Math.max(0, ...(p.named ?? []).filter((n) => n.id === id && n.at >= since).map((n) => clamp01((at - n.at) / BACK.takes)));
  const away = (turn, ids, id, at) => (!ids || ids.has(id) ? 0 : left(turn, at) * (1 - forward(id, turn.at - BACK.together, at)));
  // and before anything happens, as far as the scene before left it, coming forward from the first
  const opened = (id, at) => (p.was?.[id] ?? 0) * (1 - clamp01(at / BACK.returns)) * (1 - forward(id, -Infinity, at));
  for (const th of things.values()) {
    const from = before ? away(before, was, th.id, last.at) : opened(th.id, last ? last.at : t), to = away(last, now, th.id, t);
    th.back = (Math.round((from + (to - from) * k) * BACK.steps) / BACK.steps) * BACK.far;
  }
}

/** How far into its round something that repeats `every` so many seconds is, `since` it began. The round it is in as it rests is its last. */
const inRound = (since, every, rests) => (since < Math.ceil(rests / every) * every ? since % every : Infinity);

/** Where the foot of a thing in the air is, drawn from `rows` at `sc`: AIR, or lower where it is too tall to be seen whole above that, as a flag of the Southern Cross lost its top star. */
function aloft(rows, sc) {
  const tall = rows ? (rows.length - Math.max(0, rows.findIndex((row) => /[^.]/.test(row)))) * sc : 0;
  return tall > AIR ? tall + 2 : AIR;
}

/**
 * Where every thing is at time t: its middle, its box, whether it is there yet, how far it has faded, and what is happening to it (its pose).
 * Held `still`, what is only plain part of the way through is held there (HELD).
 */
function layout(t, p, times, drawn, still = false) {
  const things = new Map(), opens = p.opens === true && !still, comes = landings(p, times), rests = p.moves.map((_, i) => (still ? Infinity : restsAt(p, times, i)));
  p.things.forEach((th, index) => {
    const sc = SIZES[th.size ?? 'medium'], cast = CAST.includes(th.is), drawing = cast ? null : thingDrawing(th, drawn), rows = drawing?.rows;
    const w = cast ? 14 * sc : Math.max(...rows.map((r) => r.length)) * sc, h = cast ? 15 * sc + 2 : rows.length * sc;
    things.set(th.id, { ...th, index, drawing, sc, w, h, x: SPOTS[th.spot], feet: th.up ? aloft(rows, sc) : GROUND, from: opens ? index * ENTERS : comes[index], breathes: opens && Object.hasOwn(PEOPLE, th.is), gone: Infinity, walking: false, events: [] });
    if (th.stain && drawing) things.get(th.id).drawing = stained(drawing, STAINS[th.stain], 1, isSomeone(th));
  });
  stepApart(things, p.moves);
  // a thing put on another by its name alone drops onto it, and is on the stage from then on
  p.moves.forEach((m, i) => {
    const on = m.do === 'put' && !things.has(m.what) ? things.get(m.on) : null, drawing = on && t >= times[i] ? drawingOf(m.what, drawn) : null;
    if (!drawing) return;
    const w = Math.max(...drawing.rows.map((r) => r.length)) * SIZES.medium, h = drawing.rows.length * SIZES.medium;
    things.set(broughtBy(i), { id: broughtBy(i), is: m.what, up: on.up, index: 0, drawing, sc: SIZES.medium, w, h, x: on.x, feet: on.feet, from: times[i], gone: Infinity, walking: false, events: [] });
  });
  p.moves.forEach((m, i) => {
    const at = times[i];
    if (m.do === 'put') {
      const put = things.get(m.what) ?? things.get(broughtBy(i)), on = things.get(m.on);
      if (put && on && put !== on && t >= at) { put.put = { on, at, x: put.x, feet: put.put?.rests ?? put.feet, drops: !things.has(m.what) }; put.x = on.x; }
      return;
    }
    if (m.do === 'cheer' && m.who === undefined) { for (const th of things.values()) if (isSomeone(th)) th.events.push({ do: 'cheer', at, rests: rests[i] }); return; }
    const th = things.get(m.who ?? m.on);
    if (!th) return;
    if (isBack(p.moves, times, i)) {
      // there until it goes, and again from when it is back, with nothing left on it of how it went: it was not seen at all, before or after (25 Dec 2026)
      if (t < at) return;
      if (th.put) th.x = th.put.x;   // at their own place, and not in the bed they were put to
      Object.assign(th, { gone: Infinity, events: [], walking: false });
      delete th.put;
      delete th.orbits;
    }
    if (m.do === 'arrive') th.from = at;
    if (m.do === 'leave') th.gone = Math.min(th.gone, at);
    if (m.do === 'walk' && t >= at) {
      delete th.put;   // up out of the chair, or the bed
      const k = Math.min(1, (t - at) / 1.6), to = SPOTS[m.to];
      th.walking = k < 1;
      th.way = [th.x, to];
      th.x = Math.round(th.x + (to - th.x) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
      // on the way left, what has a front of its own turns to face it, and nothing else is turned round: a 2 from the bank
      // walked in back to front, and a sheep, which faces left already, walked backwards (reels-judged F7, 23 Dec 2026)
      if (to < th.x && th.walking) th.flip = !isBrought(th, drawn) && (th.flip === true || isSomeone(th) || GOES.has(th.is));
    }
    if (['grow', 'shrink', 'launch', 'break', 'shake', 'crash', 'spin', 'beat', 'cheer', 'burst'].includes(m.do)) th.events.push({ do: m.do, at, again: m.again === true, rests: rests[i], into: m.to, ...(m.over ? { over: true } : {}) });
    if (m.do === 'crash' && things.has(m.to)) things.get(m.to).events.push({ do: 'hit', at: at + LASTS.rush });
    if (m.do === 'fight' && things.has(m.to) && m.to !== m.who) {
      const until = overAt(p.moves, times, i, [m.who, m.to]);
      for (const [one, other] of [[th, m.to], [things.get(m.to), m.who]]) { one.events.push({ do: 'fight', at, until, into: other }); one.turned = turnedTo(one, things.get(other), drawn); }
    }
    if (m.do === 'orbit' && things.has(m.to) && m.to !== m.who) th.orbits = { at, until: overAt(p.moves, times, i, [m.who]), to: m.to };
    if (m.do === 'eat') {
      const food = eatenOf(m, things);
      th.events.push({ do: 'eat', at, again: m.again === true && !food, rests: rests[i] });
      food?.events.push({ do: 'eaten', at });
      if (food && t >= at) th.turned = turnedTo(th, food, drawn);
    }
  });
  const last = lastLeft(p, times, things);
  if (last) last.stays = true;
  // what has turned into something else is that from then on, or part of the way there
  p.moves.map((m, i) => ({ m, at: times[i] })).filter(({ m, at }) => m.do === 'change' && t >= at).sort((a, b) => a.at - b.at)
    .forEach(({ m, at }) => { const th = things.get(m.who); if (th) turnInto(th, m, still ? 1 : clamp01((t - at - LASTS.tremble) / LASTS.turn), t - at, things, drawn); });
  for (const th of things.values()) {
    th.x = Math.max(2 + th.w / 2, Math.min(320 - 2 - th.w / 2, th.x));   // never past the picture's edge
    th.top = th.feet - th.h;
    th.cy = th.top + th.h / 2;
    const grows = th.events.find((e) => e.do === 'grow');
    if (grows) th.grows = grows.at;
  }
  makeRoom(things);
  for (const th of things.values()) th.pose = pose(t, th, things, drawn, still);
  for (const th of things.values()) if (th.orbits) orbiting(t, th, things, still);
  for (const th of [...things.values()].filter((one) => one.put).sort((a, b) => a.put.at - b.put.at)) setDown(t, th, still);
  if (!still) stepBack(t, p, times, things);
  p.moves.forEach((m, i) => {
    if (m.do !== 'pour' || !things.has(m.from) || !things.has(m.to) || m.from === m.to) return;
    const from = things.get(m.from), began = t >= times[i];
    if (!began && from.turned !== undefined) return;
    const to = things.get(m.to), pours = pouring(from, to, began ? pouredFor(t, p, times, i, still) : 0, t >= to.from && to.pose.shown);
    from.turned = pours.flip ?? from.turned;   // its spout is towards what it pours into before it is lifted, and once it is put down
    if (!began) return;
    from.pours = pours;
    if (soaks(to) && pours.level > 0) { const [colour, , edge] = poured(m.what, from, drawn); to.drawing = to.stain ? washed(to.drawing, pours.level) : stained(to.drawing, [colour, edge], pours.level); }
    if (pours.pose) Object.assign(from.pose, pours.pose, { goes: { dx: pours.pose.dx, dy: pours.pose.dy } });
  });
  return things;
}

/** The last thing to go, where every one on the stage goes and this one shrinks: null where anything is left, or where the last walks off, flies off or is eaten. */
function lastLeft(p, times, things) {
  const goes = new Map();
  p.moves.forEach((m, i) => {
    const id = m.do === 'burst' && things.get(m.who)?.up && !m.again ? m.who : takenBy(m);
    if (things.has(id) && !(goes.get(id)?.at <= times[i])) goes.set(id, { at: times[i], by: m.do });
    if (isBack(p.moves, times, i)) goes.delete(m.who);
  });
  if (!goes.size || goes.size < things.size) return null;
  const [id, { by }] = [...goes].reduce((a, b) => (b[1].at >= a[1].at ? b : a));
  return by === 'shrink' ? things.get(id) : null;
}

/** How wide a thing may be drawn where `th` stands before it runs into another there, or off the picture, or `least` if that is more. */
function roomAt(th, things, least) {
  const beside = [...things.values()].filter((o) => o !== th && o.up === th.up && o.x !== th.x).map((o) => 2 * (Math.abs(o.x - th.x) - o.w / 2) + OVERLAP);
  return Math.max(least, Math.min(316, ...beside));
}

/** A drawing's rows with `cols` letters across, or as they are where they are no wider: for one that would run into what stands beside it. */
function narrowed(rows, cols) {
  const wide = Math.max(...rows.map((r) => r.length)), k = cols / wide;
  if (k >= 1) return rows;
  return Array.from({ length: Math.max(1, Math.round(rows.length * k)) }, (_, j) => Array.from({ length: Math.max(1, Math.floor(cols)) }, (__, i) => rows[Math.min(rows.length - 1, Math.floor((j + 0.5) / k))][Math.min(wide - 1, Math.floor((i + 0.5) / k))] ?? '.').join(''));
}

/**
 * Makes thing `th` what move `m` turns it into, `k` of the way there (0 to 1): what it is drawn
 * from, its box, which goes from the one size to the other, and its label. What it was is kept in
 * `was`, for the turning itself. A person who turns into a person keeps their own skin and hair,
 * and their label where the change gives no other; anything else loses a label it no longer is.
 */
function turnInto(th, m, k, since, things, drawn) {
  const was = { drawing: th.drawing, is: th.is, w: th.w, h: th.h, look: th.look ?? { ...th } }, someone = isSomeone(th);
  const next = { ...was.look, rows: undefined, colours: undefined, is: m.what, wears: m.wears, label: m.label, ...(m.grey ? { grey: true, beside: m.beside } : {}) };
  const drawing = thingDrawing(next, drawn), rows = narrowed(drawing.rows, roomAt(th, things, was.w) / th.sc);
  const w = Math.max(...rows.map((r) => r.length)) * th.sc, h = rows.length * th.sc, eased = k * k * (3 - 2 * k);
  Object.assign(th, { was: { ...was, k, since: k < 1 ? since : Infinity }, drawing: { rows, colours: drawing.colours ?? null }, is: m.what, rows: undefined, wears: m.wears, look: next, w: was.w + (w - was.w) * eased, h: was.h + (h - was.h) * eased });
  if (k >= 0.5) th.label = m.label ?? (someone && Object.hasOwn(PEOPLE, m.what) ? th.label : undefined);
}

/**
 * What is happening to thing `th` at time t, from its events: how far it is moved (dx, dy),
 * how big it is drawn (k, 1 as it is), how far it is turned (angle), how far it has broken
 * (broken, 0 to 1, or null), whether it is shaking, and whether it is seen at all, and its label.
 * Where a fight, a pour or an orbit takes it somewhere, `goes` is how far, for the badge, glow or steam on it to go too.
 */
function pose(t, th, things, drawn, still = false) {
  const out = { dx: 0, dy: 0, k: 1, angle: 0, broken: null, shaking: false, shown: true, labelled: true };
  const f = Math.floor(t * 30), jitter = (amp, salt = 0) => Math.round((noise(f * 7 + th.index * 13 + salt) * 2 - 1) * amp);
  for (const e of th.events) {
    const since = still && t >= e.at && t < (e.until ?? Infinity) && !e.over ? HELD[e.do] ?? t - e.at : t - e.at;
    if (e.do === 'grow') {
      if (since < 0) { out.shown = false; out.labelled = false; continue; }
      out.k *= easeOut(clamp01(since / LASTS.grow));
      if (since < LASTS.grow * 0.7) out.labelled = false;
    }
    if (since < 0) continue;
    if (e.do === 'shrink') {
      const k = clamp01(since / LASTS.shrink);
      out.k *= 1 - k * k * (th.stays ? 1 - STAYS / th.sc : 1);
      if (k >= 1 && !th.stays) { out.shown = false; out.labelled = false; }
    } else if (e.do === 'launch') {
      const { wide, dir, rumble } = liftOff(th, drawn), climb = since - rumble;
      if (climb < 0) { out.dx += jitter(1); continue; }
      out.labelled = false;
      out.flies = true;
      const k = climb / LASTS.climb;
      if (wide) {
        out.dx += Math.round(dir * k * k * 220);
        out.dy -= Math.round(Math.max(0, k - 0.25) ** 2 * 2.2 * (th.feet + 20));
      } else {
        out.dy -= Math.round(k * k * (th.feet + 30));
        out.dx += Math.round(dir * k * 90);
      }
      if (still && !e.over) { const most = 318 - th.w / 2 - th.x, least = 2 + th.w / 2 - th.x; out.dx = Math.round(Math.max(Math.min(least, 0), Math.min(Math.max(most, 0), out.dx))); }   // held on its way, it is all in the picture
      if (th.top + out.dy + th.h < 0 || th.x + out.dx + th.w / 2 < 0 || th.x + out.dx - th.w / 2 > 320) out.shown = false;
    } else if (e.do === 'break') {
      out.broken = clamp01(since / (LASTS.crack + LASTS.shatter));
      if (th.up && since > LASTS.crack) out.labelled = false;   // its pieces fall to the ground, and its label is not left in the sky
    } else if (e.do === 'shake' || e.do === 'hit') {
      const long = e.do === 'hit' ? 0.6 : LASTS.shake, now = e.again ? inRound(since, long * 2, e.rests) : since;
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
      out.angle += Math.min(since / 1.4, Math.ceil(e.rests / 1.4)) * 2 * Math.PI;   // it comes to rest the right way up
    } else if (e.do === 'beat') {
      const c = inRound(since, 0.9, e.rests), bump = (at) => Math.max(0, 1 - Math.abs(c - at) / 0.11);
      out.k *= 1 + 0.16 * Math.max(bump(0.06), 0.7 * bump(0.3));
    } else if (e.do === 'cheer') {
      out.dy -= Math.round(Math.abs(Math.sin(since * Math.PI * 2.2 + th.index * 0.9)) * 10 * (1 - clamp01((since - e.rests) / 0.4)));
    } else if (e.do === 'fight') {
      const at = blow(th, things.get(e.into), since, e.until - e.at, things);
      if (!at) continue;
      const x = out.dx;
      // drawn back, and leaning, no further than the picture's edge
      const dx = at.dx + (at.clash ? jitter(2, 4) : 0), least = 2 + th.w / 2 - th.x, most = 318 - th.w / 2 - th.x;
      out.dx += Math.round(Math.max(Math.min(least, 0), Math.min(Math.max(most, 0), dx))); out.dy += at.dy;
      const left = th.x + out.dx - th.w / 2;
      out.lean = Math.round(Math.max(Math.min(0, -left / th.sc), Math.min(Math.max(0, (320 - left - th.w) / th.sc), at.lean)));
      out.goes = { dx: out.dx - x, dy: at.dy };
    } else if (e.do === 'eat') {
      // it dips to each bite, and a creature bites into what it eats, which stays where it is
      const now = e.again ? inRound(since, MEAL_LASTS + MEAL.rest, e.rests) : since, bite = (now - MEAL.first) / MEAL.every;
      if (bite > -0.5 && bite < MEAL.bites - 0.5) {
        const near = Math.max(0, 1 - Math.abs(bite - Math.round(bite)) / 0.3), far = isSomeone(th) ? 2 : 6, dip = { dx: Math.round(mouthOf(th).side * far * near), dy: Math.round((far / 2 + 1) * near) };
        out.dx += dip.dx; out.dy += dip.dy;
        if (!isSomeone(th)) out.dip = dip;
      }
    } else if (e.do === 'eaten') { out.shown = false; out.labelled = false; }
  }
  if (th.was && th.was.since < LASTS.tremble) out.dx += jitter(1, 5);
  return out;
}

/** Where two things whose near sides are at `a` and `b` meet: half way, or in the middle of the widest gap that `others`, standing between them, leave. */
function meeting(a, b, others) {
  const [from, to] = [Math.min(a, b), Math.max(a, b)], between = others.filter((o) => o.x > from && o.x < to).sort((one, two) => one.x - two.x);
  const edges = [from, ...between.flatMap((o) => [o.x - o.w / 2, o.x + o.w / 2]), to], gaps = [];
  for (let i = 0; i < edges.length; i += 2) gaps.push([edges[i], edges[i + 1]]);
  const [left, right] = gaps.reduce((best, gap) => (gap[1] - gap[0] > best[1] - best[0] ? gap : best));
  return (left + right) / 2;
}

/**
 * Where thing `th` is, `since` seconds into its fight with `other`, which goes on for `lasts`: how
 * far it is moved, how far it leans (in letters at its top, the way it faces its rival), how hard
 * it clashes (`clash`, 0 to 1, or null) and where they meet; null once the fight is over, which is
 * after the round it was in. They meet half way between them, each coming as far as the other, or clear of what stands there.
 */
function blow(th, other, since, lasts, things) {
  const rounds = Math.max(1, Math.ceil(lasts / ROUND_LASTS - 0.35)), now = since % ROUND_LASTS;
  if (!other || since >= rounds * ROUND_LASTS) return null;
  const dir = Math.sign(other.x - th.x) || (th.index < other.index ? 1 : -1), { draw, rush, clash, spring } = ROUND;
  const meet = meeting(th.x + (dir * th.w) / 2, other.x - (dir * other.w) / 2, [...things.values()].filter((o) => o !== th && o !== other && (o.up === th.up || o.up === other.up))), reach = meet - dir * (th.w / 2 + 2) - th.x, level = (th.feet + other.feet) / 2 - th.feet;
  const back = 9, at = { dx: 0, dy: 0, lean: 0, clash: null, meet: { x: meet, y: Math.max(th.top, other.top) + level * (th.top > other.top ? 1 : -1) + Math.min(th.h, other.h) * 0.36 } };
  if (now < draw) { const k = easeOut(now / draw); at.dx = -dir * back * k; at.lean = -dir * 2 * k; }
  else if (now < draw + rush) { const k = ((now - draw) / rush) ** 2; at.dx = -dir * back * (1 - k) + reach * k; at.dy = level * k; at.lean = dir * 3; }
  else if (now < draw + rush + clash) { at.dx = reach; at.dy = level; at.lean = dir; at.clash = (now - draw - rush) / clash; }
  else if (now < draw + rush + clash + spring) {
    // sprung back off each other, in a hop
    const k = (now - draw - rush - clash) / spring;
    at.dx = reach * (1 - easeOut(k)) - dir * 6 * Math.sin(k * Math.PI); at.dy = level * (1 - k) - Math.sin(k * Math.PI) * 9; at.lean = -dir * 3 * (1 - k);
  }
  return { ...at, dx: Math.round(at.dx), dy: Math.round(at.dy), lean: Math.round(at.lean) };
}

/**
 * Where a thing's mouth is and which side of it its food is held, as { x, y, side, face }: a
 * person's is where their face has one (`face`), a creature that faces us (the same on both
 * sides) has it in the middle, and any other is drawn from the side, as the bank's are, facing left unless it
 * is turned round, or right as the player's own cat is: its mouth is what is furthest forward of the top of it.
 */
function mouthOf(th) {
  const own = GOES.has(th.is) && th.drawing?.rows === THINGS[th.is]?.rows, flip = isFlipped(th), toMiddle = th.x > 200 ? -1 : 1;
  if (!th.drawing) return { x: th.x, y: th.feet - th.w / 2 + 3, side: toMiddle, face: false };
  const { sc } = th, { rows } = th.drawing, cols = Math.max(...rows.map((r) => r.length)), left = th.x - th.w / 2;
  const at = (i, j) => ({ x: left + (flip ? cols - 1 - i + 0.5 : i + 0.5) * sc, y: th.top + (j + 0.5) * sc });
  if (Object.hasOwn(PEOPLE, th.is)) {
    // as far up from the feet as it is on the person under what they wear, which may add rows over the head
    const bare = th.known?.you?.rows ?? PEOPLE[th.is].rows, lips = bare.findIndex((r) => r.includes('R')), under = bare.findIndex((r) => /SH+S/.test(r)), j = Math.max(0, rows.length - bare.length + (lips >= 0 ? lips : under >= 0 ? under + 1 : 5)), row = rows[j];   // under a moustache
    const open = row.indexOf('SRS'), skin = [...row].flatMap((ch, i) => (ch === 'S' ? [i] : [])), i = open >= 0 ? open + 1 : skin.length ? (skin[0] + skin.at(-1)) / 2 : (cols - 1) / 2;
    return { ...at(i, j), side: toMiddle, face: open >= 0 || (under >= 0 && row.includes('SSS')) };
  }
  const filled = (i, j) => rows[j]?.[i] !== undefined && rows[j][i] !== '.' && rows[j][i] !== ' ';
  if (sameBothSides(rows)) return { ...at((cols - 1) / 2, Math.round(rows.length * 0.55)), side: toMiddle, face: false };
  const inward = (i) => (own ? cols - 1 - i : i);   // how far it is from the end the thing faces
  const forward = rows.slice(0, Math.max(1, Math.ceil(rows.length * 0.7))).map((r, j) => [Array.from({ length: cols }, (_, i) => i).findIndex((i) => filled(inward(i), j)), j]).filter(([i]) => i >= 0);
  const first = Math.min(...forward.map(([i]) => i)), level = forward.filter(([i]) => i <= first + 1).map(([, j]) => j);
  return { ...at(inward(first), Math.round(level.reduce((a, b) => a + b, 0) / level.length)), side: flip === own ? -1 : 1, face: false };
}

/** How big a thing that goes round `centre` is drawn, 1 as it is: smaller than what it goes round. */
const orbitScale = (th, centre) => Math.max(0.45, Math.min(1, (0.62 * Math.max(centre.w, centre.h)) / Math.max(th.w, th.h)));

/** How much room is left between two things side by side that ran into each other, in picture pixels: one of a drawing's own. */
const APART = 3;

/**
 * Stands things side by side just clear of each other where they would run into one another (a brain over the end of a bath,
 * 24 Dec 2026), all scene long: as little as will do, shared between them, in the order they stand and inside the picture. What
 * eats keeps its nose in its food, what is put on something goes where that is, and a row too wide to have room stays as it was.
 */
function stepApart(things, moves) {
  const goes = new Set(moves.flatMap((m) => (m.do === 'put' ? [m.what] : m.do === 'orbit' ? [m.who] : [])));
  const meal = (a, b) => moves.some((m) => m.do === 'eat' && [[a, b], [b, a]].some(([one, other]) => m.who === one.id && [other.id, other.is].includes(m.what)));
  for (const up of [false, true]) {
    const row = [...things.values()].filter((th) => (th.up === true) === up && !goes.has(th.id)).sort((a, b) => a.x - b.x);
    // each one's place, less the room everything left of it needs: these may only rise, and where they would fall those share the middle
    let needs = 0;
    const groups = [];
    row.forEach((th, i) => {
      const before = row[i - 1], room = before ? (before.w + th.w) / 2 + APART : 0;
      needs += before && meal(before, th) ? Math.min(room, th.x - before.x) : room;
      groups.push({ sum: th.x - needs, of: [{ th, needs }] });
      while (groups.length > 1 && groups.at(-2).sum / groups.at(-2).of.length > groups.at(-1).sum / groups.at(-1).of.length) {
        const last = groups.pop();
        groups.at(-1).sum += last.sum;
        groups.at(-1).of.push(...last.of);
      }
    });
    const placed = groups.flatMap((g) => g.of.map(({ th, needs: n }) => ({ th, x: Math.round(g.sum / g.of.length + n) })));
    if (placed.every(({ th, x }) => x === th.x)) continue;
    // back in from the picture's edge, whatever is beside it moving on as far as it must
    const edge = (list, dir) => list.reduce((from, one, i) => {
      const { th } = one, at = i === 0 ? (dir > 0 ? 2 + th.w / 2 : 318 - th.w / 2) : from + dir * ((list[i - 1].th.w + th.w) / 2 + (meal(list[i - 1].th, th) ? -AT_TABLE : APART));
      one.x = dir > 0 ? Math.max(one.x, Math.ceil(at)) : Math.min(one.x, Math.floor(at));
      return one.x;
    }, 0);
    edge(placed, 1);
    edge([...placed].reverse(), -1);
    if (placed.every(({ th, x }) => x - th.w / 2 >= 1)) for (const { th, x } of placed) th.x = x;
  }
}

/** Stands what another thing goes round further in from the picture's edge, all scene long, so there is room to go round it, as far as what stands beside it lets it. */
function makeRoom(things) {
  for (const th of things.values()) {
    const centre = things.get(th.orbits?.to);
    if (!centre || centre.orbits || centre.walking) continue;
    const need = Math.min(160, centre.w / 2 + th.w * orbitScale(th, centre) + 8), to = Math.max(need, Math.min(320 - need, centre.x)), dir = Math.sign(to - centre.x);
    const free = [...things.values()].filter((o) => o !== centre && o.up === centre.up && (o.x - centre.x) * dir > 0).map((o) => Math.abs(o.x - centre.x) - (o.w + centre.w) / 2);
    centre.x += dir * Math.round(Math.max(0, Math.min(Math.abs(to - centre.x), ...free)));
  }
}

/** How long the label of a thing that sets off round another is up, in seconds, before it goes with it. */
const NAMED_FOR = 1.4;

/**
 * Moves `th` round what it orbits (its `orbits`), after everything else is placed: from its own
 * spot it joins a path as wide as it stands from the other thing, clear of it and inside the
 * picture, seen from a little above, so it goes across in front and back behind, a little smaller
 * there. What it goes round may be going round something else. Leaves the path in `th.orbits.path`.
 */
function orbiting(t, th, things, still, asked = new Set()) {
  const o = th.orbits, centre = things.get(o.to), since = t - o.at;
  if (since < 0 || o.path || asked.has(th.id)) return;
  if (centre.orbits) orbiting(t, centre, things, still, asked.add(th.id));
  const over = clamp01((t - o.until) / 0.3);
  if (over >= 1) return;
  const small = orbitScale(th, centre), half = (th.w * small) / 2;
  // room at the picture's edge for whatever goes round it in its turn
  const around = Math.max(0, ...[...things.values()].filter((o) => o !== th && o.orbits?.to === th.id).map(() => 0.62 * Math.max(th.w, th.h) * small + 8));
  const cx = centre.x + centre.pose.dx, cy = centre.cy + centre.pose.dy, clear = (centre.w * centre.pose.k) / 2 + half + 5, wide = centre.orbits?.path ? clear : Math.max(clear, Math.abs(centre.x - th.x));
  const [left, right] = [cx, 320 - cx].map((room) => Math.max(clear * 0.75, Math.min(wide, room - half - 3 - around))), tall = Math.max(10, Math.min(wide * 0.34, centre.h * 0.3 + 8));
  const starts = th.x >= centre.x ? 0 : Math.PI, lap = Math.max(3, Math.min(7, 3.4 * (wide / 62) ** 0.8));
  const angle = still ? (starts ? Math.PI - 0.75 : 0.75) : starts + (2 * Math.PI * since) / lap, cos = Math.cos(angle), sin = Math.sin(angle);
  const join = still ? 1 : easeOut(clamp01(since / 0.7)) * (1 - over), k = small * (0.88 + 0.12 * sin);
  o.path = { cx, cy, left, right, tall, shown: join };
  o.behind = sin < 0;
  const goes = { dx: Math.round((cx + cos * (cos > 0 ? right : left) - th.x) * join), dy: Math.round((cy + sin * tall - th.cy) * join) };
  th.pose.dx += goes.dx;
  th.pose.dy += goes.dy;
  th.pose.goes = goes;
  th.pose.k *= 1 + (k - 1) * join;
  if (!still && since > 0.4 && t > th.from + 0.5 + NAMED_FOR) th.pose.labelled = false;   // its label is not left behind in the empty sky, once it has been read
  th.pose.middle = true;
}

/** The jug a person pours from. */
const JUG = { rows: ['kkkkkkk....', 'kwwwwwwkkk.', '.kwwwwwk..k', '.kbbbbbk..k', '.kwwwwwk..k', '.kbbbbbkkk.', 'kwwwwwwwk..', 'kwwwwwwek..', 'kwwwwwwek..', 'kwwwwwwek..', '.kweeeek...', '..kkkkk....'] };
/**
 * Which rows of a vessel's drawing fill, as [the top one, the bottom one]: from a little under its
 * rim to its own bottom, which is a line of ink with more under it where it stands on a saucer or on feet.
 */
function insideOf(rows) {
  const body = bodyOf(rows), used = (r) => /[^. ]/.test(r), first = body.findIndex(used), last = body.findLastIndex(used);
  let bottom = last;
  for (let j = Math.ceil(first + (last - first) * 0.55); j < last; j++) if (/^[.k ]*k{3}[.k ]*$/.test(body[j])) { bottom = j; break; }
  return [Math.min(bottom, first + 2), bottom];
}
/** What runs where it is, without being tipped up, by the words of its name. */
const RUNS = ['tap', 'taps', 'faucet', 'hose', 'pipe', 'hosepipe', 'nozzle', 'shower', 'pump', 'spout', 'dispenser', 'gutter', 'cloud'];
/** What holds what is poured into it, by the words of its name: it is seen to fill. Anything else is wetted, and what runs off it gathers round it. */
const HOLDS = ['glass', 'cup', 'teacup', 'mug', 'bowl', 'bucket', 'pail', 'jug', 'pitcher', 'bath', 'bathtub', 'sink', 'basin', 'bottle', 'pan', 'saucepan', 'pot', 'kettle', 'teapot', 'cauldron', 'vase', 'tank', 'barrel', 'jar',
  'flask', 'beaker', 'tube', 'trough', 'tub', 'pool', 'container', 'box', 'carton', 'tin', 'vat', 'goblet', 'mould', 'dish', 'pint', 'battery', 'cistern', 'reservoir', 'dam', 'lake', 'sea', 'pond'];
/** Whether any word of what a thing is, or is called on its stage, is one of `named`. */
const calledOneOf = (th, named) => [th.is, th.id].some((name) => typeof name === 'string' && name.toLowerCase().split(/[^a-z]+/).some((word) => named.includes(word)));

/** A drawing's largest piece, worked out once: a kettle without the steam over it, a tap without its drip, which would hang in the air as it tipped. */
const bodies = new WeakMap();
function bodyOf(rows) {
  if (bodies.has(rows)) return bodies.get(rows);
  const piece = new Map(), sizes = [], key = (i, j) => j * 1000 + i, filled = (i, j) => rows[j]?.[i] !== undefined && rows[j][i] !== '.' && rows[j][i] !== ' ';
  rows.forEach((r, j) => [...r].forEach((_, i) => {
    if (!filled(i, j) || piece.has(key(i, j))) return;
    const n = sizes.push(0) - 1, next = [[i, j]];
    piece.set(key(i, j), n);
    while (next.length) {
      const [a, b] = next.pop();
      sizes[n]++;
      for (let y = b - 1; y <= b + 1; y++) for (let x = a - 1; x <= a + 1; x++) if (filled(x, y) && !piece.has(key(x, y))) { piece.set(key(x, y), n); next.push([x, y]); }
    }
  }));
  const largest = sizes.indexOf(Math.max(...sizes)), body = rows.map((r, j) => [...r].map((ch, i) => (piece.get(key(i, j)) === largest ? ch : '.')).join(''));
  bodies.set(rows, body);
  return body;
}

/** What has a long handle and no spout, by the words of its name: it is poured from the other side. */
const LONG_HANDLED = ['pan', 'saucepan', 'skillet', 'wok', 'ladle', 'spoon', 'scoop', 'dipper', 'shovel', 'spade'];

/**
 * Which side of a drawing its spout is on (-1 left, 1 right): the side away from its handle, which
 * is a hole seen through it (a jug, a teapot), or else the side that ends in something thin (a
 * watering can's rose), which on a pan (`handled`) is the handle. 0 for one with neither, such as a bottle.
 */
const spouts = new WeakMap();
function spoutOf(rows, handled = false) {
  if (spouts.has(rows)) return spouts.get(rows);
  const cols = Math.max(...rows.map((r) => r.length)), open = new Set(), next = [], empty = (i, j) => (rows[j]?.[i] ?? '.') === '.';
  const visit = (i, j) => { if (i < -1 || j < -1 || i > cols || j > rows.length || !empty(i, j) || open.has(j * 1000 + i)) return; open.add(j * 1000 + i); next.push([i, j]); };
  visit(-1, -1);
  while (next.length) { const [i, j] = next.pop(); visit(i - 1, j); visit(i + 1, j); visit(i, j - 1); visit(i, j + 1); }
  const holes = rows.flatMap((_, j) => Array.from({ length: cols }, (__, i) => i).filter((i) => empty(i, j) && !open.has(j * 1000 + i)));
  const at = holes.reduce((a, b) => a + b, 0) / holes.length - (cols - 1) / 2, ends = [0, 1].map((end) => rows.reduce((sum, r) => sum + [...r.padEnd(cols, '.')].filter((ch, i) => ch !== '.' && (end ? cols - 1 - i : i) < cols * 0.2).length, 0));
  const thin = Math.min(...ends) < Math.max(...ends) * 0.55 ? (ends[0] < ends[1] ? -1 : 1) : 0, side = holes.length > 1 && Math.abs(at) > cols * 0.2 && !handled ? -Math.sign(at) : handled ? -thin : thin;
  spouts.set(rows, side);
  return side;
}

/** How long pour `i` of stage `p` has run at time t: it is over as soon as anything is put on what it is poured over, which no stream runs on top of. */
function pouredFor(t, p, times, i, still) {
  const { to } = p.moves[i], over = Math.min(Infinity, ...p.moves.map((m, j) => (m.do === 'put' && m.on === to && times[j] > times[i] ? times[j] : Infinity)));
  if (still) return over < Infinity ? POUR_LASTS : HELD.pour;
  return t < over ? t - times[i] : Math.max(t - times[i], RUNS_TO + t - over);
}

/**
 * How thing `from` pours into (or over) `to`, `since` seconds after it began: its pose, or the jug
 * a person pours from; where the stream leaves it (`lip`) and lands (`falls`); and how far it has
 * got: whether it runs, and how full `to` is (`level`, 0 to 1). It is lifted over the other and
 * tipped towards it, drawn smaller where it would leave the picture, until its lip is over it; a
 * tap is not tipped, and what is too big to lift (a dam, a lorry) runs from its side where it stands.
 */
function pouring(from, to, since, seen = true) {
  const jug = isSomeone(from) || ['people', 'children'].includes(from.is) || !from.drawing, rows = jug ? JUG.rows : from.drawing.rows, body = bodyOf(rows), sc = jug ? 3 : from.sc;
  const cols = Math.max(...rows.map((r) => r.length)), high = rows.length, tx = to.x + to.pose.dx, top = to.top + to.pose.dy, holds = seen && Boolean(to.drawing) && calledOneOf(to, HOLDS);
  const spout = spoutOf(body, calledOneOf(from, LONG_HANDLED)), turned = !jug && isFlipped(from), dir = Math.sign(tx - from.x) || (spout ? spout * (turned ? -1 : 1) : 1);
  const runs = since >= RUNS_FROM && since < RUNS_TO, level = clamp01((since - RUNS_FROM - 0.3) / (POUR.run - 0.6));
  const [rim, floor] = holds ? insideOf(to.drawing.rows) : [0, 0], fills = holds ? floor - Math.round(level * (floor - rim)) : 0, surface = top + fills * to.sc;
  const grown = seen ? Math.min(1, to.pose.k) : 0;   // nothing to pour on until it has grown: it lands on the ground there, and then on as much as there is of it
  const falls = { x: tx, y: Math.round(holds ? surface : grown === 1 && soaks(to) ? top + to.h * 0.45 : grown < 1 ? to.feet - 3 - to.h * grown * 0.8 : top + Math.min(6, to.h * 0.2)) }, out = { since, runs, level, holds, whole: grown === 1, fills, floor, falls, jug: null, pose: null };
  if (!jug && !calledOneOf(from, RUNS) && (cols > 24 || high > 20 || from.size === 'big')) {
    const x = from.x + dir * (from.w / 2 - 3), y = from.top + from.h * 0.4;
    // a thing taller than where it runs from is wetted on its side
    if (y > falls.y - 6) { falls.x = tx - dir * to.w * 0.3; falls.y = Math.round(Math.max(falls.y, y + (to.feet - y) * 0.6)); }
    return { ...out, lip: Math.abs(tx - from.x) < 10 ? { x: from.x, y: from.feet - 4 } : { x, y } };
  }
  const flip = out.flip = spout && spout * (turned ? -1 : 1) !== dir ? !turned : turned, tips = jug || !calledOneOf(from, RUNS), lean = tips ? dir * (spout ? 0.62 : 1.05) : 0, ax = Math.floor(cols / 2), ay = Math.floor(high / 2);
  // where each letter of it is, tipped, from its middle: the lip is the one furthest forward (or, of a tap, lowest), and how far it reaches over that
  const cells = [], cos = Math.cos(lean), sin = Math.sin(lean);
  body.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') { const x = (flip ? r.length - 1 - i : i) + 0.5 - ax, y = j + 0.5 - ay; cells.push([cos * x - sin * y, sin * x + cos * y]); } }));
  const lip = cells.reduce((best, cell) => ((tips ? cell[0] * dir - best[0] * dir || best[1] - cell[1] : cell[1] - best[1] || cell[0] * dir - best[0] * dir) > 0 ? cell : best));
  // high enough that what hangs below its lip is clear of what it pours into
  const heights = cells.map(([, y]) => y), over = lip[1] - Math.min(...heights), under = Math.max(...heights) - lip[1];
  let gap = Math.max(Math.min(top, 26), top - 14 - Math.min(18, under * sc * 0.45)), k = Math.max(0.5, Math.min(1, (gap - 2) / ((over + 1) * sc)));
  if (from.up && from.label && gap + under * k * sc > from.feet) {
    // up in the air, and no lower than it is, or it would lie over its own label
    k = Math.max(0.5, Math.min(1, (from.feet - 2) / ((over + under + 1) * sc)));
    gap = from.feet - under * k * sc;
  }
  const lipAt = { x: tx - dir * 5, y: Math.max(8, gap) }, go = (x) => x * x * (3 - 2 * x);
  const home = go(clamp01((since - RUNS_TO - 0.25) / (POUR.back - 0.25))), lifted = go(clamp01(since / POUR.lift)) * (1 - home), tipped = clamp01((since - POUR.lift) / POUR.tip) * (1 - clamp01((since - RUNS_TO) / 0.3));
  // its middle, for its lip to be there
  const x = lipAt.x - lip[0] * k * sc, y = lipAt.y - lip[1] * k * sc;
  out.lip = lipAt;
  if (jug) {
    delete out.flip;
    const hand = { x: from.x + dir * (from.w / 2 + 4), y: from.top + from.h * 0.55 };
    if (since < POUR_LASTS) out.jug = { rows, x: Math.round(hand.x + (x - hand.x) * lifted), y: Math.round(hand.y + (y - hand.y) * lifted), k: k * clamp01(since / 0.2) * (1 - clamp01((home - 0.8) / 0.2)), angle: lean * tipped, ax, ay, flip };
    return out;
  }
  if (lifted === 0 && since > POUR.lift) return out;
  const cx = from.x - from.w / 2 + ax * sc, cy = from.top + ay * sc;
  out.pose = { dx: Math.round((x - cx) * lifted), dy: Math.round((y - cy) * lifted), k: 1 + (k - 1) * lifted, angle: lean * tipped, flip, middle: true, rows: body };
  return out;
}

/** A colour (#rrggbb) made lighter (`by` over 0) or darker, by that much of the way to white or black. */
const shaded = (colour, by) => `#${[1, 3, 5].map((i) => { const v = parseInt(colour.slice(i, i + 2), 16); return Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by)).toString(16).padStart(2, '0'); }).join('')}`;

/** The colour there is most of in a drawing, its outline apart, as #rrggbb. */
function mainColour({ rows, colours }) {
  const seen = new Map();
  for (const ch of rows.join('')) if (ch !== '.' && ch !== ' ' && ch !== 'k') seen.set(ch, (seen.get(ch) ?? 0) + 1);
  const most = [...seen].sort((a, b) => b[1] - a[1])[0]?.[0], hex = String(colours?.[most] || PALETTE[most] || CREAM);
  return hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join('')}` : hex;
}

/** What is poured, as [its colour, the light on it, its edge]: a liquid's (LIQUIDS), or else those of the picture of it; where nothing says, what thing `from` is named for (a milk carton), or water. */
function poured(what, from, drawn) {
  const liquid = liquidOf(what) ?? (what === undefined ? liquidOf(from.is) ?? 'water' : null), drawing = liquid ? null : drawingOf(what, drawn);
  if (!drawing) return LIQUIDS[liquid ?? 'water'].colours;
  const colour = mainColour(drawing);
  return [colour, shaded(colour, 0.5), shaded(colour, -0.5)];
}

/** Draws a pour (pouring) over thing `to`: how full it is, or how wet, then the stream, its splash, and the jug if a person pours. */
function drawPour(t, px, to, pour, [colour, light, edge]) {
  const { since, runs, level, holds, whole, fills, floor, falls, lip } = pour, left = Math.round(to.x - to.w / 2) + to.pose.dx, top = to.top + to.pose.dy, feet = to.feet + to.pose.dy;
  const done = since - RUNS_TO, head = clamp01((since - RUNS_FROM) / 0.25), tail = clamp01(done / 0.2);
  if (level > 0 && holds) {
    // inside it, up to the level: every letter of it but its outline, and the top of it lit
    const { rows } = to.drawing, { sc } = to, flip = isFlipped(to);
    for (let j = fills; j < floor; j++) for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][flip ? rows[j].length - 1 - i : i];
      if (ch !== '.' && ch !== ' ' && ch !== 'k') px.rect(j === fills ? light : `${colour}d9`, left + i * sc, top + j * sc, sc, sc);
    }
  } else if (level > 0 && !to.up && !soaks(to)) {
    // what runs off it gathers round its feet, wider and wider
    const wide = Math.round((to.w / 2 + 14) * easeOut(level));
    for (const [c, x, y, w, h] of [[edge, wide, 3, 2 * wide, 1], [edge, wide + 2, -2, 2 * wide + 4, 5], [colour, wide, -2, 2 * wide, 4], [light, Math.round(wide * 0.7), -1, Math.round(wide * 0.5), 1]]) px.rect(c, Math.round(to.x) + to.pose.dx - x, feet + y, w, h);
  }
  if (!holds && whole && runs && to.drawing && !soaks(to)) {
    // and runs down it as it goes
    const { rows } = to.drawing, { sc } = to, cols = Math.round(to.w / sc);
    for (let n = 0; n < 7; n++) {
      const i = Math.floor(cols * (0.2 + 0.6 * noise(n * 7.7))), j = Math.floor((((since * 1.6 + noise(n * 3.1)) % 1)) * rows.length);
      for (let d = 0; d < 3; d++) if ((rows[j + d]?.[i] ?? '.') !== '.') px.rect(d === 2 ? light : colour, left + i * sc, top + (j + d) * sc, sc, sc);
    }
  }
  if (head > 0 && tail < 1) {
    // out of the lip and down, in an arc: its edge, then the stream, then the light running down it
    const many = Math.max(2, Math.ceil(Math.max(Math.abs(falls.x - lip.x), falls.y - lip.y))), at = (n) => { const k = n / many; return [Math.round(lip.x + (falls.x - lip.x) * Math.min(1, k * 1.5)), Math.round(lip.y + (falls.y - lip.y) * k ** 1.6)]; };
    const first = Math.floor(many * tail), last = Math.ceil(many * head);
    for (let n = first; n <= last; n++) { const [x, y] = at(n); px.rect(edge, x - 3, y - 1, 7, 3); }
    for (let n = first; n <= last; n++) { const [x, y] = at(n); px.rect(colour, x - 2, y - 1, 5, 3); }
    for (let n = first; n <= last; n++) { const [x, y] = at(n); if ((((n - t * 60) % 14) + 14) % 14 < 6) px.rect(light, x - 1, y, 2, 2); }
    if (head === 1) for (let n = 0; n < 6; n++) {
      // drops thrown out where it lands, low, or it would look like a fountain
      const life = (since * 2.6 + n / 6) % 1, side = n % 2 ? 1 : -1, x = falls.x + side * (4 + life * (8 + n * 1.5)), y = falls.y + 1 - Math.sin(life * Math.PI) * (2 + n * 0.5);
      px.rect(edge, Math.round(x) - 1, Math.round(y) - 1, 4, 4); px.rect(n % 3 ? colour : light, Math.round(x), Math.round(y), 2, 2);
    }
  }
  if (pour.jug) { const { rows, x, y, k, angle, ax, ay, flip } = pour.jug; warped(px, rows, x - ax * 3, y - ay * 3, 3, flip, null, k, angle, ax, ay); }
}

/**
 * Draws a meal's food, `rows`, at a mouth, `eaten` of the way through (0 to 1) from the side the
 * mouth is on (`side`, the way the food lies from it), which is `level` down it (0 its top, 1 its
 * foot): what is left of it, a round bite out of it there, with the bite's edge `pale`.
 */
function bitten(px, rows, colours, x, y, sc, k, side, eaten, level, pale) {
  const cols = Math.max(...rows.map((r) => r.length)), w = Math.max(1, Math.round(cols * k)), h = Math.max(1, Math.round(rows.length * k));
  const round = Math.max(4, h * 0.7), deep = Math.min(4, (1 - eaten) * w * 0.7);
  for (let j = 0; j < h; j++) {
    // the bite is round, as far up and down as a mouth is, and less has gone above and below it
    const v = (j + 0.5 - level * h) / round, edge = eaten > 0 ? eaten * w - deep * 0.5 + deep * Math.max(0, 1 - v * v) : 0;
    for (let i = 0; i < w; i++) {
      const near = side > 0 ? i : w - 1 - i, ch = rows[Math.min(rows.length - 1, Math.floor((j + 0.5) / k))][Math.min(cols - 1, Math.floor((i + 0.5) / k))] ?? '.';
      if (ch === '.' || ch === ' ' || near + 0.5 < edge + (ch === 'k' && eaten > 0 ? 1 : 0)) continue;   // nor is its outline left sticking out
      px.rect(eaten > 0 && near - 0.5 < edge && ch !== 'k' ? pale : colours?.[ch] || PALETTE[ch] || ch, x + i * sc, y + j * sc, sc, sc);
    }
  }
}

/** The crumbs of food of `colour`, three shades of it: of anything red, a crust's, so that nothing eaten bleeds. */
function crumbsOf(colour) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  return r > 90 && r > 1.6 * g && r > 1.6 * b ? ['#e8c98a', LIGHT, '#a8703a'] : [shaded(colour, 0.35), shaded(colour, 0.7), shaded(colour, -0.2)];
}

/** Draws thing `th` eating (an eat, `since` seconds in): the food coming to its mouth, from where it stands (`food`) or from the hand, and going in bites, with crumbs. */
function drawMeal(px, th, m, since, rests, food, drawn, look) {
  const now = m.again && !food ? inRound(since, MEAL_LASTS + MEAL.rest, rests) : since, drawing = food ? food.drawing : drawingOf(m.what, drawn);
  if (!drawing || now > MEAL_LASTS + 0.7) return;
  const { rows } = drawing, cols = Math.max(...rows.map((r) => r.length)), mouth = mouthOf(th), { side } = mouth;
  const mx = mouth.x + th.pose.dx - (th.pose.dip?.dx ?? 0), my = mouth.y + th.pose.dy - (th.pose.dip?.dy ?? 0);
  // no bigger than a good mouthful or four: as small things are drawn, two picture pixels to one of its own, once it is that small
  const small = Math.min(2, px.clamp(th.h * (isSomeone(th) ? 0.6 : 0.8), 26, 40) / Math.max(cols, rows.length * 0.9)), come = clamp01(now / MEAL.come), eased = come * come * (3 - 2 * come);
  const size = food ? food.sc + (small - food.sc) * eased : small * clamp01(now / 0.2), sc = size > 2 ? food.sc : 2, k = size / sc;
  if (k <= 0.05) return;
  const bites = Math.max(0, Math.min(MEAL.bites, Math.floor((now - MEAL.first) / MEAL.every) + 1)), w = Math.round(cols * k) * sc, h = Math.round(rows.length * k) * sc;
  // what is left of it is brought up to the mouth again before the next bite
  const last = MEAL.first + (bites - 1) * MEAL.every, up = bites ? bites - 1 + clamp01((now - last - 0.15) / 0.3) : 0, near = mx + side * (mouth.face ? 3 : th.drawing ? 1 : 6) - side * (up / MEAL.bites) * w;
  const above = Math.round(mouth.face ? px.clamp(h * 0.5, 3, 8) : h / 2), there = [near + (side > 0 ? 0 : -w), my - above + 1], here = food ? [food.x + food.pose.dx - w / 2, food.cy + food.pose.dy - h / 2] : [mx + side * 16 - w / 2, th.feet - th.h * 0.3 - h / 2];
  const x = Math.round(here[0] + (there[0] - here[0]) * eased), y = Math.round(here[1] + (there[1] - here[1]) * eased - Math.sin(come * Math.PI) * (food ? 14 : 0));
  const until = (MEAL.first + bites * MEAL.every - now) / MEAL.every;
  if (mouth.face && bites < MEAL.bites && come > 0.6 && until < 0.45) { px.rect(INK, Math.round(mx - 4), Math.round(my - 3), 9, 8); px.rect(RED, Math.round(mx - 2), Math.round(my), 5, 3); }   // it opens for the next bite
  if (bites < MEAL.bites) bitten(px, rows, drawing.colours ?? null, px.clamp(x, 1 - (side > 0 ? 0 : (bites / MEAL.bites) * w), 319 - w + (side > 0 ? (bites / MEAL.bites) * w : 0)), y, sc, k, side, bites / MEAL.bites, above / h, shaded(mainColour(drawing), 0.72));
  if (mouth.face && come > 0.8 && bites < MEAL.bites) {
    // held up to it: a forearm from the elbow, and a hand under the food
    const skin = look(th.look ?? th, th.index)?.S ?? PALETTE.S, left = w * (1 - bites / MEAL.bites), elbow = { x: th.x + th.pose.dx + side * (th.w / 2 - 4), y: th.top + th.pose.dy + th.h * 0.62 };
    const hand = { x: mx + side * px.clamp(left * 0.7, 9, th.w / 2 + 1), y: Math.min(elbow.y - 6, Math.max(my + 5, y + h - 1)) }, steps = Math.ceil(Math.hypot(hand.x - elbow.x, hand.y - elbow.y));
    for (const [c, r] of [[INK, 1], [skin, 0]]) {
      for (let n = 0; n <= steps; n++) px.rect(c, Math.round(elbow.x + ((hand.x - elbow.x) * n) / steps) - 1 - r, Math.round(elbow.y + ((hand.y - elbow.y) * n) / steps) - r, 3 + 2 * r, 3 + 2 * r);
      px.rect(c, Math.round(hand.x) - 3 - r, Math.round(hand.y) - 2 - r, 6 + 2 * r, 5 + 2 * r);
    }
  }
  if (!bites) return;
  const fell = now - last, crumbs = crumbsOf(mainColour(drawing));
  for (let n = 0; n < (mouth.face ? 4 : 6) && fell < 0.7; n++) {
    const cx = mx + side * (noise(n * 3.3 + bites) * 8 - 2) + side * (noise(n * 5.1) - 0.55) * 40 * fell, cy = my + 3 + n * 1.5 + (noise(n * 2.2) - 0.7) * 50 * fell + 110 * fell * fell;   // from the bite, down in front
    if (cy >= th.feet) continue;
    if (!mouth.face) px.rect(INK, Math.round(cx) - 1, Math.round(cy) - 1, 4, 4);   // not on a person, where they would look like stains on their clothes
    px.rect(crumbs[n % 3], Math.round(cx), Math.round(cy), 2, 2);
  }
}

/** Draws the clash of a fight at `at`, `k` of the way through it (0 to 1): a bang, and sparks flying off it both ways. */
function drawClash(px, { x, y }, k) {
  for (let n = 0; n < 12; n++) {
    const angle = (n / 12) * 2 * Math.PI + 0.2, far = 14 + k * (16 + noise(n * 4.7) * 16);
    for (const [c, r] of [[INK, 5], [n % 3 ? GOLD : LIGHT, 3]]) px.rect(c, Math.round(x + Math.cos(angle) * far - r / 2), Math.round(y + Math.sin(angle) * far - r / 2), r, r);
  }
  bang(px, Math.round(x), Math.round(y), Math.round(19 * (k < 0.25 ? 0.6 + k * 1.6 : 1 - (k - 0.25) * 0.4)));
}

/** The path of an orbit, a dotted line: the half behind what it goes round (`behind`), or the half in front, but for where the thing itself is. */
function drawPath(px, th, behind) {
  const { cx, cy, left, right, tall, shown } = th.orbits.path, x0 = th.x + th.pose.dx, y0 = th.cy + th.pose.dy, clear = (Math.max(th.w, th.h) * th.pose.k) / 2 + 3;
  const many = Math.max(8, Math.round((left + right) / 9));
  for (let n = 0; n <= many * shown; n++) {
    const angle = (behind ? Math.PI : 0) + ((n + 0.5) / (many + 1)) * Math.PI, cos = Math.cos(angle), x = Math.round(cx + cos * (cos > 0 ? right : left)), y = Math.round(cy + Math.sin(angle) * tall);
    if (Math.hypot(x - x0, y - y0) < clear) continue;
    px.rect(INK, x - 2, y - 2, 4, 4); px.rect(LIGHT, x - 1, y - 1, 2, 2);
  }
}

/** Draws thing `th` turning from what it `was`: from its feet up, letter by letter, its box growing or shrinking to the new one's, with a bright edge where it turns. */
function turning(px, th, x, y, flip, was, now) {
  const { sc } = th, { k } = th.was, w = Math.max(1, Math.round(th.w / sc)), h = Math.max(1, Math.round(th.h / sc));
  const sample = ({ rows, colours }, u, v) => {
    const cols = Math.max(...rows.map((r) => r.length)), i = Math.min(cols - 1, Math.floor(u * cols)), ch = rows[Math.min(rows.length - 1, Math.floor(v * rows.length))][flip ? cols - 1 - i : i];
    return ch === undefined || ch === '.' || ch === ' ' ? null : colours?.[ch] || PALETTE[ch] || ch;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const past = k * 1.2 - ((1 - (j + 0.5) / h) * 0.7 + noise(i * 31.7 + j * 17.3) * 0.3), c = sample(past > 0 ? now : was, (i + 0.5) / w, (j + 0.5) / h);
    if (c) px.rect(past > 0 && past < 0.12 ? (noise(i * 7.1 + j) > 0.4 ? LIGHT : GOLD) : c, x + i * sc, y + j * sc, sc, sc);
  }
}

/** The sparkles that go round a thing as it turns into another, rising with it: those behind it (`behind`), or those in front. */
function drawSparkles(px, th, behind) {
  const { since } = th.was;
  if (since > LASTS.tremble + LASTS.turn + 0.3) return;
  const k = clamp01((since - 0.05) / (LASTS.tremble + LASTS.turn)), many = 14, wide = th.w / 2 + 8;
  for (let n = 0; n < many; n++) {
    const angle = since * 7 - n * 0.42, trail = n / many, up = k * (th.h + 14) - trail * 26;
    if (Math.sin(angle) < 0 !== behind || up < 0 || up > th.h + 12) continue;
    const x = Math.round(th.x + th.pose.dx + Math.cos(angle) * wide), y = Math.round(th.feet + th.pose.dy - up + Math.sin(angle) * 5), big = n < 5;
    if (big) { px.rect(INK, x - 3, y - 1, 7, 3); px.rect(INK, x - 1, y - 3, 3, 7); px.rect(n % 2 ? GOLD : LIGHT, x - 2, y, 5, 1); px.rect(n % 2 ? GOLD : LIGHT, x, y - 2, 1, 5); } else { px.rect(INK, x - 1, y - 1, 4, 4); px.rect(n % 2 ? LIGHT : GOLD, x, y, 2, 2); }
  }
}

/**
 * By a thing held still once it has turned, what it was, and an arrow from the one to the other: a
 * still of the new thing alone would not say it had been anything else. It stands beside it where
 * that spot is free, or else over it.
 */
function drawWas(px, th, look, things) {
  const { was } = th, rows = was.drawing?.rows ?? [], cols = Math.max(1, ...rows.map((r) => r.length)), others = [...things.values()].filter((o) => o !== th && o.up === th.up);
  // as big as it was where there is room for it, or else small, and beside it where that spot is free
  const as = (sc, k) => ({ sc, k, w: Math.round(cols * k) * sc, h: Math.round(rows.length * k) * sc }), small = as(2, Math.min(1, 26 / Math.max(cols, rows.length)));
  const beside = [as(th.sc, 1), small].flatMap((size) => [-1, 1].map((dir) => ({ ...size, dir, x: th.x + dir * (th.w / 2 + 25 + size.w / 2) })))
    .find(({ x, w }) => x - w / 2 > 0 && x + w / 2 < 320 && !others.some((o) => Math.abs(o.x - x) < (o.w + w) / 2 + 2));
  const { sc, k, w, h } = beside ?? small, x = beside ? beside.x : px.clamp(th.x, 4 + w / 2, 316 - w / 2);
  const y = beside ? (th.up ? th.cy : th.feet - h / 2) : Math.max(4 + h / 2, th.top - 22 - h / 2);
  if (rows.length) {
    const own = look(was.look, th.index), ax = Math.floor(cols / 2), ay = Math.floor(rows.length / 2);
    warped(px, rows, Math.round(x - (cols * sc) / 2), Math.round(y - (rows.length * sc) / 2), sc, isFlipped(th), own || was.drawing.colours ? { ...was.drawing.colours, ...own } : null, k, 0, ax, ay);
  }
  // the sparkles it turned in
  for (const [n, [a, b]] of [[-0.62, 0.12], [0.6, -0.08], [0.72, 0.55], [-0.35, -0.16], [0.2, -0.2]].entries()) {
    const sx = Math.round(px.clamp(th.x + a * (th.w + 6), 4, 315)), sy = Math.round(Math.max(4, th.top + b * th.h));
    px.rect(INK, sx - 3, sy - 1, 7, 3); px.rect(INK, sx - 1, sy - 3, 3, 7); px.rect(n % 2 ? GOLD : LIGHT, sx - 2, sy, 5, 1); px.rect(n % 2 ? GOLD : LIGHT, sx, sy - 2, 1, 5);
  }
  // the arrow, along to it or down to it
  const ax = Math.round(beside ? th.x + beside.dir * (th.w / 2 + 13) : x), ay = Math.round(beside ? (th.up ? y : th.feet - Math.max(12, Math.min(th.h, h) / 2)) : y + h / 2 + 10), dir = beside ? -beside.dir : 0;
  for (const [c, r] of [[INK, 1], [GOLD, 0]]) for (let n = -7; n <= 7; n++) {
    const half = n < 0 ? 1 : 7 - n, a = dir ? ax + dir * n : ax - half, b = dir ? ay - half : ay + n;
    px.rect(c, a - r, b - r, (dir ? 1 : 2 * half + 1) + 2 * r, (dir ? 2 * half + 1 : 1) + 2 * r);
  }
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
    puff(px, Math.round(whereItIs(th).x + (noise(seed + n * 7) - 0.5) * th.w * 0.6 + Math.sin(life * 4 + n) * 5), Math.round(base - tall - 4 - life * 40), Math.round(4 + life * 7), (1 - life) * k, true);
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

/** How light a colour (#rgb or #rrggbb) is, as WCAG measures it, and how far apart two lightnesses are. */
function lightness(colour) {
  const hex = String(colour).replace('#', ''), full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * Whether a label `where` ('ground' or 'air') is written in ink with a light shadow on place `kind`, not in cream with an ink one:
 * where what lies behind it is pale (a clean floor, a sunny sky). The middle lightness of the rows a label is written on, right
 * across, decides it, once the place is calm: ink where it stands out at least twice as well as the label's light colour does.
 */
function paleBehind(px, kind, where, sky) {
  const place = drawnPlace(px, kind, sky);
  place.pale ??= Object.fromEntries([['ground', GROUND + 4, CREAM], ['air', AIR + 3, LIGHT]].map(([at, top, light]) => {
    const { w, cells, colours } = place.calm, row = (y) => Math.floor((y - place.y) / place.scale), lights = colours.map(lightness);
    const behind = Array.from(cells.subarray(row(top) * w, (row(top + 9) + 1) * w), (c) => lights[c]).sort((a, b) => a - b), mid = behind[behind.length >> 1];
    return [at, apart(mid, lightness(INK)) >= 2 * apart(mid, lightness(light))];
  }));
  return place.pale[where];
}

/** How well a label's letters must stand out from what is behind them, and how much of that may be worse. */
const READS = { [INK]: 7, light: 3.5, share: 0.12 };
/**
 * Whether letters of `colour` in box { x, y, w, h } on a stage are lost in part of place `kind`, as it is behind them where the stage is
 * drawn closer (`shot`): half on a pavement and half on the road under it, or on grass, which neither dark letters nor light ones stand out from well.
 */
function lostOn(px, kind, sky, shot, colour, { x, y, w, h }) {
  const place = drawnPlace(px, kind, sky), { w: cols, h: rows, cells, colours } = place.calm, lights = (place.lights ??= colours.map(lightness)), mine = lightness(colour), least = READS[colour] ?? READS.light;
  const cell = (v, by, from, most) => Math.max(0, Math.min(most - 1, Math.floor((v * shot.k + by - from) / place.scale)));
  const x0 = cell(x, shot.x, place.x, cols), x1 = cell(x + w, shot.x, place.x, cols), y0 = cell(y, shot.y + shot.lift, place.y, rows), y1 = cell(y + h, shot.y + shot.lift, place.y, rows);
  let lost = 0;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (apart(lights[cells[j * cols + i]], mine) < least) lost++;
  return lost > (x1 - x0 + 1) * (y1 - y0 + 1) * READS.share;
}

/** The least gap between a label and the picture's edge. */
const LABEL_MARGIN = 3;

/** A thing's label: as big as fits between its neighbours, down to 10 pixels. */
function labelSize(px, label, room) {
  let size = 14;
  while (size > 10 && px.textW(label, size) > room) size -= 2;
  return size;
}

/** Whether a thing is the plain card that stands for what nobody has a picture of (STAND_IN, service/bank.mjs): white, all over, inside its line. */
export const isBlankCard = (th) => th.drawing?.rows?.length === 12 && th.drawing.rows.slice(1, 9).every((row) => row === 'kwwwwwwwwwwwwk');

/** Whether the plain card `th` stands still and whole at `t`, so that its name is written on it (namedCard) and nothing under it. */
const isNamedCard = (t, th) => isBlankCard(th) && t >= th.from + 0.5 && t < th.gone && th.pose.labelled && th.pose.k === 1 && !th.pose.angle && th.pose.broken === null;

/** The plain card `th` with its name written on it, as wide as that needs in `room`: blank, with its name under it, it looked like a picture that had failed to load. */
function namedCard(px, th, room) {
  const name = th.label ?? String(th.is).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), most = Math.max(th.w, room) - 14;
  let size = 14, lines;
  do { lines = px.wrap(name, most, size); } while ((lines.length > 2 || lines.some((line) => px.textW(line, size) > most)) && (size -= 2) > 10);
  if (size < 12) { size = 10; lines = px.wrap(name, most, size); }
  const w = Math.max(th.w, ...lines.map((line) => px.textW(line, size) + 14)), h = Math.max(th.h, lines.length * size + 12);
  const x = Math.round(px.clamp(th.x + th.pose.dx, LABEL_MARGIN + w / 2, px.W - LABEL_MARGIN - w / 2)), y = Math.max(LABEL_MARGIN, th.top + th.h - h + th.pose.dy);   // one that flies between two things in the sky had its name cut off at the top
  // in the size of pixel it is drawn in, as everything beside it is
  const left = Math.round(x - w / 2), sc = th.sc;
  px.rect(INK, left + sc, y, w - 2 * sc, h);
  px.rect(INK, left, y + sc, w, h - 2 * sc);
  px.rect(LIGHT, left + sc, y + sc, w - 2 * sc, h - 2 * sc);
  lines.forEach((line, i) => px.text(line, x, y + Math.round((h - lines.length * size) / 2) + i * size + 1, size, INK, 'center'));
}

function drawThing(t, px, th, look, index) {
  if (t < th.from) return;
  const fade = th.gone === Infinity ? 0 : px.clamp((t - th.gone) / 0.6, 0, 1), pz = th.pose;
  if (fade >= 1 || !pz.shown || (pz.flies && px.measuring)) return;
  const drop = th.grows === undefined && !px.measuring ? Math.round(px.tween(t, th.from, 0.55, -th.feet - 8, 0, 'bounce')) : 0;
  const bob = th.walking ? -Math.abs(Math.round(Math.sin(t * 14) * 2)) : 0;
  const x = Math.round(th.x - th.w / 2) + pz.dx, y = th.top + drop + bob + pz.dy;
  // a shadow, so it stands on the ground: as wide as it is drawn, and none while it is up off it
  const shadow = Math.round((th.w - 8) * Math.min(1, pz.k));
  if (!th.up && drop === 0 && pz.dy > -6 && !pz.middle && !pz.laid && shadow > 0 && pz.broken === null && fade < 0.5) px.rect('rgba(0,0,0,0.25)', Math.round(th.x - shadow / 2) + pz.dx, th.feet - 1, shadow, 2);
  if (isNamedCard(t, th)) return;   // drawn with its name on it, with the labels
  if (th.is === 'reelie') {
    const r = Math.round(th.w / 2) - 1, at = Math.round(th.x) + pz.dx, feet = th.feet + drop + bob + pz.dy;
    if (pz.k === 1 && !fade) reelie(px, at, feet, r, t, true);
    else px.zoom(pz.k * (1 - fade), at, th.up ? feet - r : feet, () => reelie(px, at, feet, r, t, true));
  } else {
    // one that leaves goes a pixel at a time, with nothing painted over what is behind it
    const thin = (rows) => (fade && rows ? thinned(rows, fade) : rows), out = th.breathes && (t / BREATH + index * 0.37) % 1 > 0.5;
    const drawing = fade ? { ...th.drawing, rows: thin(th.drawing.rows) } : out ? { ...th.drawing, rows: breathedOut(th.drawing.rows) } : th.drawing, posed = thin(pz.rows) ?? drawing.rows, own = th.rows ? null : look(th.look ?? th, index), flip = pz.flip ?? isFlipped(th);
    const coloursOf = (d, looks) => (looks || d.colours ? { ...d.colours, ...looks } : null), colours = coloursOf(drawing, own);
    const whole = (dx, dy) => px.sprite(posed, x + dx, y + dy, th.sc, flip, colours);
    if (th.was && th.was.k < 1) {
      if (th.was.drawing) turning(px, th, x, y, flip, { rows: th.was.drawing.rows, colours: coloursOf(th.was.drawing, th.was.look.rows ? null : look(th.was.look, index)) }, { rows: drawing.rows, colours });
      else if (th.was.k < 0.5) reelie(px, Math.round(th.x) + pz.dx, y + th.h, Math.round(th.was.w / 2) - 1, t, false);
      else whole(0, 0);
    } else if (pz.broken !== null) breaking(px, th, pz.broken, x, y, whole, colours, flip);
    else if (th.stays && !pz.angle && Math.abs(pz.k - STAYS / th.sc) < 1e-6) {
      // shrunk, and staying: whole letters again, so it is as crisp as it was
      px.sprite(posed, x + Math.round((th.w * (1 - pz.k)) / 2), y + Math.round((th.h * (1 - pz.k)) / (th.up ? 2 : 1)), STAYS, flip, colours);
    } else if (pz.k !== 1 || pz.angle) {
      // grows and shrinks from its feet (or its middle, up in the air, or going round something); turns about its middle
      const cols = Math.round(th.w / th.sc), rows = Math.round(th.h / th.sc), round = pz.angle !== 0 || (th.up && !pz.laid) || pz.middle === true;
      warped(px, posed, x, y, th.sc, flip, colours, pz.k, pz.angle, Math.floor(cols / 2), round ? Math.floor(rows / 2) : rows);
    } else if (pz.lean) {
      // leaning into a fight, or back from one: each row of it a letter or two further over, the higher it is
      const rows = drawing.rows.length;
      drawing.rows.forEach((row, j) => px.sprite([row], x + Math.round(pz.lean * (1 - (j + 1) / rows)) * th.sc, y + j * th.sc, th.sc, flip, colours));
    } else whole(0, 0);
  }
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
  if ((!kind && !drawing) || (px.measuring && !from)) return;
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

/** The least that steam, or whatever rises from a thing, may rise and still be seen to. */
const LEAST = 24;
/** How far up something that would go `far` over row `from` may go, `big` itself: all the way in the whole picture, and drawn closer no further than is seen. */
const roomOver = (px, from, far, big) => (px.measuring ? LEAST : px.top > 0 ? Math.max(LEAST, Math.min(far, from - px.top - big)) : far);

/** What goes on round a thing for as long as it is there. */
const AROUND = ['glow', 'rise', 'burn', 'fall'];
/**
 * Draws what happens to thing `th` behind it (`behind`, true) or over it: the moves `on` it
 * whose pictures are not the thing itself (a glow, flames, a burst, puffs rising), and the
 * marks of what it does (a launch's fire and smoke, a shake's lines, a cheer's stars).
 */
function drawEvents(t, px, p, times, things, behind, drawn, still) {
  p.moves.forEach((m, i) => {
    const at = times[i], since = still && t >= at && !m.over ? HELD[m.do] ?? t - at : t - at, rests = still ? Infinity : restsAt(p, times, i);
    if (since < 0 || wentWith(p.moves, times, t, i)) return;
    const th = things.get(m.on ?? m.who);
    // nothing goes on round a thing that has gone: a fire burnt on where a log had been (25 Dec 2026)
    if (th && AROUND.includes(m.do) && (t >= th.gone + 0.3 || (th.pose.shown === false && t >= th.from))) return;
    if (m.do === 'fall' && !behind) { if (th) falling(t, px, m, i, since, th, drawn); else px.unmoved(() => falling(t, px, m, i, since, null, drawn)); }
    if (m.do === 'cheer' && m.who === undefined) {
      if (!behind) for (const one of things.values()) if (isSomeone(one)) cheered(t, px, one, at, rests);
      return;
    }
    if (!th || t < th.from || (th.grows !== undefined && t < th.grows)) return;
    const x = Math.round(th.x - th.w / 2) + th.pose.dx, y = th.top + th.pose.dy;
    if (m.do === 'glow' && behind) {
      const k = clamp01(since / 0.3), on = whereItIs(th), r = Math.round(Math.max(on.w, on.h) * 0.62 + 6), cx = Math.round(on.x), cy = Math.round(on.cy);
      for (const [rr, a] of [[r + 10, 0.16], [r + 3, 0.2], [r - 5, 0.24]]) px.circle(`rgba(255,226,110,${(a * k).toFixed(2)})`, cx, cy, rr);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4, from = r + 2, long = (6 + Math.round(2 * Math.sin(Math.min(t, at + rests) * 6 + a))) * k;
        for (let s = 0; s < long; s += 3) px.rect(GOLD, Math.round(cx + Math.cos(ang) * (from + s)) - 1, Math.round(cy + Math.sin(ang) * (from + s)) - 1, 3, 3);
      }
    }
    if (m.do === 'rise' && behind) {
      // a picture rises fewer at a time and further, so each is seen by itself
      const drawing = m.what === undefined ? null : drawingOf(m.what, drawn), seed = seedOf(th.id), many = drawing ? 4 : 7, sway = drawing ? 9 : 6, on = whereItIs(th);
      const up = roomOver(px, on.top, drawing ? 64 : 46, drawing ? 16 : 10);
      for (let n = 0; n < many; n++) {
        const life = (since * 0.55 + n / many) % 1, born = since - life / 0.55;
        if (born < 0 || born > rests) continue;
        const px0 = on.x + (noise(seed + n) - 0.5) * on.w * (drawing ? 0.7 : 0.4) + Math.sin(life * 5 + n) * sway, py0 = on.top + 2 - life * up;
        if (drawing) {
          // as small as what falls or bursts out: eight of its pixels at most, two to one, as a send's icon is
          const cols = Math.max(...drawing.rows.map((r) => r.length)), rowsN = drawing.rows.length, k = Math.min(1, 8 / Math.max(cols, rowsN));
          if (life < 0.85) warped(px, drawing.rows, Math.round(px0 - cols), Math.round(py0 - rowsN * 2), 2, false, drawing.colours ?? null, k, 0, Math.floor(cols / 2), rowsN);
        } else puff(px, Math.round(px0), Math.round(py0), Math.round(3 + life * 7), 1 - life);
      }
    }
    if (m.do === 'launch' && th.pose.flies && px.measuring) return;
    if (m.do === 'launch' && behind && th.pose.shown !== false) {
      const { wide, fire, dir, rumble } = liftOff(th, drawn), climbing = since > rumble, seed = seedOf(th.id);
      if (fire) {
        // smoke billowing out along the ground (not where it starts up in the sky), then a trail behind it
        if (!th.up) for (let n = 0; n < 8; n++) {
          const k = clamp01(since / 1.2), side = n % 2 ? 1 : -1, spread = (8 + n * 5) * k;
          puff(px, Math.round(th.x + side * spread), th.feet - 4 - (n % 3) * 3, Math.round(4 + 5 * k), clamp01(1 - (since - 2.2) / 1.6));
        }
        if (climbing) for (let n = 0; n < 6; n++) puff(px, Math.round(th.x + Math.sin(n * 2 + seed) * 3), Math.round(th.feet + th.pose.dy + n * 12), 4 + n, clamp01(1 - (since - 1.2 - n * 0.15) / 1.8));
      } else if (climbing && wide && calledOneOf(th, HAS_ENGINE)) for (let n = 0; n < 4; n++) puff(px, Math.round(x + (dir < 0 ? th.w + n * 6 : -n * 6)), Math.round(y + th.h * 0.6 + n * 2), 2 + n, clamp01(0.9 - n * 0.2));
    }
    if (behind) return;
    if (m.do === 'launch' && th.pose.shown !== false && liftOff(th, drawn).fire) {
      // its fire, under it
      const flick = 0.75 + 0.25 * Math.sin(t * 31), long = Math.round((since < LASTS.rumble ? 10 : 26) * flick), fx = Math.round(th.x) + th.pose.dx, fy = th.feet + th.pose.dy - 2;
      const half = Math.max(4, Math.round(th.w / 6));
      for (const [c, wide, k] of [[RED, half + 2, 1], ['#ff8c2a', half, 0.8], [GOLD, Math.max(2, half - 2), 0.55], [LIGHT, Math.max(1, half - 4), 0.3]]) {
        for (let yy = 0; yy < Math.round(long * k); yy += 3) { const w = Math.max(1, Math.round(wide * (1 - yy / (long * k + 1)))); px.rect(c, fx - w, fy + yy, w * 2, 3); }
      }
    }
    if (m.do === 'burn') flames(t, px, th, clamp01(since / 0.8), x, y);
    if (m.do === 'burst') bursting(px, m, th, since, rests, drawn);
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
    if (m.do === 'cheer') cheered(t, px, th, at, rests);
    if (m.do === 'spin' && th.pose.shown && since < Math.ceil(rests / 1.4) * 1.4) {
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
      const c = inRound(since, 0.9, rests);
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

/** The name on the stage of a thing that move `i` puts there by its name alone. */
const broughtBy = (i) => `put ${i}`;
/** How long a thing takes to be put on another, in seconds. */
const HOP = 0.8;
/** What a thing is put on, by the words of its name: somebody lies in it, or sits on it; it goes in at the top; or it lies flat against it. */
const BEDS = ['bed', 'beds', 'cot', 'crib', 'mattress', 'bunk', 'stretcher', 'hammock'], SEATS = ['chair', 'armchair', 'sofa', 'couch', 'settee', 'bench', 'stool', 'toilet', 'wheelchair', 'throne', 'seat', 'pew'];
const INTO = ['bin', 'basket', 'bag', 'suitcase', 'wheelbarrow', 'trolley', 'pram', 'pushchair', 'box', 'bucket', 'pail', 'jug', 'bowl', 'cup', 'mug', 'glass', 'jar', 'pan', 'saucepan', 'pot', 'bath', 'bathtub', 'sink', 'basin', 'tub', 'vase', 'tank', 'barrel', 'pool', 'nest', 'boat', 'crate', 'skip'];
const FLAT = ['rug', 'carpet', 'mat', 'doormat', 'floor', 'lawn', 'grass', 'path', 'road', 'field', 'map', 'letter', 'document', 'paper', 'form', 'page', 'envelope', 'parcel', 'poster', 'wall', 'door', 'window', 'noticeboard', 'whiteboard', 'screen', 'stain', 'spill', 'puddle', 'patch', 'burn', 'wound', 'cut', 'graze', 'bruise',
  'knee', 'arm', 'leg', 'foot', 'hand', 'finger', 'thumb', 'skin', 'ear', 'head', 'forehead', 'neck', 'back', 'nose', 'ankle', 'wrist', 'shirt', 'dress', 'jumper', 'trousers', 'tie', 'coat', 'jacket', 'tablecloth'];
/** What is put flat against a thing, a lid that never goes in, and what goes on somebody's head, or over their face. */
const STICKS = ['plaster', 'bandage', 'dressing', 'sticker', 'label', 'stamp', 'poster', 'sign', 'notice', 'badge', 'patch', 'tape', 'cloth', 'towel', 'flannel', 'wipe', 'sponge', 'compress', 'blanket', 'padlock', 'lock', 'magnet', 'ticket', 'tag'];
const LIDS = ['lid', 'cover', 'cork', 'foil', 'film', 'clingfilm'], HATS = ['hat', 'cap', 'helmet', 'crown', 'wig', 'beanie', 'hood', 'headphones', 'headset', 'defenders'], FACE = ['goggles', 'glasses', 'mask', 'sunglasses', 'spectacles', 'blindfold', 'visor', 'respirator'];
/** What drinks up what is spilt on it, by the words of its name: it is stained, where anything else is run down and off. */
const SOAKS = ['rug', 'carpet', 'mat', 'sofa', 'couch', 'armchair', 'mattress', 'cushion', 'pillow', 'curtain', 'curtains', 'blanket', 'duvet', 'sheet', 'tablecloth', 'cloth', 'towel', 'shirt', 'blouse', 'dress', 'skirt', 'trousers', 'jeans', 'jumper', 'tie', 'coat', 'jacket', 'uniform', 'sock', 'socks'];
const soaks = (th) => Boolean(th.drawing) && !isSomeone(th) && calledOneOf(th, SOAKS);

/**
 * Where thing `th` comes to rest on thing `on`: the middle of it (x), its feet, how big it is drawn there (k), whether it is
 * `inside`, behind the rim, and its `drawing` there where that is another than it had: somebody in bed, or sat down.
 */
function restsOn(th, on) {
  const sc = th.sc, someone = isSomeone(th) && th.drawing, onSomeone = isSomeone(on), fits = (share) => Math.max(0.35, Math.min(1, (on.w * share) / th.w));
  if (someone && on.drawing && calledOneOf(on, BEDS)) { const lying = inBed(th.drawing, on.drawing); return { x: on.x, feet: on.top + (lying.deep + 1) * on.sc, k: 1, drawing: lying.drawing }; }
  if (someone && calledOneOf(on, SEATS)) return { x: on.x, feet: on.feet, k: 1, drawing: seated(th.drawing) };
  const flat = (at, share) => { const k = fits(share), h = th.h * k; return { x: on.x, feet: Math.round(Math.min(on.feet, on.top + on.h * at + h / 2)), k }; };
  if (onSomeone && calledOneOf(th, FACE)) return flat(0.27, 0.8);
  if (onSomeone && calledOneOf(th, HATS)) { const k = fits(0.95); return { x: on.x, feet: Math.round(on.top + on.h * 0.2), k }; }
  if (onSomeone) return flat(0.58, 0.7);
  if (!someone && !calledOneOf(th, LIDS) && calledOneOf(on, INTO)) { const k = fits(0.62); return { x: on.x, feet: Math.round(on.top + Math.min(th.h * k * 0.5, on.h * 0.6)), k, inside: true }; }
  if (!someone && (on.up || calledOneOf(on, FLAT) || calledOneOf(th, STICKS))) return flat(0.5, on.stain ? 0.42 : 0.62);   // with the stain it is on still seen round it
  const k = someone ? 1 : fits(0.85), feet = Math.round(on.top + Math.min(th.h * k * 0.3, on.h * 0.25) + sc);
  return feet - th.h * k < 2 && !someone ? flat(0.5, 0.62) : { x: on.x, feet: Math.max(feet, Math.min(on.feet, th.h * k + 2)), k };
}

/** Puts thing `th` where its `put` says at time t: over to it in a hop, and then on it, going where it goes and away with it. */
function setDown(t, th, still) {
  const { on, at, x, feet, drops } = th.put, k = still || drops ? 1 : clamp01((t - at) / HOP), go = k * k * (3 - 2 * k), rest = restsOn(th, on);
  if (k === 1 && rest.drawing) {
    th.drawing = rest.drawing;
    th.w = Math.max(...rest.drawing.rows.map((r) => r.length)) * th.sc; th.h = rest.drawing.rows.length * th.sc;
  }
  th.put.rests = rest.feet;
  th.put.inside = rest.inside === true && (k === 1 && (!drops || t - at > 0.3));
  th.x = Math.round(x + (rest.x - x) * go);
  th.feet = Math.round(feet + (rest.feet - feet) * go - Math.sin(k * Math.PI) * Math.max(0, Math.min(24, Math.min(feet, rest.feet) - th.h - 2)));
  th.top = th.feet - th.h;
  th.up = on.up; th.base = on.feet;
  th.gone = Math.min(th.gone, on.gone); th.from = Math.max(th.from, on.from);
  const card = isBlankCard(th);   // what nobody has a picture of is known by its name alone, wherever it is
  if (!card) th.pose.k *= 1 + (rest.k - 1) * go;
  th.cy = th.feet - (th.h * th.pose.k) / 2;
  th.pose.laid = true;
  if (k === 1) { th.pose.dx += on.pose.dx; th.pose.dy += on.pose.dy; }
  if (!on.pose.shown) th.pose.shown = false;
  if (card ? !on.pose.shown : k < 1 || on.label) th.pose.labelled = false;
}

/** The letters a drawing changed here has for the colours it is given: none a drawing's own. */
const OWN_INK = ['\uE000', '\uE001', '\uE002'];
const inBeds = new WeakMap(), sat = new WeakMap();

/** Somebody (`drawing`) in bed `bed`: their head on its pillow, which is its paler end, and its covers drawn up over them; and how `deep` the bed's top is, in rows from the bed's own. */
function inBed(drawing, bed) {
  if (!inBeds.has(bed.rows)) inBeds.set(bed.rows, new WeakMap());
  const known = inBeds.get(bed.rows);
  if (known.has(drawing.rows)) return known.get(drawing.rows);
  const cols = Math.max(...bed.rows.map((r) => r.length)), at = (i, j) => bed.rows[j]?.[i] ?? '.', drawn = (ch) => ch !== '.' && ch !== ' ' && ch !== 'k';
  const colour = (ch) => String(bed.colours?.[ch] || PALETTE[ch] || ch), mid = Math.floor(cols * 0.55), top = Math.max(0, bed.rows.findIndex((_, j) => drawn(at(mid, j))));
  const pale = (from, to) => { let sum = 0, n = 0; for (let j = top; j < top + 3; j++) for (let i = from; i < to; i++) if (drawn(at(i, j))) { sum += lightness(colour(at(i, j))); n++; } return n ? sum / n : 0; };
  const right = pale(Math.floor(cols * 0.75), cols - 1) > pale(1, Math.floor(cols * 0.25)) + 0.05, cover = colour(at(mid, top));
  // the head, turned onto its back: each row of it a column, the top of the head to the pillow's end
  const neck = Math.max(6, Math.round(drawing.rows.length * 0.38)), wide = Math.max(...drawing.rows.map((r) => r.length)), long = cols - 3;
  const canvas = Array.from({ length: wide }, () => Array(long).fill('.'));
  for (let j = 0; j < neck; j++) for (let i = 0; i < wide; i++) { const ch = drawing.rows[j][i] ?? '.'; if (ch !== ' ') canvas[wide - 1 - i][j] = ch; }
  while (canvas.length && canvas.at(-1).every((ch) => ch === '.')) canvas.pop();
  while (canvas.length && canvas[0].every((ch) => ch === '.')) canvas.shift();
  // and the covers over the rest of them: up over the shoulders, and lower to the feet
  const high = canvas.length;
  for (let i = neck - 1; i < long; i++) {
    const k = (i - neck + 1) / (long - neck), up = Math.round(high * (0.66 - 0.3 * k) * Math.min(1, (i - neck + 2.5) / 3) * Math.min(1, (long - i + 0.5) / 2.5));
    for (let j = high - up; j < high; j++) canvas[j][i] = j === high - up || i === long - 1 || i === neck - 1 ? 'k' : j === high - up + 1 ? OWN_INK[1] : OWN_INK[0];
  }
  const rows = canvas.map((r) => (right ? [...r].reverse() : r).join(''));
  const out = { deep: top, drawing: { rows, colours: { ...drawing.colours, [OWN_INK[0]]: cover, [OWN_INK[1]]: shaded(sixOf(cover), 0.3) } } };
  known.set(drawing.rows, out);
  return out;
}

/** Somebody sat down, from in front: as they are, less some of the length of their legs. */
function seated(drawing) {
  if (!sat.has(drawing.rows)) { const n = drawing.rows.length, from = Math.round(n * 0.76); sat.set(drawing.rows, { ...drawing, rows: drawing.rows.filter((_, j) => j < from || j >= from + Math.round(n * 0.14)) }); }
  return sat.get(drawing.rows);
}

/** A colour (#rgb or #rrggbb) as #rrggbb. */
const sixOf = (colour) => (colour.length === 4 ? `#${[...colour.slice(1)].map((c) => c + c).join('')}` : colour);
/** How far apart two colours are, 0 to 441. */
const farApart = (a, b) => Math.hypot(...[1, 3, 5].map((i) => parseInt(sixOf(a).slice(i, i + 2), 16) - parseInt(sixOf(b).slice(i, i + 2), 16)));

/** Whether a patch of colour `fill` would hardly show on a drawing, it being much the colour of the thing itself: wine on a red rug. */
const isLost = (drawing, fill) => farApart(mainColour(drawing), fill) < 130;
/** Whether stain `kind` (STAINS) would hardly show on `drawing`. */
export const stainLost = (drawing, kind) => isLost(drawing, STAINS[kind][0]);
/**
 * What stage `p` has on thing `th` (one of its things) from the start or by its end, of STAINS: its own stain, or what is
 * poured on it, if it soaks that up. Null for none.
 */
export const stainOn = (p, th) => {
  if (th.stain) return Object.hasOwn(STAINS, th.stain) ? th.stain : null;
  const poured = calledOneOf(th, SOAKS) && !isSomeone(th) ? p.moves.find((m) => m?.do === 'pour' && m.to === th.id) : null, kind = poured && (stainOf(poured.what) ?? stainOf(p.things.find((one) => one?.id === poured.from)?.is));
  return kind ?? null;
};

const stains = new WeakMap();
/**
 * A drawing with a stain on it, `[fill, rim]`, spread `level` of the way (0 to 1): a patch with an uneven edge in the middle
 * of it (on somebody, on their front) and a few drops by it, never over its outline. Where it is much the colour of the thing
 * itself, as wine is on a red rug, it is drawn in its darker one.
 */
function stained(drawing, [fill, rim], level, body = false) {
  const step = Math.ceil(level * 12), key = `${fill} ${step} ${body}`;
  if (!stains.has(drawing.rows)) stains.set(drawing.rows, new Map());
  const known = stains.get(drawing.rows);
  if (known.has(key)) return known.get(key);
  const { rows } = drawing, cols = Math.max(...rows.map((r) => r.length)), high = rows.length, size = Math.sqrt(step / 12), lost = isLost(drawing, fill);
  const cx = cols / 2 - 0.5, cy = high * (body ? 0.55 : 0.5) - 0.5, rx = cols * (body ? 0.24 : 0.3) * size, ry = high * (body ? 0.13 : 0.34) * size;
  const drops = body || step < 9 ? [] : [[-0.4, -0.2], [0.35, 0.26], [0.32, -0.34]].map(([x, y]) => [Math.round(cx + x * cols), Math.round(cy + y * high)]);
  const out = rows.map((r, j) => [...r].map((ch, i) => {
    if (ch === '.' || ch === ' ' || ch === 'k') return ch;
    if (drops.some(([x, y]) => (i === x || i === x + 1) && j === y)) return OWN_INK[0];
    const turn = Math.atan2(j - cy, i - cx), far = Math.hypot((i - cx) / rx, (j - cy) / ry) / (1 + 0.2 * Math.sin(turn * 3 + 1) + 0.12 * Math.sin(turn * 5 + 2));
    return far < 0.76 ? OWN_INK[0] : far < 1.02 ? OWN_INK[1] : ch;
  }).join(''));
  const made = { rows: out, colours: { ...drawing.colours, [OWN_INK[0]]: lost ? shaded(fill, -0.3) : fill, [OWN_INK[1]]: rim } };
  known.set(key, made);
  return made;
}

/** A stained drawing with something poured on it, `level` of the way through: the stain it had already, gone paler as it thins. */
function washed(drawing, level) {
  const { colours } = drawing, fade = (ch) => `#${[1, 3, 5].map((i) => { const [a, b] = [colours[ch], '#fdf6e3'].map((c) => parseInt(sixOf(c).slice(i, i + 2), 16)); return Math.round(a + (b - a) * 0.5 * level).toString(16).padStart(2, '0'); }).join('')}`;
  return colours?.[OWN_INK[0]] ? { ...drawing, colours: { ...colours, [OWN_INK[0]]: fade(OWN_INK[0]), [OWN_INK[1]]: fade(OWN_INK[1]) } } : drawing;
}

/** The join there is already between the two things that flow `m` goes between, for what flows to run along it. */
const joinOf = (moves, m, live) => moves.find((o, j) => o.do === 'join' && live(j) && [o.from, o.to].includes(m.from) && [o.from, o.to].includes(m.to));

/** What has its engine at the front, by the words of its name, where jump leads go. */
const BONNETS = ['car', 'taxi', 'van', 'truck', 'lorry', 'jeep', 'ambulance'];

/**
 * Where line `n` of `many` between two things is fixed to `th`, on the side the other is (`dir`): somebody's hand, the side of
 * it for a pipe, or else on top of it. A pair of leads goes one to each terminal of a battery, the red to the left as it is
 * drawn, and side by side under a car's bonnet, at the end it faces.
 */
function fixedTo(th, dir, n, many, stiff, drawn) {
  const x0 = th.x + th.pose.dx, top = th.feet - th.h + th.pose.dy;
  if (isSomeone(th)) return { x: Math.round(x0 + dir * th.w * 0.38), y: Math.round(top + th.h * (0.6 + n * 0.08)) };
  if (stiff) return { x: Math.round(x0 + dir * (th.w / 2 - 3)), y: Math.round(top + th.h * 0.72) };
  const { rows } = th.drawing, cols = Math.max(...rows.map((r) => r.length)), front = isBrought(th, drawn) === isFlipped(th) ? 1 : -1;
  const i = Math.round(cols / 2 + (many === 1 ? 0.28 * dir : calledOneOf(th, BONNETS) && !calledOneOf(th, ['battery']) ? 0.36 * front + (n ? 0.07 : -0.07) : n ? 0.17 : -0.17) * cols), seen = (j) => (rows[j]?.[isFlipped(th) ? cols - 1 - i : i] ?? '.') !== '.', first = rows.findIndex((_, j) => seen(j));
  return { x: Math.round(x0 - th.w / 2 + (i + 0.5) * th.sc), y: Math.round(top + (Math.max(0, first) + 1) * th.sc) };
}

/**
 * Draws the line (LINES) that joins `a` and `b`, `since` seconds after it began to run from the one to the other: behind
 * the things (`behind`), and then over the two it is fixed to, so that nothing between them is crossed out. What flows
 * between the two (`flows`, each with how far on it is, `now`) runs along it.
 */
function drawJoin(t, px, a, b, m, since, behind, flows, drawn) {
  const line = LINES[lineOf(m.what)], dir = Math.sign(b.x - a.x) || 1, reach = clamp01(since / 0.9), over = (x) => [a, b].some((th) => Math.abs(x - th.x - th.pose.dx) < th.w / 2);
  line.colours.forEach(([colour, light], n) => {
    const stiff = !line.hangs, end = line.end ?? n, ends = line.end === undefined ? line.colours.length : 2, p0 = fixedTo(a, dir, end, ends, stiff, drawn), p1 = fixedTo(b, -dir, end, ends, stiff, drawn);
    if (stiff && a.up === b.up) p0.y = p1.y = Math.max(p0.y, p1.y);   // a pipe runs level
    const span = Math.abs(p1.x - p0.x), middle = (p0.y + p1.y) / 2;
    const sag = line.hangs ? Math.max(6, Math.min((a.up && b.up ? AIR : GROUND) - 5 - end * 4, Math.max(p0.y, p1.y) + 8 + span * 0.12 - end * 7) - middle) : 0, steps = Math.max(2, Math.ceil(Math.hypot(span, p1.y - p0.y, sag) / 1.5));
    const at = (k) => [Math.round(p0.x + (p1.x - p0.x) * k), Math.round(p0.y + (p1.y - p0.y) * k + 4 * k * (1 - k) * sag)], points = Array.from({ length: Math.floor(steps * reach) + 1 }, (_, s) => at(s / steps)).filter(([x]) => behind || over(x)), w = line.thick;
    for (const [x, y] of points) px.rect(INK, x - Math.floor(w / 2) - 1, y - Math.floor(w / 2) - 1, w + 2, w + 2);
    points.forEach(([x, y], s) => px.rect(line.links && s % 6 < 2 ? INK : colour, x - Math.floor(w / 2), y - Math.floor(w / 2), w, w));
    points.forEach(([x, y], s) => { if (line.hangs ? s % 5 < 2 : true) px.rect(light, x - Math.floor(w / 2), y - Math.floor(w / 2), 1, 1); });
    if (n === 0 && reach === 1) {
      for (const flow of flows) for (let d = 0; d < 6; d++) {
        const k = ((flow.now * 0.45 + d / 6) % 1), [x, y] = at(flow.from === m.from ? k : 1 - k);
        if (behind || over(x)) { px.rect(INK, x - 3, y - 3, 6, 6); px.rect(TEAL, x - 2, y - 2, 4, 4); }
      }
    }
    // its ends: a clip, a plug or a knot
    if (!behind && line.hangs) for (const end of reach === 1 ? [p0, p1] : [p0]) { px.rect(INK, end.x - 4, end.y - 4, 8, 9); px.rect(colour, end.x - 3, end.y - 3, 6, 7); px.rect(light, end.x - 3, end.y - 3, 2, 2); }
  });
}

/** A pipe of marbles: how thick it is, how much of it each takes, how far short of somebody it stops, and how long a push takes and rests before the next, in seconds. */
const MARBLES = { thick: 21, each: 16, short: 15, takes: 0.4, rest: 1 };

/**
 * Draws the pipe that every push between two things goes along, full of marbles from the start of the scene. A push moves them all by
 * one at the same moment: one goes in at this end and one is out at the other. One is gold, so it is seen how little any one has gone.
 * Somebody at an end holds the marble that goes in, or has the one that came out; anything else has the pipe run into it.
 */
function drawMarbles(t, px, p, times, things, still) {
  const { thick, each, short, takes, rest } = MARBLES, drawnFor = new Set();
  for (const m of p.moves.filter((o) => o.do === 'push')) {
    const same = (o) => o.do === 'push' && [o.from, o.to].includes(m.from) && [o.from, o.to].includes(m.to), key = [m.from, m.to].sort().join(' ');
    const [a, b] = [things.get(m.from), things.get(m.to)].sort((c, d) => c.x - d.x);
    if (drawnFor.has(key)) continue;
    drawnFor.add(key);
    const x0 = Math.round(a.x + a.w / 2 + (isSomeone(a) ? short : -4)), x1 = Math.round(b.x - b.w / 2 - (isSomeone(b) ? short : -4)), y = GROUND - 34, mid = y + (thick - 1) / 2;
    const pushes = p.moves.map((o, j) => ({ ...o, at: times[j], way: things.get(o.from) === a ? 1 : -1, rests: restsAt(p, times, j) })).filter(same), begun = pushes.filter((o) => t >= o.at);
    const one = (x, level, colour, lit) => { px.circle(INK, x, level, 7); px.circle(lit && colour !== GOLD ? '#b8f2e4' : colour, x, level, 6); px.rect(LIGHT, Math.round(x) - 3, Math.round(level) - 3, 2, 2); };
    // how many marbles along every push so far has moved them; one each way, again and again, rocks them to and fro
    const rocking = [1, -1].every((way) => begun.some((o) => o.again && o.way === way)), last = begun.at(-1), every = takes + rest;
    let along = 0, moving = 0;
    if (rocking) along = 0.3 * (still ? 1 : Math.sin(Math.min(t - last.at, Math.ceil(last.rests / Math.PI * 8) * Math.PI / 8) * 8));
    else for (const o of begun) {
      const since = still ? takes : t - o.at, round = o.again ? Math.min(Math.floor(since / every), Math.ceil(o.rests / every) - 1) : 0, k = clamp01((since - round * every) / takes);
      along += o.way * (round + easeOut(k));
      if (k < 1) moving = o.way;
    }
    const shift = along * each, n = Math.floor((x1 - x0) / each), slack = (x1 - x0 - n * each) / 2, gold = Math.floor(n / 2);
    px.rect(INK, x0 - 1, y - 1, x1 - x0 + 2, thick + 2); px.rect('#1d2c47', x0, y, x1 - x0, thick);
    const part = ((shift % each) + each) % each, gone = Math.round((shift - part) / each);
    for (let k = -1; k <= n; k++) {
      const x = x0 + slack + each * (k + 0.5) + part;
      if (x >= x0 + 5 && x <= x1 - 5) one(x, mid, k - gone === gold ? GOLD : TEAL, moving);
    }
    px.rect('#b9d6f2', x0, y + 1, x1 - x0, 1);
    if (rocking) continue;
    // in the hand of whoever pushes, until it goes in; and of whoever is at the other end, once one has come out
    const first = pushes[0], [from, to] = first.way === 1 ? [a, b] : [b, a], [near, far] = first.way === 1 ? [x0, x1] : [x1, x0];
    if (isSomeone(from) && !(last && !moving && !last.again)) one(near - first.way * (moving ? 3 : 9), mid, TEAL, false);
    if (isSomeone(to) && begun.length) { const k = clamp01((still ? 1 : t - first.at) / takes); if (k > 0.4) one(far + first.way * Math.round(9 * k), mid + Math.round(3 * k), TEAL, k < 1); }
  }
}

/** The things in the order they are drawn, each over the one before: as they are listed, but one going round another just behind it or just in front, two that fight over what stands between them, and one tipped over another last. */
function inDepth(things) {
  const others = things.filter((th) => !th.orbits?.path && !th.pours?.pose), order = [...others.filter((th) => !th.pose.goes), ...others.filter((th) => th.pose.goes)];
  let round = things.filter((th) => th.orbits?.path);
  // what goes round something that goes round something else waits for that to have its place
  while (round.length) {
    const ready = round.filter((th) => order.some((o) => o.id === th.orbits.to));
    if (!ready.length) { order.push(...round); break; }
    for (const th of ready) { const at = order.findIndex((o) => o.id === th.orbits.to); order.splice(th.orbits.behind ? at : at + 1, 0, th); }
    round = round.filter((th) => !ready.includes(th));
  }
  const all = [...order, ...things.filter((th) => !th.orbits?.path && th.pours?.pose)];
  // what is put on something is over it, or, once it is in it, behind its rim
  for (const th of things.filter((one) => one.put).sort((a, b) => a.put.at - b.put.at)) {
    all.splice(all.indexOf(th), 1);
    all.splice(all.indexOf(th.put.on) + (th.put.inside ? 0 : 1), 0, th);
  }
  return all;
}

/**
 * Draws what one thing does to another (fight, eat, pour, orbit), or becomes (change), behind the
 * things (`behind`, true) or over them, as drawEvents does the events.
 */
function drawDeeds(t, px, p, times, things, behind, { look, drawn, still }) {
  p.moves.forEach((m, i) => {
    if (t < times[i]) return;
    const th = things.get(m.who ?? m.from), to = things.get(m.to), here = (one) => one && t >= one.from && t < one.gone + 0.3 && (one.pose.shown || one.events.some((e) => e.do === 'eaten'));
    if (!here(th)) return;
    if (m.do === 'orbit' && th.orbits?.at === times[i] && th.orbits.path && here(to)) drawPath(px, th, behind);
    if (m.do === 'join' && here(to) && m.from !== m.to) drawJoin(t, px, th, to, m, still ? 9 : t - times[i], behind, p.moves.map((o, j) => ({ ...o, now: still ? t : Math.min(t, times[j] + restsAt(p, times, j)), at: times[j] })).filter((o) => o.do === 'flow' && t >= o.at && [o.from, o.to].includes(m.from) && [o.from, o.to].includes(m.to)), drawn);
    if (m.do === 'change' && th.was) { if (still) { if (!behind && p.moves.findLastIndex((o) => o.do === 'change' && o.who === m.who) === i) drawWas(px, th, look, things); } else drawSparkles(px, th, behind); }
    if (behind) return;
    const since = still ? HELD[m.do] : t - times[i];
    if (m.do === 'fight' && here(to)) {
      const e = th.events.find((one) => one.do === 'fight' && one.at === times[i]), at = e && blow(th, to, t < e.until ? since : t - times[i], e.until - e.at, things);
      if (at && at.clash !== null) drawClash(px, at.meet, at.clash);
    }
    if (m.do === 'eat') drawMeal(px, th, m, since, still ? Infinity : restsAt(p, times, i), eatenOf(m, things), drawn, look);
    if (m.do === 'pour' && th.pours && to && t < to.gone + 0.3) drawPour(t, px, to, pouring(th, to, pouredFor(t, p, times, i, still), t >= to.from && to.pose.shown), poured(m.what, th, drawn));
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
function bursting(px, m, th, since, rests, drawn) {
  const every = 2.2, now = m.again ? inRound(since, every, rests) : since, round = m.again ? Math.floor(since / every) : 0;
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
function cheered(t, px, th, at, rests) {
  if (!th.pose.shown) return;
  px.confetti(t, at, Math.round(th.x), th.top - 6, 18);
  if (t - at > rests) return;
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

const MONEY = /[£$€¥₹₦₩₱]|pound|dollar|euro|rupee|naira|^\s*(rs|r|n|kr)\.?\s*$/i;
/** Whether a count may be a year, which has no comma: 1863, or 1066 AD, but not £1,863 or 1,912 kWh. */
const maybeYear = ({ before = '', to, after = '' }) => Number.isInteger(to) && to >= 1000 && to < 3000 && !MONEY.test(before) && /^\s*((ad|bc|bce|ce)\b.*)?$/i.test(after);
/**
 * The number a count shows: money to the penny (£14.50), and anything else as it was given (38.5 C).
 * Its thousands are marked as the words it is cued by mark them (£12,570, or 12.570 in German), as
 * the captions and labels beside it are, or else with a comma (£12570 was hard to read, 23 Dec 2026).
 */
export function countSays(m) {
  const { before = '', to, after = '', cue = '' } = m, said = !Number.isInteger(to) && (MONEY.test(before) || MONEY.test(after)) ? to.toFixed(2) : String(to);
  const marked = (String(cue).match(/\d{1,3}([.,'\u2019\u00a0\u202f ]\d{3})+(?!\d)([.,]\d+)?/g) ?? []).find((number) => number.replace(/\D/g, '') === said.replace(/\D/g, ''));
  if (marked) return `${before}${to < 0 ? '-' : ''}${marked}${after}`;
  return before + (maybeYear(m) || !/^-?\d+(\.\d+)?$/.test(said) ? said : said.replace(/^-?\d+/, (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ','))) + after;
}

/**
 * A small icon that flies from one thing to another; with a barrier between them, it bounces back off it. `held`, 0 to 1, is
 * where on its way it is held while the picture is held still: a letter that was sent was in none of those (25 Dec 2026).
 */
function flying(t, px, m, a, b, at, rests, wall, drawn, held = null) {
  const takes = 1.4, since = t - at, k0 = held ?? (m.again ? inRound(since, takes + 0.4, rests) : since) / takes;
  if (since < 0 || k0 < 0 || k0 > 1) return;
  let k = k0;
  if (wall) k = held !== null ? Math.min(0.3, k0) : k0 < 0.5 ? k0 : 1 - k0;   // to the barrier, and back
  const drawing = drawingOf(m.what, drawn), w = Math.max(...drawing.rows.map((r) => r.length)) * 2, h = drawing.rows.length * 2;
  // it arcs over them, less high between things up in the sky, so it stays in the picture and off their labels
  const arc = Math.max(0, Math.min(30, Math.min(a.cy, b.cy) - h / 2 - 2));
  const x = px.lerp(a.x, b.x, k), y = px.lerp(a.cy, b.cy, k) - Math.sin(k * Math.PI) * arc;
  // nobody has a picture of it: its name goes across, as it stands on a card that stays (a blank white square flew over, 25 Dec 2026)
  if (isBlankCard({ drawing })) namedCard(px, { is: m.what, label: m.label, x, top: y - h / 2, w, h, sc: 2, pose: { dx: 0, dy: 0 } }, SPOT_WIDTH);
  else px.sprite(drawing.rows, Math.round(x - w / 2), Math.round(y - h / 2), 2, false, drawing.colours ?? null);
}

/** How far over a thing the middle of a wave passes, in picture pixels, so that its tallest bar is clear of it. */
const WAVE_OVER = 9;
/** How close two things may stand, in picture pixels, before what goes from the one to the other has no room to be seen between them. */
const TOO_CLOSE = 8;

/**
 * The way over what stands between things `a` and `b`, as points a few pixels apart along it, for a wave or a stream between them,
 * which is drawn behind the things and was hidden by it (a wave from somebody to a brain, behind the bath, 24 Dec 2026). It
 * goes from `p0` to `p1`, over the top of each by `clear` pixels, and is null where half of the straight way or more can be
 * seen (past a thin microphone), and between the ground and the sky.
 */
function wayOver(a, b, p0, p1, things, t, clear) {
  if (a.up !== b.up) return null;
  const [left, right] = a.x < b.x ? [a, b] : [b, a], from = left.x + left.w / 2, to = right.x - right.w / 2;
  const between = [...things.values()].filter((th) => {
    if (th === a || th === b || t < th.from || t >= th.gone || !th.pose.shown || th.x <= left.x || th.x >= right.x) return false;
    const y = a.cy + (b.cy - a.cy) * ((th.x - a.x) / (b.x - a.x));
    return y > th.top - clear && y < th.feet + clear;
  });
  const hidden = between.reduce((sum, th) => sum + Math.max(0, Math.min(to, th.x + th.w / 2) - Math.max(from, th.x - th.w / 2)), 0);
  if (to - from >= TOO_CLOSE && hidden <= (to - from) / 2) return null;
  const at = (k, lift) => [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k - lift * Math.sqrt(Math.sin(Math.PI * k))];
  let lift = 10;
  for (let n = 1; n < 40; n++) {
    const k = n / 40, [x, y] = at(k, 0);
    for (const th of between) if (Math.abs(x - th.x) <= th.w / 2 + 3) lift = Math.max(lift, (y - th.top + clear) / Math.sqrt(Math.sin(Math.PI * k)));
  }
  lift = Math.min(lift, Math.max(0, (p0[1] + p1[1]) / 2 - clear));   // and never out of the top of the picture
  const points = [at(0, lift)];
  // four pixels apart across, or twice that where it climbs, so that nothing on it bunches up
  for (let n = 1; n <= 400; n++) { const next = at(n / 400, lift), last = points.at(-1); if (Math.abs(next[0] - last[0]) >= 4 || Math.abs(next[1] - last[1]) >= 8) points.push(next); }
  return points;
}

/** Stage `stage` at time t: what is on it, and the moves that are on. */
function staged(t, px, stage, drawn) {
  const still = px.still === true, { p, times } = still ? heldStill(stage) : { p: stage, times: moveTimes(stage.moves) }, things = layout(t, p, times, drawn, still);
  // a moon or a sun of the reel's own takes the sky's place, so there are never two
  return { still, p, times, things, sky: { moon: !brings(p, 'moon'), sun: !brings(p, 'sun'), drawn }, glide: p.opens && !still ? gliding(t, p.place, things, drawn) : null };
}

/** How far the dark behind a title's words goes on under them, in picture pixels. */
export const SHADE_UNDER = 7;

/** How big all that stands under a title is drawn where any of it, as big as ever, would stand up behind the words: the biggest that keeps clear of them. */
const FURTHER = [5, 4, 3].map((n) => n / 6);
/** How far the tail of a y may hang over the top of a head, in picture pixels: nobody is made smaller for that. */
const TAIL = 4;

/**
 * How `things` are seen under a title's `words` (each { foot, x0, x1 }): as they are, unless one is so tall that the words lie across it. "A country?"
 * was printed over the map of the country, and three of the four who were shown the film could hardly read it (25 Dec 2026).
 */
function underWords(things, words, W) {
  const from = (k) => ({ ...WHOLE, k, x: (W / 2) * (1 - k), y: GROUND * (1 - k) });
  const clear = ({ k, x, y }) => things.every((th) => words.every(({ foot, x0, x1 }) => (th.feet - th.h) * k + y >= foot - TAIL || (th.x + th.w / 2) * k + x <= x0 || (th.x - th.w / 2) * k + x >= x1));
  return [WHOLE, ...FURTHER.map(from)].find(clear) ?? from(FURTHER.at(-1));
}

/**
 * Draws stage `p` at time t, with `look(thing, i)` giving a person's colours (personLook in
 * pictures.js) and `drawn` the reel's own drawings by name.
 * One with a `shade` has a title's words over it: that many rows from the top are dark, it has no labels, and what stands there keeps clear of the `words`.
 */
export function drawStage(t, px, stage, look = () => null, drawn = {}) {
  const now = staged(t, px, stage, drawn), { still, p, things, sky, glide } = now, by = glide?.place ?? 0, shot = stage.shade && stage.words ? underWords([...things.values()], stage.words, px.W) : shotAt(t, px, stage, look, drawn, still);
  // moved along, it is drawn first where it was, for the strip that leaves bare at the edge
  const calm = still ? 1 : settled(t, p, things);
  const lift = Math.round(shot.lift);
  if (by) { drawPlace(px, p.place, calm, { ...sky, strip: by < 0 ? [px.W + by, px.W] : [0, by] }); px.shift(by, 0, () => drawPlace(px, p.place, calm, sky)); }
  else if (lift) px.view({ k: 1, x: 0, y: -lift }, () => drawPlace(px, p.place, calm, { ...sky, under: lift }));
  else drawPlace(px, p.place, calm, sky);
  const act = () => px.view(shot, () => drawActed(t, px, stage, now, look, drawn, stage.lasts ? shot : null));
  // whoever only reaches the dark is in front of it; where anything stands as high as the words, all of it that high is behind them
  const behind = stage.shade && [...things.values()].some((th) => th.top * shot.k + shot.y < stage.shade - SHADE_UNDER);
  if (behind) px.clip([[0, 0, px.W, stage.shade]], act);
  if (stage.shade) { px.rect('rgba(11, 18, 32, 0.8)', 0, 0, px.W, stage.shade); px.rect(GOLD, 0, stage.shade, px.W, 1); }
  if (behind) px.clip([[0, stage.shade + 1, px.W, px.H - stage.shade - 1]], act);
  else act();
}

/** How often a scene is looked at to tell how much of the picture it takes, in seconds. */
const LOOKS = 0.2;
const shots = new WeakMap();
/** How close all of stage `stage` is seen (framed, camera.js): worked out once, from everything that happens in the `lasts` seconds it is seen for, moving and held still. One that is not told how long it is seen has all the picture. */
export function shotOf(px, stage, look, drawn) {
  if (!stage.lasts || stage.shade) return WHOLE;
  const wide = px.textW('Mm', 12), kept = shots.get(stage);   // how wide its words are is only known once the font has come
  if (kept?.wide === wide) return kept.shot;
  const flung = moveTimes(stage.moves).filter((_, i) => ['burst', 'crash'].includes(stage.moves[i].do));   // looked at more closely: bits fly
  const { near, all, low } = px.reach((own) => {
    Object.assign(own, { measuring: true, confetti() {} });
    for (own.still of [true, false]) for (let t = own.still ? stage.lasts : 0; t <= stage.lasts; t += flung.some((at) => t >= at && t < at + 2) ? LOOKS / 3 : LOOKS) drawActed(t, own, stage, staged(t, own, stage, drawn), look, drawn);
  }, GROUND + 3);
  const shot = near ? framed({ near, all, low, ground: stage.things.some((th) => !th.up) ? GROUND : null }, stage.after ? shotOf(px, stage.after, look, drawn) : null) : WHOLE;
  shots.set(stage, { wide, shot });
  return shot;
}
/** And at time t. Where the scene before is cut to this one in the same place (`glides`), it goes from how that was to how this is, with whoever is there still; what is new comes on as it will be. Where something would be over an edge on the way, it is how this is at once. */
function shotAt(t, px, stage, look, drawn, still) {
  const shot = shotOf(px, stage, look, drawn), kept = shots.get(stage);
  if (still || t >= GLIDES || !stage.glides || !kept) return shot;
  const was = shotOf(px, stage.after, look, drawn), from = stage.stands?.length ? was : { ...shot, y: shot.y + shot.lift - was.lift, lift: was.lift };
  kept.glides ??= [0, 1, 2, 3, 4, 5, 6].map((n) => n * GLIDES / 7).every((at) => {
    const { near } = px.reach((own) => { Object.assign(own, { measuring: true, still: false, confetti() {} }); drawActed(at, own, stage, staged(at, own, stage, drawn), look, drawn); });
    return !near || seen(towards(from, shot, at), near);
  });
  return kept.glides ? towards(from, shot, t) : shot;
}

/** What a bar does where its words say so: "its temperature falls", "goes down", "cut by half". But not "writes it down", "drops of water" or "falls asleep". */
const FALLS = /\b(?:(?:falls?|falling|fallen|fell)(?! (?:asleep|behind|in|into|on|over|under|term)\b)|drops?(?! (?:of|in|into)\b)|dropp(?:ed|ing)|(?:(?:go|goes|going|went|gone|come|comes|coming|came|brings?|bringing|brought|cuts?|cutting|turns?|turned|turning) (?:[\w']+ ){0,3}|(?:is|are) )down\b(?! to the\b)|cut (?:by|in|to)|lower(?:s|ed|ing)?|(?:reduc|decreas|declin|dwindl|halv)(?:e|es|ed|ing)|plummet(?:s|ed)?|drain(?:s|ed|ing)?|(?:runs?|ran|running) (?:out|low)|empt(?:ies|ied|ying)|shr[aiu]nks?|shrinking|loses?|losing|lost|s[aiu]nks?(?! in\b)|sinking|fades?|fading|(?:used|uses|using) up|wears? o(?:ff|ut)|nearly gone|cools?|cooled|cooling)\b/i;
/** And words that say it fills, or that it does not fall: "the rain falls and the barrel fills", "it does not go down". */
const NO_FALL = /\b(?:fill(?:s|ed|ing)?|ris(?:es?|ing)|charg(?:es?|ing)|grow(?:s|n|ing)?|climb(?:s|ed|ing)?|(?:go|goes|going|went|come|comes|coming|came) up|returns?|never|not|nobody|without|cool,? dark|(?:rain|snow|night) falls|eye drops)\b|n['\u2019]t\b/i;
/** A bar told to stop above half has more often filled that far than fallen that far ("eighty per cent is used up"), but for a cue that ends on the fall itself: "its temperature falls". */
const goesDown = ({ to = 1, cue = '' }) => to < 1 && FALLS.test(cue) && !NO_FALL.test(cue) && (to <= 0.5 || /\b(?:falls|falling|fell|fallen|drops|dropping|dropped|(?:goes|going|gone|went|comes|coming|came) down|cools|cooling)[.!?]?$/i.test(cue.trim()));
/** How full the bar of move `i` is as it begins: as the one before it on the same thing left it, all of it where its own words say that it falls or it ends with nothing, or not at all. It always filled up from nothing: "its temperature falls" was a bar going up. */
function fullBefore(moves, times, i) {
  const before = moves.filter((m, j) => m.do === 'meter' && m.on === moves[i].on && (times[j] < times[i] || (times[j] === times[i] && j < i))).at(-1);
  return before ? before.to ?? 1 : moves[i].to === 0 || goesDown(moves[i]) ? 1 : 0;
}

/** Draws all that is on stage `stage` at time t, in front of its place: what stands there, its labels, and what happens (`now`, from staged). */
function drawActed(t, px, stage, { still, p, times, things, sky, glide }, look, drawn, shot = null) {
  const live = (i) => t >= times[i], rests = p.moves.map((_, i) => (still ? Infinity : restsAt(p, times, i)));
  const blocked = (m) => p.moves.some((o, j) => o.do === 'block' && live(j) &&
    ((o.from === m.from && o.to === m.to) || (o.from === m.to && o.to === m.from)));

  // behind the things: streams and waves
  px.around(() => p.moves.forEach((m, i) => {
    if (!live(i) || wentWith(p.moves, times, t, i)) return;
    const a = things.get(m.from), b = things.get(m.to), on = whereItIs(things.get(m.on));
    if (m.do === 'pulse' && on && t >= on.from) {
      // rings that spread and fade, from just outside it, down as far as the ground it stands on: one no bigger than
      // the thing was hidden behind it, but for a bit under a brain (24 Dec 2026)
      for (const lag of [0, 0.5]) {
        const gone = (t - times[i]) * 0.8 + lag, k = gone % 1, r = Math.round(Math.max(on.w, on.h) / 2 + 3 + k * 14);
        if (k < 0.85 && (gone - k - lag) / 0.8 <= rests[i]) px.ring(GOLD, Math.round(on.x), Math.round(on.cy), r, 2, GROUND);
      }
    }
    // nor from or to one that has gone
    if (!a || !b || [a, b].some((one) => t >= one.gone + 0.3 || (one.pose.shown === false && t >= one.from))) return;
    const since = Math.min(t - times[i], rests[i]);   // at rest, it stands as it is
    if (m.do === 'flow' && !joinOf(p.moves, m, live)) {
      const over = wayOver(a, b, [a.x, a.top + 4], [b.x, b.top + 4], things, t, 6);
      for (let n = 0; n < 6; n++) {
        const k = (since * 0.45 + n / 6) % 1, [x, y] = over ? over[Math.round(k * (over.length - 1))] : [px.lerp(a.x, b.x, k), px.lerp(a.cy, b.cy, k)];
        px.rect(INK, x - 3, y - 3, 6, 6); px.rect(TEAL, x - 2, y - 2, 4, 4);
      }
    } else if (m.do === 'wave') {
      // a wave back the other way, an answer to one already there, runs a little lower so both are seen
      const back = p.moves.some((o, j) => j < i && o.do === 'wave' && o.from === m.to && o.to === m.from) ? 10 : 0;
      const dir = Math.sign(b.x - a.x) || 1, x0 = a.x + dir * (a.w / 2 + 4), x1 = b.x - dir * (b.w / 2 + 4);
      const reach = px.clamp((t - times[i]) / 1.0, 0, 1), span = (x1 - x0) * reach;
      const bar = (d, x, y) => { const h = 3 + Math.round(Math.abs(Math.sin((times[i] + since) * 7 + d * 0.3)) * 10); px.rect(back ? TEAL : GOLD, x, Math.round(y - h / 2), 2, h); };
      // over what is in its way, from the top of the one to the top of the other
      const over = wayOver(a, b, [a.x + (dir * a.w) / 4, a.top - WAVE_OVER], [b.x - (dir * b.w) / 4, b.top - WAVE_OVER], things, t, WAVE_OVER);
      if (over) over.slice(0, Math.ceil(over.length * reach)).forEach(([x, y], n) => bar(dir * n * 4, Math.round(x), y - back));
      else for (let d = 0; Math.abs(d) < Math.abs(span); d += dir * 4) bar(d, x0 + d, px.lerp(a.cy, b.cy, d / (x1 - x0 || 1)) + back);
    }
  }));

  drawMarbles(t, px, p, times, things, still);
  // behind the things: a glow, puffs rising, a launch's smoke
  px.around(() => drawEvents(t, px, p, times, things, true, drawn, still));
  drawDeeds(t, px, p, times, things, true, { look, drawn, still });
  const { tone } = drawnPlace(px, p.place, sky), cast = () => { for (const th of inDepth([...things.values()])) px.toned(tone, th.back ?? 0, () => drawThing(t, px, th, look, th.index)); };
  if (glide) px.shift(glide.things, 0, cast);
  else cast();
  // over the things, under the labels: what falls, flames, a burst, a bang, a shake's lines, a cheer's stars, a stream, a meal
  px.around(() => drawEvents(t, px, p, times, things, false, drawn, still));
  drawDeeds(t, px, p, times, things, false, { look, drawn, still });

  // the labels, each as big as fits between its neighbours and inside the picture
  const named = [...things.values()].filter((th) => (stage.shade ? false : th.label) && t >= th.from + 0.5 && t < th.gone && th.pose.labelled || isNamedCard(t, th));
  // one on its way past another goes without its label until it is clear of it: both had to shrink and break onto two
  // lines as they met, and a girl walking past a giraffe was named "Year Zoo 4" (24 Dec 2026)
  const level = (th) => th.base ?? th.feet, between = (x, [a, b]) => x > Math.min(a, b) && x < Math.max(a, b);
  const wide = (th) => (th.label ? px.textW(th.label, labelSize(px, th.label, SPOT_WIDTH * 2 - 6)) : th.w) + 6;
  const passes = (th) => th.walking && !isNamedCard(t, th) && named.some((o) => o !== th && level(o) === level(th) && between(o.x, th.way) && Math.abs(o.x - th.x) < Math.max(wide(o), wide(th)));
  const shown = named.filter((th) => !passes(th));
  for (const th of shown) {
    const near = shown.filter((o) => o !== th && o.put?.on !== th && th.put?.on !== o && (o.base ?? o.feet) === (th.base ?? th.feet)).map((o) => Math.abs(o.x - th.x));
    const edges = [2 * (th.x - LABEL_MARGIN), 2 * (px.W - th.x - LABEL_MARGIN)];
    const room = Math.min(SPOT_WIDTH * 2 - 6, ...near.map((d) => d - 6), ...edges);
    if (isNamedCard(t, th)) { if (glide) px.shift(glide.things, 0, () => namedCard(px, th, room)); else namedCard(px, th, room); continue; }
    const size = labelSize(px, th.label, room);
    // one too long even at the smallest size goes onto more lines, and a line that still does
    // not fit at either end moves in from the edge
    // the pixel font's letters stand a little shorter than its size, so lines a size apart do not touch
    const y = th.up ? (th.base ?? th.feet) + 3 : GROUND + 4, most = Math.max(1, Math.floor((px.H - y) / size));
    const lines = px.textW(th.label, size) > room ? px.wrap(th.label, room, size) : [th.label];
    if (lines.length > most) lines.splice(most - 1, Infinity, lines.slice(most - 1).join(' '));   // never below the picture
    lines.forEach((line, i) => {
      const half = px.textW(line, size) / 2, x = Math.round(px.clamp(th.x, LABEL_MARGIN + half, px.W - LABEL_MARGIN - half));
      const inkOn = paleBehind(px, p.place, th.up ? 'air' : 'ground', sky), light = th.up ? LIGHT : CREAM;
      if (shot && lostOn(px, p.place, sky, shot, inkOn ? INK : light, { x: x - half, y: y + i * size, w: half * 2, h: size - 2 })) px.ringed(line, x, y + i * size, size, light, 'center', INK);
      else px.text(line, x, y + i * size, size, inkOn ? INK : light, 'center', inkOn ? LIGHT : INK);
    });
  }

  // in front of the things: what flies, rises, piles up and is said
  p.moves.forEach((m, i) => {
    if (!live(i) || wentWith(p.moves, times, t, i)) return;
    const at = times[i], a = things.get(m.from), b = things.get(m.to), th = things.get(m.on ?? m.who);
    if (m.do === 'send' && a && b) {
      // held still, each is half way, in the widest gap there is between what stands there, and the last of those between the same two has it
      const pair = (o) => o.do === 'send' && ((o.from === m.from && o.to === m.to) || (o.from === m.to && o.to === m.from));
      if (still && p.moves.some((o, j) => j !== i && pair(o) && live(j) && (times[j] > at || (times[j] === at && j > i)))) return;
      const over = still && Math.abs(b.x - a.x) > 1 ? clamp01((meeting(a.x + (Math.sign(b.x - a.x) * a.w) / 2, b.x - (Math.sign(b.x - a.x) * b.w) / 2, [...things.values()].filter((o) => o !== a && o !== b && t >= o.from && t < o.gone && o.pose.shown)) - a.x) / (b.x - a.x)) : 0.5;
      flying(t, px, m, a, b, at, rests[i], blocked(m), drawn, still ? over : null);
    }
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
      const k = px.tween(t, at, 2, fullBefore(p.moves, times, i), m.to ?? 1, 'linear');
      px.rect(INK, x - 1, y - 1, w + 2, 9); px.rect(LIGHT, x, y, w, 7); px.rect(GREEN, x, y, Math.round(w * k), 7);
    }
    // one number over a thing at a time: the next takes the last one's place
    if (m.do === 'count' && !p.moves.some((o, j) => o.do === 'count' && o.on === m.on && live(j) && (times[j] > at || (times[j] === at && j > i)))) {
      // whole from the first, never rolled up to: 50 numbers in reels were sums, dates, limits and doses, and one said last was
      // wrong while Peter said it, right for the last 0.7 seconds (reels-judged F6, 23 Dec 2026)
      const said = countSays(m), w = px.textW(said, 20) + 12, { x, y } = plateAt(px, th, w, 24, 28, things);
      px.zoom(px.tween(t, at, 0.3, 0.6, 1, 'back'), x + w / 2, y + 12, () => {
        px.window(x, y, w, 24, NAVY);
        px.text(said, x + w / 2, y + 2, 20, GOLD, 'center', INK);
      });
    }
    if (m.do === 'mark') {
      if (px.tween(t, at, 0.3, 0, 1, 'back') < 0.5) return;
      const on = whereItIs(th), cx = px.clamp(Math.round(on.x + on.w / 2 - 2), 13, px.W - 13), cy = Math.max(13, Math.round(on.top) + 2);   // inside the picture
      px.toned(tone, th.back ?? 0, () => { px.circle(INK, cx, cy, 11); px.circle(LIGHT, cx, cy, 10); px.sprite(ICONS[m.with], cx - 8, cy - 8, 1); });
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
