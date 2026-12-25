// Reads a web page a visitor gave a link to, for a writer that cannot open one itself (Muse Ember, through
// OpenRouter: writer.mjs): the service fetches it and takes out its readable words. Claude's own page reader is
// paid for on every pass over a page, so a link read here costs a fraction as much. Whatever cannot be read here
// (a page that needs signing in, or scripts, or has too few words) is Claude's to read, as before.
//
// This is the one place the service opens an address somebody else chose, so it trusts none of it
// (docs/service.md, "A link, read by the service"):
//   - http and https only, on their own ports, with no name or password in the address;
//   - the name is looked up here, and every address it has must be on the public internet (isPublic): nothing private, loopback,
//     link-local, or a cloud's metadata. The connection is made to the very address that was checked, so a name that
//     changes its answer between the two changes nothing;
//   - each redirect is a new address, checked afresh, REDIRECTS_MOST of them at most;
//   - one time limit for it all (PAGE_MS), and one on its size, counted as it is unpacked (BYTES_MOST);
//   - only HTML or plain words are read;
//   - nothing is sent but what the page is asked for: no cookies, no key, nothing of the visitor's.
import { lookup as lookUp } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';
import zlib from 'node:zlib';
import { Parser } from 'htmlparser2';
import { linkSays, TEXT_MAX } from '../site/js/given.js';
import { firstPart, goesOn } from './first-part.mjs';
import { CHARSET, pageReader, readAs, TooDeep, WORDS_LEAST, wordsSaved } from '../site/js/pagewords.js';

export { WORDS_LEAST };

/** How long reading a page may take in all, in ms: looking its name up, every redirect, and all of its words. */
export const PAGE_MS = 6_000;

/** The most of a page that is taken, in bytes, as sent and once unpacked: a page is far less, so one that is more is not read. */
export const BYTES_MOST = 3 * 1024 * 1024;

/** The most redirects that are followed to a page. */
export const REDIRECTS_MOST = 5;

/** The most of a page's words the writer is given, in characters: as much as may be pasted in, about 15,000 tokens. */
export const PAGE_MOST = TEXT_MAX;

/** Why a page at an address that is not on the public internet is not read: nobody else can read it either (writer.mjs). */
export const NOT_PUBLIC = 'not a public address';

/** A page that was not read: `why` is one of a few words for the log, and never says which page. */
export class PageError extends Error {
  constructor(why) {
    super(`the page could not be read here: ${why}`);
    this.name = 'PageError';
    this.why = why;
  }
}

/** The IPv4 addresses that are not somebody's public website (IANA's special-purpose registry), and Azure's own metadata address. */
const NOT_PUBLIC_4 = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4], ['168.63.129.16', 32]];

/** And of the IPv6 addresses given out to the public (2000::/3), those that are not: protocols' own, examples, and those that hold an IPv4 address to pass on to (6to4, Teredo). */
const NOT_PUBLIC_6 = [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]];

const refused4 = new BlockList(), refused6 = new BlockList(), given6 = new BlockList();
for (const [net, bits] of NOT_PUBLIC_4) refused4.addSubnet(net, bits, 'ipv4');
for (const [net, bits] of NOT_PUBLIC_6) refused6.addSubnet(net, bits, 'ipv6');
given6.addSubnet('2000::', 3, 'ipv6');

/**
 * The IPv4 address that one in 64:ff9b::/96 stands for, or null for any other. A network with IPv6 alone has its DNS give
 * every IPv4 website one of these besides its own (DNS64), so it is as public as the address it leads to.
 */
function carried4(address) {
  const tail = /^\[64:ff9b::(?:([0-9a-f]{1,4}):)?([0-9a-f]{1,4})?\]$/.exec(new URL(`http://[${address}]/`).hostname);   // URL writes an address the one shortest way
  if (!tail) return null;
  const [high, low] = [parseInt(tail[1] ?? '0', 16), parseInt(tail[2] ?? '0', 16)];
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

/**
 * True if `address` (an IP address) is on the public internet. Of IPv6 addresses, those outside 2000::/3 are not (loopback, link-local,
 * private, an IPv4 address written as ::ffff:127.0.0.1), but for one that stands for a public IPv4 address (carried4).
 */
export function isPublic(address) {
  const kind = isIP(address);
  if (kind === 4) return !refused4.check(address, 'ipv4');
  if (kind !== 6 || address.includes('%')) return false;
  const inside = carried4(address);
  return inside ? isPublic(inside) : given6.check(address, 'ipv6') && !refused6.check(address, 'ipv6');
}

/**
 * A web address that may be asked for, as a URL, or a PageError: http or https, on its own port, with no name or password in it, at a name the public internet could have.
 * An address that is not public is said to be so whatever its port (NOT_PUBLIC, which costs the visitor nothing: writer.mjs), before the port is looked at: one on
 * another port is handed to Claude, which was paid to say it could not open a router's address (odd-data hunt S2, 18 Dec 2026). With `anyPort` its port is left
 * for the caller to look at, once its name is looked up (fetchPage).
 */
export function allowed(address, base = undefined, { anyPort = false } = {}) {
  let url;
  try { url = new URL(address, base); } catch { throw new PageError('not a web address'); }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new PageError('not http or https');
  if (url.username || url.password) throw new PageError('a name or password in the address');
  const host = hostOf(url);
  if (isIP(host) ? !isPublic(host) : !host.includes('.') || /\.(localhost|local|internal|intranet|lan|home|corp|arpa|onion|test|invalid)$/i.test(host)) throw new PageError(NOT_PUBLIC);
  if (url.port && !anyPort) throw new PageError('not the usual port');   // URL leaves the usual one out
  // a video, a PDF, or a site that does not want to be read: a link given by itself was turned away before, but a redirect can lead to one
  if (linkSays(url.href)) throw new PageError('a kind of page that is not read');
  return url;
}

/** A URL's host as it is looked up: with no brackets round an IPv6 address, nor a full stop at its end. */
const hostOf = (url) => url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');

/** The one public address to connect to for `url`: { address, family }, or a PageError if it has none, or any that is not public. */
async function publicAddress(url, lookup) {
  const host = hostOf(url);
  let found;
  if (isIP(host)) found = [{ address: host, family: isIP(host) }];
  else {
    try { found = await lookup(host, { all: true }); } catch { throw new PageError('no such website'); }
  }
  if (!found.length) throw new PageError('no such website');
  if (!found.every(({ address }) => isPublic(address))) throw new PageError(NOT_PUBLIC);
  const { address } = found.find(({ address: one }) => isIP(one) === 4) ?? found[0];
  return { address, family: isIP(address) };
}

/** What a page is asked for with. Nothing here is the visitor's, and there is never a cookie or a key. */
const asking = (agent) => ({ 'user-agent': agent, accept: 'text/html,application/xhtml+xml,text/plain;q=0.8', 'accept-language': 'en-GB,en;q=0.8', 'accept-encoding': 'gzip, deflate, br' });

/**
 * Asks for `url` once, connecting to `at` ({ address, family }) and nowhere else, whatever its name means by then: the
 * answer as Node gives it, its body not yet read. A redirect is not followed. The name is still what the website's
 * certificate is checked against.
 */
export function askAt(url, at, { signal, agent = 'pixelreel' }) {
  return new Promise((resolve, reject) => {
    const pinned = (_host, options, done) => (options.all ? done(null, [at]) : done(null, at.address, at.family));
    const request = (url.protocol === 'https:' ? https : http).request(url, { method: 'GET', headers: asking(agent), lookup: pinned, agent: false, signal, maxHeaderSize: 64 * 1024 });
    request.on('response', resolve);
    request.on('error', reject);
    request.end();
  });
}

/** An answer's body, unpacked, or a PageError once it is more than BYTES_MOST, whatever it said its size was. */
async function bodyOf(response) {
  if (Number(response.headers['content-length']) > BYTES_MOST) throw new PageError('too big');
  const packed = String(response.headers['content-encoding'] ?? 'identity').trim().toLowerCase();
  const unpack = { gzip: zlib.createGunzip, 'x-gzip': zlib.createGunzip, deflate: zlib.createInflate, br: zlib.createBrotliDecompress, identity: null }[packed];
  if (unpack === undefined) throw new PageError('packed in a way that is not read');
  const from = unpack ? response.pipe(unpack()) : response;
  if (unpack) {
    response.on('error', (err) => from.destroy(err));   // a connection cut off part of the way ends the unpacking too, rather than leaving it waiting for the rest
    from.on('error', () => {});   // told to whoever is reading it, below
  }
  const parts = [];
  let size = 0;
  for await (const part of from) {
    size += part.length;
    if (size > BYTES_MOST) throw new PageError('too big');
    parts.push(part);
  }
  return Buffer.concat(parts);
}

/** A page's bytes as words, in the letters its header says it is written in, or as they are found to be (wordsSaved). */
function decoded(bytes, type) {
  const charset = CHARSET.exec(type)?.[1];
  try { if (charset) return readAs(charset, bytes); } catch { /* letters nobody has heard of */ }
  return wordsSaved(bytes, { page: true });
}

/**
 * Fetches the page at `address` as the top of this file says: { url, type, words }, where it ended up, what it is (text/html,
 * application/xhtml+xml or text/plain) and all it holds. Throws a PageError for anything else. `lookup` and `ask` are the
 * DNS and the request (askAt), or stand-ins for them; `signal` stops it early.
 */
export async function fetchPage(address, { lookup = lookUp, ask = askAt, timeout = PAGE_MS, signal = null, agent = undefined } = {}) {
  // the time limit is a timer of its own, held until the page is read or given up: one of AbortSignal.timeout's does not keep
  // Node running, so where nothing else did, a wait on a name that never came ended the process instead of saying "too slow"
  const stopping = new AbortController(), stop = stopping.signal;
  const late = setTimeout(() => stopping.abort(new PageError('too slow')), timeout);
  const told = () => stopping.abort(signal.reason);
  if (signal?.aborted) told(); else signal?.addEventListener('abort', told, { once: true });
  // a lookup cannot be stopped, so the limit is raced with it all, not only handed to the request
  const stopped = new Promise((_resolve, reject) => {
    if (stop.aborted) reject(stop.reason); else stop.addEventListener('abort', () => reject(stop.reason), { once: true });
  });
  stopped.catch(() => {});
  const follow = async () => {
    // a name on another port is looked up first, so that one that leads somewhere private is said to be so (allowed)
    let url = allowed(address, undefined, { anyPort: true });
    for (let hops = 0; ; hops++) {
      const at = await publicAddress(url, lookup);
      if (url.port) throw new PageError('not the usual port');
      stop.throwIfAborted();
      const response = await ask(url, at, { signal: stop, ...(agent ? { agent } : {}) });
      try {
        const { statusCode: status, headers } = response;
        if ([301, 302, 303, 307, 308].includes(status) && headers.location) {
          if (hops >= REDIRECTS_MOST) throw new PageError('too many redirects');
          url = allowed(headers.location, url, { anyPort: true });
          continue;
        }
        if (status !== 200) throw new PageError(`answered ${status}`);
        const said = String(headers['content-type'] ?? ''), type = said.split(';')[0].trim().toLowerCase();
        if (!['text/html', 'application/xhtml+xml', 'text/plain'].includes(type)) throw new PageError('not a page of words');
        return { url: url.href, type, words: decoded(await bodyOf(response), said) };
      } finally {
        response.destroy();   // what was not read is let go
      }
    }
  };
  try {
    return await Promise.race([follow(), stopped]);
  } catch (err) {
    if (stop.aborted) throw stop.reason;   // whatever the request made of being stopped
    if (err instanceof PageError) throw err;
    throw new PageError(`could not be opened (${/^[A-Z_0-9]{3,50}$/.test(err?.code ?? '') ? err.code : 'no answer'})`);
  } finally {
    clearTimeout(late);
    signal?.removeEventListener('abort', told);
  }
}

/**
 * The readable words of a page's HTML: { title, text, signIn }, by the rules a page saved as a file is read by in the
 * browser too (pageReader in site/js/pagewords.js). Throws a PageError for a page made to be slow to read. A page of our `own` goes without what it
 * marks as not to be shown elsewhere (data-nosnippet), and says where it is; another site may mark all it says so, to be left out of a search's results.
 */
export function wordsOfPage(html, { own = false } = {}) {
  const reader = pageReader(own ? { leaves: (attribs) => ('data-nosnippet' in attribs ? '(see the page)' : null) } : {});
  try {
    const parser = new Parser({
      onopentag: (name, attribs) => reader.open(name, attribs),
      ontext: (words) => reader.text(words),
      onclosetag: (name) => reader.close(name)
    }, { decodeEntities: true, lowerCaseTags: true, recognizeSelfClosing: false });
    parser.write(html);
    parser.end();
  } catch (err) {
    if (err instanceof TooDeep) throw new PageError(err.message);
    throw err;
  }
  return reader.done();
}

/**
 * Reads the page at `address` for the writer: { link, site, title, text, more }, its words no more than PAGE_MOST letters
 * (`more` says there were more). `own` is our own site's name (ownName), if it has one. Throws a PageError if it cannot be fetched (fetchPage), or has fewer than WORDS_LEAST words.
 */
export async function readPage(address, { own = null, ...options } = {}) {
  const { url, type, words } = await fetchPage(address, options);
  const { title, text, signIn = false } = type === 'text/plain' ? { title: '', text: words.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() } : wordsOfPage(words, { own: isOf(hostOf(new URL(url)), own) });
  const long = (text.match(/[\p{L}\p{N}]+/gu) ?? []).length;
  if (long < WORDS_LEAST) throw new PageError('too few words');
  if (signIn && long < WORDS_LEAST * 3) throw new PageError('it asks for signing in');   // a long page may have a box to sign in as well
  return { link: address, site: new URL(url).hostname.replace(/^www\./, ''), title, text: firstPart(text, PAGE_MOST), more: text.length > PAGE_MOST };
}

/** The name of our own site from the address people reach it at, or null for one that only this computer has. */
export function ownName(baseUrl) {
  const host = URL.canParse(baseUrl ?? '') ? hostOf(new URL(baseUrl)) : '';
  return /^(?!www\.)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}$/i.test(host.replace(/^www\./, '')) ? host.replace(/^www\./, '').toLowerCase() : null;
}

/** Whether `host` is the site called `name`, or one of its own. */
const isOf = (host, name) => Boolean(name) && (host.toLowerCase() === name || host.toLowerCase().endsWith(`.${name}`));

/** Whether `address` is a page of our `own` that marks something so (wordsOfPage), by any of the names it goes by: only read here, as no other reader goes by the mark. */
export const hasMarks = (address, own) => URL.canParse(address) && isOf(hostOf(new URL(address)), own) && /^\/+(?:terms|tos\b)/i.test(new URL(address).pathname);

/** The line of dashes a page's words are given between. */
const EDGE = '----------';

/**
 * Words somebody else wrote, as a writer is given them, between two lines of dashes. No line of their own can pass for
 * the end of them: dashes in a row are cut to three, so that nothing they say can look as if it came from outside them.
 */
export const between = (words) => `${EDGE}\n${words.replace(/-{4,}/g, '---')}\n${EDGE}`;

/** A page (from readPage) as the writer is given it. */
export function pageText(page) {
  const said = [page.title && `Title: ${page.title}`, page.text, page.more && goesOn('page')].filter(Boolean).join('\n');
  return between(said);
}
