// A reel's own picture for a link sent in a message (/r/<id>/card.png): the one thing it is about, enormous, beside its name in
// letters that can be read in a chat, a Play key and how long it lasts. A chat shows a link's picture about 270 pixels wide, on a
// phone: a whole scene with the reel's name in a band under it was taken for "a screenshot of an old computer game" by eight
// made-up readers of eight, and its name could not be read (24 Dec 2026). Drawn in Node with @napi-rs/canvas and the player's own
// kit, like the videos, so it needs no browser.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRAWN } from '../src/drawn.js';
import { inOurLetters, lettered } from '../scripts/letters.mjs';
import { contrast, mixed, roomOf, writtenOn } from '../scripts/upright.mjs';
import { SPRITES } from '../site/js/sprites.js';
import { reelFromData } from '../src/format.js';
import { calmPicture, drawsNobody, moods, namesOf } from '../src/grave.js';
import { createKit, H, PALETTE, W } from '../src/kit.js';
import { PEOPLE, personRows } from '../src/library.js';
import { personLook, samePeople, stageLook } from '../src/pictures.js';
import { drawingOf, isBlankCard } from '../src/stage.js';
import { narrationMs } from '../src/timing.js';
import { builtInFor, createBank, keysOf } from './bank.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The size link previews ask for. */
export const CARD = { width: 1200, height: 630 };
const COLOURS = { night: '#0b1220', dusk: '#13203a', gold: '#ffcc4d', lit: '#ffe08a', lip: '#c98a12', ink: '#141b2d', cream: '#fdf6e3' };
const GROUND = 500, MARGIN = 64, ROOM = { top: 60, foot: 30, beside: 48 };   // where the ground begins, and what is left clear round the words
const THING = { most: [560, 510, 460, 410], tall: 560, stands: 582 }, MOON = { r: 270, step: 15, lit: 0.13, full: 0.5 };
const BESIDE = { tall: 190, wide: 230, clear: 14 };   // how big what stands beside it is at most, and how far from it: touching, a snail and a wire were one animal
const STILL = { cell: 8, margin: 36, words: 134 };   // the size of a cell of a drawn answer's still, a whole number or lines show between them, and the room its question has under it
const SCENE = Math.ceil(CARD.width / W);   // how big a whole scene is drawn: a whole number, or pale lines show between its pixels, and a little is lost at each side (25 Dec 2026: at 3.75 every cartoon sent had a grid over it)
const FEET = 150;   // how far down a scene's picture somebody in it stands, their feet and all
const LETTERS = { most: 128, good: 88, least: 40, step: 4, line: 1.06 };
/** Words that are in a name and are never what it is about. */
const PASSED = new Set(`a an and any are as at be because but by can cant come comes could did do does doesnt dont ever every for from get gets give go goes good had has have
  he her his how i if in into is isnt it its just keep know last lasts let like long look made make makes many me mean means more most much my near need never no not of off on one ones only or other our out over
  own plain proper put rather read really right round same say she short should show so some still stop such take than that the their them then there these they thing things this those through to too two
  up us use used very want was way we were what when where which who whose why will with without wont word words work works would you your`.split(/\s+/));
const SAID_LEAST = 2;   // how often a reel says a word before the word alone is what it is about

const plain = (text) => String(text ?? '').toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];

/** The runs of words in a name that may say what it is about, longest first, then as they come: none begins or ends with a word that is passed over. */
export function phrases(title, most = 4) {
  const words = String(title).split(/\s+/).map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean), out = [];
  const passed = (word) => PASSED.has(plain(word).join('')) || plain(word).join('').length < 3;
  for (let n = Math.min(most, words.length); n; n--) {
    for (let at = 0; at + n <= words.length; at++) if (!passed(words[at]) && !passed(words[at + n - 1])) out.push(words.slice(at, at + n).join(' '));
  }
  return out;
}

/** The things on a reel's stages, each as { th, i } with the place of its scene, its people as the reel draws them (samePeople); whoever is nobody in particular (a faceless outline, a real person's grey figure) is left out. */
function thingsOf(raw) {
  const mood = moods(raw), pictures = samePeople(raw.scenes.map(({ picture }, i) => (mood[i] ? calmPicture(picture) : picture)), raw.scenes.map((scene) => scene.say ?? scene.caption), null, namesOf(raw), mood.every(Boolean));
  return pictures.flatMap((picture, i) => (picture?.type === 'stage' ? picture.things.map((th) => ({ th: { ...th, is: th.is ?? '' }, i })) : [])).filter(({ th }) => !th.grey && !PEOPLE[th.is]?.outline);
}

/** The rows and colours thing `th` of a stage is drawn in, or null for one that is drawn some other way. Null too for the plain card of a thing nobody has drawn: a reel writes its name on it, and here it was a big empty square beside "Your gas bill" (25 Dec 2026). A real person's marble bust has rows of its own, and no name. */
function drawingFor(th, drawings) {
  if (Object.hasOwn(PEOPLE, th.is)) return { rows: personRows(th.is, th.wears ?? null), colours: stageLook(th) };
  const drawing = th.rows ? th : drawingOf(th.is, drawings);
  if (!drawing?.rows || isBlankCard({ drawing })) return null;
  const look = th.rows || Object.hasOwn(drawings, th.is) ? null : personLook({ icon: th.is, label: th.label ?? th.id });
  return { rows: drawing.rows, colours: drawing.colours || look ? { ...drawing.colours, ...look } : null };
}

/**
 * The one thing a reel is about, as { rows, colours, i }: what its name names, among the things in it and then in the library and the
 * `bank`, so "What moves in an electric wire?" shows a wire and not the snail it is compared to; or else the biggest thing that it opens
 * on, somebody last. `i` is the scene that stands in, or null. A word by itself is looked up only for a reel with no things of its own,
 * which goes on to say it: "Jams from nowhere", about traffic, was a jar of jam. Null for a reel with nothing in it that can be drawn
 * alone, for one that tells of a death (moods in grave.js), and for one with nobody to be drawn in it (drawsNobody).
 */
export function subjectOf(raw, bank) {
  if (drawsNobody(raw) || moods(raw).includes('grave')) return null;
  if (/\bPixel Reel\b/.test(raw.title)) return { ...SPRITES.reelie, i: null, is: 'reelie' };   // him, and not "pixel", a grid of coloured dots
  const drawings = raw.drawings ?? {}, things = thingsOf(raw), named = phrases(raw.title);
  const said = plain(raw.scenes.map((scene) => `${scene.caption} ${scene.say}`).join(' '));
  const oneOf = (phrase, text) => { const keys = new Set(keysOf(phrase)); return keysOf(text).some((key) => keys.has(key)); };
  // by what a thing is, then by the kind of thing it is (a long letter is a letter), and only then by what it is called: a man labelled "Your pension" is not the pension letter
  const byName = (phrase) => things.find(({ th }) => oneOf(phrase, th.is.replace(/-/g, ' '))), byKind = (phrase) => things.find(({ th }) => !Object.hasOwn(PEOPLE, th.is) && oneOf(phrase, th.is.split('-').at(-1)));
  const byLabel = (phrase) => things.find(({ th }) => th.label && oneOf(phrase, th.label.replace(/^(your|my|our|the|a|an)\s+/i, '')));
  const known = (phrase) => { const built = builtInFor(phrase, bank); return built && !Object.hasOwn(PEOPLE, built) ? drawingOf(built) : bank.find(phrase); };
  const often = (phrase) => { const keys = new Set(keysOf(phrase)); return said.filter((word) => keys.has(word)).length >= SAID_LEAST; };
  const alone = named.filter((phrase) => !phrase.includes(' ')), together = named.filter((phrase) => phrase.includes(' '));
  const found = (phrase, look) => { const it = look(phrase); return it?.th ? { ...drawingFor(it.th, drawings), i: it.i, is: it.th.is } : it?.rows ? { rows: it.rows, colours: it.colours ?? null, i: null } : null; };
  for (const phrase of together) { const it = found(phrase, byName) ?? found(phrase, byLabel) ?? found(phrase, known); if (it?.rows) return it; }
  for (const look of [byName, byKind, byLabel, (phrase) => (!things.length && often(phrase) ? known(phrase) : null)]) for (const phrase of alone) { const it = found(phrase, look); if (it?.rows) return it; }
  const worth = ({ th, i }) => ({ big: 2, small: -1 }[th.size] ?? 0) - i * 0.8 - (Object.hasOwn(PEOPLE, th.is) ? 2.5 : 0) + (th.spot === 'middle' ? 0.5 : 0) - (th.up ? 0.5 : 0);
  for (const { th, i } of [...things].sort((a, b) => worth(b) - worth(a))) { const it = drawingFor(th, drawings); if (it) return { ...it, i, is: th.is }; }
  return null;
}

/** Which of the bank's groups are alive. They are drawn facing left. */
const ALIVE = new Set(['animals-land', 'animals-air-water']);

/**
 * What stands beside it, small, as { rows, colours, alive }: the other thing its first scene with any is about, so that the picture tells
 * the reel's own joke: the snail by the wire, the egg by the pan, the fly by the zebra (chosen by eight made-up readers of eight over the
 * big thing alone, 24 Dec 2026). Something alive before something that is not, and only what the reel has a word for, as every one of them
 * asked what a tree was doing beside the sea. Never a person: somebody tiny beside a thing is another story. Null where there is nothing else.
 */
export function besideOf(raw, about, bank) {
  const drawings = raw.drawings ?? {}, things = thingsOf(raw).filter(({ th }) => th.is !== about.is && th.is !== 'reelie' && !Object.hasOwn(PEOPLE, th.is));
  const first = things.filter(({ i }) => i === things[0].i).map(({ th }) => ({ ...drawingFor(th, drawings), alive: ALIVE.has(bank.find(th.is.replace(/-/g, ' '))?.group), named: Boolean(th.label) }));
  const same = about.rows.join();
  return first.filter(({ rows, alive, named }) => rows && (alive || named) && rows.join() !== same).sort((a, b) => b.alive - a.alive)[0] ?? null;
}

/** `words` in the biggest letters in which they fit `room` across and `deep` down, never one word broken: { size, lines }. At the smallest, as many lines as fit, the last ending in three dots. `widthOf(text, size)` measures. */
export function setWords(words, room, deep, widthOf, { most = LETTERS.most } = {}) {
  const all = words.split(/\s+/).filter(Boolean);
  for (let size = most; ; size -= LETTERS.step) {
    const lines = [], fit = Math.floor(deep / (size * LETTERS.line)), last = size <= LETTERS.least;
    for (const word of all) { const line = lines.length ? `${lines.at(-1)} ${word}` : null; if (line && widthOf(line, size) <= room) lines[lines.length - 1] = line; else lines.push(word); }
    if (lines.length <= fit && lines.every((line) => widthOf(line, size) <= room)) return { size, lines };
    if (!last) continue;
    const kept = lines.slice(0, fit), cut = kept.length < lines.length;
    return { size, lines: kept.map((line, i) => {
      let text = cut && i === kept.length - 1 ? `${line}...` : line;
      while (widthOf(text, size) > room && text.length > 4) text = `${text.replace(/\.\.\.$/, '').slice(0, -1).replace(/[\s.,;:!?-]+$/, '')}...`;
      return text;
    }) };
  }
}

/** Words set in lines (setWords), broken where they are nearest one length, in as many of them: a last word alone under the rest looked left behind, and "News for", "23", "December" fell apart. */
export function evened({ size, lines }, widthOf) {
  if (lines.length < 2 || lines.at(-1).endsWith('...')) return { size, lines };
  const words = lines.join(' ').split(' '), wide = words.map((_, i) => words.map((__, j) => (j < i ? 0 : widthOf(words.slice(i, j + 1).join(' '), size)))), widest = Math.max(...lines.map((line) => widthOf(line, size)));
  // the way of breaking them that leaves the least room over at the ends of lines, each line's squared
  const from = (at, left) => {
    if (left === 1) return { cost: (widest - wide[at][words.length - 1]) ** 2, ends: [words.length] };
    let best = { cost: Infinity };
    for (let end = at + 1; end <= words.length - left + 1; end++) { const over = widest - wide[at][end - 1]; if (over < 0) break; const rest = from(end, left - 1), cost = over ** 2 + rest.cost; if (cost < best.cost) best = { cost, ends: [end, ...rest.ends] }; }
    return best;
  };
  const { ends } = from(0, lines.length);
  return { size, lines: ends.map((end, i) => words.slice(ends[i - 1] ?? 0, end).join(' ')) };
}

/** How much of a drawing is all but black, of 1: a music note is all of it. */
function blackness({ rows, colours }) {
  const cells = [...rows.join('').replace(/[.\s]/g, '')], black = new Set([...new Set(cells)].filter((cell) => contrast(colours?.[cell] ?? PALETTE[cell] ?? cell, COLOURS.ink) < 1.3));
  return cells.filter((cell) => black.has(cell)).length / (cells.length || 1);
}
const MOSTLY = 0.7;

/** The site's gold key with a Play mark on it, `size` across, its own pixel `size / 18`. */
export function drawKey(g, x, y, size) {
  const q = size / 18, box = (colour, across, down, w, h) => { g.fillStyle = colour; g.fillRect(Math.round(x + across * q), Math.round(y + down * q), Math.round(w * q), Math.round(h * q)); };
  box(COLOURS.ink, -1, 0, 20, 20);
  box(COLOURS.ink, 0, -1, 18, 22);
  box(COLOURS.lip, 0, 17, 18, 3);
  box(COLOURS.gold, 0, 0, 18, 18);
  box(COLOURS.lit, 0, 0, 18, 1);
  for (let k = 0; k < 5; k++) box(COLOURS.ink, 5 + k * 2, 4 + k, 2, 10 - k * 2);
}

/** `scene` as it stands when it ends, `scale` times the picture's size, or as much of it as `w` by `h` from `off`, with none of its words where `mute`: on the canvas it gives back. */
function stillOf(createCanvas, scene, scale, mute = false, { w = W, h = H, off = 0 } = {}) {
  const canvas = createCanvas(Math.round(w * scale), Math.round(h * scale)), g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.scale(scale, scale);
  g.translate(-off, -off);
  const kit = Object.assign(createKit(g), { still: true });
  if (mute) for (const words of ['text', 'ringed', 'type', 'sign', 'bubble']) kit[words] = () => 0;
  scene.draw(Math.max(2, narrationMs(scene, null) / 1000 - 0.2), kit, scene);
  return { canvas, g };
}

/** How long a reel lasts, as its player says it: "0:42". */
export const lasting = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;

let banked = null;   // the bank, read once, for whoever has none to hand

/**
 * Draws the card for a reel (reel.json, parsed). Resolves to a PNG. `seconds` is how long it lasts, where that is known, and `bank` where its
 * subject is looked up, or `things` where they were chosen by hand: the name of its one thing, and of what stands beside it, if anything does. `whole`
 * shows its first scene, and not one thing out of it: for one whose scene is the joke. `still` is the number of a drawn
 * scene to show, from 0, whatever the bank has: a lasting page's own still (lasting.mjs), and else the first of a reel in which nothing stands alone:
 * its name lay over the top of that, and cut the butterfly's head off (25 Dec 2026).
 */
export async function drawCard(raw, { seconds = null, bank = (banked ??= createBank()), things = null, whole = false, still = null } = {}) {
  const { createCanvas: blank, GlobalFonts } = await import('@napi-rs/canvas'), createCanvas = lettered(blank);
  GlobalFonts.registerFromPath(join(ROOT, 'fonts', 'orange-kid.woff2'), 'Orange Kid');
  GlobalFonts.registerFromPath(join(ROOT, 'site', 'fonts', 'lexend.woff2'), 'Lexend');
  // a reel made here carries no images of its own (limits.mjs), so there is nothing to load or fetch
  const name = inOurLetters(raw.title), reel = reelFromData(raw), chosen = things?.map((is) => ({ ...(drawingOf(is, raw.drawings) ?? bank.find(is.replace(/-/g, ' '))), i: null, is }));
  const about = whole || still !== null ? null : chosen ? chosen[0] : subjectOf(raw, bank);
  const drawn = raw.scenes.findIndex(({ picture }) => picture?.type === 'drawn'), shown = still ?? (about || drawn < 0 ? null : drawn);
  const canvas = createCanvas(CARD.width, CARD.height), g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.textBaseline = 'alphabetic';
  const face = (size) => `800 ${size}px Lexend`, widthOf = (text, size) => { g.font = face(size); return g.measureText(text).width; };
  const write = ({ size, lines }, x, top, colour) => { g.font = face(size); g.fillStyle = colour; lines.forEach((line, i) => g.fillText(line, x, Math.round(top + size * 0.86 + i * size * LETTERS.line))); };

  if (whole) {   // the scene itself, everybody in it on their feet, and its words on the ground under them
    const { canvas: still } = stillOf(createCanvas, reel.scenes[0], SCENE);
    const said = setWords(name, CARD.width - 2 * MARGIN - 118, 124, widthOf, { most: 76 }), top = CARD.height - 140;   // no taller, or what somebody shouts in a cartoon goes off the top
    g.drawImage(still, (CARD.width - still.width) / 2, top - FEET * SCENE);
    g.fillStyle = COLOURS.ink;
    g.fillRect(0, top, CARD.width, CARD.height - top);
    write(said, MARGIN + 118, Math.round(top + (CARD.height - top - said.lines.length * said.size * LETTERS.line) / 2), COLOURS.cream);
    drawKey(g, MARGIN + 6, top + 28, 84);
    return canvas.encode('png');
  }
  if (shown !== null) {   // the whole of it, nobody's head or feet cut off, eight pixels to a cell: Play beside it and the question under both
    const { canvas: still } = stillOf(createCanvas, reel.scenes[shown], STILL.cell / DRAWN.cell, false, { w: DRAWN.cols * DRAWN.cell, h: DRAWN.rows * DRAWN.cell, off: DRAWN.off }), key = 176, side = still.width + (CARD.width - still.width) / 2;
    const set = evened(setWords(name, CARD.width - 2 * STILL.margin, STILL.words, widthOf, { most: 96 }), widthOf);
    g.fillStyle = COLOURS.night;
    g.fillRect(0, 0, CARD.width, CARD.height);
    g.drawImage(still, 0, 0);
    write(set, STILL.margin, Math.round(still.height + (CARD.height - still.height - set.lines.length * set.size * LETTERS.line) / 2), COLOURS.cream);
    drawKey(g, side - key / 2, (still.height - key) / 2 - (seconds ? 40 : 0), key);
    if (seconds) {
      g.font = '700 72px Lexend';
      g.fillStyle = COLOURS.cream;
      g.fillText(lasting(seconds), Math.round(side - g.measureText(lasting(seconds)).width / 2), still.height / 2 + 140);
    }
    return canvas.encode('png');
  }

  // where it stands: the sky and the ground of the scene it is in, or of the first that is set somewhere, going on past the picture's edges
  const set = reel.scenes[about?.i ?? raw.scenes.findIndex(({ picture }) => picture?.type === 'stage' && picture.place !== 'plain')];
  const { over, title, under, words } = set ? roomOf(stillOf(createCanvas, set, 1).g, { width: W, picture: H }) : { over: COLOURS.dusk, title: COLOURS.cream, under: COLOURS.night, words: COLOURS.cream };
  g.fillStyle = over;
  g.fillRect(0, 0, CARD.width, CARD.height);
  const ground = () => { g.fillStyle = under; g.fillRect(0, GROUND, CARD.width, CARD.height - GROUND); };
  let left = 716, said;
  const wordsBeside = (at) => evened(setWords(name, at - MARGIN - ROOM.beside, GROUND - ROOM.top - ROOM.foot, widthOf), widthOf);
  if (about) {
    // as big as it goes, unless its name can then not be read: a drawing gives way to a long word a step at a time
    const cols = Math.max(...about.rows.map((row) => row.length));
    let cell;
    for (const most of THING.most) {
      cell = Math.floor(Math.min(most / cols, THING.tall / about.rows.length));
      left = CARD.width - 44 - cols * cell;
      said = wordsBeside(left);
      if (said.size >= LETTERS.good) break;
    }
    const wide = cols * cell, tall = about.rows.length * cell, cx = left + wide / 2, cy = THING.stands - tall / 2;
    if (contrast(over, COLOURS.ink) < contrast(over, COLOURS.cream)) {   // on a dark sky, a pale moon behind it: most drawings are outlined in black
      g.fillStyle = mixed(over, COLOURS.cream, blackness(about) > MOSTLY ? MOON.full : MOON.lit);
      for (let y = -MOON.r; y < MOON.r; y += MOON.step) { const half = Math.round(Math.sqrt(MOON.r ** 2 - (y + MOON.step / 2) ** 2) / MOON.step) * MOON.step; g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, MOON.step); }
    }
    ground();
    g.fillStyle = mixed(under, COLOURS.ink, 0.35);
    g.fillRect(Math.round(left + wide * 0.08), THING.stands - 10, Math.round(wide * 0.84), 22);
    g.save();
    g.translate(left, THING.stands - tall);
    createKit(g).sprite(about.rows, 0, 0, cell, false, about.colours);
    g.restore();
    drawKey(g, MARGIN + 6, 512, 84);
    const beside = chosen ? chosen[1] : besideOf(raw, about, bank);
    if (beside) {
      // on the ground between how long it lasts and the big one, as tall as the words over it leave room for
      const across = Math.max(...beside.rows.map((row) => row.length)), down = beside.rows.length, from = MARGIN + 118 + 130, edge = left - BESIDE.clear, room = edge - from;
      const lines = said.lines.map((line, i) => ({ right: MARGIN + widthOf(line, said.size), foot: ROOM.top + (i + 1) * said.size * LETTERS.line }));
      const free = (w) => THING.stands - 26 - Math.max(ROOM.top, ...lines.filter(({ right }) => right > edge - w - 16).map(({ foot }) => foot));
      let size = Math.floor(Math.min(BESIDE.tall / down, BESIDE.wide / across, room / across));
      while (size > 3 && free(across * size) < down * size) size--;
      if (size > 3) {
        const w = across * size, x = edge - w, y = THING.stands + 16 - down * size;
        g.fillStyle = mixed(under, COLOURS.ink, 0.35);
        g.fillRect(Math.round(x + w * 0.08), THING.stands + 8, Math.round(w * 0.84), 16);
        g.save();
        g.translate(x, y);
        createKit(g).sprite(beside.rows, 0, 0, size, beside.alive, beside.colours);
        g.restore();
      }
    }
  } else {
    ground();
    said = wordsBeside(left);
    drawKey(g, left + 24, 104, 396);   // nothing to show but what to press
  }
  write(said, MARGIN, ROOM.top, writtenOn(over).words === COLOURS.cream || title === COLOURS.gold ? COLOURS.cream : title);
  if (seconds) { g.font = '700 52px Lexend'; g.fillStyle = words; g.fillText(lasting(seconds), about ? MARGIN + 118 : MARGIN, 573); }
  return canvas.encode('png');
}
