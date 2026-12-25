// The keys to the reels made on a device without an account, in a cookie of the service's own. The list they are in is kept by the
// page's scripts (site/js/mine.js), and Safari, on an iPhone, an iPad or a Mac, lets go of all that scripts keep once somebody has not
// come for seven days: their list was empty, and a reel of their own letter could never be deleted, by anybody (24 Dec 2026). It
// leaves a cookie be that the service sets. This one is for that and nothing else: the page says what its list holds as it changes
// (site/js/keys.js), and is told it back where it has forgotten. The service keeps none of it, and the page's scripts cannot read it.
import { cookieLine, cookiesOf } from './accounts.mjs';
import { MOST_KEYS } from '../site/js/keys.js';

/** The cookie, sent only to the account's addresses, never with a page or a reel. */
export const KEYS_COOKIE = 'pixelreel_keys';
const PATH = '/account';

/** How long a browser is asked to keep it from the last time it was set (keepKeys, site/js/keys.js, sets it again monthly): the most any allows. Safari's engine makes it a year. */
export const KEYS_DAYS = 400;

/** The longest message read with them in it. */
export const KEYS_BYTES = 16 * 1024;

const ID = /^[A-Za-z0-9_-]{22}$/, KEY = /^[A-Za-z0-9_-]{16,48}$/;

/** What a page or a cookie says of them, tidied, each reel once, the newest first and no more than fit in a cookie: [{ id, key, made, away, kept }], `made` in ms, `away` for one on no list (AWAY, mine.js), `kept` for one that was on none till its maker pressed Keep it. Never both: on no list stands. */
function tidy(reels) {
  const seen = new Set();
  return (Array.isArray(reels) ? reels : []).filter((reel) => ID.test(reel?.id) && KEY.test(reel.key) && !seen.has(reel.id) && seen.add(reel.id))
    .map(({ id, key, made, away, kept }) => ({ id, key, made: Number.isFinite(made) && made > 0 ? Math.floor(made / 1000) * 1000 : 0, ...(away === true ? { away } : kept === true ? { kept } : {}) }))
    .sort((a, b) => b.made - a.made).slice(0, MOST_KEYS);
}

/** The reels in the cookie of request `req`: each as id.key.made, `made` in seconds, short, with a last `.a` for one on no list, or `.k` for one kept. */
export const keysOf = (req) => tidy((cookiesOf(req)[KEYS_COOKIE] ?? '').split('~').map((one) => {
  const [id, key, made, mark] = one.split('.');
  return { id, key, made: /^[0-9a-z]{1,7}$/.test(made) ? Number.parseInt(made, 36) * 1000 : 0, away: mark === 'a', kept: mark === 'k' };
}));

/** The Set-Cookie that has a device keep `reels`, or let go of the cookie where there are none. */
const keysLine = (reels, secure) => cookieLine(KEYS_COOKIE, reels.map(({ id, key, made, away, kept }) => [id, key, (made / 1000).toString(36), ...(away ? ['a'] : kept ? ['k'] : [])].join('.')).join('~'), { days: reels.length ? KEYS_DAYS : 0, secure, path: PATH });

/**
 * Keeps what a page `said` its list holds, { reels }, in place of what was kept: { reels, cookie }. With `first`, from a page that has
 * told nothing yet, what was kept stays too: a reel made in the moment before a browser that forgot was told would have been all there was.
 */
export function keepKeys(req, said, { secure = true } = {}) {
  const reels = tidy([...(Array.isArray(said?.reels) ? said.reels : []), ...(said?.first === true ? keysOf(req) : [])]);
  return { reels, cookie: keysLine(reels, secure) };
}
