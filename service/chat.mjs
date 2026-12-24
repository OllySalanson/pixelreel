// The cartoon in the chat that is Add to Claude (site/pages/claude.html): a real reel of ours, to play there.

import { posterName } from '../site/js/reels.js';

/** The reel that answers what the page asks, and the scene its picture rests on. */
export const SHOWN = { reel: 'blue-sky', scene: 2 };

/** It as a poster; `titleOf` gives a reel's own name, and `safe` makes words fit for a page. */
export function shownHtml(titleOf, safe) {
  const { reel, scene } = SHOWN, title = titleOf(reel);
  return `
        <button class="poster" type="button" data-reel="${reel}" data-kicker="In a chat with Claude" aria-label="${safe(posterName(title, '', 'About a minute'))}">
          <canvas class="shot" data-reel="${reel}" data-scene="${scene}" data-whole width="960" height="540" aria-hidden="true"></canvas>
          <span class="poster-title">${safe(title)}</span>
          <span class="poster-meta"><span class="poster-length" data-length="${reel}">About a minute</span></span>
        </button>
      `;
}
