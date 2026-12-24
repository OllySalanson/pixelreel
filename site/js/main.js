// Wakes the website up: the players, the theatre, the scenery and pictures, Easier reading, the country reels are made for, the bar,
// the box that writes what to say to Claude (or makes the reel), the list of reels made here,
// the page a shared reel is watched on, the picture bank, what makes it an app on a phone, the front door where the service has one, and counting visits where the service says to. Without it the pages still read and link.
import { startAloud } from './aloud.js';
import { startApp } from './app.js';
import { startBank } from './bank.js';
import { startComfort } from './comfort.js';
import { startCounting } from './count.js';
import { startKept } from './kept.js';
import { startDoor, startLookingIn } from './door.js';
import { startCopying } from './maker.js';
import { holdPart, lineUnderHead, startMakeKey } from './menu.js';
import { startMine, startMineHere } from './mine.js';
import { startOnePress } from './onepress.js';
import { startPlace } from './place.js';
import { startMaking } from './notes.js';
import { ReelPlayer } from './player.js';
import { startPosterMeta } from './posters.js';
import { startRuler } from './ruler.js';
import { startScenes } from './scenery.js';
import { startSending } from './send.js';
import { startShared } from './shared.js';
import { startSheet } from './sheet.js';
import { startShots } from './shots.js';
import { startSignal } from './signal.js';
import { startHearing, startTheatre } from './theatre.js';
import { startVoice } from './voice.js';
import { startWatching } from './watch.js';

startOnePress();   // before anything hears a click: the second of a double-click on a button is let go
startCounting();   // first, so that it hears every reel played
const link = /^#sign(in|ed)=/.test(location.hash);   // before the front door takes it out of the address
if (document.documentElement.dataset.came !== undefined) import('./came.js').then(({ startCame }) => startCame({ link }), () => { /* this page is not counted */ });   // the owner's own count, where they have a page
startComfort();
startPlace();
startMakeKey();
holdPart();
for (const panel of ['comfort', 'place', 'account']) lineUnderHead(document.getElementById(panel));
startApp();
startRuler();
startAloud();
startScenes();
startShots();
startPosterMeta();
startTheatre();
startHearing();
startVoice();   // before the box, so that its first words say who was chosen
startDoor();   // before the box too: where the front door is on, the box asks it for a robot check (door.js)
startShared(startMaking());   // The box on the home page, then what a phone shared to it
startMine();
startMineHere();
startLookingIn();   // after the box and the lists, which say what it finds
startCopying();
startSending();
startSheet();   // before the players load their reels, so it hears when one is ready
startKept();   // before the page a reel is watched on asks for its reel, so it hears when that is ready
startWatching();
startSignal();
startBank();
for (const root of document.querySelectorAll('main .reel[data-reel]')) {
  const player = new ReelPlayer(root);
  if (root.closest('section.watch')) player.takePageKeys();   // an example's own page is that reel's, as a made reel's is
  player.load(root.dataset.reel).then(() => player.playPressed(), (err) => console.error(err));
}
// On paper a closed question has no answer: open them all for the printing, and close again the ones that were.
addEventListener('beforeprint', () => {
  for (const closed of document.querySelectorAll('details:not([open])')) { closed.open = true; closed.dataset.forPaper = ''; }
});
addEventListener('afterprint', () => {
  for (const opened of document.querySelectorAll('details[data-for-paper]')) { opened.open = false; delete opened.dataset.forPaper; }
});
document.documentElement.dataset.ready = 'true';
