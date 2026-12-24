// What a press or a finger on a reel's picture asks, the same in every player: the website's
// (site/js/player.js) and the one-page player's, in a chat or a file (main.js). DOM-free, so
// test/ can drive it.

/** How far a finger must be drawn across the picture, in pixels, to ask for another scene. */
export const SWIPE_PX = 40;

/** And within how long, in milliseconds. */
export const SWIPE_MS = 800;

/**
 * What a finger drawn across a reel's picture asks: 'next' drawn to the left, as a page is
 * turned on, 'back' drawn to the right, or null. It must go `SWIPE_PX` sideways, more than
 * half as far again as it goes up or down (a finger moving the page is not asking), in under
 * `SWIPE_MS` (a finger resting on the picture is not either).
 */
export function swipeAsks({ dx = 0, dy = 0, ms = 0 } = {}) {
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5 || ms > SWIPE_MS) return null;
  return dx < 0 ? 'next' : 'back';
}

/** The least time between two moves by an arrow key held down, in ms: pictures that change more than three times a second can bring on a fit. */
export const HELD_MS = 350;

/**
 * Tells what a key held down asks from what a press does. The browser says a held key again some thirty times a second, and
 * F held for three seconds filled the screen with the reel and shrank it again 36 times: one press does one thing, however
 * long. An arrow, which `moves`, goes on moving while it is held, HELD_MS apart. Gives a function that is told each keydown
 * and says whether it is one to leave alone. `now` is a clock in milliseconds.
 */
export function heldKeys(now = () => performance.now()) {
  let last = -Infinity;
  return ({ repeat = false } = {}, moves = false) => {
    if (repeat && (!moves || now() - last < HELD_MS)) return true;
    last = now();
    return false;
  };
}

/** The two marks a reel shows on its picture for a moment when it is paused or played on by a press there, drawn 7 by 8. */
export const PULSE_ICONS = {
  pause: 'M0 0h2v8H0zM5 0h2v8H5z',
  play: 'M0 0h2v1h2v1h2v1h1v2h-1v1h-2v1h-2v1h-2z'   // the big Play's own
};

/** How long the mark is there (each player's styles fade it over the same time). */
export const PULSE_MS = 600;

/**
 * Which mark a press that pauses a reel or plays it on shows on the picture: 'pause' or
 * 'play', what the press did, as a video's page shows it; or null where the press started the
 * reel (the big Play it pressed is the sign) or started it again from its end, and where
 * pictures are held still (`still`).
 */
export function pulseFor({ intro = false, ended = false, still = false } = {}, playingNow) {
  if (intro || ended || still) return null;
  return playingNow ? 'play' : 'pause';
}
