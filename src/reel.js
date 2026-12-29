// Checks a reel (the object a reel.js file exports) and fills in its defaults.
// Pure: no DOM, so the same checks run in the browser, in the tools and in the tests.
import { REAL_MAX, TONES, calmPicture, drawsNobody, greyItem, moods, mourned, namesOf, nobodyIn, quiet, quietPicture, toldBy } from './grave.js';
import { drawPicture, pictureProblems, samePeople } from './pictures.js';
import { seenFor, withNames } from './said.js';
import { arrivals, carriedOn, drawingsProblems, openingStage, stillSo } from './stage.js';
import { TRANSITIONS } from './transitions.js';
import { LANG_CODES, languageNamed } from './words.js';

/** A reel name doubles as its folder name under reels/, so keep it URL- and file-safe. */
export const REEL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

export class ReelError extends Error {
  constructor(problems) {
    super('This reel has problems:\n- ' + problems.join('\n- '));
    this.name = 'ReelError';
    this.problems = problems;
  }
}

/** How captions appear: all at once, or typed out as the narrator speaks. */
export const CAPTION_STYLES = ['plain', 'typewriter'];

/** The languages a reel can say it is written in: the ones the player has its own words for (words.js). */
export const LANGUAGES = Object.keys(LANG_CODES);

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const oneOf = (list) => list.map((v) => `'${v}'`).join(', ');

/**
 * Returns a clean copy of `raw`:
 *   { title, intro, note, transition, captions, language, images: { name: url },
 *     scenes: [{ title, caption, say, draw, transition, captions }] }
 * `raw.drawings` are drawings of the reel's own by name ({ bee: { rows, colours } }), for its
 * stages to use where the library has none: each scene's draw has them to hand.
 * `base` is put in front of relative image paths (the reel's folder, for example
 * "reels/my-reel/"). `you`, if whoever is watching has said how they look, draws the person a stage calls
 * You as them (samePeople, pictures.js). Throws a ReelError listing every problem found, not just the first.
 */
export function normalizeReel(raw, { base = '', you = null, as = null } = {}) {
  const problems = [];
  if (!raw || typeof raw !== 'object') throw new ReelError(['the reel file must export an object (export default { ... })']);

  if (!isText(raw.title)) problems.push('title: give the reel a title');
  for (const key of ['intro', 'note']) {
    if (raw[key] !== undefined && typeof raw[key] !== 'string') problems.push(`${key}: must be text`);
  }
  const transition = raw.transition ?? 'cut', captions = raw.captions ?? 'plain';
  if (!TRANSITIONS.includes(transition)) problems.push(`transition: must be one of ${oneOf(TRANSITIONS)}`);
  if (!CAPTION_STYLES.includes(captions)) problems.push(`captions: must be one of ${oneOf(CAPTION_STYLES)}`);
  const language = languageNamed(raw.language);   // French, fr or fr-FR are french
  if (language !== undefined && !LANGUAGES.includes(language)) problems.push(`language: must be one of ${oneOf(LANGUAGES)}; leave it out for any other language`);
  if (raw.tone !== undefined && !TONES.includes(raw.tone)) problems.push(`tone: must be one of ${oneOf(TONES)}`);
  if (raw.real !== undefined && !(Array.isArray(raw.real) && raw.real.length <= REAL_MAX.count && raw.real.every((name) => isText(name) && name.length <= REAL_MAX.letters))) problems.push(`real: must be a list of up to ${REAL_MAX.count} names, such as ["Rosa Parks"]`);

  const images = {};
  if (raw.images !== undefined) {
    if (!raw.images || typeof raw.images !== 'object' || Array.isArray(raw.images)) {
      problems.push('images: must be an object of { name: "path/to/picture.png" }');
    } else {
      for (const [name, src] of Object.entries(raw.images)) {
        if (!isText(src)) { problems.push(`images.${name}: must be a path to a picture`); continue; }
        images[name] = /^([a-z][a-z0-9+.-]*:|\/)/i.test(src) ? src : base + src;
      }
    }
  }

  // the reel's own drawings: a stage may name only those that can be drawn
  const drawn = {};
  if (raw.drawings !== undefined) {
    const wrong = drawingsProblems(raw.drawings);
    problems.push(...wrong);
    if (!wrong.length) Object.assign(drawn, raw.drawings);
  }

  const scenes = [], shown = [];   // each scene's picture as it is drawn, once the whole reel is known to be right
  if (!Array.isArray(raw.scenes) || raw.scenes.length === 0) {
    problems.push('scenes: give the reel at least one scene');
  } else {
    raw.scenes.forEach((s, i) => {
      const where = `scene ${i + 1}`;
      if (!s || typeof s !== 'object') { problems.push(`${where}: must be an object`); return; }
      if (!isText(s.title)) problems.push(`${where}: needs a title`);
      if (!isText(s.caption)) problems.push(`${where}: needs a caption`);
      if (s.say !== undefined && !isText(s.say)) problems.push(`${where}: say must be text (or leave it out to read the caption)`);
      if (s.draw !== undefined && typeof s.draw !== 'function') problems.push(`${where}: draw must be a function draw(t, px)`);
      if (s.transition !== undefined && !TRANSITIONS.includes(s.transition)) problems.push(`${where}: transition must be one of ${oneOf(TRANSITIONS)}`);
      if (s.captions !== undefined && !CAPTION_STYLES.includes(s.captions)) problems.push(`${where}: captions must be one of ${oneOf(CAPTION_STYLES)}`);
      let draw = typeof s.draw === 'function' ? s.draw : defaultDraw;
      if (s.picture !== undefined) {
        const wrong = s.draw !== undefined ? ['give it draw or picture, not both'] : pictureProblems(s.picture, Object.keys(images), drawn);
        for (const p of wrong) problems.push(`${where}: ${p}`);
        if (!wrong.length) draw = (t, px) => drawPicture(shown[i], t, px, drawn);
      }
      scenes.push({
        title: s.title,
        caption: s.caption,
        say: isText(s.say) ? s.say.trim() : String(s.caption ?? '').trim(),
        draw,
        transition: s.transition ?? transition,
        captions: s.captions ?? captions
      });
    });
  }

  if (problems.length) throw new ReelError(problems);
  // what tells of people's deaths is told with quiet pictures, which come and go in a slow fade (grave.js); a scene drawn by hand is left as it is
  const all = as ?? moods(raw), mood = all.map((is, i) => (raw.scenes[i].draw === undefined ? is : null)), grave = mood.map((is) => is === 'grave'), whole = grave.every(Boolean);
  grave.forEach((is, i) => {
    if (!is) return;
    const q = quietPicture(raw.scenes[i], drawn, !drawsNobody(raw), whole ? null : mourned(raw, raw.scenes[i]));
    Object.assign(scenes[i], { draw: (t, px) => quiet(t, px, q), transition: 'fade', captions: 'plain' });
  });
  const opening = openingOf(raw, all), over = opening?.type === 'title' ? opening.over : null, told = toldBy(all);
  // the place the title is drawn over is a scene like any other to the one after it: whoever is in bed in it is in bed still
  const [first, ...rest] = samePeople(picturesOf(raw, mood), raw.scenes.map((s) => s.say ?? s.caption), you, namesOf(raw), all.every(Boolean));
  const pictures = arrivals([first, ...stillSo([over ?? first, ...rest]).slice(1)], over ?? undefined).map((p, i) => withNames(p, scenes[i].say));
  const ends = pictures.map((p, i) => seenFor(p, scenes[i].say));
  // and each stage told how long it is seen, which stage it follows in the same place, and whether it is cut to from there, so how close that was is seen to become how close this is (stage.js)
  for (const [i, p] of carriedOn(pictures, ends, drawn).entries()) {
    const after = p?.type === 'stage' && !p.arrives ? shown[i - 1]?.type === 'stage' ? shown[i - 1] : over : null;
    shown.push(p?.type === 'stage' ? { ...p, lasts: ends[i], ...(after ? { after, glides: scenes[i].transition === 'cut' } : {}) } : p);
  }
  if (over) scenes[0].draw = (t, px) => drawPicture(opening, t, px, drawn);
  return {
    title: raw.title.trim(),
    intro: raw.intro ?? INTRO,
    note: raw.note ?? '',
    transition,
    captions,
    images,
    scenes,
    ...(language ? { language } : {}),   // only a reel that says: the player then speaks it too
    ...(told ? { told } : {}),   // told quietly, for what comes after it (the end of its film)
    // the kind of picture it opens on, so the big Play button can keep off a title's words
    opens: opening || grave[0] ? 'title' : raw.scenes[0].picture?.type ?? (typeof raw.scenes[0].draw === 'function' ? 'drawing' : 'card')
  };
}

/** Each scene's picture as it and its people are to be drawn, by its mood (moods in grave.js), but for the grave ones, which have quiet pictures of their own: nobody real has a look by chance. */
function picturesOf(raw, mood) {
  const named = namesOf(raw), nobody = drawsNobody(raw);
  return raw.scenes.map(({ picture }, i) => {
    if (mood[i] === 'grave') return undefined;
    const p = mood[i] ? calmPicture(nobody ? nobodyIn(picture) : picture) : picture;
    if (!p || typeof p !== 'object') return p;
    if (Array.isArray(p.items) && p.items.some((item) => item?.icon)) return { ...p, items: p.items.map((item) => greyItem(item, named)) };
    return p.bad && p.good ? { ...p, bad: greyItem(p.bad, named), good: greyItem(p.good, named) } : p;
  });
}

/**
 * The title a reel (one with nothing wrong with it) opens on, with the place it is drawn over if it has one (openingStage, stage.js),
 * or null if it opens on something else. A drawn answer with a title on it (drawn.js) is `over` its own picture.
 */
export function openingOf(raw, mood = moods(raw)) {
  if (mood[0] === 'grave') return null;   // it opens on a quiet picture (grave.js)
  const picture = raw.scenes[0]?.picture;
  if (picture?.type === 'drawn' && picture.title) return { ...picture, text: picture.title, over: true };
  if (picture?.type !== 'title') return null;
  // everybody in it as they are all through the reel: whoever is dressed for a job has a face from the first (samePeople)
  const seen = samePeople(picturesOf(raw, mood), raw.scenes.map((s) => s.say ?? s.caption), null, namesOf(raw), mood.every(Boolean));
  const over = openingStage(raw.scenes.map((s, i) => ({ ...s, picture: seen[i] })));
  return over ? { ...picture, over } : picture;
}

/** What a reel says before Play is pressed, unless it says its own. */
export const INTRO = 'Sound will start. Use Next and Back any time.';

/** What the player says instead while the sound is off, as on a page with no recordings: it must not promise sound. */
export const QUIET_INTRO = 'The sound is off. Turn it on to have it read aloud. Use Next and Back any time.';

/** A plain title card, for scenes that do not draw their own picture. */
export function defaultDraw(t, px, scene) {
  px.rect('#13203a', 0, 0, px.W, px.H);
  px.sign(scene ? scene.title.toUpperCase() : '', px.W / 2, px.H / 2 - 10, 16);
}

/**
 * Turns an audio manifest (written by npm run voices) into a lookup from a
 * scene's narration text to its clip. Clips are matched by their words, not their
 * position, so reordering scenes keeps their recordings, and a scene whose words have
 * changed since the last render has no clip (the browser's own voice reads it instead).
 */
export function clipLookup(manifest, base = '') {
  const byText = new Map();
  for (const c of manifest?.clips ?? []) {
    if (c && isText(c.text) && isText(c.file)) byText.set(c.text.trim(), { url: base + c.file, seconds: Number(c.seconds) || 0, ...(Array.isArray(c.said) ? { said: c.said } : {}) });
  }
  return (scene) => byText.get(scene.say) ?? null;
}
