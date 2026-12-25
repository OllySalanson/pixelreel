// The letter at the top of the home page, which is Count Dracula's and nobody else's, and Reelie, who is hungry. Somebody presses it, Reelie
// eats it, chews, and out of the top of his head comes the film of what it says. Nobody could show what Pixel Reel does in fewer
// words, and whoever pressed it did it themselves (24 Dec 2026). The page has every word of it already (service/letter.mjs),
// for a screen reader, for still pictures and for a browser with no scripts; this only draws.
import { calm } from './calm.js';
import { count } from './count.js';
import { lookAt } from './landscape.js';
import { hears } from './onepress.js';

const OPENS_MS = 220, LOOKS_MS = 6000;   // how long his mouth takes to open, and how long he looks at a pointer that has stopped
/** How long the letter's two pictures (68 KB) may take before whoever asked for it is told, in ms; and what the key says then, still a key. */
export const LATE_MS = 20_000, LOST_SAYS = 'That did not come. Try again.';
/** How long the whole of it takes, and where in it the letter is gone, the chewing done, and the film out: parts of 1. */
export const LASTS_MS = 4600, GONE = 0.38, CHEWED = 0.68, OUT = 0.86;
export const INK = '#141a2e', SIZE = 31;   // and Reelie, in his own pixels: how many of the page's each is is `s` in placesOf
export const clamp = (v) => Math.max(0, Math.min(1, v));
const CREAM = '#fffdf2', smooth = (v) => (v < 0.5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2), quick = (v) => 1 - (1 - v) ** 3;
const R = 14, MID = 15, FRAMES = 16;

/**
 * His mouth, from the smile he has on the hills to as wide as it goes: how far under the middle of his face each starts, and its rows. k is ink, d the dark of
 * it, r his tongue, p the light on that and t his teeth. It was a black slot with a red strip along its floor, and read as anything but a mouth (24 Dec 2026).
 */
const MOUTHS = [
  [2, ['k...k', '.kkk.']],
  [2, ['kkkkk', '.krk.', '..k..']],
  [1, ['kkkkkkk', 'kdddddk', '.krrrk.', '..kkk..']],
  [0, ['.kkkkkkkkk.', 'ktttttttttk', 'kdddddddddk', 'kdddddddddk', '.kdrrrrrdk.', '..krrprrk..', '...kkkkk...']]
];
const CHEWS = { '-1': [2, ['k....k...', '.kkkk....']], 0: [2, ['k.....k', '.kkkkk.']], 1: [2, ['...k....k', '....kkkk.']] };   // shut, with the mouthful over to one side, or the other
const PAINTS = { k: INK, d: '#6b1c30', r: '#c2384e', p: '#ee7486', t: CREAM }, CHEEK = '#f59a4a';

/** Which of MOUTHS he has, `open` of the way (0 to 1). */
export const mouthAt = (open) => (open < 0.12 ? 0 : open < 0.4 ? 1 : open < 0.75 ? 2 : 3);

/**
 * Reelie on a small canvas of his own, a pixel of it to one of his: `turn` turns his reel, `open` opens his mouth (0 to 1), `shut` shuts his eyes, `look`
 * ([across, down], each -1, 0 or 1) turns them, and `full` fills his cheeks, his mouthful over to one `side` (-1 or 1) or in the middle (0).
 */
export function paintReelie(g, { turn = 0, open = 0, shut = false, full = false, look = null, side = 0 }) {
  g.clearRect(0, 0, SIZE, SIZE + 2);
  const dot = (colour, x, y, w = 1, h = 1) => { g.fillStyle = colour; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const disc = (colour, cx, cy, r) => { for (let y = -r; y <= r; y++) { const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - y * y)); dot(colour, cx - half, cy + y, half * 2 + 1); } };
  for (const foot of [-6, 6]) { dot(INK, MID + foot - 3, MID + R - 2, 7, 5); dot('#46566e', MID + foot - 2, MID + R - 1, 5, 3); }
  disc(INK, MID, MID, R); disc('#8094ab', MID, MID, R - 1); disc('#cfdbe7', MID - 1, MID - 1, R - 2); disc('#aebfd1', MID, MID, R - 3);
  for (let k = 0; k < 5; k++) { const a = turn + (k * 2 * Math.PI) / 5 - Math.PI / 2; disc('#2b3a52', Math.round(MID + Math.cos(a) * R * 0.7), Math.round(MID + Math.sin(a) * R * 0.7), 2); }
  const hub = full ? 8 : 7; disc(INK, MID, MID, hub + 1); disc('#ffcc4d', MID, MID, hub); dot('#ffe08a', MID - 3, MID - hub + 1, 4);
  const [across, down] = look ?? [0, 0];
  if (shut && full) for (const x of [MID - 4, MID + 4]) { dot(INK, x, MID - 3); dot(INK, x - 1, MID - 2); dot(INK, x + 1, MID - 2); }   // shut because he likes it
  else for (const x of [MID - 3, MID + 3]) dot(INK, x + (shut ? 0 : across), shut ? MID - 2 : MID - 3 + down, 1, shut ? 1 : 2);
  if (full) for (const s of [-1, 1]) dot(CHEEK, MID + s * 6.5 - 0.5, MID + (s === side ? 0 : 1), 2, s === side ? 3 : 2);   // warm cheeks, the fuller one where the mouthful is
  const [top, rows] = full ? CHEWS[side] : MOUTHS[mouthAt(open)];
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (PAINTS[c]) dot(PAINTS[c], MID - (row.length - 1) / 2 + x, MID + top + y); }));
}

/** Which side his mouthful is on, for how hard he is biting (-1 to 1) and how long he has chewed: over to one side, back through the middle, and to the other. */
export const chewSide = (munch, along) => (Math.abs(munch) < 0.35 ? 0 : Math.sin(along) < 0 ? -1 : 1);

/** Where everything stands on a show `w` by `h`: tall beside the box on a computer, a strip over it on a phone. */
export function placesOf(w, h) {
  const tall = h > w, s = tall ? Math.max(2, Math.round(w / 74)) : Math.max(2, Math.floor(h / 34)), wide = SIZE * s, high = 33 * s;
  const reelie = { x: tall ? 0 : 0, y: h - high, s, wide, high }, mouth = { x: reelie.x + (MID + 0.5) * s, y: reelie.y + (MID + 4) * s };
  return tall ? { tall, reelie, mouth, letter: { x: 0, y: 0, w }, film: { x: 0, y: 0, w, h: h - s * 3 } }
    : { tall, reelie, mouth, letter: { x: wide + s * 2, y: 0, w: w - wide - s * 2 }, film: { x: wide * 0.5, y: 0, w: w - wide * 0.5, h } };
}

/** How big his words may be on the tall film, biggest first: as they were drawn, and then smaller (letter.css, --fit). */
export const SAYS_FIT = [1, 0.92, 0.85, 0.78, 0.71, 0.64];

/**
 * Makes `words`, on the tall film, as big as leaves all of them clear of him and of the keys: `fits` says whether they are, as they stand. Where the third
 * size is still too big, the last of them goes, whose letter it was, which the credits say too: somebody who asked for easier letters is not given little ones to keep a link. In OpenDyslexic on any computer, and in every letter on an iPad on
 * its side, the end of what the letter said was written across his face (24 Dec 2026).
 */
export function fitWords(words, fits) {
  for (const less of [false, true]) {
    words.toggleAttribute('data-less', less);
    for (const fit of less ? SAYS_FIT : SAYS_FIT.slice(0, 3)) {
      words.style.setProperty('--fit', String(fit));
      words.toggleAttribute('data-tight', fit < 1);
      if (fits()) return;
    }
  }
}

/** Where the film's picture is, once it is out: { x, y, w, h }. Pressed there, the letter plays as a reel. `under`: its words are under the film, not beside it. */
export function pictureIn({ tall, film: f, reelie: r }, under = false) {
  const x = tall ? f.x + 15 : r.wide - r.s * 2;
  const h = tall ? ((f.w - 30) * 61) / 107 : Math.min(f.h - 22, ((f.x + f.w - x - (under ? 14 : 108)) * 61) / 107);   // on a narrow phone it gives way to the words beside it, which went over the film's holes
  return { x, y: f.y + (tall ? 10 : (f.h - h) / 2), w: (h * 107) / 61, h };
}

/** Everything as it is `p` of the way through (0 the letter, 1 its answer), `now` ms on the clock, `hungry` for how far his mouth is open at rest, `look` for where his eyes are then. */
export function paintLetter(x, { w, h, p, now = 0, hungry = 0, letter, answer, small, sharp = 1, still = false, under = false, look = null }) {
  const at = placesOf(w, h), { reelie: r } = at, chewing = p > GONE && p < CHEWED;
  x.clearRect(0, 0, w, h);
  // the film, up out of the top of his head, or on a phone out from behind him
  const out = p >= 1 ? 1 : quick(clamp((p - CHEWED - 0.02) / (OUT - CHEWED - 0.02)));
  if (out > 0) paintFilm(x, at, out, clamp((p - OUT) / (1 - OUT)), answer, under);
  const hop = still ? 0 : Math.round(Math.sin(clamp((p - CHEWED) / 0.07) * Math.PI) * r.s * 4) + (p > 0 && p < 0.05 ? Math.round(Math.sin((p / 0.05) * Math.PI) * r.s * 2) : 0);
  const munch = chewing ? Math.sin((p - GONE) * 105) : 0, open = p > 0 && p < GONE ? 1 : chewing ? Math.max(0, munch) * 0.45 : p >= CHEWED && p < CHEWED + 0.06 ? 0.3 : p === 0 ? hungry : 0;
  const g = small.getContext('2d'), squash = chewing ? Math.round(munch * r.s * 0.6) : 0;
  paintReelie(g, { turn: p === 0 || p >= 1 ? 0 : p * 26, open, shut: chewing || (p === 0 && now % 3700 > 3560), full: chewing, side: chewing ? chewSide(munch, (p - GONE) * 52.5) : 0, look: p === 0 ? look : null });
  x.imageSmoothingEnabled = false;
  if (!(p > 0 && p < GONE)) x.drawImage(small, 0, 0, SIZE, 33, r.x - squash / 2, r.y - hop + squash, r.wide + squash, r.high - squash);
  if (p < GONE) paintEating(x, at, { gone: p > 0 ? smooth(clamp((p - 0.03) / (GONE - 0.03))) : null, letter, small, hop, sharp });
  if (chewing) paintCrumbs(x, at, (p - GONE) * 9);
}

/** The letter, `gone` of it eaten (0 to 1, or null while he only holds it), and Reelie, as he stands on `small`: drawn into his mouth, narrower the nearer it is. */
export function paintEating(x, at, { gone, letter, small, hop = 0, sharp = 1 }) {
  const { reelie: r } = at, lip = (MID + 4) * r.s, whole = () => { x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, SIZE, 33, r.x, r.y - hop, r.wide, r.high); };
  if (gone !== null) whole();
  paintGoing(x, at, gone ?? 0, letter, Math.max(2, Math.round(r.s * 0.8)), r.s, sharp);
  if (gone === null) { whole(); return; }
  x.imageSmoothingEnabled = false;   // and his chin over it, so that it goes in and not past
  x.drawImage(small, 0, MID + 4, SIZE, 33 - MID - 4, r.x, r.y - hop + lip, r.wide, r.high - lip);
}

/** Crumbs of paper out of his mouth as he chews, `t` of a second or so into a mouthful. */
export function paintCrumbs(x, { reelie: r, mouth }, along) {
  for (let i = 0; i < 16; i++) {
    const t = along - (i % 8) * 0.28; if (t < 0 || t > 1.1) continue;
    const side = i % 2 ? 1 : -1, cx = mouth.x + side * (r.s * 3 + t * r.s * (5 + (i * 7) % 9)), cy = mouth.y - r.s * 5 * t + r.s * 22 * t * t, size = r.s * (1 + (i % 3 === 0));
    x.fillStyle = INK; x.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, size + 2, size + 2); x.fillStyle = '#fff'; x.fillRect(Math.round(cx), Math.round(cy), size, size);
  }
}

/** The letter, `gone` of it eaten (0 to 1): the sheet slides down (or, on a phone, along) into his mouth, squeezed as it goes. */
function paintGoing(x, { tall, letter: sheet, mouth, film }, gone, letter, line, s, sharp) {
  const ratio = (letter.naturalHeight || letter.height) / (letter.naturalWidth || letter.width), W = letter.naturalWidth || letter.width, from = sheet.y ?? 0, lip = s * 4, on = (v) => Math.round(v * sharp) / sharp;   // slices that meet on the screen's own pixels, or a line showed between them
  x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  if (gone === 0) {
    const h = tall ? sheet.w * ratio : film.h;
    x.fillStyle = INK; x.fillRect(sheet.x, from, sheet.w, h);
    x.drawImage(letter, 0, 0, W, W * ratio * (h / (sheet.w * ratio)), sheet.x + line, from + line, sheet.w - line * 2, h - line * 2);
  } else if (tall) {
    const high = sheet.w * ratio, slide = from + gone * (mouth.y + 4 - from), n = 120;
    x.beginPath(); x.rect(0, 0, film.w, mouth.y); x.clip();
    for (let i = 0; i < n; i++) {
      const y0 = (i / n) * high, y = on(y0 + slide), deep = on(((i + 1) / n) * high + slide) - y, near = smooth(clamp((y - (mouth.y - high * 0.42)) / (high * 0.42))) * clamp(gone * 5), w = sheet.w + (lip * 2 - sheet.w) * near, left = sheet.x + (mouth.x - lip - sheet.x) * near;
      x.fillStyle = INK; x.fillRect(left, y, w, deep); x.drawImage(letter, 0, (y0 / high) * W * ratio, W, (W * ratio) / n, left + line, y + (i === 0 ? line : 0), w - line * 2, deep - (i === 0 || i === n - 1 ? line : 0));
    }
  } else {
    const wide = sheet.w, shown = film.h / (wide * ratio), slide = gone * (sheet.x + wide - mouth.x + 4), n = 100;
    x.beginPath(); x.rect(mouth.x, 0, film.x + film.w, film.h); x.clip();
    for (let i = 0; i < n; i++) {
      const X = on(sheet.x + (i / n) * wide - slide), across = on(sheet.x + ((i + 1) / n) * wide - slide) - X, near = smooth(clamp((mouth.x + wide * 0.4 - X) / (wide * 0.4))) * clamp(gone * 5), h = film.h + (lip * 1.6 - film.h) * near, top = (mouth.y - lip * 0.8) * near;
      x.fillStyle = INK; x.fillRect(X, top, across, h); x.drawImage(letter, (i / n) * W, 0, W / n, W * ratio * shown, X + (i === 0 ? line : 0), top + line, across - (i === 0 || i === n - 1 ? line : 0), h - line * 2);
    }
  }
  x.restore();
}

/** The film, `out` of it showing, its picture `t` of the way through its one move (`answer`, its moments one under another). What it says is the page's own words, over it. */
function paintFilm(x, at, out, t, answer, under) {
  const still = pictureIn(at, under);
  paintStrip(x, at, out, (dx, dy) => x.drawImage(answer, 0, 61 * Math.round(t * (FRAMES - 1)), 107, 61, still.x + dx, still.y + dy, still.w, still.h));
}

/** A strip of film, `out` of it out of him (0 to 1), wound on by `on` pixels, and what is on it: `picture(dx, dy)`, how far from its place it is yet. */
export function paintStrip(x, { tall, film: f }, out, picture, on = 0) {
  x.save(); x.imageSmoothingEnabled = false;
  const hole = tall ? 8 : 5;
  if (tall) {
    const y = f.y + (1 - out) * f.h; x.beginPath(); x.rect(f.x, f.y, f.w, f.h); x.clip(); x.fillStyle = INK; x.fillRect(f.x, y, f.w, f.h);
    x.fillStyle = CREAM; for (let i = 0; i * 20 < f.h + 20; i++) for (const side of [f.x + 4, f.x + f.w - 4 - hole]) x.fillRect(side, Math.round(y) + 8 + i * 20 - Math.round(on % 20), hole, 10);
    picture(0, y - f.y);
  } else {
    const slide = (1 - out) * f.w; x.beginPath(); x.rect(f.x, f.y, f.w, f.h); x.clip(); x.fillStyle = INK; x.fillRect(f.x - slide, f.y, f.w, f.h);
    x.fillStyle = CREAM; for (let i = 0; i * 14 < f.w - 12; i++) for (const side of [f.y + 3, f.y + f.h - 3 - hole]) x.fillRect(Math.round(f.x - slide) + 6 + i * 14, side, 7, hole);
    picture(-slide, 0);
  }
  x.restore();
}

/** Makes `canvas` as sharp as the screen where it stands, a unit of `x` to a pixel of the page: { box, sharp }, where it is and how many of the screen's each of the page's is. */
export function sized(canvas, x) {
  const box = canvas.getBoundingClientRect(), sharp = Math.min(3, globalThis.devicePixelRatio || 1);
  for (const [side, long] of [['width', box.width], ['height', box.height]]) if (canvas[side] !== Math.round(long * sharp)) canvas[side] = Math.round(long * sharp);
  if (box.width) x.setTransform(canvas.width / box.width, 0, 0, canvas.height / box.height, 0, 0);
  return { box, sharp };
}

/** Wakes the letter on the home page, where there is one. `feeds` fetches what holds somebody's own (a test has one of its own). */
export function startLetter(holder = document.getElementById('munch'), feeds = () => import('./feed.js')) {
  const page = holder?.querySelector('.munch-page'), answer = new Image(), canvas = document.createElement('canvas'), x = canvas.getContext('2d');
  if (!page || !x) return;
  const small = Object.assign(document.createElement('canvas'), { width: SIZE, height: 33 }), said = holder.querySelectorAll('[data-fed-only]');
  canvas.setAttribute('aria-hidden', 'true');
  const watch = holder.querySelector('.munch-watch'), words = holder.querySelector('.munch-answer');
  let began = null, over = false, frame = 0, woke = 0, mouth = 0, drew = 0, eyes = null, forget = 0;
  const tell = (fed) => {
    if (fed === holder.hasAttribute('data-fed')) return;
    holder.toggleAttribute('data-fed', fed);
    for (const part of said) part.hidden = !fed;
  };
  // what he says as it was last fitted: looked at again as the film, the words or the letters somebody reads in change, and not at each picture of him
  let fitted = '';
  const fit = (reelie, box) => {
    const stands = () => [box.width, box.height, words.offsetWidth, words.offsetHeight, words.firstElementChild.offsetWidth].join(' ');
    if (!words.offsetHeight || stands() === fitted) return;
    const yours = holder.querySelector('.munch-yours')?.getBoundingClientRect(), foot = Math.min(box.top + reelie.y, yours?.height ? yours.top : Infinity) - 4;
    const play = watch.querySelector('.munch-play').getBoundingClientRect();
    fitWords(words, () => words.getBoundingClientRect().bottom <= foot && words.firstElementChild.getBoundingClientRect().right < play.left - 6);
    fitted = stands();
  };
  const draw = (now) => {
    if ('own' in holder.dataset) return;   // he has somebody's own (feed.js)
    const { box, sharp } = sized(canvas, x), under = getComputedStyle(words).position === 'static';
    if (!box.width) return;
    const p = over ? 1 : began === null ? 0 : clamp((now - began) / LASTS_MS), since = (now - woke) / 1000;
    // he smiles; as the page opens he opens his mouth for it, twice; then only while a mouse or the keyboard is on it. Held still, it is a little open
    const hungry = calm() ? 0.55 : holder.matches(':hover, :focus-within') ? 1 : since < 4 ? Math.max(0, Math.sin(since * 3.1)) : 0;
    const step = Math.min(50, now - drew) / OPENS_MS;   // open or shut a bit at a time: in one jump, it was another face
    mouth = calm() ? hungry : mouth + Math.max(-step, Math.min(step, hungry - mouth));
    drew = now;
    paintLetter(x, { w: box.width, h: box.height, p, now, hungry: mouth, letter: page, answer, small, sharp, still: calm(), under, look: calm() ? null : eyes });
    const at = placesOf(box.width, box.height), picture = pictureIn(at, under);
    for (const [side, long] of [['left', picture.x], ['top', picture.y], ['width', picture.w], ['height', picture.h]]) watch.style.setProperty(side, `${long}px`);
    words.style.setProperty('left', at.tall ? '' : `${picture.x + picture.w + 10}px`);   // under the picture, or beside it
    holder.style.setProperty('--by', `${at.reelie.wide}px`);   // where he ends, and what he says begins
    tell(p >= OUT);
    if (p >= OUT && at.tall && !under) fit(at.reelie, box);
    if (p >= OUT) delete holder.dataset.going;
    if (p >= 1 && !over) { began = null; over = true; }
    if (began !== null || (!over && !calm() && (since < 4.2 || mouth !== hungry))) again();
  };
  const again = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
  // his eyes follow a mouse, or a finger wherever it goes, as they do on the hills (landscape.js), and look ahead again once it has been still a while
  const follow = ({ clientX, clientY }) => {
    if (!woke || calm()) return;
    const box = canvas.getBoundingClientRect(), { x: left, y: top, s } = placesOf(box.width, box.height).reelie, looks = lookAt(0, 0, (clientX - box.left - left) / s - MID, (clientY - box.top - top) / s - MID);
    clearTimeout(forget);
    forget = setTimeout(() => { eyes = null; again(); }, LOOKS_MS);
    if (String(looks) !== String(eyes)) { eyes = looks; again(); }
  };
  for (const kind of ['pointermove', 'pointerdown']) document.addEventListener(kind, follow, { passive: true });
  document.addEventListener('touchmove', (e) => follow(e.touches[0]), { passive: true });
  // On a phone the letter waits out of sight until it is asked for, and its two pictures, 68 KB, shared the line with the scripts: on a slow one the keys worked a
  // quarter of a second later for them. So there they are fetched once the page has come, or as somebody asks for the letter, whichever is first
  /** Asks for a picture's file, again where it was lost, and gives a promise of it. */
  const inHand = (image, src, again) => {
    const got = () => image.complete && image.naturalWidth > 0;
    if (!image.src || (again && !got())) image.src = src;
    return got() ? Promise.resolve() : new Promise((done, lost) => { image.addEventListener('load', done, { once: true }); image.addEventListener('error', lost, { once: true }); });
  };
  let coming = null, asked = false;
  /** Both of them, asked for once, and once more by whoever comes after they were lost or long on the way. He wakes as they come, however late that is. */
  const fetches = () => {
    if (coming) return coming;
    page.loading = 'eager';
    const mine = coming = Promise.all([inHand(page, page.src, asked), inHand(answer, page.dataset.answer, asked)]).then(wakes), forget = () => { if (coming === mine) coming = null; };
    asked = true;
    mine.catch(forget);   // nothing is said of it here: whoever asked for the letter is told, and with no letter the page is as it is
    setTimeout(forget, LATE_MS);
    return mine;
  };
  /** The same for somebody who waits for it, LATE_MS from their press at the most. */
  const fetched = () => new Promise((done, lost) => {
    const late = setTimeout(() => lost(new Error('too long on the way')), LATE_MS);
    fetches().then(done, lost).finally(() => clearTimeout(late));
  });
  const press = holder.querySelector('.munch-press'), feed = () => {
    if (began !== null || !woke || 'own' in holder.dataset) return;
    tell(false);
    holder.dataset.going = '';
    over = calm();   // with pictures kept still, straight to what it said
    began = over ? null : performance.now();
    count('letter_fed');
    again();
  };
  press.addEventListener('click', feed);
  // on a phone, where it is the first of the things to try (letterKeyHtml): the letter comes there in place of its key, with the keyboard
  // on it, and he eats it. The key gives way only to a letter in hand, and says One moment. until then: it went at once, and on a line that
  // dropped it left a hole there, with nothing in it to press and nothing said, until the page was loaded again (25 Dec 2026)
  const ask = document.getElementById('munch-ask'), hero = holder.parentElement, asks = ask?.lastElementChild, says = document.getElementById('mynotes-try-says');
  let touched = null;
  document.addEventListener('pointerdown', ({ target }) => { touched = target; }, { passive: true });
  if (ask) hears(ask, () => fetched().then(() => {
    const at = document.activeElement, elsewhere = (at && at !== document.body && at !== ask) || (touched && !ask.contains(touched));
    ask.replaceWith(holder);
    if (!elsewhere) {   // gone on meanwhile to write, or to play something, they keep the keyboard, and the page stays
      press.focus({ preventScroll: true });
      holder.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' });
    }
    feed();
  }, () => {
    asks.textContent = LOST_SAYS;   // the words it has back in a moment (waits)
    if (says) says.textContent = LOST_SAYS;
  }));
  // Their own: a photo or a PDF of it, by the box's own key for one. It waits in the box as any does, and Reelie holds it up, to be fed to him (feed.js,
  // fetched as it is asked for). Where that or his own pictures are not here as it comes, it is the box's, and shows there as any does: he was said to have it
  // at once, so on a page left open over a release, whose feed.js was gone, the photo was in the box with nothing to show it, and went with whatever was asked
  // next (25 Dec 2026). With nothing chosen, on a computer the keyboard is in the box, to paste into
  let feeder = null, feeding = null, armed = null;
  const files = document.getElementById('mynotes-files');
  const arm = () => {
    count('letter_yours');
    fetches().catch(() => {});
    feeder ??= feeds().then(({ startFeed }) => { feeding = startFeed({ holder, canvas, x, small, leave: again }); }).catch(() => { feeder = null; });
    armed?.abort();
    const mine = armed = new AbortController();
    document.addEventListener('boxfile', (e) => {
      if (!e.detail) return;
      mine.abort();
      if (!feeding || !woke || ['going', 'chewing'].includes(holder.dataset.own)) return;   // or his mouth is full: a second one went out of sight in the box, and with whatever was asked next
      e.preventDefault();   // he has it: the box says nothing of it, and stays as it was
      hero.dataset.feeding = 'held';
      feeding.hold(e.detail);
    }, { signal: mine.signal });
    return mine.signal;
  };
  for (const key of document.querySelectorAll('.munch-yours')) key.addEventListener('click', () => {
    files?.addEventListener('cancel', () => {
      armed.abort();
      if (matchMedia('(hover: hover)').matches) document.getElementById('mynotes-box')?.focus({ preventScroll: true });
    }, { signal: arm() });
    files?.click();
  });
  holder.addEventListener('dragenter', () => { feeds().catch(() => {}); }, { once: true });
  holder.addEventListener('drop', arm);   // or dropped straight on him: the box takes in whatever is dropped on this part of the page (notes.js)
  const wakes = () => {
    if (says?.textContent === LOST_SAYS) says.textContent = '';
    if (woke) return;
    holder.append(canvas);
    holder.dataset.on = '';
    woke = performance.now();
    for (const kind of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) holder.addEventListener(kind, again);
    const sizes = new ResizeObserver(again);
    sizes.observe(holder);
    sizes.observe(words);   // other letters, chosen or only just come, make it another size
    again();
  };
  const early = () => { fetches().catch(() => {}); };   // before anybody asks for it
  page.addEventListener('load', early, { once: true });   // come into sight by itself, as a phone is turned: the one brings the other
  addEventListener('online', () => { if (asked && !woke && holder.offsetWidth) early(); });   // on show, with nothing in it
  if (holder.offsetWidth || document.readyState === 'complete') early();
  else if (!navigator.connection?.saveData) addEventListener('load', () => setTimeout(early, 500), { once: true });
}

if (globalThis.document) startLetter();   // test/ draws it without a page
