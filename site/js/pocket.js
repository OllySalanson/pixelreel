// lab: the phone on the app page
import { deviceOf } from './app.js';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Which button opens the way in, by what a browser says it is: the newest iPhones have three lines at the left of the address, those before three dots at its right, older ones and Chrome on an iPhone Share itself. */
export function wayIn({ userAgent = '' } = {}) {
  if (/Android/.test(userAgent)) return 'more';
  if (/CriOS|FxiOS|EdgiOS/.test(userAgent)) return 'square';
  const version = Number(/Version\/(\d+)/.exec(userAgent)?.[1] ?? 99);
  return version >= 27 ? 'lines' : version >= 26 ? 'dots' : 'square';
}
const SAYS = { lines: 'Press the three lines, beside the address.', dots: 'Press the three dots, beside the address.', square: 'Press Share, the square with an arrow.', more: 'Press the three dots, beside the address.', share: 'Press Share.', list: 'Slide the list up. Press Add to Home Screen.', install: 'Press Install and create shortcut.', yes: 'Press Add.' };
const room = document.querySelector('.room .fone');
if (room) {
  const says = room.querySelector('.fone-says'), apps = [...room.querySelectorAll('.home-app')], gap = room.querySelector('.home-gap');
  const banner = (who, words, ours) => { says.querySelector('b').textContent = who; says.querySelector('span').textContent = words; says.classList.toggle('ours', ours); says.classList.remove('new'); void says.offsetWidth; says.classList.add('new'); };
  const say = (app) => { banner(app.dataset.name, app.dataset.line, Boolean(app.closest('.home-gap'))); app.classList.remove('buzz'); void app.offsetWidth; app.classList.add('buzz'); };
  const order = [3, 7, 1, 0, 6, 2, 10, 1, 5, 8, 4, 9].map((i) => apps[i]); let at = 0, last = 0, presses = null, n = 0;
  if (!still) setInterval(() => { if (!presses && Date.now() - last > 6000) { at++; say(order[at % order.length]); } }, 3400);
  const show = (where) => { for (const el of room.querySelectorAll('[data-at]')) el.hidden = !el.dataset.at.split(' ').includes(where); };
  const step = () => {
    const press = presses[n];
    show({ lines: 'menu', dots: 'menu', square: 'menu', install: 'more' }[press] ?? (press === 'more' ? 'menu' : press));
    for (const el of room.querySelectorAll('[data-do]')) el.classList.toggle('right', el.dataset.do === press);
    banner(`${n + 1} of ${presses.length}`, press === 'yes' && presses[0] === 'more' ? 'Press Install.' : SAYS[press], true);
  };
  const practise = () => {
    const first = wayIn(navigator); n = 0; gap.classList.remove('in');
    presses = first === 'more' ? ['more', 'install', 'yes'] : first === 'square' ? ['square', 'list', 'yes'] : [first, 'share', 'list', 'yes'];
    room.dataset.way = first; room.querySelector('[data-do="yes"]').textContent = first === 'more' ? 'Install' : 'Add'; step();
    if (innerWidth < 900) room.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' });
  };
  room.addEventListener('click', (e) => {
    const app = e.target.closest('.home-app');
    if (app) { if (app.closest('.home-gap') && !gap.classList.contains('in')) practise(); else { last = Date.now(); say(app); } return; }
    if (!presses) return;
    if (!e.target.closest('.right')) { room.classList.remove('no'); void room.offsetWidth; room.classList.add('no'); return; }
    if (++n < presses.length) { step(); return; }
    presses = null; last = Date.now() + 60000; show('home'); gap.classList.add('in'); banner('Pixel Reel', "I'm in. Now do the same on yours.", true);
  });
  for (const key of document.querySelectorAll('[data-practise]')) key.addEventListener('click', practise);
  room.querySelector('.fone-clock').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
const drill = document.querySelector('.drill');
if (drill) {
  const which = (kind) => {
    for (const el of drill.querySelectorAll('[data-kind]')) el.hidden = el.dataset.kind !== kind;
    for (const b of drill.querySelectorAll('.which-fone button')) b.setAttribute('aria-pressed', String(b.value === kind));
    step(1);
  };
  const now = () => drill.querySelector('.fone:not([hidden])');
  const step = (n) => {
    const fone = now(); fone.dataset.step = n; fone.querySelector('.home-gap').classList.toggle('in', !fone.querySelector(`[data-at~="${n + 1}"]`)); for (const el of fone.querySelectorAll('[data-at]')) el.hidden = !el.dataset.at.split(' ').includes(String(n));
    drill.querySelectorAll('.does:not([hidden]) li').forEach((li, i) => { li.classList.toggle('now', i + 1 === n); li.classList.toggle('did', i + 1 < n); });
  };
  drill.addEventListener('click', (e) => {
    const kind = e.target.closest('.which-fone button'); if (kind) { which(kind.value); return; }
    const fone = e.target.closest('.fone'); if (!fone) return;
    if (e.target.closest('.right')) { step(Number(fone.dataset.step) + 1); return; }
    fone.classList.remove('no'); void fone.offsetWidth; fone.classList.add('no');
  });
  which(deviceOf(navigator) === 'android' ? 'android' : 'iphone');
}
