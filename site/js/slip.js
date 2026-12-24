// Where a letter says what its cartoon does: under each scene, the letter's own sentence on a slip of paper, with the sum or the
// day the scene says marked in it. Somebody who does not trust a cartoon with their money can see that it is there, and find it
// on the page in their hand. The service cuts each out of the letter (service/slips.mjs) and gives them only to whoever made the
// reel, while it is made: it keeps nothing of a letter, so they are kept here, in the tab it was made in, and go with it.
// The top half touches no page, so Node can test it.
import { tabStorage } from './stored.js';
import { keepWords, onForgotten, TAB_WORDS_AT, wordsAt } from './unsent.js';

export const SLIP_SAYS = 'Your letter says';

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
export const slipsOf = (slips) => (Array.isArray(slips) && slips.some((one) => typeof one?.said === 'string') ? slips.map((one) => (typeof one?.said === 'string' && one.said.trim() ? { said: one.said, marks: Array.isArray(one.marks) ? one.marks.filter((mark) => typeof mark === 'string' && mark) : [] } : null)) : null);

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
  paper.append(Object.assign(document.createElement('span'), { className: 'slip-says', textContent: SLIP_SAYS }), ' ',
    ...slipParts(slip).map(({ text, marked }) => (marked ? Object.assign(document.createElement('mark'), { textContent: text }) : text)));
  return paper;
}

/**
 * Shows reel `id`'s slips in its `player` as each scene is, and hands them to the scenes under it (sheet.js, by `player.slips`). take(slips) is told
 * of them as the service gives them, and what a scene says being changed by whoever made it takes its slip away: it may say something else now.
 */
export function startSlips({ player, id, tab = tabStorage() }) {
  const { root } = player, holder = Object.assign(document.createElement('div'), { className: 'reel-slips' });
  holder.setAttribute('aria-hidden', 'true');   // as the words over it are: a screen reader has both in the scenes under the reel
  let slips = null;
  const show = () => {
    const { index, ended } = player.player?.state ?? {}, at = player.player && !player.intro && !ended ? index : -1;
    [...holder.children].forEach((one, i) => one.classList.toggle('on', i === at));
  };
  const draw = () => {
    player.slips = slips;
    holder.replaceChildren(...(slips ?? []).map((slip) => (slip ? slipElement(slip, 'slip') : Object.assign(document.createElement('p'), { className: 'slip-none' }))));
    if (slips && !holder.isConnected) root.querySelector('.reel-words').after(holder);
    if (!slips) holder.remove();
    show();
    document.dispatchEvent(new CustomEvent('reelslips'));
  };
  const take = (given) => {
    const now = slipsOf(given);
    if (!now || JSON.stringify(now) === JSON.stringify(slips)) return;
    slips = now;
    keepSlips(tab, id, slips);
    draw();
  };
  root.addEventListener('reelat', show);
  root.addEventListener('reelline', ({ detail }) => {
    if (!slips?.[detail?.at]) return;
    slips = slips.map((one, i) => (i === detail.at ? null : one));
    keepSlips(tab, id, slips);
    draw();
  });
  onForgotten(({ theirs }) => { if (!theirs) { slips = null; draw(); } });
  take(keptSlips(tab, id));
  return { take };
}
