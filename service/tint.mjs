// A thing in another colour: a change into the same thing by a colour's name ("banana" into "brown banana", "leaf"
// into "yellow leaf") is that thing's own drawing with its colours changed, made here, in the reel's own drawings, for
// nothing. The bank had no yellow leaf, so until 23 Dec 2026 the matcher (match.mjs) gave the leaf back, and it turned into what it was.
import { PALETTE } from '../src/palette.js';

/** The colours a thing can go, each from the palette or beside it. */
export const TINTS = {
  red: '#d63a3a', orange: '#ff8c2a', yellow: '#ffcc4d', green: '#3fa34d', blue: '#2f6fd6', purple: '#8e5bd6', pink: '#f08bb4',
  brown: '#8a5730', black: '#3a3a45', grey: '#96a0ab', white: '#f4efe2'
};
/** Other words for them, as a writer names a thing. */
const ALSO = { gray: 'grey', silver: 'grey', golden: 'yellow', gold: 'yellow', violet: 'purple', scarlet: 'red', crimson: 'red', reddish: 'red', rusty: 'brown', rusted: 'brown', browned: 'brown', blackened: 'black', ...Object.fromEntries(Object.keys(TINTS).map((name) => [`${name}ish`, name])) };
/** Words that only say how much of a colour. */
const SHADED = new Set(['dark', 'light', 'pale', 'bright', 'deep', 'dull']);

/** A thing's name by its colour: { colour (one of TINTS), word (as it was written), rest (its name without it) }, or null for a name with no colour in it, or nothing else. */
export function colourIn(name) {
  if (typeof name !== 'string') return null;
  const words = name.toLowerCase().split(/[^a-z0-9']+/).filter(Boolean), colourOf = (word) => (Object.hasOwn(TINTS, word) ? word : Object.hasOwn(ALSO, word) ? ALSO[word] : null);
  const word = words.findLast(colourOf), rest = words.filter((one) => !colourOf(one) && !SHADED.has(one)).join(' ');
  return word && rest ? { colour: colourOf(word), word, rest } : null;
}

/** A colour written #rgb or #rrggbb as { h: hue (0 to 360), s: saturation, l: lightness, much: how much colour is in it } (0 to 1), or null for one written another way. */
function seen(colour) {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(colour)?.[1];
  if (!hex) return null;
  const [r, g, b] = (hex.length === 3 ? [...hex].map((c) => c + c) : hex.match(/../g)).map((two) => parseInt(two, 16) / 255);
  const max = Math.max(r, g, b), much = max - Math.min(r, g, b), l = max - much / 2;
  const h = much === 0 ? 0 : max === r ? ((g - b) / much + 6) % 6 : max === g ? (b - r) / much + 2 : (r - g) / much + 4;
  return { h: h * 60, s: much === 0 ? 0 : much / (1 - Math.abs(2 * l - 1)), l, much };
}

/** And back, as #rrggbb. */
const hexOf = ({ h, s, l }) => `#${[0, 8, 4].map((n) => {
  const k = (n + h / 30) % 12;
  return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
}).join('')}`;

/** The darkest a letter may be and be more than the outline; the least colour in one that is coloured, and not white, cream or steel; how far apart, in hue, two shades of one colour may be. */
const OUTLINE = 0.16, COLOURED = 0.17, SHADES = 25;

/**
 * Drawing `{ rows, colours }` gone `colour` (one of TINTS), or null where nothing on it could: the letters of the colour there is
 * most of, with its lighter and darker shades, take the new one's, as much lighter or darker than each other as they
 * were. Its outline and whatever else is on it (a cherry's stalk, the branch a chameleon is on) stay as they are.
 */
export function tinted({ rows, colours }, colour) {
  const count = new Map();
  for (const row of rows) for (const ch of row) if (ch !== '.' && ch !== ' ') count.set(ch, (count.get(ch) ?? 0) + 1);
  const letters = [...count].map(([ch, n]) => ({ ch, n, ...seen(colours?.[ch] ?? PALETTE[ch] ?? ch) })).filter(({ l }) => l >= OUTLINE);
  const bright = letters.filter(({ much }) => much >= COLOURED), apart = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)), many = (some) => some.reduce((sum, { n }) => sum + n, 0);
  const goes = [...bright.map((one) => bright.filter(({ h }) => apart(one.h, h) <= SHADES)), letters.filter(({ much }) => much < COLOURED)].reduce((a, b) => (many(b) > many(a) ? b : a), []);
  if (!goes.length) return null;
  const mean = goes.reduce((sum, { n, l }) => sum + n * l, 0) / many(goes), to = seen(TINTS[colour]);
  return { rows, colours: { ...colours, ...Object.fromEntries(goes.map(({ ch, l }) => [ch, hexOf({ ...to, l: Math.max(OUTLINE, Math.min(0.96, to.l + (l - mean) * 0.9)) })])) } };
}
