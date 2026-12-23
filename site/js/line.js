// A line of a reel changed by whoever made it, on the reel's own page: they press the words under the picture, type the
// right ones, and hear that one line again in the same voice. Nothing else in the reel moves, and the link they sent says it
// too (POST /r/<id>/line, service/server.mjs). The picture over the words follows as they type (withLine in src/line.js),
// so what everybody will see is seen before anything is asked. Only whoever made it has any of this: their device has the key.
import { reelFromData } from '../../src/format.js';
import { tidyLine, withLine } from '../../src/line.js';
import { calm } from './calm.js';
import { unreached } from './mine.js';
import { clearOfKeyboard, KEYBOARD_LEAST } from './notes.js';

/** For how long into a line a press to change the words is still for the one before it. */
export const LATE_MS = 1800;

/** What a scene says, as it is changed: its words, or its caption where it has none of its own. */
export const lineOf = (scene) => String(scene?.say ?? scene?.caption ?? '');

/** Scene `at` (from 0) of reel `raw` as it would look with `say` said in it, drawn and all: the player's own, or null while what is typed cannot be shown. */
export function sceneWith(raw, at, say) {
  const { scene } = withLine(raw.scenes[at], say);
  try {
    return reelFromData({ ...raw, scenes: raw.scenes.map((each, i) => (i === at ? scene : each)) }).scenes[at];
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

/** Sends the new line: { reel, clips, scene } as the reel now is, or an Error with words for the page. */
export async function sendLine({ id, key }, { scene, say, was }, { ask = fetch, online = () => navigator.onLine } = {}) {
  let res, answer;
  try {
    res = await ask(`/r/${id}/line`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-key': key }, body: JSON.stringify({ scene, say, was }) });
    answer = await res.json();
  } catch {
    throw new Error(unreached(online()));
  }
  if (!res.ok || !answer.reel) throw new Error(answer.error || 'That did not work. Try again.');
  return answer;
}

/** Keeps `form` in sight as a phone's keyboard comes up over the foot of the page, until it is gone. */
function keepInSight(form) {
  const view = globalThis.visualViewport;
  const look = () => {
    if (!form.isConnected) { view.removeEventListener('resize', look); return; }
    if (view.height > innerHeight - KEYBOARD_LEAST) return;   // no keyboard came: a browser's own bar, or a window made smaller
    const { top, bottom } = form.getBoundingClientRect(), bar = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
    const by = clearOfKeyboard({ boxTop: top, makeBottom: bottom, viewTop: view.offsetTop, viewHeight: view.height, head: Math.max(0, bar - view.offsetTop) });
    if (by) scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
  };
  view?.addEventListener('resize', look);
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
 * Lets whoever made reel `id` (`key`) change its lines on its page, where `player` plays it. `raw` is the reel as play.json gave it, and
 * `clips` its recordings; `local` gives a recording's address on this page's own.
 */
export function startLines({ player, id, key, raw, local, way = 'a' }) {
  const cap = player.root.querySelector('.reel-cap'), words = player.words;
  const was = new Map();   // what each scene said before it was changed here, to put it back
  let reel = raw, open = null;
  player.root.classList.add('can-change', `way-${way}`);

  /** Sends `say` for scene `at`, and plays it once it is so. Throws an Error with words for the page. */
  async function change(at, say) {
    const before = lineOf(reel.scenes[at]);
    player.unlock();   // in the press itself, or a phone would not let the new line be heard when it comes
    const answer = await sendLine({ id, key }, { scene: at + 1, say, was: before });
    if (!was.has(at)) was.set(at, before);
    if (tidyLine(was.get(at)) === tidyLine(say)) was.delete(at);
    reel = answer.reel;
    document.getElementById('watch-checked')?.setAttribute('hidden', '');   // the pages it was checked against never said the new words
    player.takeScenes(reelFromData(reel).scenes, local(answer.clips));
    player.hearScene(at);
    // for the scenes under the reel (sheet.js), its copy kept here (kept.js) and its video to send (sendit.js), each of which says every line
    player.root.dispatchEvent(new CustomEvent('reelline', { bubbles: true, detail: { at, changes: answer.changed } }));
  }

  /** The two keys that go to the line before and the one after, where the line meant is not the one opened. */
  function turner(turn) {
    const one = (by, words) => { const key_ = el('button', { type: 'button', className: 'line-turn', textContent: words }); key_.addEventListener('click', () => turn(by)); return key_; };
    return el('div', { className: 'line-turns' }, one(-1, 'The line before'), one(1, 'The line after'));
  }

  /** The box a line is typed in, with its two buttons: { form, box }. `done` is told how it went. */
  function editor(at, { pick = null, done, turn = null }) {
    const said = lineOf(reel.scenes[at]);
    const box = el('textarea', { className: 'line-box', value: said, rows: 1, spellcheck: true, autocapitalize: 'sentences', enterKeyHint: 'done' });
    box.setAttribute('aria-label', `What scene ${at + 1} says`);
    const go = el('button', { className: 'line-go', type: 'submit', textContent: 'Change it' }), leave = el('button', { className: 'line-leave', type: 'button', textContent: 'Leave it' });
    const says = el('p', { className: 'line-says' });
    says.setAttribute('role', 'alert');
    const keys = el('div', { className: 'line-keys' }, go, leave), form = el('form', { className: 'line-form' }, box, says, keys);
    if (turn) form.prepend(turner(turn));
    const fit = () => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; };
    const look = () => { const scene = sceneWith(reel, at, box.value || said); if (scene) player.tryScene(at, scene); };
    box.addEventListener('input', () => { says.textContent = ''; fit(); look(); });
    // one line, so Enter is done, as the key on a phone's keyboard says; and Escape leaves it as it was
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();   // the player's keys are the page's: Space is a space here
      if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); }
      if (e.key === 'Escape') leave.click();
    });
    leave.addEventListener('click', () => { const scene = sceneWith(reel, at, said); if (scene) player.tryScene(at, scene); done(false); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (tidyLine(box.value) === tidyLine(said)) { leave.click(); return; }
      go.disabled = box.readOnly = true;
      form.classList.add('is-going');
      go.textContent = 'Reading it';
      try {
        await change(at, box.value);
        done(true);
      } catch (err) {
        says.textContent = err.message;
        go.textContent = 'Change it';
        go.disabled = box.readOnly = false;
        form.classList.remove('is-going');
        box.focus();
      }
    });
    return { form, begin() { fit(); look(); box.focus({ preventScroll: true }); keepInSight(form); const { from, to } = pick ?? { from: box.value.length, to: box.value.length }; box.setSelectionRange(from, to); } };
  }

  // ---- in the player: the words under the picture, pressed (way a), or its line as words to press one at a time (way c)
  const into = el('button', { className: 'reel-change', type: 'button' }, pencil(), el('span', { textContent: 'Change the words' }));
  const back = el('button', { className: 'reel-putback', type: 'button', textContent: 'Put it back', hidden: true });
  const row = el('div', { className: 'reel-change-row' }, into, back);
  const shown = () => { const { index, ended, started } = player.player?.state ?? {}; return started && !ended && !player.intro ? index : null; };
  const mark = () => { const at = shown(); row.classList.toggle('is-off', at === null); back.hidden = at === null || !was.has(at); };
  const close = () => { open?.remove(); open = null; player.root.classList.remove('is-changing'); mark(); };
  // Whoever hears a wrong word reaches for it as the next line begins, so in its first moments the line just gone is the one meant
  const meant = () => { const at = shown(); return at > 0 && player.player.playing && player.player.elapsedMs < LATE_MS ? at - 1 : at; };
  function start(pick = null, at = pick ? shown() : meant()) {
    if (at === null || open) return;
    player.pause();
    if (at !== shown()) player.player.goTo(at);
    const said = lineOf(reel.scenes[at]);
    const made = way === 'c' ? tiles(at) : editor(at, { pick: pick && pressedIn(said, pick), done: close, turn: step });
    open = made.form;
    player.root.classList.add('is-changing');
    cap.append(open);
    made.begin();
  }
  // and the player's Back and Next go to the line before and the one after, box and all
  const step = (by) => { const at = shown() + by; if (at < 0 || at >= reel.scenes.length) return; close(); player.player.goTo(at); start(null, at); };

  /** The line as its words, each a key: press one, and it alone is typed over (way c). */
  function tiles(at) {
    const said = lineOf(reel.scenes[at]), list = wordsOf(said);
    const line = el('div', { className: 'line-tiles' });
    const says = el('p', { className: 'line-says' });
    says.setAttribute('role', 'alert');
    const go = el('button', { className: 'line-go', type: 'submit', textContent: 'Change it' }), leave = el('button', { className: 'line-leave', type: 'button', textContent: 'Leave it' });
    const form = el('form', { className: 'line-form' }, line, says, el('div', { className: 'line-keys' }, go, leave));
    const now = () => list.map(({ before, bare, after }) => (bare.trim() ? before + bare.trim() + after : after.trim())).filter(Boolean).join(' ').replace(/ ([.,!?])/g, '$1');
    const look = () => { const scene = sceneWith(reel, at, now() || said); if (scene) player.tryScene(at, scene); };
    const draw = (typing = null) => {
      line.replaceChildren(...list.map((word, i) => {
        if (i !== typing) {
          const key_ = el('button', { type: 'button', className: 'line-word', textContent: word.before + word.bare + word.after });
          key_.addEventListener('click', () => { draw(i); });
          return key_;
        }
        const box = el('input', { className: 'line-word-box', value: word.bare, enterKeyHint: 'done', autocapitalize: 'off' });
        box.setAttribute('aria-label', `Instead of ${word.bare}`);
        const fit = () => { box.style.width = `${Math.max(3, box.value.length + 1.5)}ch`; };
        fit();
        box.addEventListener('input', () => { word.bare = box.value; fit(); look(); });
        box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') leave.click(); });
        requestAnimationFrame(() => { box.focus(); box.select(); });
        return box;
      }));
    };
    draw();
    leave.addEventListener('click', () => { const scene = sceneWith(reel, at, said); if (scene) player.tryScene(at, scene); close(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (tidyLine(now()) === tidyLine(said)) { close(); return; }
      go.disabled = true;
      go.textContent = 'Reading it';
      form.classList.add('is-going');
      try { await change(at, now()); close(); } catch (err) {
        says.textContent = err.message;
        go.disabled = false;
        go.textContent = 'Change it';
        form.classList.remove('is-going');
      }
    });
    return { form, begin: look };
  }

  if (way === 'a' || way === 'c') {
    cap.append(row);
    into.addEventListener('click', () => start());
    words.addEventListener('click', (e) => { start(pressedWord(e)); });
    back.addEventListener('click', async () => {
      const at = shown();
      if (at === null || !was.has(at)) return;
      back.disabled = true;
      try { await change(at, was.get(at)); } catch { /* it stays as it is, and the key stays to press again */ }
      back.disabled = false;
      mark();
    });
    player.onLine = mark;
    mark();
  }

  // ---- under the reel: every line, in the scenes on one page (way b)
  if (way === 'b') {
    const list = document.getElementById('sheet-list');
    const dress = () => {
      for (const [at, card] of [...list.children].entries()) {
        if (card.querySelector('.sheet-line')) continue;
        const said = el('button', { type: 'button', className: 'sheet-line' }, pencil(), el('span', { textContent: lineOf(reel.scenes[at]) }));
        card.querySelector('p:last-of-type').replaceWith(said);
        said.addEventListener('click', () => {
          const made = editor(at, { done: (changed) => { made.form.remove(); said.hidden = false; said.lastChild.textContent = lineOf(reel.scenes[at]); if (changed) dress(); } });
          said.hidden = true;
          card.append(made.form);
          made.begin();
        });
      }
    };
    new MutationObserver(dress).observe(list, { childList: true });
    dress();
  }
}

/** The word under a press on the words under the picture, or null. */
function pressedWord({ clientX, clientY }) {
  const at = document.caretPositionFromPoint?.(clientX, clientY) ?? null, range = at ? null : document.caretRangeFromPoint?.(clientX, clientY);
  const node = at?.offsetNode ?? range?.startContainer, offset = at?.offset ?? range?.startOffset;
  if (node?.nodeType !== 3) return null;
  const text = node.textContent, from = text.slice(0, offset).search(/\S+$/), to = text.slice(offset).search(/\s|$/);
  return text.slice(from < 0 ? offset : from, offset + (to < 0 ? 0 : to)) || null;
}
