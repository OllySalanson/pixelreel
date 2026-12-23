// What the Pixel Reel button asks the website for, and what it makes of the answer. It touches
// no page and no browser, so Node can test it (test/extension.test.js); popup.js does the rest.
import { SITE } from './site.js';

/** The most letters the website takes as a link (ABOUT_MAX in site/js/given.js). */
export const ABOUT_MAX = 600;

/** What the button says, in plain words, when it cannot make a reel. */
export const SAYS = {
  notPage: 'Pixel Reel makes a reel about a web page. Open one, then press me again.',
  ownFile: 'This is a file on your computer, so Pixel Reel cannot see it. Give it to the box on the Pixel Reel website instead.',
  ownNetwork: 'This page is only on your own network, so Pixel Reel cannot read it. Try a page on the internet.',
  tooLong: 'That address is too long for Pixel Reel. Try the page it came from.',
  onSite: 'Make this one on the Pixel Reel website.',
  offline: 'That did not work. Check your internet, then try again.',
  failed: 'That did not work. Try again in a minute.'
};

/** The box on the home page, which takes a file (a PDF or a photo) that the button cannot send. */
export const THE_BOX = { label: 'Open Pixel Reel', url: `${SITE}/#make` };

/**
 * The box with the page at `about` in it, on `site`, ready for Make it. The address goes after the "#", which the browser
 * keeps to itself; the box takes it (handedOver in site/js/notes.js).
 */
export const boxWith = (about, site = SITE) => ({ label: THE_BOX.label, url: `${site}/#make=${encodeURIComponent(about)}` });

/**
 * Something the button can say to whoever pressed it; `again` when pressing Try again may
 * help, and `go` ({ label, url }) a page that can do what the button cannot.
 */
export class SayError extends Error {
  constructor(message, { again = false, go = null } = {}) {
    super(message);
    this.again = again;
    this.go = go;
  }
}

/**
 * True if `host` (a URL's hostname) can only be reached from the network it is on: this
 * computer, a home or office network, a name with no dots. The website reads pages from the
 * internet, so it could never read one of these.
 */
export function onlyHere(host) {
  const name = host.toLowerCase().replace(/\.$/, '');
  if (name.startsWith('[')) return /^\[(::1?|f[cd][0-9a-f]*:.*|fe[89ab][0-9a-f]*:.*)\]$/.test(name);
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(name)?.slice(1).map(Number);
  if (ip) {
    const [a, b] = ip;
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  return !name.includes('.') || /\.(localhost|local|internal|lan|home\.arpa)$/.test(name);
}

/**
 * The address of the page to make a reel about, as the website takes it, or a SayError: only
 * a web page (http or https) on the internet can be read, and an address that is too long
 * loses what comes after its "#", then its "?", which most pages can do without.
 */
export function addressOf(url) {
  let page;
  try { page = new URL(url); } catch { throw new SayError(SAYS.notPage); }
  if (page.protocol === 'file:') throw new SayError(SAYS.ownFile, { go: THE_BOX });
  if (page.protocol !== 'https:' && page.protocol !== 'http:') throw new SayError(SAYS.notPage);
  if (onlyHere(page.hostname)) throw new SayError(SAYS.ownNetwork);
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
    // Asked to sign in (the front door, service/door.mjs): the button cannot, nor can it tell that somebody has, so a member
    // with reels left was told to sign in, with nothing to press (free-to-paying F7, 23 Dec 2026). The website knows them
    if (answer.signup === true) throw new SayError(SAYS.onSite, { go: boxWith(about, site) });
    // the website's own words, where it gave some (too many reels just now, a video it cannot watch); a fault of its own may pass.
    // Where they say to paste the page's words or clip on a file (a site that will not let it be read, a PDF), the box that takes them is offered
    const said = typeof answer.error === 'string' && answer.error ? answer.error : null;
    throw new SayError(said ?? SAYS.failed, { again: res.status >= 500 || !said, go: said && res.status < 500 && /\b(paste|paperclip)\b/i.test(said) ? THE_BOX : null });
  }
  return `${site}${answer.watch}${answer.key ? `#key=${encodeURIComponent(answer.key)}` : ''}`;
}
