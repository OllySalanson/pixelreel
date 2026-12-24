// A line of a reel changed by whoever made it, on the reel's own page: they press the words under the picture, type the
// right ones, and hear that one line again in the same voice. Nothing else in the reel moves, and the link they sent says it
// too (POST /r/<id>/line, service/server.mjs). The picture over the words follows as they type (withLine in src/line.js),
// so what everybody will see is seen before anything is asked. Only whoever made it has any of this: their device has the key.
import { tidyLine, withLine } from '../../src/line.js';
import { calm } from './calm.js';
import { unreached } from './mine.js';
import { clearOfKeyboard, KEYBOARD_LEAST } from './notes.js';
import { submit } from './older.js';
import { readReel } from './reels.js';

/** For how long into a line a press to change the words is still for the one before it. */
export const LATE_MS = 1800;

/** A press comes this long before the reel goes where it asks, at the most: a slow thumb on Back, in ms. */
const PRESS_MS = 800;

/**
 * The scene meant by a press to change the words with scene `at` on the screen, `elapsed` ms into it. Whoever hears a wrong word reaches for
 * it as the next line begins, so in its first moments the one just gone is meant: but not where they went to it themselves, `hand` ms ago (Back).
 */
export const meantBy = ({ at, playing, elapsed, hand }) => (at > 0 && playing && elapsed < LATE_MS && hand > elapsed + PRESS_MS ? at - 1 : at);

/** What a scene says, as it is changed: its words, or its caption where it has none of its own. */
export const lineOf = (scene) => String(scene?.say ?? scene?.caption ?? '');

/** Scene `at` (from 0) of reel `raw` as it would look with `say` said in it, drawn and all: the player's own, or null while what is typed cannot be shown. */
export function sceneWith(raw, at, say, plays = true) {
  const { scene } = withLine(raw.scenes[at], say);
  try {
    return readReel({ ...raw, scenes: raw.scenes.map((each, i) => (i === at ? scene : each)) }, plays).scenes[at];
  } catch {
    return null;   // a word too long for its place on the picture, say: the service finds it another, and the picture waits
  }
}

/** `line` as the words to press: each with what stands round it (`"Monday,` is `"`, `Monday`, `,`), in turn. */
export const wordsOf = (line) => tidyLine(line).split(' ').filter(Boolean).map((word) => {
  const [, before, bare, after] = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}%]*)$/su.exec(word);
  return bare ? { before, bare, after } : { before: '', bare: word, after: '' };
});

/** Where in `line` the word lies that was pressed in the few words shown for it: { from, to }, or null where it does not say it. */
export function pressedIn(line, word) {
  const bare = wordsOf(word)[0]?.bare;
  if (!bare) return null;
  const found = new RegExp(`(^|[^\\p{L}\\p{N}])(${bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}\\p{N}])`, 'iu').exec(line);
  if (!found) return null;
  const from = found.index + found[1].length;
  return { from, to: from + found[2].length };
}

/** The word of `text` with place `at` in it, or at either end of it: { from, to }, or null between two. */
export function wordAt(text, at) {
  const from = text.slice(0, at).search(/[\p{L}\p{N}'\u2019-]+$/u), more = /^[\p{L}\p{N}'\u2019-]+/u.exec(text.slice(at))?.[0].length ?? 0;
  if (from < 0 && !more) return null;
  return { from: from < 0 ? at : from, to: at + more };
}

/** Sends the new line: { reel, clips, scene } as the reel now is, or an Error with words for the page. */
export async function sendLine({ id, key }, { scene, say, was }, { ask = fetch, online = () => navigator.onLine } = {}) {
  let res, answer;
  try {
    // keepalive: it is changed though they shut the page, or put the phone away, as it goes
    res = await ask(`/r/${id}/line`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', 'x-reel-key': key }, body: JSON.stringify({ scene, say, was }) });
    answer = await res.json();
  } catch {
    throw new Error(unreached(online()));
  }
  if (!res.ok || !answer.reel) throw new Error(answer.error || 'That did not work. Try again.');
  return answer;
}

/** Brings `form` into sight, and keeps it there as a phone's keyboard comes up over the foot of the page, until it is gone. */
function keepInSight(form) {
  const view = globalThis.visualViewport;
  const look = ({ opened = false } = {}) => {
    if (!form.isConnected) { view.removeEventListener('resize', look); return; }
    if (!opened && view.height > innerHeight - KEYBOARD_LEAST) return;   // no keyboard came: a browser's own bar, or a window made smaller
    const { top, bottom } = form.getBoundingClientRect(), bar = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
    const by = clearOfKeyboard({ boxTop: top, makeBottom: bottom, viewTop: view.offsetTop, viewHeight: view.height, head: Math.max(0, bar - view.offsetTop) });
    if (by) scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
  };
  if (!view) return;
  view.addEventListener('resize', look);
  look({ opened: true });   // and on a small phone or in a short window, where its keys were under the foot of the screen
}

const el = (name, props = {}, ...inside) => { const made = Object.assign(document.createElement(name), props); made.append(...inside); return made; };

/** The pencil of the way in, in the page's own pixels. */
const PENCIL = ['.......XX.', '......XXXX', '.....XXXX.', '....XXXX..', '...XXXX...', '..XXXX....', '.XXXX.....', '.XXX......', 'XXX.......', 'XX........'];
function pencil() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('class', 'reel-pencil');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', PENCIL.flatMap((row, y) => [...row].map((dot, x) => (dot === 'X' ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
  svg.append(path);
  return svg;
}

/**
 * What the page says once a line is changed. The first thing anybody who had sent its link asked was whether it had the new words, and whether to
 * send it again. Of four ways of saying so, this left nobody wondering in twelve goes, and each of the others five (23 Dec 2026).
 */
export const DONE_SAYS = 'Done. Your link has it. Nothing to send again.';
export const BACK_SAYS = 'Back as it was, on your link too.';

/**
 * Lets whoever made reel `id` (`key`) change its lines on its page, where `player` plays it: they press the words, under the picture or on a
 * scene under the reel (sheet.js), and type over them. `raw` is the reel as play.json gave it; `local` gives a recording's address on this page's own.
 */
export function startLines({ player, id, key, raw, local }) {
  const { root } = player, cap = root.querySelector('.reel-cap'), list = document.getElementById('sheet-list');
  const was = new Map();   // what each scene said before it was changed here, to put it back
  let reel = raw, open = null, told = null;   // told: the scene whose line was just changed, and the words that say so
  let unsent = () => false;   // whether the box holds words of theirs that nobody has been sent, or that are on their way

  const into = el('button', { className: 'reel-change', type: 'button' }, pencil(), el('span', { textContent: 'Change the words' }));
  const back = el('button', { className: 'reel-putback', type: 'button', textContent: 'Undo', hidden: true });
  const says = el('p', { className: 'reel-change-says' });
  says.setAttribute('role', 'status');
  const row = el('div', { className: 'reel-change-row' }, into, back, says);
  cap.append(row);

  const state = () => player.player?.state ?? {};
  /** The scene on the screen, from 0, or null before the reel has begun. */
  const shown = () => (state().started && !player.intro ? state().index : null);
  const mark = () => {
    const at = shown();
    row.classList.toggle('is-off', at === null);
    root.classList.toggle('can-change', at !== null && !state().ended);   // the words of a scene: not what is said before Play, nor at the end
    back.hidden = at === null || !was.has(at);
    const words = told?.at === at ? told.words : '';
    if (says.textContent !== words) says.textContent = words;
    row.classList.toggle('is-told', words !== '');
  };

  /** Sends `say` for scene `at`, and plays it once it is so. Throws an Error with words for the page. */
  async function change(at, say, words = DONE_SAYS) {
    const before = lineOf(reel.scenes[at]);
    player.unlock();   // in the press itself, or a phone would not let the new line be heard when it comes
    const answer = await sendLine({ id, key }, { scene: at + 1, say, was: before });
    if (!was.has(at)) was.set(at, before);
    if (tidyLine(was.get(at)) === tidyLine(say)) was.delete(at);
    reel = answer.reel;
    told = { at, words };
    document.getElementById('watch-checked')?.setAttribute('hidden', '');   // the pages it was checked against never said the new words
    player.takeScenes(readReel(reel, player.show.plays).scenes, local(answer.clips));
    player.hearScene(at);
    // for the scenes under the reel (sheet.js), its copy kept here (kept.js) and its video to send (sendit.js), each of which says every line
    root.dispatchEvent(new CustomEvent('reelline', { bubbles: true, detail: { at, changes: answer.changed } }));
  }

  /** Whether a line is being typed: the reel holds still, and what is under it to press goes until it is done, so that no words are left unsent for Save to Your reels. */
  const typing = (on) => {
    root.classList.toggle('is-changing', on);
    root.closest('.watch-in')?.classList.toggle('is-typing', on);
    player.lock(on);
  };

  const close = () => {
    const here = open?.contains(document.activeElement);
    open?.remove();
    open = null;
    unsent = () => false;
    typing(false);
    mark();
    player.fitScreen();   // now, not as the player finds it is another height: it stood too tall for a tenth of a second
    if (here) into.focus({ preventScroll: true });
  };

  /** Opens scene `at` to be changed, with `pick`, the word that was pressed, picked out of its line. */
  function start(at, pick = null) {
    if (at === null || open) return;
    player.pause();
    if (state().ended || at !== shown()) player.player.goTo(at);
    const said = lineOf(reel.scenes[at]);
    const box = el('textarea', { className: 'line-box', value: said, rows: 1, spellcheck: true, autocapitalize: 'sentences', enterKeyHint: 'done' });
    box.setAttribute('aria-label', `What scene ${at + 1} says`);
    const go = el('button', { className: 'line-go', type: 'submit', textContent: 'Change it' }), leave = el('button', { className: 'line-leave', type: 'button', textContent: 'Leave it' });
    const wrong = el('p', { className: 'line-says' }), form = el('form', { className: 'line-form' });
    wrong.setAttribute('role', 'alert');
    form.append(box, wrong, el('div', { className: 'line-keys' }, go, leave));

    const fit = () => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; };
    const look = () => { const scene = sceneWith(reel, at, box.value || said, player.show.plays); if (scene) player.tryScene(at, scene); };
    box.addEventListener('input', () => { wrong.textContent = ''; fit(); look(); });
    // a finger's tap on a word picks up all of it, to be typed over; another on the same word puts the caret where it was tapped
    let touch = false, picked = '';
    box.addEventListener('pointerdown', (e) => { touch = e.pointerType !== 'mouse'; });
    box.addEventListener('click', () => {
      const word = touch && box.selectionStart === box.selectionEnd ? wordAt(box.value, box.selectionStart) : null, now = word ? `${word.from} ${box.value}` : '';
      if (word && now !== picked) box.setSelectionRange(word.from, word.to);
      picked = now === picked ? '' : now;
    });
    // one line, so Enter is done, as the key on a phone's keyboard says; and Escape leaves it as it was
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();   // the player's keys are the page's: Space is a space here
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(form); }
      if (e.key === 'Escape') leave.click();
    });
    leave.addEventListener('click', () => { if (go.disabled) return; const scene = sceneWith(reel, at, said, player.show.plays); if (scene) player.tryScene(at, scene); close(); });
    const going = (on) => {
      go.disabled = box.readOnly = on;
      form.classList.toggle('is-going', on);
      go.textContent = on ? 'Saving it' : 'Change it';
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (go.disabled) return;
      // Change it, pressed with nothing changed yet, waits for the words; Enter there leaves them as they were
      if (tidyLine(box.value) === tidyLine(said)) { if (e.submitter) box.focus(); else leave.click(); return; }
      going(true);
      try {
        await change(at, box.value);
        close();
      } catch (err) {
        wrong.textContent = err.message;
        going(false);
        box.focus();
      }
    });

    open = form;
    unsent = () => go.disabled || tidyLine(box.value) !== tidyLine(said);
    typing(true);
    cap.append(form);
    fit();
    look();
    box.focus({ preventScroll: true });
    const word = pick && pressedIn(said, pick), { from, to } = word ?? { from: said.length, to: said.length };
    box.setSelectionRange(from, to);
    if (word) picked = `${from} ${said}`;
    keepInSight(form);
  }

  let hand = -Infinity;   // when the reel was last moved, or anything of the page's pressed, by whoever watches
  const byHand = (e) => { if (!row.contains(e.target)) hand = performance.now(); };
  root.addEventListener('pointerdown', byHand, true);
  document.addEventListener('keydown', byHand, true);
  // at the reel's end every line is under it, with a pencil each
  into.addEventListener('click', () => {
    if (state().ended && list) { document.getElementById('sheet').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); return; }
    const at = shown();
    start(at === null ? null : meantBy({ at, playing: state().playing, elapsed: player.player.elapsedMs, hand: performance.now() - hand }));
  });
  player.words.addEventListener('click', (e) => { if (root.classList.contains('can-change') && !root.classList.contains('is-full')) start(shown(), pressedWord(e)); });
  back.addEventListener('click', async () => {
    const at = shown();
    if (at === null || !was.has(at)) return;
    back.disabled = true;
    try { await change(at, was.get(at), BACK_SAYS); } catch (err) { told = { at, words: err.message }; }
    back.disabled = false;
    mark();
  });
  player.onLine = mark;
  mark();

  // every scene under the reel: its words are pressed there too, and changed in the player, with its picture over them
  const dress = () => {
    for (const [at, card] of [...(list?.children ?? [])].entries()) {
      const words = card.querySelector('p:last-of-type');
      if (words.querySelector('.sheet-line')) continue;
      const button = el('button', { type: 'button', className: 'sheet-line' }, pencil(), el('span', { textContent: words.textContent }));
      button.addEventListener('click', (e) => {
        // words typed for another line and not sent yet are kept: they are gone back to, not thrown away for this one
        if (unsent()) open.querySelector('.line-box').focus({ preventScroll: true });
        else { close(); start(at, pressedWord(e)); }
        if (open) root.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
      });
      words.replaceChildren(button);
    }
  };
  if (list) new MutationObserver(dress).observe(list, { childList: true });
  dress();
}

/** The word under a press on the words under the picture, or null. */
function pressedWord({ clientX, clientY }) {
  const at = document.caretPositionFromPoint?.(clientX, clientY) ?? null, range = at ? null : document.caretRangeFromPoint?.(clientX, clientY);
  const node = at?.offsetNode ?? range?.startContainer, offset = at?.offset ?? range?.startOffset;
  if (node?.nodeType !== 3) return null;
  const text = node.textContent, from = text.slice(0, offset).search(/\S+$/), to = text.slice(offset).search(/\s|$/);
  return text.slice(from < 0 ? offset : from, offset + (to < 0 ? 0 : to)) || null;
}
