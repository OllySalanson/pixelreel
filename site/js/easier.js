// Easier reading in one press: the same words in six whole looks, one under another, and a press on the easiest puts the site in it. The panel's
// own choices, under it, say the same, for changing one thing (comfort.js).
import { hears } from './onepress.js';

/** The looks, from how the site comes: { size, space, font, paper } each. */
export const LOOKS = [
  { size: '1', space: '1', font: 'lexend', paper: 'cream' },
  { size: '2', space: '2', font: 'lexend', paper: 'cream' },
  { size: '3', space: '2', font: 'lexend', paper: 'mint' },
  { size: '2', space: '1', font: 'atkinson', paper: 'blue' },
  { size: '2', space: '1', font: 'opendyslexic', paper: 'cream' },
  { size: '2', space: '1', font: 'lexend', paper: 'night' }
];
export const SAYS = 'Dear Sir, your goat is on the bus.';
/** What each looks like, for somebody who hears the page: said after the words on its card, which are the same on every one. */
export const HEARD = [
  'The usual look.', 'Bigger letters, more room.', 'Biggest letters, more room, mint paper.', 'Atkinson, bigger letters, blue paper.', 'OpenDyslexic, bigger letters.', 'Bigger letters, dark paper.'
];
/** The one kind of letters that people come looking for by name, which its card says. */
const NAMED = { opendyslexic: 'OpenDyslexic' };

/**
 * Wakes it in the panel `root`. `put(pressed, look)` puts a look in force, with what was pressed kept where it is on the screen, and `chosen()` says
 * what is. Somebody who had made their own choices, which none of the six is, has a way back to them once one is pressed.
 */
export function startEasier(root = document.querySelector('[data-easier]'), put = () => {}, chosen = () => ({})) {
  if (!root) return;
  const looks = root.querySelector('.easier-looks'), back = root.querySelector('[data-easier-back]');
  const isNow = (look, now = chosen()) => Object.entries(look).every(([key, value]) => (now[key] ?? null) === value);
  let had = null;   // how they had it, before the first look they tried
  const cards = LOOKS.map((look, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'easier-one';
    Object.assign(card.dataset, look);
    card.textContent = SAYS;
    card.setAttribute('aria-label', `${SAYS} ${HEARD[i]}`);
    if (NAMED[look.font]) card.append(Object.assign(document.createElement('small'), { textContent: NAMED[look.font] }));
    hears(card, () => {
      const { size, space, font, paper } = chosen();
      if (!had && !LOOKS.some((one) => isNow(one))) had = { size, space, font, paper };
      put(card, look);
      mark();
    });
    return card;
  });
  const mark = () => {
    const now = chosen();
    for (const [i, card] of cards.entries()) card.setAttribute('aria-pressed', String(isNow(LOOKS[i], { ...now, paper: now.paper ?? 'night' })));
    back.hidden = !had || isNow(had, now);
  };
  hears(back, () => {
    put(back, had);
    mark();
    cards[0].focus({ preventScroll: true });   // it goes as it is pressed: the keyboard is not left nowhere
  });
  looks.append(...cards);
  addEventListener('comfort', mark);
  mark();
  root.hidden = false;
}
