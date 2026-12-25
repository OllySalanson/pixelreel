// The picture bank's cartoon machine (/bank, site/js/daft.js) as the service sees it: the part of the page it is, drawn here
// so that its first cartoon's words are there before any script is; the pictures it can use, in one file (/bank/cartoon.json);
// and a cartoon as a reel of one scene, whose card is the picture a link to it shows. Its lists are site/js/daft-list.js.
import { addressOf, daftFrom, PARTS, picturesOf, saysOf, sentenceOf, stageOf, WHAT, WHERE, WHO } from '../site/js/daft-list.js';

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The cartoon the page opens on, unless its address says another. */
export const DAFT_FIRST = daftFrom('penguin.eats.double-decker-bus.mars-surface');

/** What a press on each part of the sentence changes, for a screen reader. */
const CHANGES = { who: 'Somebody else', does: 'Something else to do', what: 'Another thing', where: 'Somewhere else' };

/** The machine, as HTML, on `daft`. */
export function daftHtml(daft = DAFT_FIRST) {
  const says = saysOf(daft), sentence = escapeHtml(sentenceOf(daft));
  const flaps = PARTS.map((part) => `        <button class="daft-flap" type="button" data-part="${part}"><span class="daft-words">${escapeHtml(says[part])}</span><span class="sr-only">. ${CHANGES[part]}</span></button>`).join('\n');
  return `    <div class="daft" id="daft" data-cartoon="${escapeHtml(addressOf(daft))}">
      <button class="daft-screen" type="button" aria-label="Play it again"><canvas width="640" height="360" role="img" aria-label="${sentence}"></canvas></button>
      <div class="daft-book" role="group" aria-label="Turn a page to change the cartoon">
${flaps}
      </div>
      <div class="daft-do">
        <button class="btn daft-mix" type="button">Mix it all up</button>
        <button class="btn btn-paper daft-send" type="button">Send to a friend</button>
      </div>
      <p class="daft-says" role="status"></p>
      <p class="sr-only daft-heard" role="status"></p>
    </div>`;
}

/** A picture of the bank's by its name, as a page draws it, or null for one of the player's own. */
export const drawingOf = (shelf, name) => {
  if (!shelf.own?.has(name)) for (const { pictures } of shelf.groups) if (Object.hasOwn(pictures, name)) { const { rows, colours } = pictures[name]; return { rows, ...(colours ? { colours } : {}) }; }
  return null;   // the player's own
};

const found = new WeakMap();   // a shelf: the cartoons' pictures on it, looked up once

/** Every picture of the bank's that a cartoon can have in it, by name, in one file: { pictures }. */
export function daftPictures(shelf) {
  if (!found.has(shelf)) found.set(shelf, { pictures: Object.fromEntries([...WHO, ...WHAT, ...WHERE].map(({ name }) => [name, drawingOf(shelf, name)]).filter(([, drawing]) => drawing)) });
  return found.get(shelf);
}

/** A cartoon as a reel of one scene (reel.json), for the card its link shows (service/card.mjs). */
export function daftReel(daft, shelf) {
  const sentence = sentenceOf(daft), drawings = daftPictures(shelf).pictures;
  return { format: 'pixelreel/1', title: sentence, scenes: [{ title: 'Cartoon', caption: sentence, say: sentence, picture: stageOf(daft) }], drawings: Object.fromEntries(picturesOf(daft).filter((name) => drawings[name]).map((name) => [name, drawings[name]])) };
}
