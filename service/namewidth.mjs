// How wide a name is in the pixel letters of the player's caption (Orange Kid), for the room a reel's page keeps under the picture before its script can measure any (playerHtml,
// site.mjs). In hundredths of the letters' size, off the font itself; what is not here is as wide as most small letters and figures.
const WIDTHS = Object.entries({ 16: `'.:Ilij! `, 23: ',1;[]`|\u2018\u2019', 28: '"-tfr', 32: '*<>{}()', 35: 'LF', 44: 'T4vKa', 46: '#$+=BCDGHNOPQRSUXY^_~', 53: '&AV', 59: 'w@MWm', 75: '%' });
const BY_LETTER = new Map(WIDTHS.flatMap(([width, letters]) => [...letters].map((letter) => [letter, Number(width)])));
export const widthOf = (text) => [...text].reduce((sum, letter) => sum + (BY_LETTER.get(letter) ?? 38), 0);

/** The widest of `names`. "4. Blue bounces most" takes more room than "5. So the sky is blue", which has a letter more: on a phone 375 wide it went on two lines, and all under it went down 31 pixels (25 Dec 2026). */
export const widest = (names) => names.reduce((most, one) => (widthOf(one) > widthOf(most) ? one : most), '');

/** `name` broken where its two lines come out nearest as wide as each other: the narrowest it goes on two lines in (`.cap-two`, site.css). */
export function inTwoLines(name) {
  const words = name.trim().split(/\s+/), lines = words.map((_, n) => [words.slice(0, n).join(' '), words.slice(n).join(' ')]);
  return lines.sort((a, b) => Math.max(...a.map(widthOf)) - Math.max(...b.map(widthOf)))[0].filter(Boolean).join('\n');
}

/** `words` with each letter as one about as wide that says nothing: "Boil it." is "Nnll lt.". A reel's page keeps room for its longest words before its script is there, and holds none of them. */
export const shapeOf = (words) => words.replace(/\p{L}|\p{N}/gu, (one) => (/\d/.test(one) ? '0' : /[ijlI]/.test(one) ? 'l' : /[tfr]/.test(one) ? 't' : /[mwMW]/.test(one) ? 'm' : /\p{Lu}/u.test(one) ? 'N' : 'n'));
