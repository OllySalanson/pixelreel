// What the browser keeps for the site, on the device or in the tab, or null where it will keep nothing. Somebody may have set it to
// refuse every cookie (Chrome calls it all site data), and there even naming localStorage throws: one unguarded name, read as the
// page woke, left Play, Make it and Sign in dead on every page (24 Dec 2026). So no other script names either outside a try.
const reach = (which) => { try { return globalThis[which] ?? null; } catch { return null; } };

/** The device's own storage, or null. */
export const deviceStorage = () => reach('localStorage');

/** This tab's, gone as it is closed, or null. */
export const tabStorage = () => reach('sessionStorage');

/** Where a device keeps which of the people whoever watches here said is them (looks.js): let go of as they sign out, with their words (unsent.js), as the next at a shared computer would be them. */
export const YOU = 'pixelreel-you';

/**
 * As an account is signed out on a device, where it keeps a mark for each reel that was saved on it to play with no internet (letGoOf,
 * kept.js); or whose the saved reels are that stay on it, as a phone's do (apart, together.js); and that they signed out on another
 * device, for its pages to say so (sayElsewhere, door.js).
 */
export const KEPT_BEFORE = 'pixelreel-kept-before', STAYED = 'pixelreel-stayed', OUT_ELSEWHERE = 'pixelreel-out-elsewhere';

/**
 * Whoever pressed Stop paying where they had been signed out, on another device, and had first to sign in: whose account it is (`of`, the service's own
 * mark for it, never an address), kept a day, so that it stops as they come in, in this tab or in the one the link in their email opens. They were told
 * "Sign in first." with nothing to sign in by, and went on paying (24 Dec 2026). `of(within)` is whose, or null for nobody, or for longer ago than that.
 */
const noted = (at, ms) => ({
  keep(of) { try { deviceStorage().setItem(at, JSON.stringify({ of, at: Date.now() })); } catch { /* they press it again once they are in */ } },
  of(within = ms) {
    try {
      const { of = null, at: since } = JSON.parse(deviceStorage().getItem(at)) ?? {};
      return Date.now() - since < within ? of : null;
    } catch { return null; }
  },
  done() { try { deviceStorage().removeItem(at); } catch { /* nothing was kept */ } }
});
export const toStop = noted('pixelreel-to-stop', 86_400_000);

/**
 * The same, of whoever pressed Yes to deleting their account here and has not had the answer: the reels stay on this device if it has gone, and it says so (door.js, delete.js).
 * Found out later than MAY_CLOSE_MS, they stay only on a device of somebody's own: on a library's computer they would be left, with the way to delete each, for whoever sits down next.
 */
export const MAY_CLOSE_MS = 600_000;
export const toClose = noted('pixelreel-to-close', 86_400_000);
