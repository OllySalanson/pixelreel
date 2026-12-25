#!/usr/bin/env node
// Packs the Claude skill: npm run skill writes skill/pixel-reel.zip, ready to upload in Claude
// (Customize > Skills), and the same files into plugins/pixel-reel/skills/pixel-reel/, for the
// Claude Code plugin this repository offers as a marketplace (.claude-plugin/marketplace.json).
// The skill holds the hand-written SKILL.md and example.json from skill/pixel-reel/, stage.md
// (every field of a stage picture, written here from the library so it never drifts), the
// player as a one-file page with a gap for the reel (template.html), and make-page.mjs, which
// checks a reel.json with the player's own checks and fills the gap. Both copies are
// committed, so a test fails until they are remade after the player changes.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { QUIET } from '../src/grave.js';
import { ICONS } from '../src/icons.js';
import { ONLY, PEOPLE, THING_GROUPS, THINGS, WEARS } from '../src/library.js';
import { HAIRS, SKINS } from '../src/pictures.js';
import { DRAWN_MAX, LINES, LIQUIDS, MARKS, MOVES, OWN_MAX, PLACES, SPOTS, STAGE_MAX, STAINS, WEATHER } from '../src/stage.js';
import { bundle } from './bundle.mjs';
import { pageHtml } from './page.mjs';
import { zip } from './zip.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL_ZIP = join(ROOT, 'skill', 'pixel-reel.zip');
/** Where the Claude Code plugin keeps the same skill, unzipped. */
export const PLUGIN_SKILL = join(ROOT, 'plugins', 'pixel-reel', 'skills');
/** Where the reel goes in template.html. */
export const GAP = 'PIXELREEL_REEL_HERE';

const MAKE_PAGE = `#!/usr/bin/env node
// Checks a pixel reel and makes it into one web page: node make-page.mjs reel.json [page.html]
// Made by npm run skill in the pixelreel project from the player's own checks: do not edit.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
`;

const RUN = `const { parseReelJson, sameTwice } = __m['format.js'];
const { clockTime, narrationMs, timeline } = __m['timing.js'];
const [input, output] = process.argv.slice(2);
if (!input) {
  console.error('Usage: node make-page.mjs reel.json [page.html]');
  process.exit(2);
}
/** Stops with plain words, not a stack trace, when a file cannot be read or written. */
const stop = (words) => { console.error(words); process.exit(1); };
let text;
try {
  text = readFileSync(input, 'utf8');
} catch (err) {
  stop(err.code === 'ENOENT' ? 'There is no file at ' + input + '. Write the reel there first, or give its path.' : 'Could not read ' + input + ': ' + err.message);
}
let reel;
try {
  reel = parseReelJson(text);
} catch (err) {
  if (!err.problems) throw err;
  stop('This reel has problems. Fix them all, then run this again:\\n- ' + err.problems.join('\\n- '));
}
// such a page would play, but whoever wrote the reel is here to mend it
const slips = sameTwice(JSON.parse(text));
if (slips.length) stop('This reel has problems. Fix them all, then run this again:\\n- ' + slips.join('\\n- '));
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const reelJson = JSON.stringify(JSON.parse(text)).replace(/</g, '\\\\u003c');
const template = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'template.html'), 'utf8');
const page = template
  .replace(/<title>[^<]*<\\/title>/, () => '<title>' + escapeHtml(reel.title) + ' - pixelreel</title>')
  .replace('${GAP}', () => reelJson);
const out = output || basename(input).replace(/\\.json$/i, '') + '.html';
try {
  writeFileSync(out, page);
} catch (err) {
  stop(err.code === 'ENOENT' ? 'There is no folder for ' + out + '. Make the folder first, or write the page somewhere that is there.' : 'Could not write ' + out + ': ' + err.message);
}
const length = timeline(reel.scenes.map((s) => narrationMs(s, null))).total;
console.log('Wrote ' + out + ': "' + reel.title + '", ' + reel.scenes.length + (reel.scenes.length === 1 ? ' scene' : ' scenes') + ', about ' + clockTime(length) + '.');
`;

/**
 * stage.md: every field of a stage picture, from the library itself. A skill cannot reach the
 * repository's docs (Claude often has no internet where it runs one), so all it needs is here.
 */
export function stageGuide() {
  const code = (names) => names.map((n) => `\`${n}\``).join(', ');
  return [
    '# The stage',
    '',
    'A `stage` picture shows something happening, not a sign for it: a place, the people and things in it, and moves between them. For each scene ask what is happening, and show that.',
    '',
    '```json',
    '{ "type": "stage", "place": "street",',
    '  "things": [{ "id": "home", "is": "house", "spot": "left", "label": "Your home" }, { "id": "bank", "is": "bank", "spot": "right", "label": "The bank" }],',
    '  "moves": [{ "do": "send", "what": "letter", "from": "bank", "to": "home" }, { "do": "pile", "on": "bank", "count": 5 }] }',
    '```',
    '',
    '## place',
    '',
    ...Object.entries(PLACES).map(([name, says]) => `- \`${name}\`: ${says}`),
    '',
    '## things',
    '',
    `1 to ${STAGE_MAX.things}, each \`{ "id", "is", "spot" }\`: \`id\` is a short name of its own, for the moves; \`spot\` is one of ${code(Object.keys(SPOTS))}, one thing to a spot on the ground, and one more in the air above it with \`"up": true\` (a cloud, a plane). Optional: \`label\` (${STAGE_MAX.label} words at most, under it), \`"size": "big"\` (needs the spots either side clear, and not at either end), \`"flip": true\` to face the other way and \`stain\` (${code(Object.keys(STAINS))}), a patch of it on the thing.`,
    '',
    `\`is\` is \`reelie\` (the film reel who presents Pixel Reel: only ever Reelie, at the side), a person, a thing from the library below, or any icon from SKILL.md.`,
    '',
    `People: ${code(Object.keys(PEOPLE))} (\`person\` is an outline: anyone at all). A person takes \`skin\` (${code(Object.keys(SKINS))}), \`hair\` (${code(Object.keys(HAIRS))}) and \`wears\`, which says what they do: ${Object.entries(WEARS).filter(([, w]) => w).map(([name, w]) => `\`${name}\` (${w.says})`).join(', ')}. Set skin and hair only from what you were told; left out, each person gets a look of their own, the same in every scene for the same label.`,
    '',
    'The library, by what things are about:',
    '',
    ...Object.entries(THING_GROUPS).map(([group, names]) => `- **${group}:** ${names.map((n) => (ONLY[n] ? `\`${n}\` (${ONLY[n]})` : `\`${n}\``)).join(', ')}`),
    '',
    `A thing with a note is only that: a computer keyboard, the letter A or a ship's mast is not in the library. If nothing there is the thing, draw your own: \`rows\` (and \`colours\`) instead of \`is\`, as a sprite's, at most ${OWN_MAX.cols} across and ${OWN_MAX.rows} down, outlined in \`k\`.`,
    '',
    `A drawing of your own that more than one scene needs, or that a move sends, is drawn once: put it in the reel's \`"drawings"\`, beside \`"scenes"\`, as \`{ "bee": { "rows": [...], "colours": { ... } } }\` (a name in small letters, numbers and dashes; at most ${DRAWN_MAX.cols} across and ${DRAWN_MAX.rows} down), then name it in \`is\` or \`what\`.`,
    '',
    '## moves',
    '',
    `1 to ${STAGE_MAX.moves}, in the order they happen, each \`{ "do", ... }\`:`,
    '',
    ...Object.entries(MOVES).map(([name, m]) => `- \`${name}\` (${code(m.needs)}): ${m.says}.`),
    '',
    `\`who\`, \`on\` and \`from\` are a thing's \`id\`; \`to\` is a thing's \`id\` (a spot for \`walk\`, a number for \`count\`, 0 to 1 for \`meter\`); \`what\` is a thing from the library, an icon or one of the reel's \`drawings\` (or, for \`fall\`, ${code(Object.keys(WEATHER))}, drawn as the weather; for \`pour\`, ${code(Object.keys(LIQUIDS))}; for \`eat\` and \`put\`, the \`id\` of a thing on the stage; for \`join\`, ${code(Object.keys(LINES))}; for \`change\`, a person); \`with\` is ${code(MARKS)}.`,
    '',
    'The moves come one after another. To land one on the words, give it `at`: the seconds into the scene when it happens.',
    '',
    '## a grave reel',
    '',
    `Where the reel is \`"tone": "grave"\`, these are drawn, quietly: people, as grey figures, and ${code([...QUIET].filter((name) => Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name)))}, a drawing of your own called one of ${code([...QUIET].filter((name) => !Object.hasOwn(THINGS, name) && !Object.hasOwn(ICONS, name)))}, or a map of somewhere (\`map-of-wales\`). Anything else is its label alone, so put one to three of these in a scene, each with a label that says something.`,
    ''
  ].join('\n');
}

/** The skill's files, in the order they go in the ZIP. */
export function skillFiles() {
  const own = (name) => readFileSync(join(ROOT, 'skill', 'pixel-reel', name), 'utf8');
  const script = bundle([join(ROOT, 'src', 'format.js'), join(ROOT, 'src', 'timing.js')], { run: RUN });
  return [
    { name: 'pixel-reel/', data: '' },
    { name: 'pixel-reel/SKILL.md', data: own('SKILL.md') },
    { name: 'pixel-reel/example.json', data: own('example.json') },
    { name: 'pixel-reel/stage.md', data: stageGuide() },
    { name: 'pixel-reel/make-page.mjs', data: MAKE_PAGE + script },
    { name: 'pixel-reel/template.html', data: pageHtml({ reelJson: GAP }) }
  ];
}

export const skillZip = () => zip(skillFiles());

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bytes = skillZip();
  writeFileSync(SKILL_ZIP, bytes);
  for (const { name, data } of skillFiles()) {
    if (name.endsWith('/')) mkdirSync(join(PLUGIN_SKILL, name), { recursive: true });
    else writeFileSync(join(PLUGIN_SKILL, name), data);
  }
  console.log(`Wrote skill/pixel-reel.zip (${Math.round(bytes.length / 1024)} KB), to upload in Claude (Customize > Skills),`);
  console.log('and plugins/pixel-reel/skills/pixel-reel/, the Claude Code plugin.');
}
