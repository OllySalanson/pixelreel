// Who reads the reels someone makes: the usual narrator (Peter, or Imogen where Speechify's
// voices read), unless they choose another on the How it works page, where the service offers
// any (the cards narratorsHtml writes, in service/site.mjs, the usual one first).
// The choice is kept on this device only. The make-one box asks for it (maker.js), so that
// the words it writes for Claude say who should read.
// The top half touches no page, so Node can test it.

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

/** The narrator chosen on this device, as a name to write ("Anna"), or null for the usual one: only ever one this page offers. */
export const chosenNarrator = () => (chosen ? narratorName(chosen) : null);

export function startVoice() {
  const group = document.getElementById('voices');
  if (!group) return;   // nobody but Peter is offered here
  const says = document.getElementById('voices-said'), picks = [...group.querySelectorAll('input[name="narrator"]')];
  const usual = group.dataset.usual || 'peter';   // who reads unless another is chosen: the first card
  // said once it changes, not every time the page opens: written on each visit, a screen reader read it out before
  // anything else, before the visitor knew who Peter was (round 139, Lee). The page comes with Peter's
  const say = () => {
    const words = `${narratorName(chosen ?? usual)} will read the reels you make.`;
    if (says.textContent !== words) says.textContent = words;
  };
  const kept = readNarrator(localStorage);
  // a narrator chosen before who is no longer offered is let go, and so is the usual one: the usual one reads
  chosen = kept !== usual && picks.some((pick) => pick.value === kept) ? kept : null;
  for (const pick of picks) pick.checked = pick.value === (chosen ?? usual);
  say();
  group.addEventListener('change', (e) => {
    if (e.target.name !== 'narrator') return;
    chosen = e.target.value === usual ? null : e.target.value;
    keepNarrator(localStorage, chosen, usual);
    say();
    dispatchEvent(new Event('voice'));   // the make-one box writes its words for Claude again
  });
}
