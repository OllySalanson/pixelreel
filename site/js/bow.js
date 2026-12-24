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
/** How long they then take to part, where they ask what is next, and where Reelie and the last of the rest stand to. */
export const PART_S = 0.8, ASK_LEFT = 10, ASK_RIGHT = 276;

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

/** What one of them is drawn from: a person as they were, in what they wore, a drawing of the reel's own, or the library's. */
function dressed(thing, drawn) {
  if (Object.hasOwn(PEOPLE, thing.is)) return { rows: trimmed(personRows(thing.is, thing.wears ?? null)), colours: { ...PEOPLE[thing.is].colours, ...stageLook(thing) } };
  const drawing = drawingOf(thing.is, drawn);
  return Array.isArray(drawing?.rows) ? { rows: drawing.rows, colours: drawing.colours ?? (Object.hasOwn(drawn, thing.is) ? null : personLook({ icon: thing.is, label: thing.label ?? thing.id })) } : null;
}

/**
 * Who and what was in a reel (`raw`, as play.json has it), each as it was drawn there: { rows, colours }, in the order they
 * came on, those in the most scenes where there is not room for all. Not Reelie, who is there anyway, nor an outline of
 * nobody in particular ("You").
 */
export function castOf(raw) {
  const drawn = raw?.drawings ?? {}, scenes = raw?.scenes ?? [], cast = new Map();
  samePeople(scenes.map((scene) => scene.picture), scenes.map((scene) => scene.say ?? scene.caption)).forEach((picture) => {
    for (const thing of thingsIn(picture)) {
      if (!thing?.is || ['reelie', 'person', ...SIGNS].includes(thing.is)) continue;
      const who = thing.known ? `someone ${thing.known.as}` : thing.is, known = cast.get(who);
      if (known) { known.scenes++; continue; }
      const drawing = dressed(thing, drawn);
      if (drawing) cast.set(who, { ...drawing, scenes: 1 });
    }
  });
  const all = [...cast.values()], most = new Set(rowOf([...all].sort((a, b) => b.scenes - a.scenes)).row.map(({ rows }) => rows));
  return all.filter(({ rows }) => most.has(rows));
}

/** Draws the end, `t` seconds after the last scene, onto pixel kit `px`: `cast` (castOf), and `words`, what it taught, where it says. */
export function paintBow(px, { t = 0, cast = [], words = '', still = false, ask = false }) {
  const { W, H, EASE, clamp } = px, at = still ? BOW_LASTS + (ask ? PART_S : 0) : t;
  // and where they ask what is next, the answer goes up, the stage down, and they part: Reelie to one side, the rest to the other
  const part = ask ? EASE.inOut(clamp((at - BOW_LASTS) / PART_S, 0, 1)) : 0;
  const stage = words ? Math.round(px.lerp(STAGE, LOW_STAGE, part)) : LOW_STAGE;
  px.sky('#0b1220', '#24476b');
  px.stars(still ? 3 : t);
  px.rect('#0b1220', 0, stage, W, H - stage);
  if (words) {
    const { size, lines } = skyWords(px, words), [x0, y0, w, h] = SKY_ROOM, top = y0 + Math.round((h - lines.length * (size - 1)) / 2) - Math.round(part * 100);
    lines.forEach((line, j) => px.text(line, x0 + w / 2, top + j * (size - 1), size, '#fdf6e3', 'center', '#141b2d'));
  }
  const { row, wide } = rowOf(cast, words ? undefined : LOW_ROOM), begin = 0.3, all = begin + (row.length + 1) * EVERY_S + ON_S;
  // they come on from the right one behind the other, and then all bow at once
  const come = (i) => EASE.out(clamp((at - begin - i * EVERY_S) / ON_S, 0, 1));
  const bow = clamp((at - all) / BOW_S, 0, 1), dip = Math.round(5 * Math.sin(bow * Math.PI));
  const hop = (i, k) => (k > 0 && k < 1 ? Math.abs(Math.round(3 * Math.sin(k * Math.PI * 3 + i))) : 0);
  let along = Math.round((W - wide) / 2);
  // each to its place on the other side, as far right as there is room; whoever has none walks off
  let place = Math.max(ASK_LEFT + REELIE_W + 6, ASK_RIGHT - (wide - REELIE_W - 6));
  stand(px, Math.round(px.lerp(px.lerp(W + 10, along, come(0)), ASK_LEFT, part)), stage - hop(0, come(0)) + Math.round(dip / 2), at, { still: still || bow > 0, look: bow > 0 && bow < 1 ? [0, 1] : [0, 0] });
  along += REELIE_W + 6;
  row.forEach((thing, i) => {
    const k = come(i + 1), to = place + thing.w > ASK_RIGHT + 4 ? W + 10 : place, x = Math.round(px.lerp(px.lerp(W + 10, along, k), to, part));
    place += thing.w + 6;
    if (k > 0) {
      // a bow: everything above its feet comes down, a pixel of its own at a time, as deep as it is tall
      const cut = Math.min(dip >> 1, Math.floor(thing.rows.length / 4)), rows = cut ? [...thing.rows.slice(0, thing.rows.length >> 1), ...thing.rows.slice((thing.rows.length >> 1) + cut)] : thing.rows;
      px.sprite(rows, x, stage - rows.length * 2 - hop(i + 1, k), 2, false, thing.colours);
    }
    along += thing.w + 6;
  });
  px.rect('#ffcc4d', 0, stage, W, 2);
}

/** Where, from the left of the picture (0 to 1), the middle of whoever asks the second question is: the first after Reelie, or Reelie. */
export function secondAsks(cast) {
  const { row, wide } = rowOf(cast);
  return row.length ? (Math.max(ASK_LEFT + REELIE_W + 6, ASK_RIGHT - (wide - REELIE_W - 6)) + row[0].w / 2) / 320 : null;
}
