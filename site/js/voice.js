// Who reads the reels someone makes: the usual narrator (Peter, or Imogen where Speechify's
// voices read), unless they choose another, where the service offers any: from the key in the home
// page's box, which says who reads and opens a panel (voicePanelHtml in service/site.mjs), or on the
// cards of How it works (narratorsHtml there), the usual one first in both. This is the one owner of
// the choice: each page has one of the two, with the same names, and both are woken here.
// The choice is kept on this device only. The make-one box asks for it (maker.js, notes.js).
// The top half touches no page, so Node can test it.
import { hush } from './player.js';

/** Where the choice is kept, in the browser's own storage. */
export const VOICE = 'pixelreel-voice';

/** The narrator kept in `storage` (the browser's localStorage, or anything like it), by first name ('peter' for Peter), or null for the usual one. */
export function readNarrator(storage) {
  try {
    const { narrator } = JSON.parse(storage.getItem(VOICE) ?? '{}');
    return typeof narrator === 'string' && /^[a-z]{1,16}$/.test(narrator) ? narrator : null;
  } catch {
    return null;   // nothing kept, or nowhere to keep it
  }
}

/** Keeps the choice of narrator: a first name, or null (or the `usual` one's) to go back to the usual narrator. */
export function keepNarrator(storage, narrator, usual = 'peter') {
  try {
    if (narrator && narrator !== usual) storage.setItem(VOICE, JSON.stringify({ narrator }));
    else storage.removeItem(VOICE);
  } catch {
    // nowhere to keep it (private browsing, say): it still lasts until the page is closed
  }
}

/** A narrator's name as it is written: anna is Anna. */
export const narratorName = (narrator) => narrator[0].toUpperCase() + narrator.slice(1);

let chosen = null;   // the narrator chosen on this page, once it has been looked up
let usualHere = null;   // who reads unless another is chosen, where this page offers any

/** The narrator chosen on this device, as a name to write ("Anna"), or null for the usual one: only ever one this page offers. */
export const chosenNarrator = () => (chosen ? narratorName(chosen) : null);

/** Who reads the reels made here now, by first name, the usual narrator included, or null where the page offers nobody to choose. */
export const readerHere = () => chosen ?? usualHere;

export function startVoice() {
  const group = document.getElementById('voices');
  if (!group) return;   // nobody but Peter is offered here
  // the cards on How it works say who was chosen in a line under them; the home page, on the key of its box
  const says = document.getElementById('voices-said'), shown = document.querySelector('[data-reader]'), picks = [...group.querySelectorAll('input[name="narrator"]')];
  const usual = usualHere = group.dataset.usual || 'peter';   // who reads unless another is chosen: the first of them
  // said once it changes, not every time the page opens: written on each visit, a screen reader read it out before
  // anything else, before the visitor knew who Peter was (round 139, Lee). The page comes with Peter's
  const say = () => {
    const name = narratorName(chosen ?? usual), words = `${name} will read the reels you make.`;
    if (says && says.textContent !== words) says.textContent = words;
    if (shown && shown.textContent !== name) shown.textContent = name;
  };
  const look = () => {
    const kept = readNarrator(localStorage);
    // a narrator chosen before who is no longer offered is let go, and so is the usual one: the usual one reads
    chosen = kept !== usual && picks.some((pick) => pick.value === kept) ? kept : null;
    for (const pick of picks) pick.checked = pick.value === (chosen ?? usual);
    say();
  };
  look();
  group.addEventListener('change', (e) => {
    if (e.target.name !== 'narrator') return;
    chosen = e.target.value === usual ? null : e.target.value;
    keepNarrator(localStorage, chosen, usual);
    say();
    dispatchEvent(new Event('voice'));   // the make-one box writes its words for Claude again
  });
  // chosen on the other page that offers it, in another tab or before coming back to this one: both always say the same
  addEventListener('storage', (e) => { if (e.key === VOICE || e.key === null) look(); });
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });

  const panel = document.getElementById('voicing');
  if (!panel) return;
  for (const opener of document.querySelectorAll('[data-open="voicing"]')) opener.addEventListener('click', () => { panel.showModal(); panel.scrollTop = 0; });
  // an accent's button goes to its voices, and the keyboard with it
  for (const button of panel.querySelectorAll('[data-accent]')) button.addEventListener('click', () => {
    const accent = document.getElementById(button.dataset.accent);
    accent.scrollIntoView({ block: 'start' });
    accent.focus({ preventScroll: true });
  });
  panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });   // a press on the dimmed page beside it
  panel.addEventListener('close', () => hush());   // nobody goes on saying hello to a closed panel
}
