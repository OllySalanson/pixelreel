// What the Pixel Reel button asks the website for, and what it makes of the answer. It touches
// no page and no browser, so Node can test it (test/extension.test.js); popup.js does the rest.
import { SITE } from './site.js';

/** The most letters the website takes as a link (ABOUT_MAX in site/js/given.js). */
export const ABOUT_MAX = 600;

/** What the button says, in plain words, when it cannot make a reel. */
export const SAYS = {
  notPage: 'Pixel Reel makes a reel about a web page. Open one, then press me again.',
  tooLong: 'That address is too long for Pixel Reel. Try the page it came from.',
  offline: 'That did not work. Check your internet, then try again.',
  failed: 'That did not work. Try again in a minute.'
};

/** Something the button can say to whoever pressed it; `again` when pressing Try again may help. */
export class SayError extends Error {
  constructor(message, { again = false } = {}) {
    super(message);
    this.again = again;
  }
}

/**
 * The address of the page to make a reel about, as the website takes it, or a SayError: only
 * a web page (http or https) can be read, and an address that is too long loses what comes
 * after its "#", then its "?", which most pages can do without.
 */
export function addressOf(url) {
  let page;
  try { page = new URL(url); } catch { throw new SayError(SAYS.notPage); }
  if (page.protocol !== 'https:' && page.protocol !== 'http:') throw new SayError(SAYS.notPage);
  if (page.href.length <= ABOUT_MAX) return page.href;
  page.hash = '';
  if (page.href.length <= ABOUT_MAX) return page.href;
  page.search = '';
  if (page.href.length <= ABOUT_MAX) return page.href;
  throw new SayError(SAYS.tooLong);
}

/**
 * Asks the website to begin a reel about the page at `url`, and resolves to the address of
 * the reel's own page, where it is written and recorded while whoever asked watches. The key
 * that lets them delete it goes after the "#", which the page keeps with their list of reels
 * and which is never sent to the website. `ask` is fetch, or a stand-in for it, and `online`
 * says whether the browser has the internet: when it has, a request that fails outright was
 * turned away by the website (a button it does not know, say), so "check your internet" is not said.
 */
export async function beginReel(url, { ask = fetch, site = SITE, online = () => globalThis.navigator?.onLine !== false } = {}) {
  const about = addressOf(url);
  let res;
  try {
    res = await ask(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ about }) });
  } catch {
    throw new SayError(online() ? SAYS.failed : SAYS.offline, { again: true });
  }
  const answer = await res.json().catch(() => ({}));
  if (!res.ok || typeof answer.watch !== 'string' || !answer.watch.startsWith('/r/')) {
    // the website's own words, where it gave some (too many reels just now, a video it cannot watch); a fault of its own may pass
    throw new SayError(typeof answer.error === 'string' && answer.error ? answer.error : SAYS.failed, { again: res.status >= 500 || !answer.error });
  }
  return `${site}${answer.watch}${answer.key ? `#key=${encodeURIComponent(answer.key)}` : ''}`;
}
