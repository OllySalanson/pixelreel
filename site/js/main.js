// Wakes the website up: the players, the theatre, the scenery and pictures, Easier reading, the country reels are made for, the bar,
// the box that writes what to say to Claude (or makes the reel), the list of reels made here,
// the page a shared reel is watched on, the picture bank, what makes it an app on a phone, the front door where the service has one, and counting visits where the service says to. Without it the pages still read and link.
import { startAloud } from './aloud.js';
import { startApp } from './app.js';
import { startComfort } from './comfort.js';
import { startCounting } from './count.js';
import { startKept } from './kept.js';
import { startLeaving } from './leave.js';
import { startDoor, startLookingIn } from './door.js';
import { startCopying } from './maker.js';
import { holdPart, lineUnderHead, startMakeKey } from './menu.js';
import { startMine, startMineHere } from './mine.js';
import { startOnePress } from './onepress.js';
import { askFirst, startPlace } from './place.js';
import { startPocket } from './pocket.js';
import { startMaking, startOwn } from './notes.js';
import { hushUnseen, ReelPlayer } from './player.js';
import { loadReel } from './reels.js';
import { startPosterMeta } from './posters.js';
import { startRuler } from './ruler.js';
import { startScenes } from './scenery.js';
import { startSending } from './send.js';
import { startShared } from './shared.js';
import { startSheet } from './sheet.js';
import { startShots } from './shots.js';
import { startSignal } from './signal.js';
import { startHearing, startTheatre } from './theatre.js';
import { dropOldWords } from './unsent.js';
import { startVoice } from './voice.js';

/** Wakes one part of the page. One that fails says so to whoever looks, and never stops the rest: Play and Make it once died with the country's name (24 Dec 2026). */
const wake = (part, ...given) => { try { return part(...given); } catch (fault) { setTimeout(() => { throw fault; }); } };

wake(startOnePress);   // before anything hears a click: the second of a double-click on a button is let go
wake(startCounting, askFirst);   // first, so that it hears every reel played
const link = /^#sign(in|ed)=/.test(location.hash);   // before the front door takes it out of the address
if (document.documentElement.dataset.came !== undefined) import('./came.js').then(({ startCame }) => startCame({ link }), () => { /* this page is not counted */ });   // the owner's own count, where they have a page
wake(startComfort);
wake(startPlace);
wake(startMakeKey);
wake(holdPart);
for (const panel of ['comfort', 'place', 'account']) wake(lineUnderHead, document.getElementById(panel));
wake(startApp);
wake(startPocket);   // after it, as it says whether Pixel Reel is on the home screen already
wake(startRuler);
wake(startAloud);
wake(startScenes);
wake(startShots);
wake(startPosterMeta);
wake(startTheatre);
wake(startHearing);
wake(startVoice);   // before the box, so that its first words say who was chosen
wake(startDoor);   // before the box too: where the front door is on, the box asks it for a robot check (door.js)
wake(dropOldWords);   // before the box, which shows what is left
wake(startShared, wake(startMaking));   // The box on the home page, then what a phone shared to it
if (document.querySelector('.strip-box > #mynotes:not([hidden])')) wake(startOwn);   // and in the last square of the comic under one of our own reels, to make one of theirs
wake(startMine);
wake(startMineHere);
wake(startLookingIn);   // after the box and the lists, which say what it finds
wake(startCopying);
wake(startSending);
wake(startSheet);   // before the players load their reels, so it hears when one is ready
wake(startKept);   // before the page a reel is watched on asks for its reel, so it hears when that is ready
wake(() => globalThis.pixelreelWatching?.());   // a reel's own page alone (watching.js)
wake(startLeaving);
wake(startSignal);
for (const root of document.querySelectorAll('main .reel[data-reel]')) {
  const player = new ReelPlayer(root);
  hushUnseen(player);
  if (root.closest('section.watch')) player.takePageKeys();   // an example's own page is that reel's, as a made reel's is
  const { reel } = root.dataset, breath = () => new Promise((go) => setTimeout(go));
  // read first, then drawn, and between the two whatever was pressed is answered: in one go they held a slow phone for a quarter of a second (24 Dec 2026)
  loadReel(reel).then(breath, () => { /* asked for again as it is loaded, which says what went wrong */ }).then(() => player.load(reel)).then(() => player.playPressed(), (err) => console.error(err));
}
// A picture lost as the signal went, on the Examples' wall or in an answer's comic, is asked for again as it comes back: a browser never does by itself,
// and it was an empty frame until the page was loaded again (25 Dec 2026)
const looksAgain = () => {
  for (const image of document.images) if (image.complete && !image.naturalWidth && image.currentSrc) image.setAttribute('src', image.getAttribute('src'));
};
addEventListener('online', looksAgain);
document.addEventListener('visibilitychange', () => { if (!document.hidden) looksAgain(); });   // on wifi that only stopped passing anything, no signal is ever said to be back
// On paper a closed question has no answer: open them all for the printing, and close again the ones that were. And a picture nobody has come to yet is
// fetched there and then: Safari printed an empty square for it.
addEventListener('beforeprint', () => {
  for (const image of document.querySelectorAll('img[loading="lazy"]')) image.loading = 'eager';
  for (const closed of document.querySelectorAll('details:not([open])')) { closed.open = true; closed.dataset.forPaper = ''; }
});
addEventListener('afterprint', () => {
  for (const opened of document.querySelectorAll('details[data-for-paper]')) { opened.open = false; delete opened.dataset.forPaper; }
});
document.documentElement.dataset.ready = 'true';
