// The examples page: every drawn question the site has answered, as a wall of films from side to side of the screen, and in the
// middle of them one frame that is empty, for whoever is looking. A question pressed plays its reel.
import { WALL } from './wall.mjs';
import { filmOf } from './tries.mjs';

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The questions on the wall, each once, in the order they stand, and which of them are twice as big. */
export const ASKED = [...new Set(WALL.map(({ words }) => words))].filter(filmOf);
const BIG = new Set([0, 4, 12, 19, 27, 34, 43, 50]);
/** The empty frame stands after this many of them. */
const YOURS_AFTER = 3;

export function wallHtml() {
  const films = ASKED.map((words, i) => `        <li${BIG.has(i) ? ' class="asked-big"' : ''}><button class="asked-one" type="button" data-asked="${escapeHtml(words)}"><img src="/site/art/film-${filmOf(words).name}.png" width="107" height="61" alt=""${i > 23 ? ' loading="lazy"' : ''}><span>${escapeHtml(words)}</span></button></li>`);
  films.splice(YOURS_AFTER, 0, `        <li class="asked-big asked-yours"><a href="/#make"><span class="asked-line">What about you?</span><strong class="btn btn-gold">Ask your own</strong></a></li>`);
  return `<ul class="asked-wall">\n${films.join('\n')}\n      </ul>`;
}
