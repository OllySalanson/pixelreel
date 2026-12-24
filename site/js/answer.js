// The lasting page of one of the site's questions (service/lasting.mjs): its reel plays as the page opens where the question was just pressed on the
// wall (examples.js), as a poster under Your reels does. Its player is the page's own (main.js).
import { askedToPlay } from './reels.js';
import { tabStorage } from './stored.js';
import { keepWords, WALL_ASKED } from './unsent.js';

/**
 * Wakes the page of the reel `root` plays, for `name`. A line put right since its voice was last recorded is not read by the browser's own voice: Play
 * then asks for the question on the home page, as the wall does where it has no page, and there it is read afresh and kept for the next (Saved.hand).
 */
export function startAnswer(root, name, { storage = tabStorage(), page = document.documentElement, go = (to) => location.assign(to) } = {}) {
  const player = root.pixelreel, pressed = askedToPlay(storage, name);
  const ready = async () => {
    const { reel, clipFor } = player.show;
    if (!reel.scenes.every((scene) => clipFor(scene))) player.start = () => { keepWords(storage, WALL_ASKED, [reel.title, name]); go('/#make'); };
    if (pressed && (await player.soundAllowed())) player.start();
    delete page.dataset.asked;
  };
  if (player.show) return ready();
  return new Promise((done) => { root.addEventListener('reelopen', () => done(ready()), { once: true }); });
}

const root = globalThis.document?.querySelector('main .answer .reel');
if (root?.pixelreel) startAnswer(root, location.pathname.split('/').pop());
globalThis.document?.getElementById('strip-print')?.addEventListener('click', () => print());
