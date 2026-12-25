// The first part of something too long to be read whole: a web page, a README, what a search found, the notes in a Word file. Cut at a letter it could end
// "trains cost £1,0", which was £1,056.50, or "you must not", and whoever writes the reel reads that as what it says (24 Dec 2026).

/** How far back from its end the end of a line or a sentence is looked for, in letters: a tenth of the part, and no more than this; and the longest word that is not cut. */
const BACK_MOST = 1_000, WORD_MOST = 60;

/**
 * The first part of `text`, no more than `most` letters of it, ending where a line ends, or else a sentence, or else a word: whole where it fits.
 * Words with no gap in them are cut where they must be, and never through a letter that is written in two halves, as an emoji is: a half is no text at all.
 */
export function firstPart(text, most) {
  if (text.length <= most) return text;
  const room = text.slice(0, most + 1), from = most - Math.min(BACK_MOST, most / 10);   // and the letter after it, as a line may end just there
  const line = room.lastIndexOf('\n'), sentence = [...room.slice(from).matchAll(/[.!?]["'\u2019\u201d)\]]*(?=\s)/g)].at(-1), word = room.search(/\s\S*$/);
  const end = line >= from ? line : sentence ? Math.ceil(from) + sentence.index + sentence[0].length : word > 0 && word >= most - WORD_MOST ? word : most;
  return room.slice(0, end).replace(/[\ud800-\udbff]$/, '').trimEnd();
}

/** What is said after a first part, so that it is not taken for all there is: what it lacks may be in the rest. */
export const goesOn = (what) => `(The ${what} goes on. This is its first part.)`;
