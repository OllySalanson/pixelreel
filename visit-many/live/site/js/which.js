// Which one is you? While a reel is made, whoever asked for it is shown thirty-six everyday people and presses the one that is them.
// They walk on to the film to watch it made, and from then on the person a reel calls You is them, in that reel and in every one
// played on this device. Until then You was a peg with no face, or a stranger (24 Dec 2026). The reel never waits for an answer.
// Who they pressed is kept on the device alone: it is never sent, and never counted.
import { calm } from './calm.js';
import { bustOf, drawnAs, keepYou, LOOKS, NOBODY, readYou, saysLook } from './looks.js';
import { deviceStorage } from './stored.js';
import { PEOPLE } from '../../src/library.js';
import { PALETTE } from '../../src/palette.js';

/** How long everybody else takes to drop, before the one pressed is shown alone. */
const DROP_MS = 1500;
/** Nobody in particular: the reel's own faceless outline. */
const PLAIN = { rows: PEOPLE.person.rows, colours: { F: '#2fae98', C: '#2fae98', T: '#2fae98' } };

/** Somebody on a canvas of their own, one of its pixels to one of theirs, which the page's styles make bigger: all of them, or for a `window` their head and shoulders. */
function picture(name, { window = false } = {}) {
  const { rows, colours } = name === NOBODY ? PLAIN : window ? bustOf(name) : drawnAs(name), all = { ...PALETTE, ...colours };
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = Math.max(...rows.map((r) => r.length));
  canvas.height = rows.length;
  canvas.setAttribute('aria-hidden', 'true');
  rows.forEach((row, y) => [...row].forEach((letter, x) => { if (all[letter]) { g.fillStyle = all[letter]; g.fillRect(x, y, 1, 1); } }));
  return canvas;
}

const made = (tag, name, words = '') => Object.assign(document.createElement(tag), { className: name, textContent: words });
function button(name, words, press) {
  const one = made('button', name, words);
  one.type = 'button';
  one.addEventListener('click', press);
  return one;
}

/**
 * Wakes the question in `holder` (waitSideHtml in service/site.mjs): everybody there is to be, or whoever was chosen last time.
 * `chosen` is told who, a name in LOOKS or NOBODY, as they are pressed. What the reel will do for them, over it, gives it the room.
 */
export function startWhich(holder, chosen) {
  if (!holder) return;
  holder.parentElement?.querySelector('ul')?.setAttribute('hidden', '');
  const storage = deviceStorage();

  // whoever it is, on their own, and the way to be somebody else
  const settle = (name, now) => {
    const title = made('h3', 'which-title', name === NOBODY ? 'All right.' : 'This is you.');
    const words = made('div', 'which-words'), card = made('div', 'which-you');
    words.append(title, made('p', 'which-says', name === NOBODY ? 'You will be somebody plain.' : 'Only this device knows, even if you send it.'), button('which-key', 'Change', () => { ask(); holder.querySelector('.which-one').focus({ preventScroll: true }); }));
    card.append(picture(name), words);
    holder.replaceChildren(card);
    holder.dataset.said = '';
    if (!now) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  };

  const press = (name, one) => {
    keepYou(storage, name);
    chosen(name);
    // they walk on to the picture, which on a phone may have gone up off the screen
    const seen = holder.closest('.watch-pair')?.querySelector('.reel');
    if (seen && seen.getBoundingClientRect().top < 0) seen.scrollIntoView({ block: 'start', behavior: calm() ? 'instant' : 'smooth' });
    if (name === NOBODY || calm()) { settle(name, true); return; }
    // those nearest them drop first
    const at = one.getBoundingClientRect();
    holder.dataset.done = '';
    for (const other of holder.querySelectorAll('button')) {
      other.disabled = true;
      const box = other.getBoundingClientRect();
      if (other === one) other.dataset.you = '';
      else other.style.setProperty('--after', `${Math.min(900, Math.round(Math.hypot(box.x - at.x, box.y - at.y) * 1.6))}ms`);
    }
    setTimeout(() => { delete holder.dataset.done; settle(name, true); }, DROP_MS);
  };

  const ask = () => {
    delete holder.dataset.said;
    const title = made('h3', 'which-title', 'Which one is you?'), board = made('div', 'which-board');
    title.id = 'which-title';
    board.setAttribute('role', 'group');
    board.setAttribute('aria-labelledby', title.id);
    for (const name of Object.keys(LOOKS)) {
      const one = button('which-one', '', () => press(name, one));
      one.dataset.who = name;
      one.setAttribute('aria-label', saysLook(name));
      one.append(picture(name, { window: true }));
      board.append(one);
    }
    const all = made('div', 'which-asks');
    all.append(title, made('p', 'which-says', 'Or just wait. Only this device knows.'), board, button('which-key', 'Draw me plain', () => press(NOBODY)));
    holder.replaceChildren(all);
  };

  const last = readYou(storage);
  if (last) settle(last, false);
  else ask();
}
