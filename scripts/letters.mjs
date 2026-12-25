// The letters there are where a reel is drawn on the server: on the picture of its link (service/card.mjs) and in its video (video.mjs).
// The image has the site's own and DejaVu's (Dockerfile), so a cake in a name was drawn as an empty box, and a name in Chinese as a row
// of them. In a browser they come from the visitor's own device, and nothing is left out.

const PICTURES = /(?:[\p{Emoji_Presentation}\p{Emoji_Modifier}\u{1F000}-\u{1FAFF}\u{E0000}-\u{E007F}](?:\u200d|\ufe0f)*)+/gu;
/** What goes with them and is not seen: joiners, and what makes a sign a picture or a key. */
const UNSEEN = /\u200d|\u20e3|\ufe0f/gu;
/** Little pictures that say something, and the sign for each that there is: with "no" left out, "\u{1F6AB} Ibuprofen" said to take it (25 Dec 2026). */
const SIGNS = Object.fromEntries(Object.entries({
  '+': '\u2795', '-': '\u2796', '\u00f7': '\u2797', '=': '\u{1F7F0}', '?': '\u2753\u2754', '!': '\u2757\u2755', '\u2713': '\u2705\u{1F44D}', '\u25b2': '\u{1F53A}\u{1F53C}\u23eb\u{1F4C8}', '\u25bc': '\u{1F53B}\u{1F53D}\u23ec\u{1F4C9}',
  '\u2717': '\u274c\u274e\u26d4\u{1F6AB}\u{1F6D1}\u{1F6AD}\u{1F6B1}\u{1F6B3}\u{1F6B7}\u{1F4F5}\u{1F44E}'
}).flatMap(([sign, ones]) => [...ones].map((one) => [one, sign]))), SIGN = new RegExp(Object.keys(SIGNS).join('|'), 'gu');
/** `said` with those signs, and a gap between a figure on a key and a plain one: "2\ufe0f\u20e3500mg" was "2500mg". */
const signed = (said) => said.replace(SIGN, (one) => SIGNS[one]).replace(/(\d?)\u{1F51F}(?=(\d?))/gu, (_, before, after) => `${before}${before && ' '}10${after && ' '}`).replace(/\u20e3(?=\d(?!\ufe0f?\u20e3))/gu, ' ');

/** The alphabets DejaVu Sans has, as its own list of letters says: none of India's, nor Chinese, Japanese, Korean, Thai or Ethiopic. */
const OURS = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Armenian}\p{Script=Georgian}\p{Script=Common}\p{Script=Inherited}]*$/u;

/** `text` with its little pictures left out (a cake, a flag, a face), and a gap where one stood between two words: "2" and "3 times" with a pill between them were "23 times" (25 Dec 2026). */
export function noPictures(text) {
  const said = String(text ?? ''), kept = signed(said).replace(PICTURES, ' ').replace(UNSEEN, '');
  return kept === said ? said : kept.replace(/ {2,}/g, ' ').replace(/ ([.,!?])(?!\d)/g, '$1').trim();
}

/** A name as it can be drawn: "A pixel reel" for one with nothing left in it, or in writing there are no letters for. */
export function inOurLetters(name) {
  const kept = noPictures(name);
  return OURS.test(kept) && /[\p{L}\p{N}]/u.test(kept) ? kept : 'A pixel reel';
}

/** The little pictures DejaVu Sans does have: faces, weather, the zodiac, cards and dominoes. */
const DRAWN = '\\u25fd\\u25fe\\u2614\\u2615\\u2648-\\u2653\\u267f\\u2693\\u26a1\\u26aa\\u26ab\\u{1f030}-\\u{1f093}\\u{1f0a0}-\\u{1f0df}\\u{1f311}-\\u{1f318}\\u{1f42d}\\u{1f42e}\\u{1f431}\\u{1f435}\\u{1f600}-\\u{1f623}\\u{1f625}-\\u{1f62b}\\u{1f62d}-\\u{1f640}\\u{1f643}';
/** Those it has not, half of one as it is typed out too, and a gap on either side. */
const UNDRAWN = new RegExp(` ?(?:(?![${DRAWN}])[\\p{Emoji_Presentation}\\p{Emoji_Modifier}\\u{1F000}-\\u{1FAFF}\\u{E0000}-\\u{E007F}\\p{Cs}](?:\\u200d[\\u2600-\\u27bf]?)?)+ ?`, 'gu');
/** Words in an alphabet it has no letters for, with the gaps and marks between them. */
const STRANGE = /(?:[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Armenian}\p{Script=Georgian}\p{Script=Braille}\p{Script=Lao}\p{Script=Ogham}\p{Script=Tifinagh}\p{Script=Nko}\p{Script=Canadian_Aboriginal}\p{Script=Lisu}\p{Script=Common}\p{Script=Inherited}\p{Cs}\p{Cn}\p{Co}][\p{M}\u0964\u0965\u30fb\u30fc\u3000-\u303f\uff00-\uffef ]*)+/gu;

/** `text` as it is written on a picture: with no empty box in it, and with "..." for words that cannot be written, as a sentence that lost its first words unseen would say something else. */
export const written = (text) => signed(String(text ?? '')).replace(/\u20e3|\ufe0f/g, '').replace(UNDRAWN, (_, at, all) => (at === 0 || /^(?:$|[.,!?:;)](?!\d))/.test(all.slice(at + _.length)) ? '' : ' ')).replace(STRANGE, (words) => (words.endsWith(' ') ? '... ' : '...'));

/**
 * `createCanvas` for canvases that write only what there are letters for, wherever in a picture it is said: "Nan \u{1F382}" under a house was an empty box in the film
 * though her page had it whole (25 Dec 2026). What is measured is what is written, so all stays in the middle.
 */
export const lettered = (createCanvas) => (...size) => {
  const canvas = createCanvas(...size), g = canvas.getContext('2d');
  for (const name of ['fillText', 'strokeText', 'measureText']) {
    const was = g[name].bind(g);
    g[name] = (text, ...where) => was(written(text), ...where);
  }
  return canvas;
};
