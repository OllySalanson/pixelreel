// Who reads the reels someone makes: whoever they chose, where the service offers any, or else the voice from nearest their
// home (nearer.js), or the usual narrator (Peter, or Imogen where Speechify's voices read). It is chosen from the key in the home
// page's box, which says who reads and opens a panel (voicePanelHtml in service/site.mjs), or on How it works (narratorsHtml
// there): in both, a button for each accent, and the voices of the one that is pressed. This is the one owner of
// the choice: each page has one of the two, with the same names, and both are woken here.
// The choice is kept on this device only. The make-one box asks for it (maker.js, notes.js).
// The top half touches no page, so Node can test it.
import { nearerHome } from './nearer.js';
import { hears } from './onepress.js';
import { currentPlace, PLACE } from './place.js';
import { hush } from './player.js';
import { deviceStorage } from './stored.js';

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

/**
 * Which accent an arrow key moves to in the row of them, from the one at `at` of `count`: the next or the one before, round
 * from the end to the start, or the first or last with Home and End; null for any other key. The row is one stop for Tab,
 * as the voices under it are: it was 23 stops, and the first voice 25 presses of Tab from the top (access hunt F6, 18 Dec 2026).
 */
export function accentAfter(key, at, count) {
  const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: count - 1 }[key];
  return to === undefined ? null : (to + count) % count;
}

/**
 * Where a row that scrolls sideways (`row`, its left and width on the screen, and how far it has scrolled) is scrolled to
 * so that a button in it (`it`, its left and width) is wholly in sight, `room` beside it for its focus ring; where it is,
 * if it is already. The browser scrolls to one only when it is wholly out of sight, and a half-hidden one read "Port"
 * for Portuguese, its ring off the panel's edge (access hunt F6, 18 Dec 2026).
 */
export function scrolledToShow(row, it, room = 8) {
  const before = it.left - room - row.left, after = it.left + it.width + room - (row.left + row.width);
  if (before < 0) return row.scrollLeft + before;
  if (after > 0) return row.scrollLeft + Math.min(after, before);
  return row.scrollLeft;
}

let chosen = null;   // the narrator chosen on this page, once it has been looked up
let unchosen = null;   // who reads where nobody is chosen, where this page offers any

/** The narrator chosen on this device, as a name to write ("Anna"), or null where nobody is: only ever one this page offers. */
export const chosenNarrator = () => (chosen ? narratorName(chosen) : null);

/** What the box says to somebody who chose `narrator` while only Peter can read, before they press: they heard him with nothing said (30 Dec 2026). New reels, as a kept one may have their voice already. '' where they chose nobody, or him. */
export const awaySaid = (narrator) => (narrator && narrator !== 'peter' ? `${narratorName(narrator)} is away, so Peter reads new reels.` : '');

/** Who reads the reels made here now, by first name, chosen or not, or null where the page offers nobody to choose. */
export const readerHere = () => chosen ?? unchosen;

export function startVoice() {
  const group = document.getElementById('voices');
  if (!group) return;   // nobody but Peter is offered here
  // How it works says who was chosen in a line under the voices; the home page, on the keys of its box (one for somebody signed in too)
  const says = document.getElementById('voices-said'), shown = new Set(), mine = document.querySelector('[data-hear-mine]'), picks = [...group.querySelectorAll('input[type="radio"]')];
  const usual = group.dataset.usual || 'peter', offered = picks.map((pick) => pick.value), rests = 'rests' in group.dataset;   // who reads unless somebody nearer does, or another is chosen; and whether only Peter can just now (Reels.voiceEmpty): then it says him, and whoever is chosen stays chosen
  const accents = [...group.querySelectorAll('[data-accent]')], voicesOf = (accent) => document.getElementById(accent.dataset.accent);
  /** Puts one accent's voices in sight, under the buttons, and no others. */
  const open = (accent) => {
    for (const one of accents) {
      one.setAttribute('aria-pressed', String(one === accent));
      one.tabIndex = one === accent ? 0 : -1;   // the row is one stop for Tab, on the pressed one; the arrows go along it
      voicesOf(one).hidden = one !== accent;
    }
  };
  // said once it changes, not every time the page opens: written on each visit, a screen reader read it out before
  // anything else, before the visitor knew who Peter was (round 139, Lee). The page comes with Peter's
  const away = rests ? document.getElementById('mynotes-away') : null;
  const say = () => {
    if (away) { away.textContent = awaySaid(chosen); away.hidden = !away.textContent; }
    const reads = rests ? 'peter' : readerHere(), name = narratorName(reads), words = `${name} will read the reels you make.`;
    if (says && says.textContent !== words) says.textContent = words;
    for (const key of document.querySelectorAll('[data-reader]')) shown.add(key);   // all it has met, as a key that says Stop, or was pressed before this came, has its own words out of the page meanwhile
    for (const key of shown) if (key.textContent !== name) key.textContent = name;
    if (mine) mine.dataset.hear = picks.find((pick) => pick.value === reads)?.closest('li')?.querySelector('[data-hear]')?.dataset.hear ?? mine.dataset.hear;
    for (const pick of picks) pick.checked = pick.value === readerHere();   // each accent's are a set of their own (pickHtml), and only one is chosen
    for (const accent of accents) accent.toggleAttribute('data-mine', Boolean(voicesOf(accent).querySelector('input:checked')));   // ticked, whichever is in sight
  };
  const toMine = () => { if (accents.length) open(accents.find((accent) => 'mine' in accent.dataset) ?? accents[0]); };
  const look = () => {
    const kept = readNarrator(deviceStorage());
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
    keepNarrator(deviceStorage(), chosen);
    say();
    dispatchEvent(new Event('voice'));   // the make-one box writes its words for Claude again
  });
  addEventListener('place', look);   // another country was chosen in the bar
  if (mine?.pixelreelPressed) queueMicrotask(say);   // pressed before this came, its own words are put back only in a moment (wakes, onepress.js), and the name in them is whoever's it was
  // chosen on the other page that offers it, in another tab or before coming back to this one: both always say the same
  addEventListener('storage', (e) => { if (e.key === VOICE || e.key === null || e.key === PLACE) look(); });
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });
  for (const accent of accents) hears(accent, () => {
    open(accent);
    voicesOf(accent).scrollIntoView({ block: 'nearest' });   // on a small screen, or in big letters, they are under the fold
  });
  for (const row of new Set(accents.map((accent) => accent.parentElement))) {
    // an arrow presses the next accent along, as it chooses the next voice under them
    row.addEventListener('keydown', (e) => {
      const at = accents.indexOf(e.target), to = at < 0 || e.altKey || e.ctrlKey || e.metaKey ? null : accentAfter(e.key, at, accents.length);
      if (to === null) return;
      e.preventDefault();
      open(accents[to]);
      accents[to].focus();
    });
    // and the accent with the keyboard on it is wholly in sight, its ring too
    row.addEventListener('focusin', (e) => {
      if (!accents.includes(e.target) || row.scrollWidth <= row.clientWidth) return;
      const seen = row.getBoundingClientRect(), it = e.target.getBoundingClientRect();
      row.scrollLeft = scrolledToShow({ left: seen.left, width: row.clientWidth, scrollLeft: row.scrollLeft }, { left: it.left, width: it.width });
    });
  }

  const panel = document.getElementById('voicing');
  if (!panel) return;
  for (const opener of document.querySelectorAll('[data-open="voicing"]')) hears(opener, () => {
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
