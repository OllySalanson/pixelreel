// The black pen: photos of a letter open big, one at a time, and whatever is rubbed over goes black in the picture itself, here on the device,
// before any of it is sent (24 Dec 2026). How it works told people to cover their name first, and gave them nothing to do it with. It knows
// nothing of the box: it is given the photos and gives back new ones (blackOut), so whatever holds a photo may ask for it.
//
// Of 24 people who had not seen the site 17 asked, before they would give it a letter, who sees it. So on a photo of a letter it is out by itself: it finds
// the name and address there, on the device too (whose.js), and goes over them as they watch, before anything is asked of them.
import { calm } from './calm.js';
import { lookers } from './beside.js';
import { redrawn } from './maker.js';
import { LOOKED_AT, whoseSeen } from './whose.js';

/** How many of the pen's own squares go across a photo, and how big its tip is, in squares: a line of a letter's words is about two of them tall. */
const ACROSS = 96, TIP = { w: 3, h: 4 };
/** The most of a long picture shown at once, as so many of its widths, and how much of the one before is seen again at the top of the next. */
const TALL = 1.5, AGAIN = 0.12;
const BLACK = '#111111';
/** How long after a page is turned to a press on the same key does nothing: a double press on Next page would be Done, with the last page never looked at. */
export const TURNED_MS = 600;

/** The squares the pen's tip covers as it goes from one square to another: [[x, y], ...], with no gap however fast it went. */
export function rubbed([x, y], [toX, toY]) {
  const steps = Math.max(1, Math.abs(toX - x), Math.abs(toY - y)), squares = new Map();
  for (let i = 0; i <= steps; i++) {
    const left = Math.round(x + ((toX - x) * i) / steps - TIP.w / 2), top = Math.round(y + ((toY - y) * i) / steps - TIP.h / 2);
    for (let a = left; a < left + TIP.w; a++) for (let b = top; b < top + TIP.h; b++) squares.set(`${a},${b}`, [a, b]);
  }
  return [...squares.values()];
}

/** What is shown of photos of these sizes ({ width, height }), one after another: { page, top, height } in the photo's own pixels, a long one in parts that overlap. */
export const partsOf = (sizes) => sizes.flatMap(({ width, height }, page) => {
  const most = Math.round(width * TALL), step = Math.round(most * (1 - AGAIN));
  if (height <= most * 1.15) return [{ page, top: 0, height }];
  const parts = [];
  for (let top = 0; ; top += step) { if (top + most >= height) { parts.push({ page, top: height - most, height: most }); break; } parts.push({ page, top, height: most }); }
  return parts;
});

/** Blacks out on `g` a line's `bar` of four corners, as far along it as `much` (0 to 1), each corner put where `to` says. */
function barOn(g, [a, b, c, d], much, to = (point) => point) {
  const along = (from, end) => from.map((one, i) => one + (end[i] - one) * much);
  g.fillStyle = BLACK;
  g.beginPath();
  [a, along(a, b), along(d, c), d].map(to).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

/** What the pen says of the part it is on: nothing where there is only one. */
export const partSays = (n, all) => (all < 2 ? '' : `${n + 1} of ${all}`);

/**
 * Where each of photos `files` has the name and address of whoever its letter was sent to: [{ page, bars }], one for the address and one for the name after
 * "Dear", as Undo takes them back, `bars` the corners of each line in shares of the photo's width and height. None where none is a letter to somebody, or this browser cannot look.
 */
export async function spotsOn(files, look = whoseOn, theirs = {}) {
  const { looks = [] } = theirs;
  theirs.looks = looks;
  const each = await Promise.all(files.map(async (file, page) => {
    let size = null;
    const pixels = async () => {
      const photo = await createImageBitmap(file);
      try {
        const scale = Math.min(1, LOOKED_AT / Math.max(photo.width, photo.height)), width = Math.round(photo.width * scale), height = Math.round(photo.height * scale);
        const g = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
        g.drawImage(photo, 0, 0, width, height);
        size = [width, height];
        return g.getImageData(0, 0, width, height);
      } finally { photo.close(); }
    };
    const looking = Promise.resolve(look(pixels)).catch(() => null);   // where it cannot, it is theirs to do, as ever
    looks.push(looking);
    let whose = await looking;
    if (whose?.seen) { const to = await toWhom(looks); if (to) whose = whoseSeen(whose.seen, to); }
    const { address = [], dear = [], numbers = [] } = whose ?? {};
    return [address, dear, numbers].filter((bars) => bars.length).map((bars) => ({ page, bars: bars.map((bar) => bar.map(([x, y]) => [x / size[0], y / size[1]])) }));
  }));
  return each.flat();
}
/** Whose a letter is, as the first of its pages to say so has it (`to`: whoseOf), once one of the `looks` at them has found it; null where none does. */
const toWhom = (looks) => new Promise((ok) => { let left = looks.length; for (const one of looks) one.then((whose) => { if (whose?.to) ok(whose.to); else if (!--left) ok(null); }); });
const whoseOn = lookers();
/** What looks for the name on a photo is there by the time one is chosen. */
export const penReady = () => whoseOn.ready();

/** How long the pen takes over a line it goes over by itself, and before the first, for the letter to be seen for what it is, in ms. */
export const STROKE_MS = 260, FIRST_MS = 450;
/** How much of each of `count` lines it has gone over, `ms` after it began: 0 to 1. */
export const strokes = (count, ms) => Array.from({ length: count }, (_, i) => Math.max(0, Math.min(1, (ms - FIRST_MS - i * STROKE_MS) / STROKE_MS)));

const el = (tag, className, words) => { const made = document.createElement(tag); if (className) made.className = className; if (words) made.textContent = words; return made; };

/** How soon after the first finger a second one means a photo made bigger, and not a hand laid on the glass half way through a name. */
const PINCH_MS = 400;

/** The key that opens it, `press`ed, beside a photo: a line of a letter with black over it (drawn in site.css), and what it does. */
export function penKey(press, black = false) {
  const key = el('button', 'btn btn-paper btn-small mynotes-pen'), mark = el('span', 'pen-mark');
  key.type = 'button'; key.setAttribute('aria-haspopup', 'dialog'); mark.setAttribute('aria-hidden', 'true');
  key.append(mark, black ? 'Black out more' : 'Black out your name and address');
  key.addEventListener('click', press);
  return key;
}

/** What it says over a page it has gone over by itself. */
const ELSE_SAYS = 'Rub over anything else that is yours.';

function panel(found) {
  // where the pen has been over them by itself it asks, as it may be wrong, and what it missed is theirs to rub out
  const dialog = el('dialog', 'pen'), title = el('h2', null, found ? 'Is that your name gone?' : 'Black out your name');
  const says = el('p', 'pen-says', found ? ELSE_SAYS : 'Rub over your name, address and account number. Look after "Dear" too.');
  dialog.setAttribute('aria-labelledby', title.id = 'pen-title');
  says.setAttribute('role', 'status'); says.tabIndex = -1;
  const undo = el('button', 'btn btn-paper btn-small', 'Undo'), done = el('button', 'btn btn-gold btn-small', 'Done');
  const canvas = el('canvas', 'pen-photo'); canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', 'Your photo. The arrow keys move the pen. Press Space to put it down, and again to lift it.');
  // the keys are at the foot, where a thumb is: Undo, Done, and between them which page of a letter it is. Done is Next page on all but the last,
  // so there is no way past one without seeing it (24 Dec 2026: Done was there from the first of two, and the second went with the name on it)
  const keys = el('div', 'pen-keys'), turn = el('div', 'pen-turn'), before = el('button', 'btn btn-paper btn-small', '<'), at = el('span');
  before.setAttribute('aria-label', 'Page before');
  at.setAttribute('role', 'status'); turn.append(before, at); keys.append(undo, turn, done);
  for (const key of [undo, done, before]) key.type = 'button';
  const table = el('div', 'pen-table');
  table.append(canvas);
  dialog.append(title, says, table, keys);
  return { dialog, says, canvas, undo, done, before, at, turn };
}

/**
 * Opens photos `files` for blacking out. As it is done with, with anything rubbed out, `letGo` is called at once, for whoever gave them to have
 * them no more; then `keep` has the new ones, in the same order, those with nothing rubbed out as they were, and it stays over the page, saying
 * "One moment.", until that is over (24 Dec 2026: it closed first, and Make it, pressed while the new ones were still being drawn, a second or
 * more on a slow phone, sent the name). Gives true, or false where nothing was rubbed out. What was rubbed out stays so however it is closed, by
 * Done, Escape or a phone's own Back: thrown away unsaid, a name would go after all. What is black is black in the new picture's own pixels, at
 * the size it is sent, with nothing of what was there under it. Once something is, Escape
 * and Back go on to the next page nobody has looked at yet, before they close it. What is at `spots` (spotsOn) it goes over by itself, as they watch.
 * Pages still being looked at are in `later`, { page, found }, `found` their spots to come: they watch the first one meanwhile, and no page is gone past before it has been.
 */
export async function blackOut(files, { letGo, keep, spots = [], later = [] }) {
  const photos = [];
  for (const file of files) photos.push(await createImageBitmap(file));
  // each rub: { page, squares }, its squares by their place, or `bars`, the lines the pen went over by itself; the last is what Undo takes back
  const its = ({ page, bars }) => ({ page, squares: new Map(), bars: bars.map((bar) => bar.map(([x, y]) => [x * photos[page].width, y * photos[page].height])) });
  const parts = partsOf(photos), rubs = spots.map(its), waits = new Set(later.map(({ page }) => page));   // the pages it has still to look at
  const { dialog, says, canvas, undo, done, before, at, turn } = panel(spots.length > 0), g = canvas.getContext('2d', { alpha: false });
  const square = (page) => photos[page].width / ACROSS;
  let n = Math.max(0, parts.findIndex(({ page }) => page === spots[0]?.page)), rub = null, last = null, begun = 0, pen = null, down = false, keyed = false;   // `keyed`: the arrow keys are moving it, so where it is is shown
  let turned = -Infinity, stepped = false;   // when a press turned to another part, and whether they are going back through those they have seen
  const been = new Set();   // the parts looked at. It opens at the first name it found, so there may be some before that: "2 of 3" ended on Done, and page 1 went with a name on it that nobody had read (25 Dec 2026)
  /** The part to turn to next: the next one nobody has looked at, or, back among those they have, simply the next; -1 once there is none. */
  const next = () => {
    const unseen = [...parts.keys()].filter((i) => i !== n && !been.has(i));
    return unseen.find((i) => i > n) ?? unseen[0] ?? (stepped && n < parts.length - 1 ? n + 1 : -1);
  };

  let going = null;   // the pen going over a page by itself: { page, from }, `from` when it began
  const gone = new Set();   // the pages it has been over so
  /** The lines of page `page` it goes over by itself, and how much of each is black by now. */
  function byItself(page) {
    const bars = rubs.flatMap((one) => (one.page === page && one.bars) || []), much = going?.page === page ? strokes(bars.length, performance.now() - going.from) : bars.map(() => 1);
    return bars.map((bar, i) => ({ bar, much: much[i] }));
  }
  function goesOver(page) {
    if (gone.has(page) || !rubs.some((one) => one.page === page && one.bars)) return;
    gone.add(page);
    if (calm()) return;
    going = { page, from: performance.now() };
    const on = () => {
      if (!going) return;
      if (byItself(going.page).every(({ much }) => much === 1)) going = null;
      draw();
      if (going) requestAnimationFrame(on);
    };
    requestAnimationFrame(on);
  }
  /** The pen itself, where it is on a line: a thick black one, in squares as everything here is drawn. */
  function drawPen([x, y], size) {
    const one = Math.max(3, Math.round(size * 0.55));
    [['#111111', 0, -1], ['#111111', 1, -2], ['#ffd34d', 2, -3], ['#ffd34d', 3, -4], ['#22344f', 4, -5], ['#22344f', 5, -6], ['#22344f', 6, -7], ['#22344f', 7, -8]].forEach(([colour, a, b]) => { g.fillStyle = colour; g.fillRect(x + a * one - one, y + b * one, one * 3, one * 2); });
  }

  /** Blacks out `squares` on the part that is showing. */
  function black(squares) {
    const { page, top } = parts[n], scale = canvas.width / photos[page].width, size = square(page) * scale;
    g.fillStyle = BLACK;
    for (const [x, y] of squares) g.fillRect(Math.floor(x * size), Math.floor(y * size - top * scale), Math.ceil(size) + 1, Math.ceil(size) + 1);
  }
  function draw() {
    const { page, top, height } = parts[n], photo = photos[page], scale = canvas.width / photo.width, size = square(page) * scale;
    g.imageSmoothingQuality = 'high';
    g.drawImage(photo, 0, top, photo.width, height, 0, 0, canvas.width, canvas.height);
    let tip = null;
    for (const { bar, much } of byItself(page)) {
      if (!much) continue;
      barOn(g, bar, much, ([x, y]) => [x * scale, (y - top) * scale]);
      if (much < 1) tip = [0, 1].map((i) => ((bar[0][i] + bar[3][i]) / 2 + ((bar[1][i] + bar[2][i] - bar[0][i] - bar[3][i]) / 2) * much - (i ? top : 0)) * scale);
    }
    for (const one of rubs) if (one.page === page) black(one.squares.values());
    if (tip) drawPen(tip, size);
    if (keyed) { g.strokeStyle = down ? '#ff5a4a' : '#1f6feb'; g.lineWidth = Math.max(2, size / 3); g.strokeRect((pen[0] - TIP.w / 2) * size, (pen[1] - TIP.h / 2) * size - top * scale, TIP.w * size, TIP.h * size); }
    undo.disabled = !rubs.length;
  }
  function show() {
    const { page, height } = parts[n], photo = photos[page];
    canvas.width = Math.min(photo.width, 1400); canvas.height = Math.round((canvas.width * height) / photo.width);
    canvas.style.setProperty('--wide', (canvas.width / canvas.height).toFixed(4));
    if (!waits.has(page)) been.add(n);   // one that only said "One moment." has not been looked at
    done.textContent = next() < 0 ? 'Done' : 'Next page';
    turn.hidden = parts.length < 2; at.textContent = partSays(n, parts.length); before.disabled = n === 0;
    pen = [ACROSS / 2, Math.round((parts[n].top + height * 0.12) / square(page))]; down = false;
    done.disabled = waits.has(page);
    goesOver(page);
    draw();
  }
  /** What it says over the page that is showing: that it is still being looked at, or what is left for them to do. */
  const asks = () => { const { page } = parts[n]; says.textContent = waits.has(page) ? 'One moment.' : rubs.some((one) => one.bars && one.page === page) ? ELSE_SAYS : 'Is your name on this page too? Rub it out here as well.'; };
  /** Has the pen go over each of the other pages as it is known where. */
  async function looksOn() {
    for (const { page, found } of later) {
      const spots = await found;
      waits.delete(page);
      rubs.push(...spots.map(its));
      if (parts[n].page !== page || !dialog.open) continue;
      been.add(n);
      done.disabled = false;
      asks(); goesOver(page); draw();
    }
  }
  /** Turns to part `to`, and asks about it. */
  function turnTo(to) {
    n = to; turned = performance.now();
    lift(); show();
    asks();
    canvas.focus();
  }
  /** Where a finger or a pointer is, in the photo's squares. */
  const where = (e) => { const box = canvas.getBoundingClientRect(), { page, top, height } = parts[n], s = square(page); return [((e.clientX - box.left) / box.width) * photos[page].width / s, (top + ((e.clientY - box.top) / box.height) * height) / s]; };
  /** The pen, down, goes on to `to`. Only what it covers is drawn, so that a slow phone keeps up with a finger. */
  function goTo(to) {
    const squares = rubbed(last ?? to, to);
    if (!rub) { rub = { page: parts[n].page, squares: new Map() }; rubs.push(rub); undo.disabled = false; }
    for (const one of squares) rub.squares.set(one.join(), one);
    last = to;
    black(squares);
  }
  const lift = () => { rub = last = null; };
  /** A second finger is down, or the browser has taken the first: they are making the photo bigger, to read which line their name is on (site.css). What the first drew as they began goes; what was rubbed out before that stays, or a name would come back unsaid. */
  const pinched = () => { if (rub && performance.now() - begun < PINCH_MS) { rubs.splice(rubs.indexOf(rub), 1); draw(); } lift(); };

  canvas.addEventListener('pointerdown', (e) => { if (e.isPrimary === false) { pinched(); return; } if (e.button) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); lift(); begun = performance.now(); if (keyed) { keyed = down = false; draw(); } goTo(where(e)); });
  canvas.addEventListener('pointermove', (e) => { if (!rub || !canvas.hasPointerCapture(e.pointerId)) return; for (const one of e.getCoalescedEvents?.() ?? [e]) goTo(where(one)); });
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', pinched);
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      const { page, top, height } = parts[n], s = square(page), by = e.shiftKey ? 4 : 1;
      pen = [Math.max(0, Math.min(ACROSS, pen[0] + step[0] * by)), Math.max(top / s, Math.min((top + height) / s, pen[1] + step[1] * by))];
      if (down) goTo(pen);
    } else if (e.key === ' ' || e.key === 'Enter') { down = !down; if (down) goTo(pen); else lift(); } else return;
    keyed = true;
    draw();
    e.preventDefault();
  });
  canvas.addEventListener('blur', () => { if (keyed) { keyed = down = false; lift(); draw(); } });
  undo.addEventListener('click', () => {
    going = null;   // it does not go on over what is being taken back
    // what they did last on the page in front of them, before what the pen did there by itself; else what they did last on any other. The lines of a page still being looked at are drawn after
    // whatever was rubbed out meanwhile, and Undo took back those in its place: a name stood bare on the screen, beside Done (25 Dec 2026)
    const here = ({ page }) => page === parts[n].page, theirs = ({ bars }) => !bars;
    const i = [(one) => here(one) && theirs(one), here, theirs, () => true].reduce((at, fits) => (at < 0 ? rubs.findLastIndex(fits) : at), -1);
    const [{ page, squares, bars }] = rubs.splice(i, 1), at = bars ? bars[0][0][1] : squares.values().next().value[1] * square(page), inPart = (part) => part.page === page && at >= part.top - square(page) * TIP.h && at < part.top + part.height;
    lift();
    if (inPart(parts[n])) { draw(); if (bars) asks(); } else { n = Math.max(0, parts.findIndex(inPart)); show(); asks(); }   // it is seen to go, whichever page it was on
    if (undo.disabled) says.focus();   // never on Done: another Enter, however much later, sent it with the name on it (24 Dec 2026)
  });
  before.addEventListener('click', () => { n -= 1; stepped = true; show(); asks(); if (before.disabled) canvas.focus(); });   // never left on a key that is off

  document.body.append(dialog);
  dialog.showModal();
  show();
  canvas.focus();   // where the arrow keys move the pen
  const looked = looksOn();
  try {
    // closed by its key, by Escape or Back (which a browser lets us put off once), or by anything else
    await new Promise((settle) => {
      let left = false;
      const over = () => { if (left) return; left = true; if (rubs.length || waits.size) letGo(); settle(); };
      done.addEventListener('click', () => { if (performance.now() - turned < TURNED_MS) return; if (next() < 0) over(); else turnTo(next()); });
      dialog.addEventListener('cancel', (e) => {
        if (e.cancelable === false) return;   // it closes whatever is said here, and that is heard below
        if (rubs.length || waits.size) { e.preventDefault(); if (been.size < parts.length && next() >= 0) { turnTo(next()); return; } if (waits.has(parts[n].page)) return; }
        over();
      });
      // a phone lets its Back be put off once and no more: pressed twice it closes the pen, and it is opened again at a page nobody has seen, while there is one
      dialog.addEventListener('close', () => { if (!left && (rubs.length || waits.size) && been.size < parts.length && next() >= 0) { dialog.showModal(); turnTo(next()); } else over(); });
    });
    const unseen = waits.size > 0;   // closed by the browser itself, with a page not looked at yet: it is, before anything goes
    if (unseen) { going = null; await looked; }
    if (!rubs.length && !unseen) return false;
    for (const key of [undo, done, before]) key.disabled = true;
    canvas.inert = true;
    says.textContent = 'One moment.';
    await keep(await Promise.all(files.map(async (file, page) => {
      const own = rubs.filter((one) => one.page === page), photo = photos[page], s = square(page);
      if (!own.length) return file;
      const made = await redrawn(photo.width, photo.height, (on) => {
        on.drawImage(photo, 0, 0);
        on.fillStyle = BLACK;
        for (const { bars = [] } of own) for (const bar of bars) barOn(on, bar, 1);
        for (const { squares } of own) for (const [x, y] of squares.values()) on.fillRect(Math.floor(x * s), Math.floor(y * s), Math.ceil(s) + 1, Math.ceil(s) + 1);
      });
      if (!made) throw new Error('no picture came of it');
      return new File([made], file.name ?? 'photo.jpg', { type: 'image/jpeg' });
    })));
    return true;
  } finally {
    going = null;   // Done pressed while it was still going over them
    if (dialog.open) dialog.close();   // closed before it goes, as only then does a browser give the keyboard back to the key that opened it (feed.js)
    dialog.remove();
    for (const photo of photos) photo.close();
  }
}
