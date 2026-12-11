// My notes, beside a shared reel: questions and thoughts about it, typed or said aloud, kept
// on this device, and then one button that has Claude make the next reel from them. The
// service tells Claude the whole chain of reels that led here, with the notes each was made
// from (service/writer.mjs), so the next reel answers them in context.
// It is one line to write in, with a paperclip before it for a photo or a PDF, which waits
// in the list like a note, and a microphone after it. Its markup is notesHtml in service/site.mjs.
import { calm } from './calm.js';
import { count } from './count.js';
import { endAtWord } from './reels.js';
import { calledMine, deviceStorage, mineStorage, readMine, rememberMine, unreached, WRITING_TITLE } from './mine.js';
import { ABOUT_MAX, base64Of, EFFORT_KEPT, EFFORT_SAYS, EFFORTS, fileGiven, GivenError, givenFrom, isVideoLink, NOTE_MAX, NOTES_MAX, readEffort, TEXT_MAX, VIDEO_SAYS } from './given.js';
import { shrinkPicture } from './maker.js';
import { canRecord, recordForService } from './hearing.js';
import { readNarrator } from './voice.js';

/** Where a reel's notes are kept on this device. */
const keyOf = (id) => `pixelreel-notes:${id}`;
/** Said when a note is put in and this browser cannot keep it. */
const NOT_KEPT = 'This browser will not keep notes, so they go when the page is left.';

/** The notes kept for reel `id`: a list of strings, oldest first. Nothing kept, or nowhere to keep it, is an empty list. */
/** How tall My notes' line is, holding words `tall` pixels high (its scrollHeight, with its padding): its lines, up to
 * MOST_LINES of them, what the last line's letters reach under it past its padding, its padding and its border. Counted in
 * lines, so that grown to its most and scrolled to its end it shows whole lines, the first not cut by its top edge. */
export const MOST_LINES = 8;
export function grownTo(tall, { lineHeight, paddingTop, paddingBottom, borderTopWidth, borderBottomWidth }) {
  const line = parseFloat(lineHeight), padding = parseFloat(paddingTop) + parseFloat(paddingBottom);
  const edges = padding + parseFloat(borderTopWidth) + parseFloat(borderBottomWidth);
  if (!(line > 0)) return tall - padding + edges;
  const words = tall - padding, lines = Math.max(1, Math.round(words / line)), under = Math.max(0, words - lines * line);
  return Math.min(lines, MOST_LINES) * line + under + edges;
}

export function readNotes(storage, id) {
  try {
    const kept = JSON.parse(storage?.getItem(keyOf(id)) ?? '[]');
    return Array.isArray(kept) ? kept.filter((note) => typeof note === 'string' && note.trim()).slice(0, NOTES_MAX) : [];
  } catch {
    return [];
  }
}

/** Keeps `notes` for reel `id`. False if they could not be kept (they still show until the page is left). */
export function writeNotes(storage, id, notes) {
  try {
    if (notes.length) storage.setItem(keyOf(id), JSON.stringify(notes));
    else storage.removeItem(keyOf(id));
    return true;
  } catch {
    return false;
  }
}

/** Which things to try on the make page this device has made a reel of, oldest first: boot.js puts them last there. */
const TRIED = 'pixelreel-tried';

/** Notes that of `offered` (the make page's things to try) a reel has been made from `made`. Only the site's own words are kept. */
export function rememberTried(storage, made, offered) {
  const fresh = made.filter((words) => offered.includes(words));
  if (!fresh.length) return;
  let kept;
  try { kept = JSON.parse(storage.getItem(TRIED) ?? '[]'); } catch { kept = []; }
  const before = Array.isArray(kept) ? kept.filter((words) => offered.includes(words) && !fresh.includes(words)) : [];
  try {
    storage.setItem(TRIED, JSON.stringify([...before, ...fresh]));
  } catch {
    // nowhere to keep it: the same things to try come up next time
  }
}

/** Where the make page's notes wait, once sent, until their reel is made. */
const askedKey = (id) => `pixelreel-asked:${id}`;

/**
 * The make page's notes are for one reel: once it is asked for (`id`), the ones it was made
 * from (`sent`) leave the page, so the next reel made there is not about the last one too.
 * They wait to one side until the reel's page knows how it went (see settleAsked). Any it
 * was not made from (`left`: there were notes on the page when a suggestion was pressed,
 * or something was shared from a phone) stay where they were.
 */
export function sentFirst(storage, id, sent, left = []) {
  try { storage.setItem(askedKey(id), JSON.stringify(sent)); } catch { /* nowhere to keep them */ }
  writeNotes(storage, 'make', left);
}

/** The longest name that what was asked for is shown by, while its reel is written. */
export const ASKED_MAX = 60;

/**
 * What reel `id` was asked for on the make page, on this device, while its page waits for it:
 * the first note it was asked with, on one line and cut at a word to no more than ASKED_MAX
 * letters; or '' (asked for with a photo or a PDF alone, elsewhere, or already settled).
 *
 * Also '' where that note is writing pasted in to explain, not a request: of more than one line
 * or longer than a request may be, as given.js tells them apart. Its first words are no name:
 * a letter's are its greeting and the account number under it, and they stood over the reel
 * and in the tab, "Dear Customer, Account number…" (round 150, Lee), as a PDF's never do.
 */
export function askedFor(storage, id) {
  let asked;
  try { asked = JSON.parse(storage?.getItem(askedKey(id)) ?? 'null'); } catch { asked = null; }
  const note = Array.isArray(asked) ? asked.find((one) => typeof one === 'string' && one.trim()) : null;
  if (!note || note.trim().includes('\n') || note.trim().length > ABOUT_MAX) return '';
  const line = note.replace(/\s+/g, ' ').trim();
  if (line.length <= ASKED_MAX) return line;
  const room = line.slice(0, ASKED_MAX), space = room.lastIndexOf(' ');
  return endAtWord(space > ASKED_MAX / 2 ? room.slice(0, space) : room);
}

/**
 * Reel `id`'s page says how it went: made, and the notes it was asked with are done with;
 * or not, and they go back on the make page (before any written since), for "Try something
 * else" to start from. Nothing happens for a reel that was not asked for on the make page.
 */
export function settleAsked(storage, id, made) {
  let asked;
  try { asked = JSON.parse(storage?.getItem(askedKey(id)) ?? 'null'); } catch { asked = null; }
  if (!Array.isArray(asked)) return;
  try { storage.removeItem(askedKey(id)); } catch { /* nowhere to keep them */ }
  if (made) return;
  const now = readNotes(storage, 'make');
  writeNotes(storage, 'make', [...asked.filter((note) => typeof note === 'string' && !now.includes(note)), ...now].slice(0, NOTES_MAX));
}

/**
 * A note as it is kept: one line, no longer than a note may be. Empty for nothing worth
 * keeping. With `first` (the make page, where a note may be a pasted transcript), its lines
 * are kept, and it may be as long as a piece of writing.
 */
export const tidyNote = (words, { first = false } = {}) => (first
  ? String(words ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, TEXT_MAX)
  : String(words ?? '').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX));

/** Where the language last chosen for a reel is kept (the same as maker.js keeps it in). */
const LANGUAGE = 'pixelreel-language';

/**
 * What to send to make a reel from `notes`: the next reel after reel `id`, or with `first`, a
 * first reel from the make page, read by whoever was chosen on this device, in the language
 * chosen last (the service keeps a reel it follows in that reel's own). `data` is the photo
 * or PDF clipped to the notes, if there is one: its bytes in base64. `effort` is how much
 * drawing was chosen (EFFORTS in given.js): it is sent only when it is not Medium.
 */
export function noteRequest(id, notes, { first = false, storage = null, data = null, effort = 'medium' } = {}) {
  const clipped = data ? { file: { data } } : {};
  const drawn = effort === 'low' || effort === 'high' ? { effort } : {};   // how much drawing, where it is not the usual (Drawing, in My notes)
  if (!first) return { next: id, notes, ...clipped, ...drawn };
  let language = null;
  try { language = storage?.getItem(LANGUAGE) || null; } catch { /* nothing kept */ }
  return { notes, ...clipped, ...(language && language !== 'english' ? { language } : {}), ...(storage && readNarrator(storage) ? { narrator: readNarrator(storage) } : {}), ...drawn };
}

/**
 * Which key shows after the line: 'mic' while there is nothing in it to add (where the
 * microphone can hear: `hears`) and for as long as it is listening, 'save' (the arrow that
 * adds the note) once there are `words` in it, or null. Only ever one of them, as in the
 * chat boxes people know.
 */
export function keyAfter({ words = false, hears = false, listening = false } = {}) {
  if (hears && (listening || !words)) return 'mic';
  return words ? 'save' : null;
}

/**
 * What a photo or a PDF in My notes says of itself, under its name: what happens to it, in the
 * privacy page's own words, at the moment it is given, which is when someone wary of handing over
 * a letter with their account on it wants to know (round P10 on a phone, Lee). Its two sentences
 * are each kept whole.
 */
export const FILE_SAYS = ['It goes to Claude to write your reel.', 'Pixel Reel does not keep it.'];

/** What the page says when a second photo or PDF takes the place of the first: a reel is made from one. */
export const ONE_FILE_SAYS = 'One photo or PDF for a reel. This one took the place of the first.';

/** True when there is something to make a reel from: a note, a photo or a PDF, or words still in the line. */
export const canMake = ({ notes = 0, clipped = false, words = false } = {}) => notes > 0 || clipped || words;

/**
 * How the microphone hears a note, in this browser: the browser's own speech recognition,
 * or null where it has none that works, and the service must hear it instead. Brave has the
 * name but no service behind it: every go ends in a network error, so it is treated as
 * having none.
 */
export function speechHere(scope = globalThis) {
  if (scope.navigator?.brave) return null;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

/** A small square picture of a photo, to show it in the list, or null if this browser cannot draw it. */
async function thumbOf(file) {
  try {
    const picture = await createImageBitmap(file), side = 88;
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side, className: 'mynotes-thumb' });
    const scale = Math.max(side / picture.width, side / picture.height), wide = picture.width * scale, high = picture.height * scale;
    canvas.getContext('2d').drawImage(picture, (side - wide) / 2, (side - high) / 2, wide, high);
    picture.close();
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  } catch {
    return null;
  }
}

/** The least a phone's keyboard takes of the screen, in pixels: less than this missing is a browser's own bar coming or going. */
export const KEYBOARD_LEAST = 150;

/**
 * Whether a key pressed on the make page starts a note, wherever on the page the keyboard is:
 * a letter, a figure or a mark by itself. Not Space, which moves the page down, nor a key held
 * with Ctrl, Alt or the command key, which is the browser's.
 */
export const startsNote = ({ key = '', ctrlKey = false, altKey = false, metaKey = false, isComposing = false } = {}) =>
  [...key].length === 1 && key !== ' ' && !ctrlKey && !altKey && !metaKey && !isComposing;

/**
 * Whether a key pressed asks for the reel to be made: Enter with Ctrl held, or a Mac's Command,
 * as it sends what is written wherever people write to a machine. Enter alone saves a note.
 */
export const makesReel = ({ key = '', ctrlKey = false, metaKey = false, altKey = false, shiftKey = false, isComposing = false, repeat = false } = {}) =>
  key === 'Enter' && (ctrlKey || metaKey) && !altKey && !shiftKey && !isComposing && !repeat;

/**
 * How many pixels the page goes up so that the button that makes the reel is in sight above a
 * phone's keyboard: the button's foot (`makeBottom`) to the foot of what the keyboard leaves
 * showing (`viewTop`, `viewHeight`: the visual viewport), and never so far that the line being
 * written in (`boxTop`) goes under the top bar (`head` pixels of it showing). 0 when the
 * button is in sight already. All from the top of the page as it is laid out on the screen.
 */
export const clearOfKeyboard = ({ boxTop = 0, makeBottom = 0, viewTop = 0, viewHeight = 0, head = 0, gap = 8 } = {}) => {
  const under = makeBottom + gap - (viewTop + viewHeight);
  if (!(under > 0)) return 0;
  return Math.max(0, Math.round(Math.min(under, boxTop - gap - (viewTop + head))));
};

/**
 * Whether what has the keyboard (`el`) takes typing or a paste itself, so the page leaves it
 * alone: somewhere to write, a list to choose from, a player (whose keys are its own), or
 * anything in a panel laid over the page.
 */
export const takesKeys = (el) => Boolean(el?.closest?.('input, textarea, select, [contenteditable], .reel, dialog'));

/**
 * `words` put into a line that says `value`, in place of what is chosen in it (`start` to
 * `end`), as far as the `most` letters it holds allow: { value, caret, cut }, `cut` when some
 * were left out.
 */
export function writtenIn(value, words, { start = value.length, end = start, most = NOTE_MAX } = {}) {
  const fits = words.slice(0, Math.max(0, most - value.length + (end - start)));
  return { value: value.slice(0, start) + fits + value.slice(end), caret: start + fits.length, cut: fits.length < words.length };
}

/**
 * What My notes says when more words are pasted into its line than it holds: on a reel, a
 * note is a question or a thought, so a whole letter has a better place.
 */
export const cutShort = (first = false) => (first
  ? `That is more than ${TEXT_MAX.toLocaleString('en-GB')} letters, so only the start of it went in.`
  : `A note here can be ${NOTE_MAX} letters, so only the start of that went in. To make a reel of all of it, paste it on the make page.`);

/**
 * Wakes My notes on a reel's page, for reel `id`. Gives back { ready(), gone() }: the page
 * says when the reel can be followed (it is ready to play), or has gone or failed.
 */
export function startNotes(id, { first = false } = {}) {
  const panel = document.getElementById('mynotes');
  if (!panel) return { ready() {}, gone() {} };
  const list = document.getElementById('mynotes-list'), form = document.getElementById('mynotes-add'), box = document.getElementById('mynotes-box');
  const mic = document.getElementById('mynotes-mic'), saver = document.getElementById('mynotes-save'), make = document.getElementById('mynotes-make'), says = document.getElementById('mynotes-says');
  const filer = document.getElementById('mynotes-file'), files = document.getElementById('mynotes-files');
  const trying = document.getElementById('mynotes-try');   // things to try, on the make page while it is empty
  const tries = [...trying?.querySelectorAll('button[data-try-note]') ?? []];
  const paper = document.getElementById('mynotes-paper'), crossed = document.getElementById('mynotes-cross');
  const draws = [...document.querySelectorAll('#mynotes-draw input')];   // Drawing: Low, Medium, High, where the service draws
  const storage = deviceStorage();
  let notes = readNotes(storage, id), followable = false, busy = false;
  let clipped = null;     // the photo or PDF waiting with the notes: { file, type, name, thumb, after }, `after` being how many notes are above it
  let listening = null;   // the microphone, while it is on
  let micBusy = false;    // while the browser asks whether it may be used, and while the last words said are written down
  let chosen = 'medium';      // Drawing: how much the next reel gets (EFFORTS in given.js)
  let toldDrawing = false;    // while what the box says is what the choice of Drawing said
  panel.hidden = false;
  // each step towards a reel is counted (count.js), from the make page or from the notes on a reel, never what was written
  const from = first ? 'make' : 'notes', counted = new Set();
  const step = (name, more = {}) => count('make_step', { step: name, from, ...more });
  const stepOnce = (name, more) => { if (!counted.has(name)) { counted.add(name); step(name, more); } };

  const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text ? { textContent: text } : {});
  const button = (text, cls) => Object.assign(el('button', cls, text), { type: 'button' });
  /** A note's X, named for a screen reader by what it removes. */
  const cross = (removes) => {
    const remove = button('', 'mynotes-key mynotes-x');
    remove.setAttribute('aria-label', removes);
    remove.append(crossed.content.firstElementChild.cloneNode(true));
    return remove;
  };

  const keep = () => writeNotes(storage, id, notes);
  const full = () => notes.length >= NOTES_MAX;
  /**
   * The thing to try that was pressed, while it is all there is: it stays where it was, ticked,
   * rather than going to the list, so nothing goes from under the finger and no room is left
   * empty. Not one this screen shows no longer (a phone shows two, a wider screen four): that
   * is a note like any other.
   */
  const picked = () => (notes.length === 1 && !clipped ? tries.find((one) => tidyNote(one.textContent, { first }) === notes[0] && one.getClientRects().length) ?? null : null);
  function settle() {
    const words = Boolean(box.value.trim());
    // a link to a video in the line is said to be one as it is put there, and Make my reel is not gold for it: said only once
    // it was pressed, and left gold over the link it had just turned away, it asked to be pressed again (round 155, Priya)
    const video = words && isVideoLink(box.value);
    if (video) says.textContent = VIDEO_SAYS;
    else if (says.textContent === VIDEO_SAYS) says.textContent = '';
    // what a choice of Drawing said goes with the next thing done in the box: it was about the choice, and is read by then
    if (toldDrawing && says.textContent === EFFORT_SAYS[chosen]) says.textContent = '';
    toldDrawing = false;
    // What is still in the line goes with the rest; so does a note being said, once its last
    // words are written down. With nothing to make a reel from yet, the button is not gold,
    // but it can still be pressed: that puts the cursor in the line, which is what is wanted next.
    make.disabled = busy || !followable || micBusy;
    panel.classList.toggle('is-followable', followable);   // beside a reel still being made, site.css keeps Make my next reel out of sight until it is
    panel.classList.toggle('is-writing', words);   // beside the player, site.css has the things to try give way to words being written
    make.setAttribute('aria-disabled', String(!canMake({ notes: notes.length, clipped: Boolean(clipped), words: words && !video })));
    box.disabled = full();
    box.placeholder = full() ? `${NOTES_MAX} notes is the most` : 'Add a note';
    const after = keyAfter({ words, hears, listening: Boolean(listening) || micBusy });
    const held = document.activeElement;
    mic.hidden = after !== 'mic';
    saver.hidden = after !== 'save';
    mic.disabled = full() || micBusy;
    saver.disabled = full();
    filer.disabled = busy;
    if (trying) {
      const chosen = picked();
      trying.hidden = !chosen && (notes.length > 0 || Boolean(clipped));
      for (const one of tries) {
        one.disabled = busy;
        one.setAttribute('aria-pressed', String(one === chosen));
      }
    }
    if ((held === mic && mic.hidden) || (held === saver && saver.hidden)) (after === 'mic' ? mic : after === 'save' ? saver : box).focus();   // the key in hand gave way to the other
  }

  function noteItem(note, at) {
    const item = el('li', 'mynotes-note'), words = el('p', null, note);
    const remove = cross(`Remove this note: ${note}`);
    item.append(words, remove);
    // taken off only once it is asked twice, since it cannot be put back
    remove.addEventListener('click', () => {
      const sure = el('div', 'mynotes-sure'), yes = button('Yes, remove it', 'btn btn-gold btn-small'), no = button('No, keep it', 'btn btn-paper btn-small');
      sure.append(el('p', null, 'Remove this note?'), yes, no);
      remove.replaceWith(sure);
      item.classList.add('is-asking');
      yes.focus({ preventScroll: true });
      item.scrollIntoView({ block: 'nearest' });   // the whole question, with both its answers
      no.addEventListener('click', () => draw(at));
      yes.addEventListener('click', () => {
        notes = notes.filter((_, i) => i !== at);
        if (clipped && at < clipped.after) clipped.after -= 1;
        keep();
        says.textContent = 'Note removed.';
        draw();
        box.focus();
      });
    });
    return item;
  }

  /** The photo or PDF, in the list where it was added, and what happens to it. It is still in hand, so its X takes it off at once. */
  function clipItem() {
    const pdf = clipped.type === 'application/pdf', what = pdf ? 'PDF' : 'Photo';
    const item = el('li', 'mynotes-note is-file'), words = el('p', null, pdf ? clipped.name || what : what);
    const told = el('p', 'mynotes-file-says');
    told.append(el('span', 'whole', FILE_SAYS[0]), ' ', el('span', 'whole', FILE_SAYS[1]));
    const remove = cross(`Remove this ${pdf ? 'PDF' : 'photo'}`);
    item.append(clipped.thumb ?? paper.content.firstElementChild.cloneNode(true), words, told, remove);   // read in that order: what it is, what happens to it, its X
    remove.addEventListener('click', () => {
      clipped = null;
      says.textContent = `${what} removed.`;
      draw();
      box.focus();
    });
    return item;
  }

  let ticked = null;   // the thing to try ticked when the list was last drawn
  function draw(focus = null) {
    ticked = picked();
    const items = ticked ? [] : notes.map(noteItem);   // a thing to try that was pressed is ticked where it is, not here
    if (clipped) items.splice(Math.min(clipped.after, items.length), 0, clipItem());
    list.replaceChildren(...items);
    settle();
    if (focus !== null) list.querySelectorAll('.mynotes-note:not(.is-file) .mynotes-x')[focus]?.focus();
  }

  /** Keeps what is in the line as a note; false only when it cannot be one (a link to a video), which is said. `how` it got there is counted. */
  function save(how = saidIt ? 'said' : 'typed') {
    const note = tidyNote(box.value, { first });
    // Claude cannot watch a video, so a link to one is said so at once, and stays in the line, rather than cost a reel that cannot be made
    if (note && isVideoLink(note)) { says.textContent = VIDEO_SAYS; box.select(); return false; }
    box.value = '';
    grow();
    if (!note || full()) { settle(); return true; }
    notes = [...notes, note];
    stepOnce('note_added', { how });
    saidIt = false;
    says.textContent = keep() ? '' : NOT_KEPT;
    draw();
    list.lastElementChild?.scrollIntoView({ block: 'nearest' });
    aboveKeyboard();
    return true;
  }

  // A phone's keyboard lies over the foot of the page, and the page does not know: the line is kept in sight by the
  // browser, and the button that makes the reel, under the line, was left behind the keyboard, more so with every note
  // saved (overnight round 8, a teenager in a hurry). While the line has the keyboard, the page goes up just far enough
  // to show the button too: when the keyboard comes, when a note is saved, and when the line grows.
  const view = globalThis.visualViewport;
  function aboveKeyboard() {
    if (!view || document.activeElement !== box || view.height > innerHeight - KEYBOARD_LEAST) return;
    if (getComputedStyle(make).visibility === 'hidden') return;   // beside a reel still being made
    const top = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
    const by = clearOfKeyboard({ boxTop: box.getBoundingClientRect().top, makeBottom: make.getBoundingClientRect().bottom, viewTop: view.offsetTop, viewHeight: view.height, head: Math.max(0, top - view.offsetTop) });
    if (by) scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
  }
  view?.addEventListener('resize', aboveKeyboard);

  // The line grows with what is in it a whole line at a time, up to eight, then scrolls, so it
  // shows whole lines at the usual letters and at the biggest: it grew to 240 pixels, which
  // in the biggest letters was six lines and a part, and a question of seven sat scrolled the
  // part, its first line cut by its top edge (round 113, Maureen). Its room above and below
  // its words is a border, which does not scroll (site.css). Empty, it is as tall as the words
  // that say what it is for, which take two lines on a small phone with the biggest letters
  // (a browser does not count those words, so they are put in to be measured).
  const grow = () => {
    const empty = !box.value;
    if (empty) box.value = box.placeholder;
    box.style.height = 'auto';
    box.style.height = `${grownTo(box.scrollHeight, getComputedStyle(box))}px`;
    if (empty) box.value = '';
  };
  // writing at the end of its words, it is at its end: a browser brings only the caret into sight, which is shorter than
  // its line, and left it a pixel or two short, a sliver of the line before over the first
  box.addEventListener('input', () => { grow(); if (box.selectionEnd === box.value.length) box.scrollTop = box.scrollHeight; settle(); });
  let tall = 0;
  box.addEventListener('input', () => { if (box.offsetHeight > tall) aboveKeyboard(); tall = box.offsetHeight; });   // once it has grown: the button under it has gone down
  // and it is measured again when its width or its letters change (the screen is turned, Make it comfy, a font arriving)
  if (typeof ResizeObserver === 'function') new ResizeObserver(grow).observe(form);
  new MutationObserver(grow).observe(document.documentElement, { attributes: true, attributeFilter: ['data-font', 'data-size', 'data-space'] });
  document.fonts?.ready.then(grow);

  // Enter saves the note; Shift and Enter starts a new line in it
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.ctrlKey || e.metaKey) return;   // with Ctrl or Command it makes the reel, below
    e.preventDefault();
    if (listening) stopListening({ thenSave: true });
    else save();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (listening) stopListening({ thenSave: true });
    else save();
    box.focus();
  });

  // Said aloud: the words are written into the line as they are heard, and the note is
  // saved when the microphone is pressed again, or Enter is. The browser's own speech
  // recognition hears it where it works; elsewhere (Brave, Firefox) the page records it and
  // the service writes it down (site/js/hearing.js), where the service can.
  const Speech = speechHere(), serviceHears = panel.closest('[data-mic]')?.dataset.mic === 'on' && canRecord();
  const hears = Boolean(Speech || serviceHears);
  let useService = !Speech, before = '', saveAfter = false, makeAfter = false, saidIt = false;
  /** What the microphone does when pressed, for a screen reader and for a mouse held over it: it has no word on it. Its
   * title alone, which names it too: as its aria-label as well, a screen reader could say it twice (notesHtml). */
  const nameMic = (does) => { mic.title = does; };
  const show = (said) => {
    box.value = `${before} ${said}`.trim().slice(0, first ? TEXT_MAX : NOTE_MAX);
    grow();
    box.scrollTop = box.scrollHeight;
    settle();   // with words heard, there is something to make a reel from
  };
  const NO_MIC = 'The microphone is switched off for this page. Type the note instead.', NOT_HEARD = 'That could not be heard. Type the note instead.';
  function stopListening({ thenSave = false } = {}) {
    saveAfter = saveAfter || thenSave;
    listening?.stop();
  }
  function stopped() {
    listening = null;
    micBusy = false;
    mic.classList.remove('on');
    mic.setAttribute('aria-pressed', 'false');
    nameMic('Speak');
    panel.classList.remove('is-listening');
    const kept = saveAfter ? save() : true;
    saveAfter = false;
    settle();
    if (makeAfter) { makeAfter = false; if (kept && !make.disabled && canMake({ notes: notes.length, clipped: Boolean(clipped) })) makeFrom(notes, clipped); }
  }
  function on(listener) {
    listening = listener;
    micBusy = false;
    says.textContent = '';
    mic.classList.add('on');
    mic.setAttribute('aria-pressed', 'true');
    saidIt = true;
    stepOnce('mic_on');
    nameMic('Done');
    panel.classList.add('is-listening');
    settle();
  }

  function listenInBrowser() {
    const heard = new Speech();
    heard.lang = navigator.language || 'en-GB';   // the speaker's own English (en-IE, en-GB), which hears an accent better
    heard.continuous = true;
    heard.interimResults = true;
    heard.onresult = (event) => show([...event.results].map((result) => result[0].transcript).join('').replace(/\s+/g, ' '));
    heard.onerror = (event) => {
      // a browser with the name and no service behind it: the service hears instead, from now on
      if (event.error === 'network' && serviceHears && !useService) { useService = true; heard.onend = null; listening = null; stopped(); listenWithService(); return; }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') says.textContent = NO_MIC;
      else if (event.error !== 'aborted' && event.error !== 'no-speech') says.textContent = NOT_HEARD;
    };
    heard.onend = () => { if (listening === heard) stopped(); };
    try { heard.start(); } catch { return; }
    on(heard);
  }

  async function listenWithService() {
    micBusy = true;   // while the browser asks whether the microphone may be used
    settle();
    let recording, held = null;
    try {
      recording = await recordForService({ onText: (said) => { if (listening === held) show(said); } });
    } catch (err) {
      micBusy = false;
      says.textContent = err?.name === 'NotAllowedError' || err?.name === 'SecurityError' ? NO_MIC : NOT_HEARD;
      settle();
      return;
    }
    held = {
      stop: async () => {
        if (held.stopping) return;
        held.stopping = true;
        micBusy = true;   // the last few words are still being written down
        nameMic('One moment');
        settle();
        try {
          show(await recording.stop());
        } catch {
          says.textContent = NOT_HEARD;
        }
        if (listening === held) stopped();
      }
    };
    on(held);
  }

  mic.addEventListener('click', () => {
    if (listening) { stopListening({ thenSave: true }); return; }
    before = box.value.trim();
    if (useService) listenWithService();
    else listenInBrowser();
  });

  // the next reel: made from these notes, and the photo or PDF with them, with the chain that led here (on the make page, the visitor's first)
  async function makeFrom(given, clip = null, how = 'button') {
    busy = true;
    settle();
    says.textContent = 'One moment.';
    step('make_pressed', { how, notes: given.length, file: clip ? (clip.type === 'application/pdf' ? 'pdf' : 'picture') : 'none', ...(draws.length ? { drawing: drawing() } : {}) });
    try {
      const data = clip ? await base64Of(clip.file) : null;
      const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(noteRequest(id, given, { first, storage, data, effort: drawing() })) });
      const answer = await res.json().catch(() => ({}));
      if (!res.ok || !answer.watch) throw new Error(answer.error || 'That did not work. Try again in a minute.');
      rememberMine(mineStorage(), answer);
      if (trying) rememberTried(storage, given, [...trying.querySelectorAll('button[data-try-note]')].map((one) => one.textContent));
      if (first) {
        // the notes it was made from leave the page, and the photo or PDF if it went too; any others stay for another reel
        notes = notes.filter((note) => !given.includes(note));
        if (clip) clipped = null;
        sentFirst(storage, answer.id, given, notes);
        draw();   // nor are they here if this page is come back to
      }
      await step('reel_begun');   // before the page is left, or it is lost
      location.assign(answer.watch);
    } catch (err) {
      step('make_failed');
      says.textContent = err instanceof TypeError ? unreached(navigator.onLine) : err.message;
      busy = false;
      settle();
    }
  }
  // Drawing: how much the next reel gets, kept on this device and the same beside every reel. The one chosen is marked
  // by what the page itself says (data-draw, site.css), which boot.js has said already before the page was drawn, so
  // someone who chose High does not see Medium first. Choosing one says what it does, and makes nothing.
  chosen = draws.length ? readEffort(storage) : 'medium';
  const drawing = () => chosen;
  const showDrawing = () => {
    document.documentElement.dataset.draw = chosen;
    for (const one of draws) one.checked = one.value === chosen;
  };
  if (draws.length) showDrawing();
  for (const one of draws) {
    one.addEventListener('change', () => {
      if (!one.checked || !EFFORTS.includes(one.value)) return;
      chosen = one.value;
      try { storage?.setItem(EFFORT_KEPT, chosen); } catch { /* nowhere to keep it: it holds for this page */ }
      showDrawing();
      says.textContent = EFFORT_SAYS[chosen];
      toldDrawing = true;
      step('drawing_chosen', { drawing: chosen });
    });
  }

  let clipping = Promise.resolve();   // a photo or PDF that is still being looked at: the reel waits for it
  make.addEventListener('click', async () => {
    await clipping;
    // pressed while a note is being said: the note is finished and saved first, then the reel is made
    if (listening) { makeAfter = true; stopListening({ thenSave: true }); return; }
    if (box.value.trim() && !save()) return;   // what is still in the line is a note too, unless it cannot be one
    if (canMake({ notes: notes.length, clipped: Boolean(clipped) })) makeFrom(notes, clipped);
    else box.focus();   // nothing to make a reel from yet: here is where to write it
  });

  // A photo or a PDF, chosen with the paperclip (or taken, on a phone), dropped on the page
  // or pasted into the line: it waits in the list, like a note, until the reel is made. One
  // at a time: another takes its place. A file of plain writing is its words, so it is a note.
  async function clip(file, { andMake = false } = {}) {
    says.textContent = '';
    let held;
    try {
      held = await fileGiven(file, { shrink: shrinkPicture });
    } catch (err) {
      says.textContent = err instanceof GivenError ? err.message : 'That could not be read. Try another.';
      return;
    }
    if (held.file) {
      const second = Boolean(clipped);
      clipped = { file: held.file, type: held.type, name: file.name ?? '', thumb: held.type === 'application/pdf' ? null : await thumbOf(held.file), after: clipped?.after ?? notes.length };
      stepOnce('file_added', { file: held.type === 'application/pdf' ? 'pdf' : 'picture' });
      draw();
      // A second one took the first one's place without a word: a letter's second page, photographed after its first,
      // left the list saying Photo as before, and the reel was made from the second page alone (overnight round 5,
      // someone who makes a reel of every letter and bill). The page says so, as it says a note or a photo is removed.
      if (second) says.textContent = ONE_FILE_SAYS;
      list.querySelector('.is-file')?.scrollIntoView({ block: 'nearest' });
      // something shared from a phone is a reel of its own: notes already on the page are not mixed into it
      if (andMake) makeFrom([], clipped, 'shared');
    } else {
      add(held.words, { andMake });
    }
  }
  /** Clips `file` on, and has the button that makes the reel wait until it is. */
  const clipOn = (file, more) => { clipping = clip(file, more); return clipping; };
  filer.addEventListener('click', () => files.click());
  files.addEventListener('change', () => {
    const [file] = files.files;
    files.value = '';   // so the same file can be chosen again
    if (file) clipOn(file);
  });
  // anything dropped on the page: a photo or a PDF is clipped on, a link or some words become a note
  const page = panel.closest('section');
  page?.addEventListener('dragover', (e) => e.preventDefault());
  page?.addEventListener('drop', (e) => {
    const given = givenFrom(e.dataTransfer);
    if (!given) return;
    e.preventDefault();
    if (given.file) clipOn(given.file);
    else add(given.words);
  });
  // a picture pasted into the line (a screenshot, say) is clipped on; words are pasted as words
  box.addEventListener('paste', (e) => {
    const given = givenFrom(e.clipboardData, { words: true });
    if (!given?.file) {
      // the box keeps as much as it holds and drops the rest without a word: so the page says so
      const room = (first ? TEXT_MAX : NOTE_MAX) - box.value.length + (box.selectionEnd - box.selectionStart);
      if (given?.words && given.words.length > room) says.textContent = cutShort(first);
      return;
    }
    e.preventDefault();
    clipOn(given.file);
  });
  // Typed or pasted with the keyboard anywhere on the page, not in the line: it goes to the line
  // all the same, as a search page's box takes what is typed at it. On a laptop the make page
  // opened with the keyboard nowhere, so a question typed straight away, or a copied link
  // pasted, went nowhere, without a word (overnight round 1, a first visit). The keyboard is
  // not put in the line as the page opens: a phone would cover half the page with its keys, and
  // a screen reader would start in the middle of it. Typing is taken on the make page only;
  // beside a reel the keys are the player's.
  const usable = () => !panel.hidden && !box.disabled && !busy;
  if (first) {
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || !usable() || !startsNote(e) || takesKeys(e.target)) return;
      box.focus();   // the letter itself is written by the browser, into what now has the keyboard
    });
  }
  // Ctrl and Enter (a Mac's Command and Enter) is Make my reel, from the line or from anywhere on the page that takes no keys itself
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !makesReel(e) || !usable() || make.disabled || (e.target !== box && takesKeys(e.target))) return;
    e.preventDefault();
    make.click();
  });
  document.addEventListener('paste', (e) => {
    if (e.defaultPrevented || !usable() || takesKeys(e.target)) return;
    const given = givenFrom(e.clipboardData, { words: true });
    if (!given) return;
    e.preventDefault();
    if (given.file) { clipOn(given.file); return; }
    const wrote = writtenIn(box.value, given.words, { start: box.selectionStart, end: box.selectionEnd, most: first ? TEXT_MAX : NOTE_MAX });
    box.value = wrote.value;
    box.focus();
    box.setSelectionRange(wrote.caret, wrote.caret);
    box.dispatchEvent(new Event('input', { bubbles: true }));   // it grows to fit, and Make my reel turns gold
    if (wrote.cut) says.textContent = cutShort(first);
  });
  // things to try, on the make page when its reel ends: one press makes a reel of that, and nothing else
  for (const suggestion of document.querySelectorAll('button[data-suggest]')) {
    suggestion.addEventListener('click', () => { if (!busy) makeFrom([suggestion.dataset.suggest], null, 'suggestion'); });
  }
  // things to try, in My notes on the make page while it is empty: one press puts one in as a
  // note, ticked where it is, and the one button, now gold, makes the reel. Nothing is made
  // until it is pressed. Another press puts that one in instead; the same one again takes it
  // out. Words being written in the line stay there, to go with it.
  for (const one of tries) {
    one.addEventListener('click', () => {
      if (busy || trying.hidden) return;   // out of sight, given way to notes of the visitor's own
      const again = picked() === one;
      notes = again ? [] : [tidyNote(one.textContent, { first })];
      if (!again) stepOnce('note_added', { how: 'tried' });
      says.textContent = keep() ? '' : NOT_KEPT;
      draw();
      if (again) return;
      // the button that makes it, in sight and moved no further than that: given the keyboard
      // below the foot of the screen, the browser put it in the middle, and the page went up
      // some 320 pixels a moment after the press, the player out of sight with it
      make.focus({ preventScroll: true });
      make.scrollIntoView({ block: 'nearest' });
    });
  }
  // a phone turned, or a window made narrower, may put a ticked one out of sight: it is then in the list
  if (trying && typeof ResizeObserver === 'function') new ResizeObserver(() => { if (picked() !== ticked) draw(); }).observe(trying);
  // coming back to this page with Back finds the button ready again
  addEventListener('pageshow', (e) => { if (e.persisted) { busy = false; says.textContent = ''; settle(); } });

  /**
   * Adds a note, as if it had been typed in and saved; with `andMake` (something shared from
   * a phone), makes a reel of it at once, and of it alone: notes already on the page, which
   * the person has not seen go, are not mixed into it, and stay for another reel.
   */
  function add(words, { andMake = false, how = 'typed' } = {}) {
    const note = tidyNote(words, { first });
    box.value = words;
    if (!save(how)) return;   // a link to a video, which Claude cannot watch: said, and nothing is made
    // words dropped on the line keep only what a note holds, as a paste does: said, rather than lost without a word
    if (String(words ?? '').replace(/\s+/g, ' ').trim().length > (first ? TEXT_MAX : NOTE_MAX)) says.textContent = cutShort(first);
    if (andMake && note) makeFrom([note], null, 'shared');
  }

  draw();
  grow();
  return {
    ready() { followable = true; settle(); },
    gone() { stopListening(); panel.hidden = true; },
    add,
    /** Clips a photo or a PDF to the notes; with `andMake`, makes the reel at once (something shared from a phone). */
    file: clipOn
  };
}

/**
 * The make page: a reel about how to make one, with My notes beside it. Where the service
 * cannot write a reel itself, the way to make one is through Claude instead. Gives back the
 * notes (see startNotes), or null.
 */
export function startMaking() {
  const panel = document.getElementById('mynotes');
  if (!panel?.hasAttribute('data-first')) return null;
  if (panel.closest('[data-here]')?.dataset.here !== 'on') {
    // the way through Claude instead is shown by site.css, from the start
    for (const suggestion of document.querySelectorAll('.suggest')) suggestion.hidden = true;
    return null;
  }
  const notes = startNotes('make', { first: true });
  notes.ready();
  showNewest();
  addEventListener('pageshow', (e) => { if (e.persisted) showNewest(); });   // Back brings the page as it was left, from before the reel
  return notes;
}

/** How long after it was asked for a reel made on this device is offered at the top of the make page. */
export const NEWEST_MS = 60 * 60 * 1000;

/**
 * The reel made on this device that the make page offers a way back to: the newest of `reels` (readMine's list) asked for
 * here in the last hour, as { id, called }, called by its name, or while it is written and has none, by what it was asked
 * for (`asked`, askedFor); or null. The browser's Back, pressed while a reel was written or once it was made, came back
 * to this page with nothing in My notes and no word of it, as if it had gone, and Make my reel ready to make it again
 * (round 155, Priya). Its own page says how far it has got.
 */
export function newestMade(reels, asked = () => '', now = Date.now()) {
  const reel = reels.find((one) => one.key && one.made > now - NEWEST_MS && one.made <= now);
  if (!reel) return null;
  const called = calledMine(reel);
  return { id: reel.id, called: called === WRITING_TITLE || called === 'A pixel reel' ? asked(reel.id) : called };
}

/** Puts the way back to the newest reel made here (newestMade) over the make page's player and My notes, or takes it away. */
function showNewest() {
  const pair = document.querySelector('#making > .watch-pair');
  if (!pair) return;
  const storage = mineStorage(), newest = newestMade(readMine(storage), (id) => askedFor(storage, id));
  let line = document.querySelector('.make-newest');
  if (!newest) { line?.remove(); return; }
  if (!line) {
    line = Object.assign(document.createElement('p'), { className: 'make-newest' });
    line.dataset.quiet = '';   // the night's stars keep clear of its words, as of the line a reel's page has there (scenery.js)
    pair.before(line);
  }
  const link = Object.assign(document.createElement('a'), { href: `/r/${newest.id}` });
  const mark = Object.assign(document.createElement('span'), { className: 'make-newest-mark', textContent: '>' });
  mark.setAttribute('aria-hidden', 'true');
  link.append(newest.called ? `Your newest reel: ${newest.called} ` : 'Your newest reel ', mark);
  line.replaceChildren(link);
}
