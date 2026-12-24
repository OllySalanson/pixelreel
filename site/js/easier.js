// Easier reading, found and not chosen: the same line in two looks, one over the other, and a press on the easier. Its line is the next
// of a letter each time. The site is in the look so far behind it, and the panel's own choices, under it, say the same (comfort.js).
import { hears } from './onepress.js';

/** What is tried, in turn, each from how the site comes. For size and room a no is a no to more of it too; letters and papers are each their own. */
export const TRIED = [['size', ['1', '2', '3'], true], ['space', ['1', '2', '3'], true], ['font', ['lexend', 'atkinson', 'opendyslexic'], false], ['paper', ['cream', 'blue', 'night'], false]];
/** The letter: a line for every pair there can be. */
export const LETTER = ['Dear Sir, your goat has been on the bus again.', 'He did not pay. He ate his ticket.', 'He also ate the timetable.', 'The driver says he is very polite.', 'He gave up his seat for a lady.', 'Then he ate the seat.',
  'He may come back on Tuesday.', 'Yours, the bus company. We have his hat.'];

/** One go at it: `now` is the pair being asked about, { key, was, new, line }, or null at the end; `pick(isNew)` answers it; `look` is the look so far. */
export function easier() {
  const look = Object.fromEntries(TRIED.map(([key, [first]]) => [key, first]));
  let at = 0, next = 1, line = 0;
  const go = {
    look, now: null,
    pick(isNew) {
      const [, values, climbs] = TRIED[at];
      if (isNew) look[go.now.key] = values[next];
      next = !isNew && climbs ? values.length : next + 1;
      line += 1;
      go.now = ask();
    }
  };
  const ask = () => {
    while (at < TRIED.length && next >= TRIED[at][1].length) { at += 1; next = 1; }
    if (at >= TRIED.length) return null;
    const [key, values] = TRIED[at];
    return { key, was: look[key], new: values[next], line: LETTER[line] };
  };
  go.now = ask();
  return go;
}

/** Wakes it in the panel `root`; `choose(key, value)` puts a choice in force. */
export function startEasier(root = document.querySelector('[data-easier]'), choose = () => {}) {
  if (!root) return;
  const [ask, ...cards] = [root.querySelector('.easier-ask'), ...root.querySelectorAll('.easier-one')], same = root.querySelector('.easier-same'), again = root.querySelector('.easier-again');
  let go = easier(), begun = false;
  const show = () => {
    const { now, look } = go;
    root.classList.toggle('is-done', !now);
    for (const [i, card] of cards.entries()) {
      card.hidden = !now && i > 0;
      Object.assign(card.dataset, look, now ? { [now.key]: i ? now.new : now.was } : {});
      card.disabled = !now;
      card.textContent = now ? now.line : 'This is how the site looks now.';
    }
    same.hidden = !now; again.hidden = Boolean(now);
    ask.textContent = now ? (begun ? 'And now?' : 'Which is easier to read?') : 'Done.';
  };
  const pick = (isNew) => {
    if (!go.now) return;
    const { key } = go.now;
    if (!begun) { begun = true; for (const [name, value] of Object.entries(go.look)) choose(name, value); }   // from how the site comes, whatever was chosen before
    go.pick(isNew);
    choose(key, go.look[key]);
    show();
  };
  cards.forEach((card, i) => hears(card, () => pick(i === 1)));
  same.addEventListener('click', () => pick(false));
  again.addEventListener('click', () => { go = easier(); begun = false; show(); cards[0].focus(); });
  show();
  root.hidden = false;
}
