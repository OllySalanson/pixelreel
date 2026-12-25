// The letters there are where a reel is drawn on the server: on the picture of its link (service/card.mjs) and in its video (video.mjs).
// The image has the site's own and DejaVu's (Dockerfile), so a cake in a name was drawn as an empty box, and a name in Chinese as a row
// of them. In a browser they come from the visitor's own device, and nothing is left out.

const PICTURES = /[\p{Emoji_Presentation}\p{Emoji_Modifier}\u{1F000}-\u{1FAFF}\u{E0000}-\u{E007F}]|\u200d|\u20e3|\ufe0f/gu;
/** The alphabets DejaVu Sans has, as its own list of letters says: none of India's, nor Chinese, Japanese, Korean, Thai or Ethiopic. */
const OURS = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Armenian}\p{Script=Georgian}\p{Script=Common}\p{Script=Inherited}]*$/u;

/** `text` with its little pictures left out (a cake, a flag, a face), and the gap each leaves. */
export function noPictures(text) {
  const said = String(text ?? ''), kept = said.replace(PICTURES, '');
  return kept === said ? said : kept.replace(/ {2,}/g, ' ').replace(/ ([.,!?])/g, '$1').trim();
}

/** A name as it can be drawn: "A pixel reel" for one with nothing left in it, or in writing there are no letters for. */
export function inOurLetters(name) {
  const kept = noPictures(name);
  return OURS.test(kept) && /[\p{L}\p{N}]/u.test(kept) ? kept : 'A pixel reel';
}

/** Words in an alphabet there are no letters for, with the gaps and marks between them. */
const STRANGE = /(?:[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Armenian}\p{Script=Georgian}\p{Script=Common}\p{Script=Inherited}][\p{M}\u3000-\u303f\uff00-\uffef ]*)+/gu;

/**
 * `createCanvas` for canvases that write only what there are letters for, wherever in a picture it is said: "Nan \u{1F382}" under a house was an empty box in the film
 * though her page had it whole (25 Dec 2026). A little picture is left out; words in an alphabet there are no letters for are "...", as a sentence that lost its first
 * words unseen would say something else. It is measured as it is written, so all stays in the middle.
 */
export const lettered = (createCanvas) => (...size) => {
  const canvas = createCanvas(...size), g = canvas.getContext('2d');
  for (const name of ['fillText', 'strokeText', 'measureText']) {
    const was = g[name].bind(g);
    g[name] = (text, ...where) => was(noPictures(text).replace(STRANGE, (words) => (words.endsWith(' ') ? '... ' : '...')), ...where);
  }
  return canvas;
};
