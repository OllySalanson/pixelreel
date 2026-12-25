// The phone drawn on the app page (site/pages/app.html). Left alone, its apps pester, one after another, as apps do, round a gap
// that Pixel Reel would fit. Asked to, it is a phone to try the presses on: its own notification says each one, and the button to
// press has a gold ring round it. Nothing pressed on it does anything to a real phone. Which device the page is on, and which
// button opens the way in there, is whichphone.js's, said before the page was drawn. Nothing here touches the page until it is
// asked to, so Node can test it.
import { calm } from './calm.js';

/** What to press on each way in (whichphone.js), in order; and what the phone says at each. */
export const PRESSES = { lines: ['lines', 'share', 'list', 'yes'], dots: ['dots', 'share', 'list', 'yes'], square: ['square', 'list', 'yes'], more: ['more', 'install', 'yes'], fox: ['fox', 'further', 'app', 'yes'] };
const SAYS = {
  lines: 'Press the three lines, left of the address.', dots: 'Press the three dots, right of the address.', more: 'Press the three dots, right of the address.', square: 'Press Share, right of the address.',
  share: 'Press Share.', list: 'Slide the list up. Press Add to Home Screen.', install: 'Press Install and create shortcut.', yes: 'Press Add.',
  fox: 'Press the three dots, beside the address.', further: 'Press More.', app: 'Press Add app to Home screen.'
};
/** What the phone has on its screen while each is waited for. */
const SCREEN = { lines: 'menu', dots: 'menu', square: 'menu', more: 'menu', share: 'share', list: 'list', install: 'more', yes: 'yes', fox: 'menu', further: 'further', app: 'app' };

/** Step `n` of the presses on `way`: { press, screen, count, says }. */
export function pressOf(way, n) {
  const presses = PRESSES[way], press = presses[n];
  return { press, screen: SCREEN[press], count: `${n + 1} of ${presses.length}`, says: press === 'yes' && way === 'more' ? 'Press Install.' : SAYS[press] };
}

/** The apps' own order to pester in, by their places on the phone: never two beside each other, and Pixel Reel, which never does, now and again. */
export const PESTER = [7, 0, 6, 2, 10, 5, 8, 4, 9, 11, 3];
const PESTER_MS = 1150, QUIET_MS = 7000;   // one after another; and how long they wait once somebody has pressed one
const DONE = "I'm in. Now do the same on yours.";

/** What happens on it, over and over: the apps pester and pester, a letter lands, and the one that never does says what it is. [after ms, what] */
export const STORY = [[6 * PESTER_MS, 'letter'], [2300, 'ask'], [1900, 'reel'], [5200, 'done'], [3600, 'quiet']];

/** Where an arrow key goes from app `at`, of `all`, three to a row. */
export function stepTo(key, at, all) {
  const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[key];
  return by === undefined || at + by < 0 || at + by >= all ? at : at + by;
}

export function startPocket() {
  const phone = document.querySelector('.fone');
  if (!phone) return;
  const root = document.documentElement, banner = phone.querySelector('.fone-says'), aloud = phone.querySelector('[data-fone-said]'), apps = [...phone.querySelectorAll('.home-app')], gap = phone.querySelector('.home-gap .home-app');
  const nameOf = (app) => app.querySelector('.home-name').textContent;
  let trying = null, n = 0, quietUntil = 0, seen = true, turn = 0;

  /** Puts a class that moves something on again, from the start. */
  const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
  /** A notification. `asked`: somebody pressed for it, so it is said to whoever listens too; the ones that come by themselves are not. */
  const notify = (who, words, { ours = false, asked = false } = {}) => {
    banner.querySelector('b').textContent = who;
    banner.querySelector('span').textContent = words;
    banner.classList.toggle('is-ours', ours);
    again(banner, 'is-new');
    if (asked) aloud.textContent = `${who}: ${words}`;
  };
  const sends = (app, asked = false) => { notify(nameOf(app), app.dataset.sends, { ours: app === gap, asked }); again(app, 'is-new'); };
  const show = (screen) => { for (const part of phone.querySelectorAll('[data-at]')) part.hidden = !part.dataset.at.split(' ').includes(screen); };

  const ask = (byKey) => {
    const { press, screen, count, says } = pressOf(trying, n);
    show(screen);
    for (const key of phone.querySelectorAll('[data-press]')) key.classList.toggle('is-next', key.dataset.press === press);
    notify(count, says, { ours: true, asked: true });
    if (byKey) phone.querySelector('.is-next')?.focus({ preventScroll: true });   // what was pressed is gone from the screen: whoever goes by keyboard is put on the next
  };
  const practise = (way, byKey) => {
    trying = PRESSES[way] ? way : 'lines';
    n = 0;
    phone.dataset.way = trying;
    phone.classList.remove('has-it');
    phone.classList.add('is-trying');
    phone.querySelector('[data-press="yes"]').textContent = trying === 'more' ? 'Install' : 'Add';
    ask(byKey);
    const { top, bottom } = phone.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) phone.scrollIntoView({ block: 'start', behavior: calm() ? 'instant' : 'smooth' });
  };
  const land = (words, byKey) => {
    trying = null;
    quietUntil = Infinity;   // nobody else speaks after that
    show('home');
    phone.classList.remove('is-trying');
    phone.classList.add('has-it');
    notify(nameOf(gap), words, { ours: true, asked: true });
    if (byKey) gap.focus({ preventScroll: true });
  };

  phone.addEventListener('click', (e) => {
    const byKey = e.detail === 0, app = e.target.closest('.home-app');
    if (app === gap && !phone.classList.contains('has-it') && !root.dataset.app) { practise(root.dataset.way, byKey); return; }
    if (app) { quietUntil = Date.now() + QUIET_MS; sends(app, true); return; }
    if (!trying) return;
    if (!e.target.closest('.is-next')) { again(phone, 'is-not-that'); return; }
    if (++n < PRESSES[trying].length) ask(byKey); else land(DONE, byKey);
  });
  phone.addEventListener('keydown', (e) => {
    const at = apps.indexOf(e.target.closest('.home-app'));
    const to = at < 0 ? at : stepTo(e.key, at, apps.length);
    if (to === at) return;
    e.preventDefault();
    for (const app of apps) app.tabIndex = app === apps[to] ? 0 : -1;
    apps[to].focus();
  });
  for (const key of document.querySelectorAll('[data-practise]')) key.addEventListener('click', (e) => practise(key.dataset.practise || root.dataset.way, e.detail === 0));
  // An Android phone whose browser has made no offer to add it (it waits until somebody has looked round a while): the presses, under the button (app.js)
  document.addEventListener('pixelreel-by-hand', (e) => {
    if (root.dataset.phone !== 'android') return;   // a computer has its own line further down, which the link leads to
    e.preventDefault();
    root.dataset.byHand = 'yes';
    document.querySelector('.taps-why').textContent = 'Your phone wants these presses instead:';
    document.querySelector('.taps').scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' });
  });
  addEventListener('appinstalled', () => { root.dataset.added = 'yes'; land("I'm in. And I'll never send you one of these again."); });

  phone.querySelector('.fone-clock').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (root.dataset.app) { quietUntil = Infinity; notify(nameOf(gap), 'Nice in here. Thank you.', { ours: true }); }
  if ('IntersectionObserver' in globalThis) new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(phone);
  let at = 0, since = Date.now(), pile = 0;
  const stop = () => { delete phone.dataset.story; pile = 0; banner.dataset.pile = 0; at = 0; since = Date.now(); if (!trying) show('home'); };
  const scenes = {
    letter: () => { phone.dataset.story = 'letter'; banner.dataset.pile = 0; notify('The doormat', 'A letter. Four pages.'); },
    ask: () => { phone.dataset.story = 'ask'; notify(nameOf(gap), 'Let me see.', { ours: true }); },
    reel: () => { phone.dataset.story = 'reel'; show('reel'); notify('Now playing', 'What the letter says', { ours: true }); },
    done: () => { phone.dataset.story = 'done'; show('home'); notify(nameOf(gap), 'That was it. I will be quiet now.', { ours: true }); },
    quiet: stop
  };
  setInterval(() => {
    if (!seen || trying || document.hidden || calm() || Date.now() <= quietUntil) { if (phone.dataset.story && !trying) stop(); since = Date.now(); at = 0; return; }
    if (at === 0 && Date.now() - since < STORY[0][0]) { banner.dataset.pile = Math.min(4, pile++); sends(apps[PESTER[turn++ % PESTER.length]]); return; }
    if (at < STORY.length && Date.now() - since >= STORY[at][0]) { scenes[STORY[at][1]](); if (STORY[at][1] !== 'quiet') { at++; since = Date.now(); } }
  }, PESTER_MS);
}
