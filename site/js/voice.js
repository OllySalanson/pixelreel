// Who reads the reels someone makes: whoever they chose, where the service offers any, or else the voice from nearest their
// home (nearer.js), or the usual narrator (Peter, or Imogen where Speechify's voices read). It is chosen from the key in the home
// page's box, which says who reads and opens a panel (voicePanelHtml in service/site.mjs), or on How it works (narratorsHtml
// there): in both, a button for each accent, and the voices of the one that is pressed. This is the one owner of
// the choice: each page has one of the two, with the same names, and both are woken here.
// The choice is kept on this device only. The make-one box asks for it (maker.js, notes.js).
// The top half touches no page, so Node can test it.
import { nearerHome } from './nearer.js';
import { currentPlace, PLACE } from './place.js';
import { hush } from './player.js';

/** Where the choice is kept, in the browser's own storage. */
export const VOICE = 'pixelreel-voice';

/** The narrator kept in `storage` (the browser's localStorage, or anything like it), by first name ('peter' for Peter), or null where nobody was chosen. */
export function readNarrator(storage) {
  try {
    const { narrator } = JSON.parse(storage.getItem(VOICE) ?? '{}');
    return typeof narrator === 'string' && /^[a-z]{1,16}$/.test(narrator) ? narrator : null;
  } catch {
    return null;   // nothing kept, or nowhere to keep it
  }
}

/** Keeps the choice of narrator, a first name: the usual one's too, as who reads to somebody who chose nobody depends on where they are. */
export function keepNarrator(storage, narrator) {
  try {
    storage.setItem(VOICE, JSON.stringify({ narrator }));
  } catch {
    // nowhere to keep it (private browsing, say): it still lasts until the page is closed
  }
}

/** A narrator's name as it is written: anna is Anna. */
export const narratorName = (narrator) => narrator[0].toUpperCase() + narrator.slice(1);

let chosen = null;   // the narrator chosen on this page, once it has been looked up
let unchosen = null;   // who reads where nobody is chosen, where this page offers any

/** The narrator chosen on this device, as a name to write ("Anna"), or null where nobody is: only ever one this page offers. */
export const chosenNarrator = () => (chosen ? narratorName(chosen) : null);

/** Who reads the reels made here now, by first name, chosen or not, or null where the page offers nobody to choose. */
export const readerHere = () => chosen ?? unchosen;

export function startVoice() {
  const group = document.getElementById('voices');
  if (!group) return;   // nobody but Peter is offered here
  // How it works says who was chosen in a line under the voices; the home page, on the key of its box
  const says = document.getElementById('voices-said'), shown = document.querySelector('[data-reader]'), picks = [...group.querySelectorAll('input[type="radio"]')];
  const usual = group.dataset.usual || 'peter', offered = picks.map((pick) => pick.value);   // who reads unless somebody nearer does, or another is chosen
  const accents = [...group.querySelectorAll('[data-accent]')], voicesOf = (accent) => document.getElementById(accent.dataset.accent);
  /** Puts one accent's voices in sight, under the buttons, and no others. */
  const open = (accent) => {
    for (const one of accents) {
      one.setAttribute('aria-pressed', String(one === accent));
      voicesOf(one).hidden = one !== accent;
    }
  };
  // said once it changes, not every time the page opens: written on each visit, a screen reader read it out before
  // anything else, before the visitor knew who Peter was (round 139, Lee). The page comes with Peter's
  const say = () => {
    const name = narratorName(readerHere()), words = `${name} will read the reels you make.`;
    if (says && says.textContent !== words) says.textContent = words;
    if (shown && shown.textContent !== name) shown.textContent = name;
    for (const pick of picks) pick.checked = pick.value === readerHere();   // each accent's are a set of their own (pickHtml), and only one is chosen
    for (const accent of accents) accent.toggleAttribute('data-mine', Boolean(voicesOf(accent).querySelector('input:checked')));   // ticked, whichever is in sight
  };
  const toMine = () => { if (accents.length) open(accents.find((accent) => 'mine' in accent.dataset) ?? accents[0]); };
  const look = () => {
    const kept = readNarrator(localStorage);
    unchosen = nearerHome(currentPlace(), offered) ?? usual;
    // a narrator chosen before who is no longer offered is let go
    chosen = offered.includes(kept) ? kept : null;
    say();
    toMine();
  };
  look();
  group.addEventListener('change', (e) => {
    if (!picks.includes(e.target)) return;
    chosen = e.target.value;
    keepNarrator(localStorage, chosen);
    say();
    dispatchEvent(new Event('voice'));   // the make-one box writes its words for Claude again
  });
  addEventListener('place', look);   // another country was chosen in the bar
  // chosen on the other page that offers it, in another tab or before coming back to this one: both always say the same
  addEventListener('storage', (e) => { if (e.key === VOICE || e.key === null || e.key === PLACE) look(); });
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });
  for (const accent of accents) accent.addEventListener('click', () => {
    open(accent);
    voicesOf(accent).scrollIntoView({ block: 'nearest' });   // on a small screen, or in big letters, they are under the fold
  });

  const panel = document.getElementById('voicing');
  if (!panel) return;
  for (const opener of document.querySelectorAll('[data-open="voicing"]')) opener.addEventListener('click', () => {
    toMine();
    panel.showModal();
    panel.scrollTop = 0;
    // its accents are one row that scrolls sideways (site.css): the pressed one, Filipino for somebody in the Philippines,
    // is brought into it, in its middle
    const pressed = accents.find((accent) => accent.getAttribute('aria-pressed') === 'true');
    if (pressed) {
      const row = pressed.parentElement, seen = row.getBoundingClientRect(), it = pressed.getBoundingClientRect();
      if (it.left < seen.left || it.right > seen.right) row.scrollLeft += it.left - seen.left - (seen.width - it.width) / 2;
    }
  });
  panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });   // a press on the dimmed page beside it
  panel.addEventListener('close', () => hush());   // nobody goes on saying hello to a closed panel
}
