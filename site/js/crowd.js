// The credits page's crowd (service/crowd.mjs draws them): press somebody who does not exist, and they say hello in their own voice, with a bubble
// that says whose voice it is. Pressed again, they stop. Then the key under them has that one read whatever is made next, where they can (voice.js).
import { calm } from './calm.js';
import { deviceStorage } from './stored.js';
import { playsAt, rateOf } from './pace.js';
import { loadReel } from './reels.js';
import { keepNarrator } from './voice.js';

/** Which of `count` people, `across` in a row, an arrow key goes to from the one at `at`: null for any other key, and nobody falls off an edge. */
export function personAfter(key, at, count, across) {
  const to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - across, ArrowDown: at + across, Home: 0, End: count - 1 }[key];
  return to === undefined ? null : to < 0 || to >= count ? at : to;
}

/** What the bubble says over somebody: a line in big letters, and what is under it. */
export const bubbleSays = ({ who, kind, whose }) => (whose ? [`Hello. I'm ${who}.`, `${kind}. ${whose}`] : ['That is you.', 'The only one here who exists.']);

export function startCrowd() {
  const crowd = document.querySelector('[data-crowd]');
  if (!crowd) return;
  const says = document.querySelector('[data-crowd-says]'), reads = document.querySelector('[data-crowd-reads]'), audio = new Audio();
  const people = [...crowd.querySelectorAll('.nobody')];
  let talking = null;
  const quiet = () => { audio.pause(); talking?.classList.remove('is-talking'); talking = null; };
  audio.addEventListener('ended', quiet);

  /** The bubble, over somebody's head and inside the crowd's own edges. */
  function say(key) {
    const [line, more] = bubbleSays(key.dataset);
    says.hidden = false;
    says.querySelector('b').textContent = line; says.querySelector('span').textContent = more;
    const at = key.getBoundingClientRect(), all = says.offsetParent.getBoundingClientRect(), edge = crowd.offsetLeft;
    const left = Math.max(edge, Math.min(edge + crowd.offsetWidth - says.offsetWidth, at.left - all.left + at.width / 2 - says.offsetWidth / 2));
    says.style.setProperty('left', `${left}px`);
    says.style.setProperty('top', `${at.top - all.top - says.offsetHeight - 6}px`);
    says.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' });   // in the biggest letters it is taller than the room over a head
  }

  crowd.addEventListener('click', async (e) => {
    const key = e.target.closest('.nobody');
    if (!key) return;
    const same = key === talking;
    quiet();
    for (const one of people) one.tabIndex = one === key ? 0 : -1;
    if (same) return;
    say(key);
    reads.hidden = !key.dataset.reads;
    if (key.dataset.reads) { reads.textContent = `Have ${key.dataset.who} read yours`; reads.dataset.reads = key.dataset.reads; }
    if (!key.dataset.hello) return;
    talking = key;
    try {
      const { reel, clipFor } = await loadReel(key.dataset.hello);
      if (talking !== key) return;   // somebody else was pressed while this one was fetched
      audio.src = clipFor(reel.scenes[0]).url;
      playsAt(audio, rateOf(document.documentElement.dataset.pace));
      await audio.play();
      if (talking === key && !calm()) key.classList.add('is-talking');
    } catch {
      if (talking === key) quiet();   // no internet, or a browser that will not: the bubble still says it
    }
  });
  crowd.addEventListener('keydown', (e) => {
    const at = people.indexOf(e.target.closest('.nobody')), across = people.filter((one) => one.parentElement.offsetTop === people[0].parentElement.offsetTop).length;
    const to = at < 0 ? null : personAfter(e.key, at, people.length, across);
    if (to === null) return;
    e.preventDefault();
    people[at].tabIndex = -1; people[to].tabIndex = 0; people[to].focus();
  });
  reads.addEventListener('click', () => { if (reads.dataset.reads) keepNarrator(deviceStorage(), reads.dataset.reads); });
  addEventListener('resize', () => { says.hidden = true; });
}

if (typeof document !== 'undefined') startCrowd();
