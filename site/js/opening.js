// How the film on the home page opens (first.js, first.css), said once for the page's script and for scripts/first-film.mjs, which draws the moving picture that is
// there before any script has come. It is the cartoon from its first picture, with the letter it was made from held up in it, small, which then drops into its
// corner: opened on the letter alone, 30 of 48 fresh readers took it for a real fine, or their own (26 Dec 2026).

/** How long the letter is held up. */
export const HELD_MS = 1200;
/** How long the picture that comes ahead of the scripts goes on: what is after it is drawn on the page, whose first word and box it would only hold up. */
export const BAKED_MS = 4000;

/** Whether a line under the film would be three on a phone: it is set smaller. */
export const isLong = (line) => line.length > 62;
