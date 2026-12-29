// The privacy page's shredder (site/pages/privacy.html): what somebody hands it goes in, in play, and it says what becomes of the real one.
import { calm } from './calm.js';

// pasted words go in all but their top, as that much of them is kept with the reel (NOTE_MAX in given.js, about a hundred words)
const SAYS = { photo: 'We keep no photo or PDF', words: 'First 100 words: kept', voice: 'We don\'t keep your voice', reel: 'Not that. That\'s yours.' };
const machine = document.querySelector('[data-shredder]');
if (machine) {
  const says = machine.querySelector('[data-shred-says]'), feeds = [...document.querySelectorAll('[data-feed]')], thing = machine.querySelector('.shred-thing');
  const feed = (key) => {
    const what = key.dataset.feed;
    for (const one of feeds) one.setAttribute('aria-pressed', String(one === key));
    machine.dataset.thing = what; machine.classList.remove('is-eating', 'is-done'); void machine.offsetWidth;
    if (what === 'voice' || what === 'reel') { const art = key.querySelector('.px').cloneNode(true); art.setAttribute('width', 176); art.setAttribute('height', 'auto'); thing.replaceChildren(art); }
    says.textContent = SAYS[what];
    machine.classList.add(calm() ? 'is-done' : 'is-eating');
    machine.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' });   // on a phone it stands under the keys, half out of sight
  };
  for (const key of feeds) key.addEventListener('click', () => feed(key));
}
