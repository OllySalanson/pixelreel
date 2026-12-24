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
