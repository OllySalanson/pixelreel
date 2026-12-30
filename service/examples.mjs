// The examples page: every drawn question the site has answered, as a wall of films from side to side of the screen, and in the
// middle of them one frame that is empty, for whoever is looking. A question pressed plays its reel.
import { WALL } from './wall.mjs';
import { lastingAt } from './lasting.mjs';
import { letterOf, LETTERS } from './letter-pages.mjs';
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

/**
 * Which of them are the big ones, spread evenly: of each stretch of the wall, the one with the fewest words to read, as its words are as big as a poster's.
 * None is among the last SMALL_LAST: a big one near the end leaves room beside it that nothing after it is left to fill, and the wall has a hole in it.
 */
const SMALL_LAST = 8;
export function bigOnes(asked, big) {
  const from = (k) => Math.round((k * (asked.length - SMALL_LAST)) / big);
  return Array.from({ length: big }, (_, k) => asked.slice(from(k), from(k + 1)).reduce((best, one) => (one.length < best.length ? one : best)));
}

/**
 * The cut of the wall under the front page's first film, frame by frame: null is a big one, the next of CUT_BIG. It fills rows of 4 and of 6 with none
 * over, and of 2 on a phone, its last frame, a big one too, leading to the rest. None of them is a question already up in the box's own list (TRY_ONE).
 */
const CUT = ['Why do flamingos stand on one leg?', 'How do you stop a door squeaking?', 'Why does shaken cola explode?', null, "Why don't spiders stick to their own webs?", "Why can't you tickle yourself?",
  'What does a candle flame actually burn?', null, 'Why do traffic jams come from nowhere?', null, 'How do touchscreens feel your finger?'];
const CUT_BIG = ['How do you open a stuck jar?', 'What actually is a hiccup?', 'Why does honey never go off?'];
export const ON_FRONT = CUT.map((words, i) => words ?? CUT_BIG[CUT.slice(0, i).filter((one) => one === null).length]);

/**
 * The order of the wall. After the first three come one or two that somebody can use this evening: with none in sight, a dinner lady, a bus driver and a
 * teacher would rather have had the gas meter. Those on the front page come well after the first screen: met again at the top, six readers in eight
 * wondered if they had left the front page at all.
 */
const USEFUL = ['How do you make a strong password?', 'How do you keep cut flowers alive longer?'], FIRST = 3, FRONT_AFTER = 30;

const ALL = [...new Set(WALL.map(({ words }) => words))].filter(filmOf), REST = ALL.filter((words) => !USEFUL.includes(words) && !ON_FRONT.includes(words));
const NEW = [...REST.slice(0, FIRST), ...USEFUL, ...REST.slice(FIRST)], DRAWN = [...NEW.slice(0, FRONT_AFTER), ...ON_FRONT, ...NEW.slice(FRONT_AFTER)];

/** How many there are on the wall, as its headline and the front page say. */
export const onWall = () => fullWall(DRAWN).asked.length;

/** How long a reel is, as its picture says it: a play arrow (examples.css) and "0:41". Nothing where none is ready to be played at a press. */
const lastsHtml = (seconds) => (seconds > 0 ? `<time class="asked-lasts" datetime="PT${seconds}S">${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}</time>` : '');

/** The empty frame stands after this many of them, on the first screen of a laptop; on a phone, after a dozen (examples.css). */
const YOURS_AFTER = 3;

/** One question on a wall: its still, how long its reel is, and its words. It leads to its lasting page (lasting.mjs), where it has one. */
const oneHtml = (words, { big, late, ask, lasts }) => `<li${big ? ' class="asked-big"' : ''}><a class="asked-one" href="${lastingAt(words) ?? ask}" data-asked="${escapeHtml(words)}" data-still="${filmOf(words).name}" data-film="${WALL.findIndex((film) => film.words === words)}"><img src="/site/art/film-${filmOf(words).name}.png" width="107" height="61" alt=""${late ? ' loading="lazy"' : ''}>${lastsHtml(lasts?.get(words))}<span>${escapeHtml(words)}</span></a></li>`;

/**
 * The wall, for {{wall}}. `lasts` is how many seconds each question's reel is (Saved.lengths), `free` what is said under the key of the empty frame, and `besides` the
 * questions that stand over it already: the day's three (today.mjs). Three fewer fill its rows as well as all of them, and no question is on the page twice.
 */
export function wallHtml({ ask = '/#make', lasts = null, free = '', besides = [] } = {}) {
  const { asked, big } = fullWall(DRAWN.filter((words) => !besides.includes(words))), isBig = new Set(bigOnes(asked, big));
  const films = asked.map((words, i) => oneHtml(words, { big: isBig.has(words), late: i > 23, ask, lasts }));
  films.splice(YOURS_AFTER, 0, `<li class="asked-big asked-yours"><a href="${ask}"><span class="asked-line">What about you?</span><strong class="btn btn-gold">Ask your own</strong>${free}</a></li>`);
  return `<ul class="asked-wall">\n    ${films.join('\n    ')}\n  </ul>`;
}

/** The front page's cut without `besides`, the day's question over it and the one ready in the box on a phone: in the place of each, whichever question of the rest has words nearest to it in length, as a big one's are as big as a poster's. */
export function cutBesides(besides) {
  const spare = NEW.filter((words) => !besides.includes(words));
  return ON_FRONT.map((words) => {
    if (!besides.includes(words)) return words;
    const near = spare.reduce((best, one) => (Math.abs(one.length - words.length) < Math.abs(best.length - words.length) ? one : best));
    return spare.splice(spare.indexOf(near), 1)[0];
  });
}

/**
 * The front page's part of that wall, for {{more}}. Each has a page of its own (lasting.mjs): only words that have been read again stand here. Over it is the
 * day's question (`today`, today.mjs): it was the same page every time somebody came back, and all eight readers who were new to it chose it with one to guess at (25 Dec 2026).
 */
export function cutHtml({ lasts = null, today = '', besides = [] } = {}) {
  const films = cutBesides(besides).map((words, i) => oneHtml(words, { big: CUT[i] === null, late: true, ask: '/#make', lasts }));
  return `<section class="asked asked-cut" id="examples" aria-labelledby="examples-title">
  <link rel="stylesheet" href="/site/css/examples.css">
  <div class="asked-head"><h2 id="examples-title">Somebody had to ask.</h2></div>${today && `
  <link rel="stylesheet" href="/site/css/today.css"><link rel="later" href="/site/js/today.js">
  ${today}`}
  <ul class="asked-wall">
    ${films.join('\n    ')}
    <li class="asked-big asked-yours asked-rest"><a href="/examples"><span class="asked-line">And ${onWall() - ON_FRONT.length - (today ? 1 : 0)} more.</span><strong class="btn btn-gold">See them all</strong></a></li>
  </ul>
  <script type="module" src="/site/js/examples.js"></script>
  <div class="wrap">
    <p class="home-all" data-quiet><a href="/how">How it works and questions<span aria-hidden="true">&gt;</span></a></p>
  </div>
</section>`;
}

/** How many other questions stand under the film on a question's own page, beside the way to them all: with it, rows of 4, of 6 and of 2 with none over. */
const MORE = 8;

/** The part of the wall under question `words`' own page, for {{others}}: the next ones round it, so every one of them is led to from as many others. */
export function moreAsked(words, { lasts = null } = {}) {
  const { asked } = fullWall(DRAWN), others = asked.filter((one) => one !== words), from = Math.max(0, asked.indexOf(words));
  const films = Array.from({ length: MORE }, (_, i) => oneHtml(others[(from + i) % others.length], { big: false, late: true, ask: '/#make', lasts }));
  return `<ul class="asked-wall">
    ${films.join('\n    ')}
    <li class="asked-big asked-yours asked-rest"><a href="/examples"><span class="asked-line">And ${others.length - MORE} more.</span><strong class="btn btn-gold">See them all</strong></a></li>
  </ul>`;
}

/** The questions on the wall that whoever opened a letter may well ask next, the likeliest first: as many of them as make up whole rows of four, whatever number of letters there are. */
const OF_LETTERS = ['How do you spot a fake email?', 'How does a small debt grow so big?', 'How do you make a strong password?'];

/**
 * The letters people search for (letter-pages.mjs), as films on a wall of four. On the page of one of them (`besides`), for {{others}}: the others, with questions next to them to the end of the row, or four letters where those questions have no page (reels are not made, `here`). Under the wall of
 * examples, for {{letters}}: all of them, and a frame for whoever has one of their own, `ask` the way to the box.
 */
export function lettersHtml({ besides = null, here = true, lasts = null, ask = '/#make' } = {}) {
  const letters = LETTERS.filter((name) => name !== besides).slice(0, besides && !here ? 4 : LETTERS.length).map((name) => { const { question, seconds } = letterOf(name); return `<li><a class="asked-one" href="/watch/${name}" data-film="-1" data-still="${name}"><img src="/watch/${name}/1.png" width="107" height="61" alt="" loading="lazy">${lastsHtml(seconds)}<span>${escapeHtml(question)}</span></a></li>`; });
  const more = besides ? (here ? OF_LETTERS.slice(0, (4 - letters.length % 4) % 4) : []).map((words) => oneHtml(words, { big: false, late: true, ask, lasts })) : [`<li class="asked-yours"><a href="${ask}"><span class="asked-line">What does yours say?</span><strong class="btn btn-gold">Put it in</strong></a></li>`];
  return `<ul class="asked-wall asked-letters">
    ${[...letters, ...more].join('\n    ')}
  </ul>`;
}
