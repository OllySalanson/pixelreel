// Easier reading in one press: the same words in six whole looks, side by side, and a press on the easiest puts the site in it. The panel's
// own choices, under it, say the same, for changing one thing (comfort.js).
import { hears } from './onepress.js';

/** The looks, from how the site comes: { size, space, font, paper } each. */
export const LOOKS = [
  { size: '1', space: '1', font: 'lexend', paper: 'cream' },
  { size: '2', space: '2', font: 'lexend', paper: 'cream' },
  { size: '2', space: '1', font: 'atkinson', paper: 'blue' },
  { size: '2', space: '2', font: 'opendyslexic', paper: 'cream' },
  { size: '3', space: '3', font: 'lexend', paper: 'mint' },
  { size: '2', space: '1', font: 'lexend', paper: 'night' }
];
export const SAYS = 'Dear Sir, your goat has been on the bus again.';

/** Wakes it in the panel `root`; `choose(key, value)` puts a choice in force, and `chosen()` says what is. */
export function startEasier(root = document.querySelector('[data-easier]'), choose = () => {}, chosen = () => ({})) {
  if (!root) return;
  const cards = LOOKS.map((look) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'easier-one';
    Object.assign(card.dataset, look);
    card.textContent = SAYS;
    hears(card, () => { for (const [key, value] of Object.entries(look)) choose(key, value); mark(); });
    return card;
  });
  const mark = () => { const now = chosen(); for (const [i, card] of cards.entries()) card.setAttribute('aria-pressed', String(Object.entries(LOOKS[i]).every(([key, value]) => now[key] === value))); };
  root.querySelector('.easier-looks').append(...cards);
  addEventListener('comfort', mark);
  mark();
  root.hidden = false;
}
