// The black pen: photos of a letter open big, one at a time, and whatever is rubbed over goes black in the picture itself, here on the device,
// before any of it is sent (24 Dec 2026). How it works told people to cover their name first, and gave them nothing to do it with. It knows
// nothing of the box: it is given the photos and gives back new ones (blackOut), so whatever holds a photo may ask for it.
import { redrawn } from './maker.js';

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

/** What the pen says of the part it is on: nothing where there is only one. */
export const partSays = (n, all) => (all < 2 ? '' : `${n + 1} of ${all}`);

const el = (tag, className, words) => { const made = document.createElement(tag); if (className) made.className = className; if (words) made.textContent = words; return made; };

/** How soon after the first finger a second one means a photo made bigger, and not a hand laid on the glass half way through a name. */
const PINCH_MS = 400;

/** The key that opens it, `press`ed, beside a photo: a line of a letter with black over it (drawn in site.css), and what it does. */
export function penKey(press) {
  const key = el('button', 'btn btn-paper btn-small mynotes-pen'), mark = el('span', 'pen-mark');
  key.type = 'button'; key.setAttribute('aria-haspopup', 'dialog'); mark.setAttribute('aria-hidden', 'true');
  key.append(mark, 'Black out your name and address');
  key.addEventListener('click', press);
  return key;
}

function panel() {
  const dialog = el('dialog', 'pen'), title = el('h2', null, 'Black out your name'), says = el('p', 'pen-says', 'Rub over your name, address and account number. Look after "Dear" too.');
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
 * and Back go on to the next page nobody has looked at yet, before they close it.
 */
export async function blackOut(files, { letGo, keep }) {
  const photos = [];
  for (const file of files) photos.push(await createImageBitmap(file));
  const parts = partsOf(photos), rubs = [];   // each rub: { page, squares }, its squares by their place; the last is what Undo takes back
  const { dialog, says, canvas, undo, done, before, at, turn } = panel(), g = canvas.getContext('2d', { alpha: false });
  const square = (page) => photos[page].width / ACROSS;
  let seen = 0, turned = -Infinity;   // the furthest part looked at, and when a press turned to another
  let n = 0, rub = null, last = null, begun = 0, pen = null, down = false, keyed = false;   // `keyed`: the arrow keys are moving it, so where it is is shown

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
    for (const one of rubs) if (one.page === page) black(one.squares.values());
    if (keyed) { g.strokeStyle = down ? '#ff5a4a' : '#1f6feb'; g.lineWidth = Math.max(2, size / 3); g.strokeRect((pen[0] - TIP.w / 2) * size, (pen[1] - TIP.h / 2) * size - top * scale, TIP.w * size, TIP.h * size); }
    undo.disabled = !rubs.length;
  }
  function show() {
    const { page, height } = parts[n], photo = photos[page];
    canvas.width = Math.min(photo.width, 1400); canvas.height = Math.round((canvas.width * height) / photo.width);
    canvas.style.setProperty('--wide', (canvas.width / canvas.height).toFixed(4));
    done.textContent = n < parts.length - 1 ? 'Next page' : 'Done';
    turn.hidden = parts.length < 2; at.textContent = partSays(n, parts.length); before.disabled = n === 0;
    pen = [ACROSS / 2, Math.round((parts[n].top + height * 0.12) / square(page))]; down = false;
    draw();
  }
  /** Turns to part `to`, and asks about it. */
  function turnTo(to) {
    n = to; seen = Math.max(seen, n); turned = performance.now();
    lift(); show();
    says.textContent = 'Is your name on this page too? Rub it out here as well.';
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
    const { page, squares } = rubs.pop(), [, y] = squares.values().next().value, at = y * square(page), here = (part) => part.page === page && at >= part.top - square(page) * TIP.h && at < part.top + part.height;
    lift();
    if (here(parts[n])) draw(); else { n = Math.max(0, parts.findIndex(here)); show(); }   // it is seen to go, whichever page it was on
    if (undo.disabled) says.focus();   // never on Done: another Enter, however much later, sent it with the name on it (24 Dec 2026)
  });
  before.addEventListener('click', () => { n -= 1; show(); });

  document.body.append(dialog);
  dialog.showModal();
  show();
  canvas.focus();   // where the arrow keys move the pen
  try {
    // closed by its key, by Escape or Back (which a browser lets us put off once), or by anything else
    await new Promise((settle) => {
      let left = false;
      const over = () => { if (left) return; left = true; if (rubs.length) letGo(); settle(); };
      done.addEventListener('click', () => { if (performance.now() - turned < TURNED_MS) return; if (n < parts.length - 1) turnTo(n + 1); else over(); });
      dialog.addEventListener('cancel', (e) => {
        if (rubs.length) { e.preventDefault(); if (e.cancelable !== false && seen < parts.length - 1) { turnTo(seen + 1); return; } }
        over();
      });
      dialog.addEventListener('close', over);
    });
    if (!rubs.length) return false;
    for (const key of [undo, done, before]) key.disabled = true;
    canvas.inert = true;
    says.textContent = 'One moment.';
    await keep(await Promise.all(files.map(async (file, page) => {
      const own = rubs.filter((one) => one.page === page), photo = photos[page], s = square(page);
      if (!own.length) return file;
      const made = await redrawn(photo.width, photo.height, (on) => {
        on.drawImage(photo, 0, 0);
        on.fillStyle = BLACK;
        for (const { squares } of own) for (const [x, y] of squares.values()) on.fillRect(Math.floor(x * s), Math.floor(y * s), Math.ceil(s) + 1, Math.ceil(s) + 1);
      });
      if (!made) throw new Error('no picture came of it');
      return new File([made], file.name ?? 'photo.jpg', { type: 'image/jpeg' });
    })));
    return true;
  } finally {
    if (dialog.open) dialog.close();   // closed before it goes, as only then does a browser give the keyboard back to the key that opened it (feed.js)
    dialog.remove();
    for (const photo of photos) photo.close();
  }
}
