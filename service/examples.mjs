// The examples page: every drawn question the site has answered, as a wall of films from side to side of the screen, and in the
// middle of them one frame that is empty, for whoever is looking. A question pressed plays its reel.
import { WALL } from './wall.mjs';
import { filmOf } from './tries.mjs';

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The questions on the wall, each once, in the order they stand, and how many of them are twice as wide and as high. The empty frame is as big as
 * those, so `n` questions with `big` of them big fill n + 3 * big + 4 small places: a number that goes into rows of 4, 6 and 8 (and of 2 on a phone,
 * where a big one is a row of its own) with none over, so the last row is never short. One or two too many wait until there are more.
 */
export function fullWall(all) {
  const n = all.length - ((all.length - 2) % 3), over = (8 - (((n + 4) / 3) % 8)) % 8;
  let big = over;
  while (big + 8 <= n / 5) big += 8;
  return { asked: all.slice(0, n), big };
}

/** Which of them are the big ones, spread evenly: of each stretch of the wall, the one with the fewest words to read, as its words are as big as a poster's. */
export function bigOnes(asked, big) {
  const from = (k) => Math.round((k * asked.length) / big);
  return Array.from({ length: big }, (_, k) => asked.slice(from(k), from(k + 1)).reduce((best, one) => (one.length < best.length ? one : best)));
}

/** After the first three, one or two that somebody can use this evening: with none in sight, a dinner lady, a bus driver and a teacher would rather have had the gas meter. */
const USEFUL = ['How do you open a stuck jar?', 'How do you stop a door squeaking?'], FIRST = 3;

const ALL = [...new Set(WALL.map(({ words }) => words))].filter(filmOf), REST = ALL.filter((words) => !USEFUL.includes(words));
const DRAWN = [...REST.slice(0, FIRST), ...USEFUL.filter((words) => ALL.includes(words)), ...REST.slice(FIRST)];

/** How long a reel is, as its picture says it: a play arrow (examples.css) and "0:41". Nothing where none is ready to be played at a press. */
const lastsHtml = (seconds) => (seconds > 0 ? `<time class="asked-lasts" datetime="PT${seconds}S">${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}</time>` : '');

/** The empty frame stands after this many of them, on the first screen of a laptop and of a phone. */
const YOURS_AFTER = 3;

/** The wall, for {{wall}}. `lasts` is how many seconds each question's reel is (Saved.lengths), and `free` what is said under the key of the empty frame. */
export function wallHtml({ ask = '/#make', lasts = null, free = '' } = {}) {
  const { asked, big } = fullWall(DRAWN), isBig = new Set(bigOnes(asked, big));
  const films = asked.map((words, i) => `<li${isBig.has(words) ? ' class="asked-big"' : ''}><a class="asked-one" href="${ask}" data-asked="${escapeHtml(words)}" data-still="${filmOf(words).name}" data-film="${WALL.findIndex((film) => film.words === words)}"><img src="/site/art/film-${filmOf(words).name}.png" width="107" height="61" alt=""${i > 23 ? ' loading="lazy"' : ''}>${lastsHtml(lasts?.get(words))}<span>${escapeHtml(words)}</span></a></li>`);
  films.splice(YOURS_AFTER, 0, `<li class="asked-big asked-yours"><a href="${ask}"><span class="asked-line">What about you?</span><strong class="btn btn-gold">Ask your own</strong>${free}</a></li>`);
  return `<ul class="asked-wall">\n    ${films.join('\n    ')}\n  </ul>`;
}
