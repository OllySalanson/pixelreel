// A reel as plain data: the reel.json format. It is the reel.js format without the code, so
// a reel can be written by a tool, an AI agent or a web service and played safely, since
// nothing in it ever runs. Every picture comes from the ready-made ones (pictures.js).
// Pure: no DOM, so the same checks run in the browser, in the tools and in the tests.
import { HAIRS, ICON_NAMES, PERSON_ICONS, personLook, PICTURES, SKINS, SPRITE_MAX, TABLE_MAX } from './pictures.js';
import { PALETTE } from './palette.js';
import { PEOPLE, THINGS, WEARS } from './library.js';
import { CAST, DRAWN_MAX, LINES, LIQUIDS, MARKS, MOVES, OWN_MAX, PLACE_SIZE, PLACES, SIZES, SPOTS, STAGE_MAX, STAINS, WEATHER } from './stage.js';
import { GOES, TOSSES_MAX, WAVES_MAX } from './demos.js';
import { DRAWN as ANSWER } from './drawn.js';
import { REAL_MAX, TONES } from './grave.js';
import { CAPTION_STYLES, LANGUAGES, normalizeReel, ReelError } from './reel.js';
import { TRANSITIONS } from './transitions.js';

/** The format a reel.json names in its "format" field. A new number means a change old readers cannot play. */
export const REEL_FORMAT = 'pixelreel/1';

const REEL_KEYS = ['format', 'title', 'intro', 'note', 'transition', 'captions', 'language', 'tone', 'real', 'images', 'drawings', 'scenes'];
const SCENE_KEYS = ['title', 'caption', 'say', 'picture', 'transition', 'captions'];

/** What each ready-made picture shows, for people and agents choosing one. */
export const PICTURE_NOTES = {
  title: 'A big title dropping in over a night sky, with a line typed underneath, over the first scene with a place of its own, or over the one whose number scene gives.',
  list: 'Items arriving one by one with a tick, or a number, every few seconds.',
  terminal: 'A terminal window. Lines starting with "$ " type out; the rest is output.',
  code: 'An editor that types out the code, with simple highlighting.',
  chat: 'Messages arriving with a typing indicator. The first sender sits on the left.',
  big: 'One big word or number on a paper card, punched in, with a line underneath: for the one number or word the reel turns on. Once in a reel is plenty.',
  image: "One of the reel's own images, named in images, slowly pushing in.",
  icons: 'One to four everyday icons dropping in one by one, each with a label underneath.',
  flow: 'One to four icons joined by arrows, arriving in turn: how one thing leads to the next.',
  compare: 'Two cards side by side: the one to avoid, with a cross, then the one to choose, with a tick.',
  table: 'A small table for things set out in rows and columns (a timetable, a bill, prices, dates): rows arrive one by one, the newest lit.',
  ways: 'Something going at one speed, leaving its track behind: straight up and down, or on a slant because what carries it (on) is moving too. Two side by side show that the longer way takes longer, with count as the times each has been up and down, and beat a thing that beats in time with it, such as a heart (beats times for each, if not once). Or away from something, and from something that chases it: both leave at one speed.',
  waves: 'Waves added to one another, one after the next: the newest above, and all of them together below, in which a pattern stands up that is in none of them alone (two notes, a beat, or [6, -6], where the second is upside down, for silence). With level, the first few stand side by side, a dot on the top of each, all on one line; with loud, one grows taller than the rest and drowns them out.',
  squeeze: 'A crowd of balls pushed through a tight place, three abreast and then one at a time, bumping the walls: a narrow pipe, a thin wire, two lanes into one. With hot, it heats up there until it glows; with back, they are pushed and pulled back, over and over, and get nowhere. label says what the tight place is.',
  tosses: 'One thing or the other, over and over: heads or tails, odd or even, a win or a loss. With from, up to 24 of them are tiles with a number on each, blue ones up and red ones down; with steps too, each stands where the last one left off, a step up or a step down, so they are seen to become the line. Without, up to 600 are a line that goes up a step or down a step for each, so it shows how far one gets ahead; two of them, with labels, set one against another, such as a real coin and something that only looks like one. With room, the part a fair coin nearly always keeps to is shaded behind each line, so one that is not chance is seen to break out of it.',
  sprite: 'Pixel art of your own from rows of palette letters, scaled up to fill the picture, with an optional label.',
  stage: 'Something happening: a place, a few things standing in it, and moves between them (a letter flies, a barrier rises, coins pile up), each as the narrator says it.',
  drawn: 'One big picture that fills the frame and changes from moment to moment as its line is read, every cell of it given. Made by a program that draws, not written by hand.'
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Every place in `value` that holds code (a function), as paths such as "scenes[2].draw". */
function codePaths(value, path = '', found = []) {
  if (typeof value === 'function') found.push(path);
  else if (Array.isArray(value)) value.forEach((v, i) => codePaths(v, `${path}[${i}]`, found));
  else if (isPlainObject(value)) for (const [key, v] of Object.entries(value)) codePaths(v, path ? `${path}.${key}` : key, found);
  return found;
}

/**
 * Everything that makes `raw` not a reel.json in its own right, beyond the checks every reel
 * gets: the format it names, fields it does not know, and code. Empty when it is fine.
 */
function dataProblems(raw) {
  const problems = [];
  if (raw.format === undefined) problems.push(`format: say which format this is, "format": "${REEL_FORMAT}"`);
  else if (raw.format !== REEL_FORMAT) problems.push(`format: this player reads "${REEL_FORMAT}", not ${JSON.stringify(raw.format)}`);
  for (const key of Object.keys(raw)) {
    if (!REEL_KEYS.includes(key)) problems.push(`${key}: a reel has ${REEL_KEYS.join(', ')}, not ${key}`);
  }
  if (Array.isArray(raw.scenes)) {
    raw.scenes.forEach((s, i) => {
      if (!isPlainObject(s)) return;
      for (const key of Object.keys(s)) {
        if (key === 'draw') problems.push(`scene ${i + 1}: draw is code, which a reel.json cannot hold; give the scene a picture instead`);
        else if (!SCENE_KEYS.includes(key)) problems.push(`scene ${i + 1}: a scene has ${SCENE_KEYS.join(', ')}, not ${key}`);
      }
    });
  }
  for (const path of codePaths(raw)) {
    if (!/^scenes\[\d+\]\.draw$/.test(path)) problems.push(`${path}: a reel.json holds data only, not code`);
  }
  return problems;
}

/**
 * Each compare in a reel.json (already parsed) whose two cards show the same picture, as plain sentences: "Two folders"
 * beside "One folder", one sheet of paper on both, compares nothing (programmers F9, 23 Dec 2026). Two of one person icon
 * differ where their skin or hair does. Not part of the format, so a reel made with one plays: it is for whoever writes a
 * reel or looks it over, who can still change it.
 */
export function sameTwice(raw) {
  return (Array.isArray(raw?.scenes) ? raw.scenes : []).flatMap((scene, i) => {
    const { type, bad, good } = scene?.picture ?? {};
    if (type !== 'compare' || !bad?.icon || bad.icon !== good?.icon) return [];
    if (JSON.stringify(personLook(bad, 0)) !== JSON.stringify(personLook(good, 1))) return [];
    const table = JSON.stringify({ type: 'table', columns: ['Not this', 'This'], rows: [[bad.label, good.label]] });
    return [`scene ${i + 1}: both cards of the compare show the same picture (${bad.icon}), so it compares nothing. Give each card an icon that pictures its own label. Where there is no such icon, do not make another stand for it: use a stage with what each side has on it, or a table with a heading for each side in the reel's own language ("Before" and "After" only where one became the other; ${TABLE_MAX.cell} letters at most in each), such as ${table}`];
  });
}

/**
 * Checks a reel.json (already parsed) and returns it ready to play, exactly as normalizeReel
 * does for a reel.js, with whoever is watching drawn as `you` has them, and each scene told as `as` says (moods in grave.js), where that is known. Throws a ReelError listing every problem found, not just the first.
 */
export function reelFromData(raw, { base = '', you = null, as = null } = {}) {
  if (!isPlainObject(raw)) {
    throw new ReelError([`a reel.json must be one object, such as { "format": "${REEL_FORMAT}", "title": "Tea", "scenes": [ ... ] }`]);
  }
  const problems = dataProblems(raw);
  // Only the fields a reel.json may have go on to the usual checks, so nothing is said twice.
  const scenes = Array.isArray(raw.scenes)
    ? raw.scenes.map((s) => (isPlainObject(s) ? Object.fromEntries(SCENE_KEYS.filter((k) => k in s).map((k) => [k, s[k]])) : s))
    : raw.scenes;
  try {
    const reel = normalizeReel({ ...raw, scenes }, { base, you, as });
    if (!problems.length) return reel;
  } catch (err) {
    if (!(err instanceof ReelError)) throw err;
    problems.push(...err.problems);
  }
  throw new ReelError(problems);
}

/** Reads the text of a reel.json and checks it. Throws a ReelError if it is not JSON or not a reel. */
export function parseReelJson(text, options) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    throw new ReelError([`this is not valid JSON: ${err.message}`]);
  }
  return reelFromData(raw, options);
}

const TEXT = { type: 'string', pattern: '\\S' };
/** How a person icon looks; only woman, man, girl, boy and baby take them (reelFromData checks). */
const LOOK_SCHEMAS = {
  skin: { enum: Object.keys(SKINS), description: `For a ${PERSON_ICONS.join(', ')}: their skin. Leave it out when you do not know, and they get a look of their own.` },
  hair: { enum: Object.keys(HAIRS), description: `For a ${PERSON_ICONS.join(', ')}: their hair. Leave it out when you do not know.` }
};
const KIND_SCHEMAS = {
  text: TEXT,
  list: { type: 'array', minItems: 1, items: { type: 'string' } },
  messages: {
    type: 'array',
    minItems: 1,
    items: { type: 'object', additionalProperties: false, required: ['from', 'text'], properties: { from: TEXT, text: TEXT } }
  },
  number: { type: 'number', minimum: 0, description: 'Seconds.' },
  times: { type: 'array', minItems: 1, items: { type: 'number', minimum: 0 }, description: 'When each one arrives, in seconds into the scene, instead of one every so often; set from the voice when it is recorded.' },
  flag: { type: 'boolean' },
  image: { type: 'string', description: "The name of one of the reel's images." },
  item: {
    type: 'object',
    additionalProperties: false,
    required: ['icon', 'label'],
    properties: { icon: { enum: ICON_NAMES }, label: TEXT, ...LOOK_SCHEMAS }
  },
  items: {
    type: 'array',
    minItems: 1,
    maxItems: 4,
    items: { type: 'object', additionalProperties: false, required: ['icon'], properties: { icon: { enum: ICON_NAMES }, label: TEXT, ...LOOK_SCHEMAS } }
  },
  cells: {
    type: 'array',
    minItems: 1,
    maxItems: TABLE_MAX.rows,
    items: { type: 'array', minItems: TABLE_MAX.minCols, maxItems: TABLE_MAX.cols, items: { ...TEXT, maxLength: TABLE_MAX.cell } },
    description: 'The rows of the table, each a list of short cells, every row with the same number: a word or two, a time, an amount. Such as [["High Street", "9:05"], ["Station", "9:20"]].'
  },
  ways: {
    type: 'array',
    minItems: 1,
    maxItems: 2,
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['go'],
      properties: {
        go: { enum: Object.keys(GOES), description: `${Object.entries(GOES).map(([name, says]) => `${name}: ${says}`).join('. ')}.` },
        label: { ...TEXT, description: 'A few words: where it is, or what it is.' },
        on: { type: 'string', description: 'What carries it along, such as a train: a thing in the library, an icon, or one of the reel\'s own drawings.' }
      }
    }
  },
  waves: { type: 'array', minItems: 1, maxItems: WAVES_MAX, items: { type: 'number', minimum: -120, maximum: 120 }, description: 'How many times each wave goes up and down across the picture, such as [4, 5]; one below nought is upside down.' },
  tosses: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'string', pattern: `^[ud]{1,${TOSSES_MAX}}$` }, description: 'Each run of tosses as letters, u for up and blue, d for down and red, such as ["udduud"]. They must be the real ones, worked out, never made up to look right.' },
  tones: { type: 'array', minItems: 1, maxItems: ANSWER.colours, items: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }, description: 'The colours it is drawn in, each known in its moments by its place here.' },
  moments: { type: 'array', minItems: 1, maxItems: ANSWER.moments, items: { type: 'string' }, description: `The picture at each moment, evenly over its line: ${ANSWER.cols} by ${ANSWER.rows} cells for the first, and for each after it what has changed. src/drawn.js says how they are written.` },
  marks: {
    type: 'array',
    maxItems: ANSWER.labels,
    description: 'The words that name what is in it, each beside the thing it names.',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['text', 'x', 'y'],
      properties: {
        text: { ...TEXT, maxLength: ANSWER.letters },
        x: { type: 'number', minimum: 0, exclusiveMaximum: ANSWER.cols, description: 'The cell its middle is over, from the left.' },
        y: { type: 'number', minimum: 0, exclusiveMaximum: ANSWER.rows, description: 'And from the top.' },
        from: { type: 'number', minimum: 0, maximum: 1, description: 'How far through the line it comes: 0 is the start, 1 the end.' },
        to: { type: 'number', minimum: 0, maximum: 1, description: 'And how far through it goes.' }
      }
    }
  },
  whole: { type: 'integer', minimum: 0, maximum: 999 },
  wholes: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'integer', minimum: 0, maximum: 999 }, description: 'The numbers of the row whose windows are lit all along, for a wave to be set against, such as [5, 7, 11].' },
  heads: {
    type: 'array',
    minItems: TABLE_MAX.minCols,
    maxItems: TABLE_MAX.cols,
    items: { ...TEXT, maxLength: TABLE_MAX.cell },
    description: 'A heading for each column, such as ["Stop", "Time"].'
  },
  rows: {
    type: 'array',
    minItems: 1,
    maxItems: SPRITE_MAX.rows,
    items: { type: 'string', maxLength: SPRITE_MAX.cols },
    description: `Rows of pixels, one letter each: ${Object.keys(PALETTE).join(' ')} from the palette, a letter of your own from colours, or "." for see-through. Every row the same length.`
  },
  colours: {
    type: 'object',
    propertyNames: { pattern: '^[^. ]$' },
    additionalProperties: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
    description: 'Letters of your own for the rows, and the colours they stand for, such as { "h": "#6b3e2e" }.'
  }
};

/** The name of one of the reel's own drawings, as a schema: what a thing may be, or a move send, besides what the player has built in. */
const DRAWN = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,39}$', description: 'The name of one of the reel\'s own drawings (its "drawings").' };

/** The fields of a stage picture, as a schema: stage.js is the final word. */
const STAGE_SCHEMAS = {
  place: { anyOf: [{ enum: Object.keys(PLACES) }, DRAWN], description: `${Object.entries(PLACES).map(([name, says]) => `${name}: ${says}`).join(' ')} Or one of the reel's own drawings that is a place (${PLACE_SIZE.cols} by ${PLACE_SIZE.rows}).` },
  things: {
    type: 'array',
    minItems: 1,
    maxItems: STAGE_MAX.things,
    description: 'What stands on the stage, each in a spot of its own.',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'spot'],
      properties: {
        id: { ...TEXT, description: 'A short name of its own, for the moves to use.' },
        rows: { type: 'array', minItems: 1, maxItems: OWN_MAX.rows, items: { type: 'string', maxLength: OWN_MAX.cols }, description: `Instead of "is", for a thing the library does not have: your own drawing, rows of palette letters (as a sprite's), up to ${OWN_MAX.cols} by ${OWN_MAX.rows}, every row the same length.` },
        colours: KIND_SCHEMAS.colours,
        is: { anyOf: [{ enum: [...new Set([...CAST, ...Object.keys(PEOPLE), ...Object.keys(THINGS), ...ICON_NAMES])] }, DRAWN], description: `What it is: ${CAST.join(', ')} (the cast), a person, a thing in the library, an icon, or one of the reel's own drawings.` },
        spot: { enum: Object.keys(SPOTS), description: 'Where it stands, left to right.' },
        up: { type: 'boolean', description: 'True to have it in the air (a cloud, the sun, a plane), not on the ground.' },
        size: { enum: Object.keys(SIZES).filter((size) => size !== 'small'), description: 'medium unless said; a big thing needs the spots either side of it clear.' },
        label: { ...TEXT, description: `${STAGE_MAX.label} words at most.` },
        flip: { type: 'boolean', description: 'True to face it the other way.' },
        stain: { enum: Object.keys(STAINS), description: 'What it is stained with, from the start: a patch of it is drawn on the thing.' },
        wears: { enum: Object.keys(WEARS), description: `For a person: what they wear, which says what they do (${Object.entries(WEARS).filter(([, w]) => w).map(([name, w]) => `${name}: ${w.says}`).join('; ')}).` },
        skin: { ...LOOK_SCHEMAS.skin, description: 'For a person: their skin. Leave it out when you do not know, and they get a look of their own.' },
        hair: { ...LOOK_SCHEMAS.hair, description: 'For a person: their hair. Leave it out when you do not know.' }
      }
    }
  },
  moves: {
    type: 'array',
    minItems: 1,
    maxItems: STAGE_MAX.moves,
    description: 'What happens, in the order it happens.',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['do'],
      properties: {
        do: { enum: Object.keys(MOVES), description: Object.entries(MOVES).map(([name, m]) => `${name}: ${m.says} (takes ${m.needs.join(', ')})`).join('. ') },
        cue: { ...TEXT, description: 'The words the narrator says as it happens, so it happens then.' },
        at: { type: 'number', minimum: 0, description: 'Seconds into the scene; set from the voice when it is recorded.' },
        who: { type: 'string', description: 'The id of the thing that does it: arrives, says, walks, leaves, grows, breaks, shakes, cheers, fights, eats, changes and so on.' },
        on: { type: 'string', description: 'The id of the thing it happens on.' },
        from: { type: 'string', description: 'The id of the thing it starts from.' },
        to: { type: ['string', 'number'], description: 'The id of the thing it goes to; a spot for walk; a number for count, or 0 to 1 for meter.' },
        what: { anyOf: [{ enum: [...new Set([...Object.keys(THINGS), ...ICON_NAMES, ...Object.keys(WEATHER), ...Object.keys(LINES)])] }, DRAWN], description: `The thing that is sent, falls, rises, bursts out, is eaten or is put on another, or that a change turns its thing into: a thing in the library, an icon, or one of the reel's own drawings; or, for fall, rain, snow or confetti; for pour, ${Object.keys(LIQUIDS).join(', ')}; for eat, the id of a thing on the stage; for change, a person.` },
        wears: { enum: Object.keys(WEARS), description: 'For a change into a person: what they wear from then on, as a thing\'s "wears".' },
        label: { ...TEXT, description: `For a change: what the thing is called from then on, ${STAGE_MAX.label} words at most.` },
        count: { type: 'integer', minimum: 1, maximum: STAGE_MAX.coins, description: 'How many coins.' },
        with: { enum: MARKS, description: 'The badge.' },
        text: { ...TEXT, description: `What is said, ${STAGE_MAX.say} words at most.` },
        before: { type: 'string', description: 'Before a counted number, such as £.' },
        after: { type: 'string', description: 'After a counted number, such as " days".' },
        again: { type: 'boolean', description: 'True to do it again and again: send, shake, burst, eat or push.' }
      }
    }
  }
};

/**
 * The reel.json format as a JSON Schema (draft 2020-12), built from the ready-made pictures,
 * so it can never drift from what the player draws. Tools can hand it to an AI agent as the
 * shape to write. A few rules are beyond a schema (an image picture must name one of the
 * reel's images, a sprite's letters must be in the palette or its colours, a table's
 * rows must be as long as each other and not too wide to read, and a thing on a stage must
 * be built in or one of the reel's own drawings), so reelFromData stays the final word.
 */
export function reelSchema() {
  const pictures = Object.entries(PICTURES).map(([type, { fields }]) => {
    const properties = { type: { const: type } }, required = ['type'];
    for (const [key, want] of Object.entries(fields)) {
      properties[key] = type === 'stage' ? STAGE_SCHEMAS[key] : KIND_SCHEMAS[want.replace('?', '')];
      if (!want.endsWith('?')) required.push(key);
    }
    return { title: type, description: PICTURE_NOTES[type], type: 'object', additionalProperties: false, required, properties };
  });
  // a copy of its own each time: whoever asks may change theirs (the connector does, service/mcp.mjs) without changing anyone else's
  return structuredClone({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'pixelreel reel',
    description: 'A narrated pixel-art explainer: a list of scenes, each with a title, a caption, words to say and a ready-made picture.',
    type: 'object',
    additionalProperties: false,
    required: ['format', 'title', 'scenes'],
    properties: {
      format: { const: REEL_FORMAT },
      title: { ...TEXT, description: "The reel's name, shown above the player." },
      intro: { type: 'string', description: 'Shown before anyone presses Play.' },
      note: { type: 'string', description: 'Small print under the player.' },
      transition: { enum: TRANSITIONS, default: 'cut', description: 'How every scene enters, unless it says otherwise.' },
      captions: { enum: CAPTION_STYLES, default: 'plain', description: 'Captions all at once, or typed out as the narrator speaks.' },
      language: { enum: LANGUAGES, default: 'english', description: "The language the reel's words are written in. The player's own buttons and words are then in it too, and a browser reads it aloud in a voice of that language." },
      tone: {
        enum: TONES, default: 'plain',
        description: 'How it is to be told. "grave" for a genocide, slavery, a massacre, a famine, terror, a disaster or a death that people living now remember or may be grieving: still, quiet pictures only. "calm" for older deaths and wrongs, for a life with a great wrong in it that is remembered for what they did all the same, for a war or a quarrel between peoples that is still going on, and for what to do when somebody has died: its own pictures, with nothing ticked, cheered or joked in them. Leave it out for anything else.'
      },
      real: {
        type: 'array', maxItems: REAL_MAX.count, items: { type: 'string', minLength: 1, maxLength: REAL_MAX.letters },
        description: 'The labels in it that name somebody the world knows, who really lives or lived ("Rosa Parks", "King"). They are plain grey figures, unless they are given both their skin and their hair. Never anybody in somebody\'s own letter, family or work, and nobody made up: an empty list where the reel is about people like that and nobody else.'
      },
      images: {
        type: 'object',
        description: 'Pictures the scenes can show, as name: path or URL.',
        additionalProperties: { type: 'string', minLength: 1 }
      },
      drawings: {
        type: 'object',
        description: `Drawings of the reel's own, by name, for things the library does not have: a thing on a stage is one by naming it in "is", and a move sends one by naming it in "what". Draw each once here, and use it in every scene that needs it. A drawing exactly ${PLACE_SIZE.cols} by ${PLACE_SIZE.rows}, with nothing see-through, is a place instead: a stage is in it by naming it in "place" (${DRAWN_MAX.places} at most).`,
        maxProperties: DRAWN_MAX.count,
        propertyNames: { pattern: DRAWN.pattern },
        additionalProperties: {
          type: 'object',
          additionalProperties: false,
          required: ['rows'],
          properties: {
            rows: {
              anyOf: [
                { type: 'array', minItems: 1, maxItems: DRAWN_MAX.rows, items: { type: 'string', minLength: 1, maxLength: DRAWN_MAX.cols } },
                { type: 'array', minItems: PLACE_SIZE.rows, maxItems: PLACE_SIZE.rows, items: { type: 'string', minLength: PLACE_SIZE.cols, maxLength: PLACE_SIZE.cols, pattern: '^[^.]*$' } }
              ],
              description: `Rows of palette letters (as a sprite's), up to ${DRAWN_MAX.cols} by ${DRAWN_MAX.rows}, every row the same length, outlined in k; or for a place, exactly ${PLACE_SIZE.cols} by ${PLACE_SIZE.rows}, none of it see-through.`
            },
            colours: KIND_SCHEMAS.colours
          }
        }
      },
      scenes: { type: 'array', minItems: 1, items: { $ref: '#/$defs/scene' } }
    },
    $defs: {
      scene: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'caption'],
        properties: {
          title: { ...TEXT, description: 'The heading over the caption.' },
          caption: { ...TEXT, description: 'The words on screen. Short sentences read best.' },
          say: { ...TEXT, description: 'What the narrator says. Leave it out to read the caption aloud.' },
          picture: { $ref: '#/$defs/picture' },
          transition: { enum: TRANSITIONS, description: "How this scene enters, overriding the reel's." },
          captions: { enum: CAPTION_STYLES, description: "Overrides the reel's caption style." }
        }
      },
      picture: { description: 'A ready-made picture. Leave it out for a plain title card.', oneOf: pictures }
    }
  });
}
