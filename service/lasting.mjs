// The lasting pages: one for each drawn answer, at /watch/<its name>, for whoever searches for the question, is sent it, or presses it on the wall
// (examples.mjs). Its cartoon first, then every word of it written out under the pictures it is said over, as a comic strip.
//
// Everything on one comes from this repository: the drawings (answers/<name>.json) and the words (lasting.json). A question is in that file, and
// so has a page, only once somebody who neither wrote nor drew it has read every word there: a line changed since is read again before it goes in.
// Only the voice is the store's, the one its kept reel is read in (Saved.voiceOf).
import { readFileSync } from 'node:fs';
import { DRAWN, palesOf } from '../src/drawn.js';
import { drawnAnswers } from './answers.mjs';
import { stillOf } from './still.mjs';

const WORDS = JSON.parse(readFileSync(new URL('./lasting.json', import.meta.url), 'utf8'));

/** The questions with a page of their own, by the name in its address. */
export const LASTING = Object.keys(WORDS);

/**
 * Page `name`'s question, its scenes, each { title, caption, say }, and the pages its words were held to, each { name, url }, and `aside` for one that bears out something else on the page than the answer; or null where there is no
 * such page. `search` is the question as people type it, for the page's title, where its own is in words of ours ("How does a key know its own lock?").
 * `also` is what people type next, each { question, answer, name, url }: answered in a line or two under the strip, with who says so.
 */
export function lastingOf(name) {
  if (!Object.hasOwn(WORDS, name)) return null;
  const { question, search = question, scenes, from = [], also = [] } = WORDS[name];
  return { question, search, from: from.map(([name, url, aside]) => ({ name, url, ...(aside ? { aside: true } : {}) })), scenes: scenes.map(([title, caption, say]) => ({ title, caption, say })), also: also.map(([question, answer, name, url]) => ({ question, answer, name, url })) };
}

const byQuestion = new Map(LASTING.map((name) => [WORDS[name].question, name]));
/** The address of the page of `question`, or null where it has none. */
export const lastingAt = (question) => (byQuestion.has(question) ? `/watch/${byQuestion.get(question)}` : null);

/** What an answer's player says of it before Play: the answer itself, its first line, stands over it on the page. */
export const lastingIntro = 'A short cartoon with a voice and captions.';

let answers = null;
/**
 * Page `name`'s reel (reel.json), its pictures timed to the recordings in `manifest` where there are some.
 */
export function lastingReel(name, manifest = null) {
  answers ??= drawnAnswers();
  const { question, scenes } = lastingOf(name);
  return answers.over({ format: 'pixelreel/1', title: question, intro: lastingIntro, scenes: scenes.map((scene) => ({ ...scene, picture: { type: 'title', text: question } })) }, manifest);
}

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** As big as the name over the first picture may be, in the picture's own pixels, and the room there is for it from side to side. */
const NAME = { most: 46, room: 300, letter: 0.44 };
/**
 * The words over the still of scene `picture`, as the player writes them (drawn.js) when its line has been said: its labels, and the name over the first.
 * They are letters and not part of the still, so they are as sharp as any and are translated with the page. Nothing where it has none.
 */
export function overStill(picture) {
  const { title = '', labels = [] } = picture, { cols, rows, cell, off } = DRAWN, pale = labels.length && picture.moments ? palesOf(picture) : [];
  const says = labels.flatMap(({ text, x, y, to = 1 }, i) => (to < 1 ? [] : `<text${pale[i] ? ' class="on-pale"' : ''} x="${x * cell + 1}" y="${y * cell}">${escapeHtml(text)}</text>`));
  if (title) says.unshift(`<text class="strip-name" x="160" y="28" font-size="${Math.min(NAME.most, Math.floor(NAME.room / ([...title].length * NAME.letter)))}">${escapeHtml(title)}</text>`);
  return says.length ? `<svg viewBox="${off} ${off} ${cols * cell} ${rows * cell}" aria-hidden="true">${says.join('')}</svg>` : '';
}

/** How many pixels each cell of a drawing is in a still of it on its page: 856 by 488, big enough for a search to show. */
const STILL = 8;
/** The still of scene `n` (from 1) of page `name`, as a PNG, or null where it has no such scene. */
export function lastingStill(name, n) {
  const picture = lastingReel(name).scenes[n - 1]?.picture;
  return picture?.type === 'drawn' ? stillOf(picture, STILL) : null;
}
