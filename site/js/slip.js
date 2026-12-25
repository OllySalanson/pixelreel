// Where a letter says what its cartoon does: under each scene, the letter's own sentence on a slip of paper, with the sum or the
// day the scene says marked in it. Somebody who does not trust a cartoon with their money can see that it is there, and find it
// on the page in their hand. The service cuts each out of the letter (service/slips.mjs) and gives them only to whoever made the
// reel, while it is made: it keeps nothing of a letter, so they are kept here, in the tab it was made in, and go with it.
// The top half touches no page, so Node can test it.
import { tabStorage } from './stored.js';
import { keepWords, onForgotten, TAB_WORDS_AT, wordsAt } from './unsent.js';

/** What stands over a line of a letter, and over one of anything else somebody was sent: a message, a notice, a contract. */
export const SLIP_SAYS = { letter: 'Your letter says', other: 'What it says' };

/** What is on a slip, in pieces: { text, marked }, each of its `marks` picked out once where it stands in `said`. */
export function slipParts({ said, marks = [] }) {
  const at = marks.map((mark) => [said.indexOf(mark), mark]).filter(([from]) => from >= 0).sort(([a], [b]) => a - b), parts = [];
  let done = 0;
  for (const [from, mark] of at) {
    if (from < done) continue;
    if (from > done) parts.push({ text: said.slice(done, from), marked: false });
    parts.push({ text: mark, marked: true });
    done = from + mark.length;
  }
  if (done < said.length) parts.push({ text: said.slice(done), marked: false });
  return parts;
}

/** `slips` as play.json gives them, a scene each, or null where a scene has none; null where they are not that. */
export function slipsOf(slips) {
  if (!Array.isArray(slips)) return null;
  const all = slips.map((one) => (typeof one?.said === 'string' && one.said.trim()
    ? { said: one.said, marks: Array.isArray(one.marks) ? one.marks.filter((mark) => typeof mark === 'string' && mark) : [], ...(one.letter === true ? { letter: true } : {}) } : null));
  return all.some(Boolean) ? all : null;
}

const keyOf = (id) => `${TAB_WORDS_AT.slip}${id}`;
/** Keeps the slips of reel `id` in this tab, and gives them back as it is opened again there. */
export const keepSlips = (tab, id, slips) => keepWords(tab, keyOf(id), slips ? [JSON.stringify(slips)] : []);
export function keptSlips(tab, id) {
  try { return slipsOf(JSON.parse(wordsAt(tab, keyOf(id))[0] ?? 'null')); } catch { return null; }
}

/** A slip as it stands on the page: `className` says where. */
export function slipElement(slip, className) {
  const paper = document.createElement('p');
  paper.className = className;
  paper.append(Object.assign(document.createElement('span'), { className: 'slip-says', textContent: slip.letter ? SLIP_SAYS.letter : SLIP_SAYS.other }), ' ',
    ...slipParts(slip).map(({ text, marked }) => (marked ? Object.assign(document.createElement('mark'), { textContent: text }) : text)));
  return paper;
}

/**
 * Where the slip stands: 'box', in the box beside the player, level with the words, in room that is empty there; or 'words', under them, where the page is
 * short and they are beside the picture, on anything narrower, and where there is no box. Coming out of the player's foot on a phone, under its keys, it
 * was left for one that is seen without scrolling by 7 of 8 (24 Dec 2026), so it stands over them, and gives them back the room it takes (site.css).
 * And where the box has no `room` for the longest of them: it is as tall as the player and no taller, so "should have been paid by Friday 5 June" was under its foot, out of sight (25 Dec 2026).
 */
export const slipPlace = ({ wide, short, box, room = true }) => (wide && !short && box && room ? 'box' : 'words');

/** How far over the keys at the screen's foot a paper ends at the least, in pixels: their own frame. */
const KEYS_OFF = 6;
/** And how far over the foot of the box. */
const ROOM_OFF = 4;

/**
 * Shows reel `id`'s slips beside its `player` as each scene is, and hands them to the scenes under it (sheet.js, by `player.slips`). take(slips) is told
 * of them as the service gives them, and what a scene says being changed by whoever made it takes its slip away: it may say something else now.
 */
export function startSlips({ player, id, tab = tabStorage(), box = document.getElementById('mynotes') }) {
  const { root } = player, holder = Object.assign(document.createElement('div'), { className: 'slips' }), wide = matchMedia('(min-width: 62rem)');
  holder.setAttribute('aria-hidden', 'true');   // as the words of a scene are: a screen reader has both in the scenes under the reel
  let slips = null, lines = null;
  const show = () => {
    const { index, ended } = player.player?.state ?? {}, at = player.player && !player.intro && !ended ? index : -1;
    [...holder.children].forEach((one, i) => one.classList.toggle('on', i === at));
    if (player.words.firstElementChild !== lines) level();   // its words were written again
  };
  const cap = root.querySelector('.reel-cap'), sized = globalThis.ResizeObserver ? new ResizeObserver(() => level()) : null;
  /** Beside the player the slips begin where its words do; under the words, each straight under its own scene's, so that the room kept is for the tallest of them together. */
  const level = () => {
    if (!holder.isConnected) return;
    if (lines !== player.words.firstElementChild) {
      lines = player.words.firstElementChild;
      // each line by itself: as its own letters came one grew by a row, no taller than the tallest, and its slip lay over that row
      sized?.disconnect();
      for (const part of [root.querySelector('.reel-screen'), ...player.words.children, holder, root.closest('.watch-in')]) if (part) sized?.observe(part);
    }
    holder.style.setProperty('--level', `${root.offsetHeight - cap.offsetTop}px`);
    [...holder.children].forEach((one, i) => one.style.setProperty('--said', `${player.lines[i + 1]?.offsetHeight ?? 0}px`));   // the first line of the box is what it says before Play
    // measured as they stand there, but for while somebody writes in the box, which makes it longer; and settled for a window of this size, as under the words they make the player and so the box taller
    if (holder.dataset.at === 'box' && !box.contains(document.activeElement) && holder.offsetTop + Math.max(0, ...[...holder.children].map((one) => one.offsetHeight)) > box.clientHeight - ROOM_OFF) {
      cramped = sizeNow();
      stand();
      return;
    }
    root.classList.toggle('keys-clear', keysClear());
  };
  let cramped = null;   // the window's size where the longest of them had no room in the box
  const sizeNow = () => `${innerWidth} ${innerHeight}`;
  let wide0 = null, low = Infinity;
  /**
   * Whether the keys may stay in sight at the foot of a phone's screen (site.css): only where no scene's words or paper reach down to them with the page at its top, which is as low as they
   * ever stand. It is measured, as the official page's line over the picture and a long sentence of the letter put the sum itself under the keys (25 Dec 2026), and by the least
   * height the screen has had at this width, as a phone's own bars come and go.
   */
  const keysClear = () => {
    low = innerWidth === wide0 ? Math.min(low, innerHeight) : innerHeight;
    wide0 = innerWidth;
    const feet = [...player.lines, ...holder.children].map((one) => one.getBoundingClientRect()).filter(({ height }) => height > 0).map(({ bottom }) => bottom + scrollY);
    return feet.length > 0 && Math.max(...feet) + KEYS_OFF <= low - (root.querySelector('.reel-keys')?.offsetHeight ?? low);
  };
  const stand = () => {
    const at = slips ? slipPlace({ wide: wide.matches, short: document.documentElement.dataset.short !== undefined, box: Boolean(box && !box.hidden), room: cramped === null || cramped !== sizeNow() }) : null;
    if (at !== (holder.isConnected ? holder.dataset.at : null)) {
      root.classList.toggle('has-slips', at === 'words');
      if (!at) { holder.remove(); return; }
      holder.dataset.at = at;
      if (at === 'box') box.append(holder); else player.words.after(holder);
    }
    level();
  };
  const draw = () => {
    player.slips = slips;
    cramped = null;
    holder.replaceChildren(...(slips ?? []).map((slip) => (slip ? slipElement(slip, 'slip') : Object.assign(document.createElement('p'), { className: 'slip-none' }))));
    stand();
    show();
    document.dispatchEvent(new CustomEvent('reelslips'));
  };
  const take = (given) => {
    if (!Array.isArray(given)) return;   // the service has let go of the letter: what the page has, it keeps
    const now = slipsOf(given);
    if (JSON.stringify(now) === JSON.stringify(slips)) return;
    slips = now;
    keepSlips(tab, id, slips);
    draw();
  };
  player.onScene = show;
  root.addEventListener('reelline', ({ detail }) => {
    if (!slips?.[detail?.at]) return;
    slips = slips.map((one, i) => (i === detail.at ? null : one));
    keepSlips(tab, id, slips);
    draw();
  });
  wide.addEventListener?.('change', stand);
  globalThis.addEventListener?.('resize', stand);
  new MutationObserver(stand).observe(document.documentElement, { attributes: true, attributeFilter: ['data-short'] });
  if (box) new MutationObserver(stand).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  onForgotten(({ theirs }) => { if (!theirs) { slips = null; draw(); } });
  take(keptSlips(tab, id));
  return { take };
}
