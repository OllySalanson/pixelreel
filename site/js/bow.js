// The end of a reel, in its picture: what it taught, written across the night sky where what was asked was written while
// it was made (making.js), and everybody and everything that was in it coming back on under that to take a bow, Reelie
// first. DOM-free, so test/ draws it.
import { REELIE_W, rowOf, SKY_ROOM, skyWords, stand } from './making.js';
import { PEOPLE, personRows } from '../../src/library.js';
import { personLook, samePeople, stageLook } from '../../src/pictures.js';
import { drawingOf } from '../../src/stage.js';

/** How long each of the cast takes to walk on, how far behind the last it is, how long they all bow, and when the bow begins. */
const ON_S = 0.5, EVERY_S = 0.18, BOW_S = 0.9;
/** How long, in seconds, the picture moves for: then it rests as it is. */
export const BOW_LASTS = 4;

/**
 * The stage they stand on: its top, of the picture's 180 lines, with the page's buttons over what is under it (.reel-end in
 * site.css); and lower, with no words to write over them, as the page's own words and buttons are in the sky then.
 */
export const STAGE = 128, LOW_STAGE = 166;
/** And how wide a row may be down there, level with the full screen key: clear of it on a laptop, and as far from the other side. */
const LOW_ROOM = 248;
/** Signs, which are nobody and nothing. */
const SIGNS = ['tick', 'cross', 'question', 'warning'];

/** The things in one scene's picture, each { is, label, ... }: what stands on a stage, or the icons of a plain card. */
const thingsIn = (picture) => (picture?.type === 'stage' ? picture.things : picture?.items?.map((item) => ({ ...item, is: item.icon }))) ?? [];

/** `rows` without the empty lines and columns round them. */
function trimmed(rows) {
  const full = rows.filter((row) => /[^.]/.test(row)), left = Math.min(...full.map((row) => row.search(/[^.]/))), right = Math.max(...full.map((row) => row.search(/\.*$/)));
  return full.map((row) => row.slice(left, right));
}

/** What one of them is drawn from: whoever is watching as they said they look, a person as they were, in what they wore, a drawing of the reel's own, or the library's. */
function dressed(thing, drawn) {
  if (thing.known?.you) return { rows: trimmed(thing.known.you.rows), colours: thing.known.you.colours };
  if (Object.hasOwn(PEOPLE, thing.is)) return { rows: trimmed(personRows(thing.is, thing.wears ?? null)), colours: { ...PEOPLE[thing.is].colours, ...stageLook(thing) } };
  const drawing = drawingOf(thing.is, drawn);
  return Array.isArray(drawing?.rows) ? { rows: drawing.rows, colours: drawing.colours ?? (Object.hasOwn(drawn, thing.is) ? null : personLook({ icon: thing.is, label: thing.label ?? thing.id })) } : null;
}

/**
 * Who and what was in a reel (`raw`, as play.json has it), each as it was drawn there: { rows, colours }, in the order they
 * came on, those in the most scenes where there is not room for all. Not Reelie, who is there anyway, nor an outline of
 * nobody in particular ("You"), unless whoever is watching has said who they are (`you`, as reelFromData has it): then they bow with the rest.
 */
export function castOf(raw, you = null) {
  const drawn = raw?.drawings ?? {}, scenes = raw?.scenes ?? [], cast = new Map();
  samePeople(scenes.map((scene) => scene.picture), scenes.map((scene) => scene.say ?? scene.caption), you).forEach((picture) => {
    for (const thing of thingsIn(picture)) {
      if (!thing?.is || (['reelie', 'person', ...SIGNS].includes(thing.is) && !thing.known?.you)) continue;
      const who = thing.known ? `someone ${thing.known.as}` : thing.is, known = cast.get(who);
      if (known) { known.scenes++; continue; }
      const drawing = dressed(thing, drawn);
      if (drawing) cast.set(who, { ...drawing, is: thing.known ? null : thing.is, scenes: 1 });
    }
  });
  const all = [...cast.values()], most = new Set(rowOf([...all].sort((a, b) => b.scenes - a.scenes)).row.map(({ rows }) => rows));
  return all.filter(({ rows }) => most.has(rows));
}

/** How many letters of a line somebody says in a second, and so how long, in seconds, a line takes. */
const LETTERS = 26;
export const saidFor = (line) => line.length / LETTERS;

/** Where everybody in `cast` stands once they are on, Reelie first, in the picture's own pixels: { is, x, w, h }, their feet on STAGE. */
export function placesOn(cast, W = 320) {
  const { row, wide } = rowOf(cast), places = [{ is: 'reelie', x: Math.round((W - wide) / 2), w: REELIE_W, h: REELIE_W }];
  for (const { is, w, h } of row) { const last = places.at(-1); places.push({ is, x: last.x + last.w + 6, w, h }); }
  return places;
}

/** Where Reelie stands for the bow of `cast`, with `words` over it or none: his left side and his feet, for whoever brings him there (windup.js). */
export const reelieHome = (cast, words = '') => ({ x: Math.round((320 - rowOf(cast, words ? undefined : LOW_ROOM).wide) / 2), foot: (words ? STAGE : LOW_STAGE) + 2 });

/** A mark over somebody who has something to say: a question for whoever is watching, or a word about the show. */
const MARKS = { asks: ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'], says: ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'] };
/** The highest a mark goes: under the words in the sky. */
const MARK_TOP = SKY_ROOM[1] + SKY_ROOM[3] + 1;
function paintMark(px, { x, w, h }, kind) {
  const top = STAGE - h, tall = top < MARK_TOP + 18, cx = Math.round(tall ? x + w - 4 : x + w / 2), y = Math.max(MARK_TOP, top - 21);
  px.rect('#141b2d', cx - 8, y, 17, 18); px.rect('#141b2d', cx - 2, y + 18, 5, 2);
  px.rect('#fffdf2', cx - 7, y + 1, 15, 16); px.rect('#fffdf2', cx - 1, y + 17, 3, 2);
  MARKS[kind].forEach((line, j) => [...line].forEach((dot, i) => { if (dot === '#') px.rect('#141b2d', cx - 4 + i * 2 - 1, y + 2 + j * 2, 2, 2); }));
}

/**
 * Draws the end, `t` seconds after the last scene, onto pixel kit `px`: `cast` (castOf), and `words`, what it taught, where it says.
 * `talk`, once the cast may be pressed (cast.js): `kinds`, what each of them has, by name ('asks' or 'says'), those `heard` already, and who
 * is saying what, if anybody is ({ is, line, since }, `since` seconds ago): their line is in the sky then, in place of what it taught.
 * `here`, where Reelie is on already (windup.js), and only the others come; `empty`, while nobody is yet.
 */
export function paintBow(px, { t = 0, cast = [], words = '', still = false, talk = null, here = false, empty = false }) {
  const stage = words ? STAGE : LOW_STAGE;
  const { W, H, EASE, clamp } = px, at = still ? BOW_LASTS : t;
  px.sky('#0b1220', '#24476b');
  px.stars(still ? 3 : t);
  px.rect('#0b1220', 0, stage, W, H - stage);
  if (words) {
    const { size, lines } = skyWords(px, talk?.now?.line ?? words), [x0, y0, w, h] = SKY_ROOM, top = y0 + Math.round((h - lines.length * (size - 1)) / 2);
    // somebody's line is said a letter at a time, each where it will be once the line is whole
    let left = talk?.now && !still ? Math.floor(talk.now.since * LETTERS) : Infinity;
    lines.forEach((line, j) => {
      const shown = left >= line.length ? line : line.slice(0, Math.max(0, left));
      left -= line.length + 1;
      if (shown === line) px.text(line, x0 + w / 2, top + j * (size - 1), size, '#fdf6e3', 'center', '#141b2d');
      else if (shown) px.text(shown, Math.round(x0 + w / 2 - px.textW(line, size) / 2), top + j * (size - 1), size, '#fdf6e3', 'left', '#141b2d');
    });
  }
  if (empty) { px.rect('#ffcc4d', 0, stage, W, 2); return; }
  const { row, wide } = rowOf(cast, words ? undefined : LOW_ROOM), begin = 0.3, all = begin + (row.length + 1) * EVERY_S + ON_S;
  // they come on from the right one behind the other, and then all bow at once
  const come = (i) => (here && !i ? 1 : EASE.out(clamp((at - begin - i * EVERY_S) / ON_S, 0, 1)));
  const bow = clamp((at - all) / BOW_S, 0, 1), dip = Math.round(5 * Math.sin(bow * Math.PI));
  // whoever is speaking hops to it
  const spoken = (is) => (talk?.now?.is === is && !still && talk.now.since < saidFor(talk.now.line) ? Math.round(3 * Math.abs(Math.sin(talk.now.since * 9))) : 0);
  const hop = (i, k) => (k > 0 && k < 1 ? Math.abs(Math.round(3 * Math.sin(k * Math.PI * 3 + i))) : 0);
  let along = Math.round((W - wide) / 2);
  stand(px, Math.round(px.lerp(W + 10, along, come(0))), stage - hop(0, come(0)) - spoken('reelie') + Math.round(dip / 2), at, { still: still || bow > 0, look: bow > 0 && bow < 1 ? [0, 1] : [0, 0] });
  along += REELIE_W + 6;
  row.forEach((thing, i) => {
    const k = come(i + 1), x = Math.round(px.lerp(W + 10, along, k));
    if (k > 0) {
      // a bow: everything above its feet comes down, a pixel of its own at a time, as deep as it is tall
      const cut = Math.min(dip >> 1, Math.floor(thing.rows.length / 4)), rows = cut ? [...thing.rows.slice(0, thing.rows.length >> 1), ...thing.rows.slice((thing.rows.length >> 1) + cut)] : thing.rows;
      px.sprite(rows, x, stage - rows.length * 2 - hop(i + 1, k) - spoken(thing.is), 2, false, thing.colours);
    }
    along += thing.w + 6;
  });
  px.rect('#ffcc4d', 0, stage, W, 2);
  if (!talk || !words) return;
  // whoever has something to say comes on with a mark over it already, and keeps it until it is pressed: nothing changes after the bow until
  // somebody presses ("it changes on me while I am still reading", ten of sixteen shown words that came by themselves)
  placesOn(cast, W).forEach((place, i) => {
    const kind = talk.kinds[place.is], x = Math.round(px.lerp(W + 10, place.x, come(i)));
    if (talk.now?.is === place.is) { const top = Math.max(MARK_TOP, stage - place.h - 9), mid = Math.round(x + place.w / 2); for (let j = 0; j < 4; j++) px.rect('#ffcc4d', mid - 4 + j, top + j, 9 - 2 * j, 1); }
    else if (kind && come(i) > 0 && !talk.heard.has(place.is)) paintMark(px, { ...place, x }, kind);
  });
}
