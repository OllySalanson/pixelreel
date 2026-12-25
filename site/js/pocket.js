// The phone drawn on the app page (site/pages/app.html). Its apps pester, one after another, as apps do, until somebody presses the
// one they never open: it says its last words and falls off, and Pixel Reel, who was waiting on top, has its place. Then a letter
// lands, its photo is taken, and what it says is played (25 Dec 2026). Asked to, it is a phone to try the presses on: its own notification says each one, and the button to
// press has a gold ring round it. Nothing pressed on it does anything to a real phone. Which device the page is on, and which
// button opens the way in there, is whichphone.js's, said before the page was drawn. Nothing here touches the page until it is
// asked to, so Node can test it.
import { calm } from './calm.js';

/** What to press on each way in (whichphone.js), in order; and what the phone says at each. */
export const PRESSES = { lines: ['lines', 'share', 'list', 'yes'], dots: ['dots', 'share', 'list', 'yes'], square: ['square', 'list', 'yes'], more: ['more', 'install', 'yes'], fox: ['fox', 'further', 'app', 'yes'], samsung: ['three', 'addpage', 'tohome', 'yes'] };
const SAYS = {
  lines: 'Press the three lines, left of the address.', dots: 'Press the three dots, right of the address.', more: 'Press the three dots, right of the address.', square: 'Press Share.',
  share: 'Press Share.', list: 'Slide the list up. Press Add to Home Screen.', install: 'Press Install and create shortcut.', yes: 'Press Add.',
  fox: 'Press the three dots, beside the address.', further: 'Press More.', app: 'Press Add app to Home screen.',
  three: 'Press the three lines, at the bottom right.', addpage: 'Press Add page to.', tohome: 'Press Home screen.'
};
/** What the phone has on its screen while each is waited for. */
const SCREEN = { lines: 'menu', dots: 'menu', square: 'menu', more: 'menu', share: 'share', list: 'list', install: 'more', yes: 'yes', fox: 'menu', further: 'further', app: 'app', three: 'menu', addpage: 'addpage', tohome: 'tohome' };

/** Step `n` of the presses on `way`: { press, screen, count, says }. */
export function pressOf(way, n) {
  const presses = PRESSES[way], press = presses[n];
  return { press, screen: SCREEN[press], count: `${n + 1} of ${presses.length}`, says: press === 'yes' && way === 'more' ? 'Press Install.' : SAYS[press] };
}

/** The apps' own order to pester in, by their places on the phone: never two beside each other. */
export const PESTER = [7, 1, 6, 2, 10, 5, 0, 8, 4, 9, 11, 3];
const PESTER_MS = 2600;   // one after another
const DONE = "I'm in. Now do the same on yours.";
/** How many of them pester before the gym, which nobody presses either, sees itself out. */
const HINTS = 4, HINT = 'All right. I can take a hint.', THANKS = 'Thank you. You will not hear from me again.';
/** The letters that land once Pixel Reel is there, each with a screen of its own (app.html, `data-letter`), and what is said of it to whoever listens. */
export const LETTERS = [
  { lands: 'A letter. Four pages.', says: 'A letter lands. You take its photo, and a short cartoon plays: Your bin day moves to Friday. That is all it says.' },
  { lands: 'A letter. From the council.', says: 'Another lands. It wants £84 by 14 January. That is all it says.' }
];
/** How long each part of that is up, in ms. */
const BEATS = { last: 2100, falls: 700, thanks: 2600, lands: 2300, photo: 2000, reel: 5600, rests: 4200 };

/** Where an arrow key goes from app `at`, of `all`, three to a row. */
export function stepTo(key, at, all) {
  const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[key];
  return by === undefined || at + by < 0 || at + by >= all ? at : at + by;
}

/** How often a part of the story looks whether somebody is there, and how soon after it began a press is still the one before, pressed twice. */
const TICK = 100, TWICE = 400;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export function startPocket() {
  const phone = document.querySelector('.fone');
  if (!phone) return;
  const above = document.querySelector('.fone-over'), waits = above.querySelector('.fone-waits'), over = above.querySelector('[data-fone-asks]');
  const nameOf = (app) => app.querySelector('.home-name').textContent;
  const root = document.documentElement, banner = phone.querySelector('.fone-says'), aloud = phone.querySelector('[data-fone-said]'), apps = [...phone.querySelectorAll('.home-app')], gym = apps.find((app) => nameOf(app) === 'Gym');
  /** `gap`: the place Pixel Reel has, or would take. `going`: one is on its way out, or its story is being told, because somebody `asked` or by itself. `story`: which telling is going on, so that one that was stopped goes no further; `goOn`: its next part, for a press; `letter`: the one it is at. */
  let gap = gym, going = false, asked = false, goOn = null, letter = null, story = 0, trying = null, n = 0, quietUntil = 0, seen = true, turn = 0;

  /** Puts a class that moves something on again, from the start. */
  const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
  /** A notification. `asked`: somebody pressed for it, so it is said to whoever listens too; the ones that come by themselves are not. */
  const notify = (who, words, { ours = false, asked = false } = {}) => {
    banner.querySelector('b').textContent = who;
    banner.querySelector('span').textContent = words;
    banner.classList.toggle('is-ours', ours);
    banner.classList.remove('is-empty');
    banner.dataset.pile = 0;
    again(banner, 'is-new');
    if (asked) aloud.textContent = `${who}: ${words}`;
  };
  const sends = (app, pressed = false) => { notify(nameOf(app), app.dataset.sends, { asked: pressed }); again(app, 'is-new'); };
  const show = (screen) => { for (const part of phone.querySelectorAll('[data-at]')) part.hidden = !part.dataset.at.split(' ').includes(screen); };

  const ask = (byKey) => {
    const { press, screen, count, says } = pressOf(trying, n);
    show(screen);
    for (const key of phone.querySelectorAll('[data-press]')) key.classList.toggle('is-next', key.dataset.press === press);
    notify(count, says, { ours: true, asked: true });
    if (byKey) phone.querySelector('.is-next')?.focus({ preventScroll: true });   // what was pressed is gone from the screen: whoever goes by keyboard is put on the next
  };
  const practise = (way, byKey) => {
    stop();
    say('');   // the phone itself says what to press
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
  /** Pixel Reel in the gap, and quiet on the phone from then on. */
  const moveIn = () => {
    gap.parentElement.classList.add('home-gap');
    gap.querySelector('.home-tile').replaceChildren(waits.firstElementChild ?? '');
    gap.querySelector('.home-name').textContent = 'Pixel Reel';
    phone.setAttribute('aria-label', 'A drawing of a phone, with Pixel Reel on it. Press Pixel Reel, and a letter lands.');
  };
  /** The words over the phone: what to press, or what is happening. */
  const say = (words) => {
    above.style.minHeight = `${above.offsetHeight}px`;   // so the phone stays where it is, whatever is said over it
    over.textContent = words;
  };
  /** What letter `i` says, played over the home screen; -1: nothing is. */
  const play = (i) => { for (const reel of phone.querySelectorAll('.fone-reel')) reel.hidden = +reel.dataset.letter !== i; };
  const stop = () => {
    story++;
    going = false;
    goOn = letter = null;
    delete phone.dataset.story;
    play(-1);
    for (const app of apps) app.classList.remove('is-leaving', 'is-gone');
  };
  /** Tells `scenes`, a part at a time, unless something else is asked for in the middle of it. */
  const tell = async (scenes) => {
    stop();
    quietUntil = Infinity;   // nobody pesters any more
    const mine = story;
    for (const [does, ms, { waits = false, presses = false } = {}] of scenes) {
      let left = ms, pressed = false;
      const here = () => !waits || (seen && !document.hidden);
      goOn = () => { pressed = true; };   // whoever presses is there, however little of the phone they see
      while (!here() && !pressed) { await wait(TICK); if (mine !== story) return; }
      pressed = false;
      goOn = presses ? () => { if (ms - left > TWICE) pressed = true; } : null;
      does();
      while (left > 0 && !pressed) { await wait(TICK); if (mine !== story) return; if (here()) left -= TICK; }
    }
    goOn = letter = null;
  };
  /** `waits`: it goes on only while somebody is there to see it. `presses`: a press on the phone goes straight on to the next. */
  const lands = (one, i) => [
    [() => { letter = one; show('home'); phone.dataset.story = 'letter'; say(''); notify('The doormat', one.lands); if (asked) aloud.textContent = one.says; }, BEATS.lands, { waits: true, presses: true }],
    [() => { phone.dataset.story = 'photo'; banner.classList.add('is-empty'); say('Take its photo.'); }, BEATS.photo, { waits: true, presses: true }],
    [() => { phone.dataset.story = 'reel'; play(i); say('Watch what it says.'); }, BEATS.reel, { waits: true }],
    [() => { delete phone.dataset.story; play(-1); say(i < LETTERS.length - 1 ? 'And it is quiet again.' : root.dataset.app || root.dataset.added ? '' : 'Now put it on yours.'); }, BEATS.rests, { waits: true, presses: i < LETTERS.length - 1 }]
  ];
  const letters = LETTERS.flatMap(lands);
  /** App `app` says `words` and falls off the phone; Pixel Reel, who was waiting by it, has its place; and the letters begin. */
  const throwOut = (app, words, pressed) => tell([
    [() => { going = true; asked = pressed; gap = app; say(''); notify(nameOf(app), words, { asked }); app.classList.add('is-leaving'); }, BEATS.last],
    [() => { app.classList.remove('is-leaving'); app.classList.add('is-gone'); }, calm() ? 0 : BEATS.falls],
    [() => {
      app.classList.remove('is-gone');
      going = false;
      moveIn();
      phone.classList.add('has-it');
      notify(nameOf(gap), THANKS, { ours: true, asked });
    }, BEATS.thanks, { presses: true }],
    ...letters
  ]);
  const land = (words, byKey) => {
    stop();
    trying = null;
    quietUntil = Infinity;   // nobody else speaks after that
    show('home');
    if (!gap.closest('.home-gap')) moveIn();
    phone.classList.remove('is-trying');
    phone.classList.add('has-it');
    notify(nameOf(gap), words, { ours: true, asked: true });
    say('');
    if (byKey) gap.focus({ preventScroll: true });
  };

  phone.addEventListener('click', (e) => {
    const byKey = e.detail === 0, app = e.target.closest('.home-app');
    if (going && asked) return;   // but where one was leaving by itself, whoever presses has the choosing after all
    if (letter && !asked) aloud.textContent = letter.says;   // it was telling itself, and now somebody has pressed: they may be listening
    if (app || goOn) asked = true;
    if (goOn) { goOn(); return; }
    if (phone.dataset.story === 'reel') return;
    if (app && !phone.classList.contains('has-it')) { throwOut(app, app.dataset.last, true); return; }
    if (app === gap) { tell(letters); return; }
    if (app) { sends(app, true); return; }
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
  above.classList.add('is-awake');   // the question is there once a press on the phone is heard
  // where one button does it, that is what to come to first, by keyboard and for whoever listens, as it is to look at (pocket.css)
  if (root.dataset.phone === 'android' && root.dataset.way !== 'fox' && !('inside' in root.dataset)) document.querySelector('.pocket-way').after(above.parentElement);
  if (root.dataset.app) { over.textContent = ''; moveIn(); phone.classList.add('has-it'); notify(nameOf(gap), 'Nice in here. Thank you.', { ours: true }); }
  // its story waits until half of it is there to be seen, or as much as fills half the window
  if ('IntersectionObserver' in globalThis) {
    new IntersectionObserver((entries) => {
      const { intersectionRect, boundingClientRect } = entries.at(-1);
      seen = intersectionRect.height * 2 >= Math.min(boundingClientRect.height, innerHeight);
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6] }).observe(phone);
  }
  setInterval(() => {
    if (!seen || trying || document.hidden || calm() || phone.classList.contains('has-it') || Date.now() <= quietUntil) return;
    if (turn >= HINTS) { if (!phone.contains(document.activeElement)) throwOut(gym, HINT, false); return; }   // whoever goes round it by keyboard is still choosing
    sends(apps[PESTER[turn++ % PESTER.length]]);
    banner.dataset.pile = Math.min(3, turn - 1);
  }, PESTER_MS);
}
