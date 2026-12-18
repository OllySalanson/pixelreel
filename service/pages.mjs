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

/** How long reading a page may take in all, in ms: looking its name up, every redirect, and all of its words. */
export const PAGE_MS = 6_000;

/** The most of a page that is taken, in bytes, as sent and once unpacked: a page is far less, so one that is more is not read. */
export const BYTES_MOST = 3 * 1024 * 1024;

/** The most redirects that are followed to a page. */
export const REDIRECTS_MOST = 5;

/** The most of a page's words the writer is given, in characters: as much as may be pasted in, about 15,000 tokens. */
export const PAGE_MOST = TEXT_MAX;

/** Fewer words than this are not a page to explain: one that needs scripts, signing in or a cookie's leave shows about as many. */
export const WORDS_LEAST = 100;

/** The deepest that one thing on a page may stand in another: no real page comes near it, and a page made to be slow to read does. */
const DEEPEST = 1_000;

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

/** A web address that may be asked for, as a URL, or a PageError: http or https, on its own port, with no name or password in it, at a name the public internet could have. */
export function allowed(address, base = undefined) {
  let url;
  try { url = new URL(address, base); } catch { throw new PageError('not a web address'); }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new PageError('not http or https');
  if (url.username || url.password) throw new PageError('a name or password in the address');
  if (url.port) throw new PageError('not the usual port');   // URL leaves the usual one out
  const host = hostOf(url);
  if (!isIP(host) && (!host.includes('.') || /\.(localhost|local|internal|intranet|lan|home|corp|arpa|onion|test|invalid)$/i.test(host))) throw new PageError(NOT_PUBLIC);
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

/** A page's bytes as words, in the letters it says it is written in (its header's, else its own <meta>'s), or UTF-8. */
function decoded(bytes, type) {
  const named = /charset\s*=\s*["']?([\w:.-]+)/i;
  const charset = named.exec(type)?.[1] ?? named.exec(bytes.subarray(0, 2048).toString('latin1'))?.[1] ?? 'utf-8';
  try { return new TextDecoder(charset).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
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
    let url = allowed(address);
    for (let hops = 0; ; hops++) {
      const at = await publicAddress(url, lookup);
      stop.throwIfAborted();
      const response = await ask(url, at, { signal: stop, ...(agent ? { agent } : {}) });
      try {
        const { statusCode: status, headers } = response;
        if ([301, 302, 303, 307, 308].includes(status) && headers.location) {
          if (hops >= REDIRECTS_MOST) throw new PageError('too many redirects');
          url = allowed(headers.location, url);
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

/** What a page holds besides what it says: never read, with everything inside it. */
const NEVER = new Set(['script', 'style', 'noscript', 'template', 'svg', 'math', 'iframe', 'object', 'canvas', 'audio', 'video', 'select', 'textarea', 'button', 'dialog', 'nav', 'footer', 'aside', 'menu']);
/** And what an element's role says is the same. */
const NEVER_ROLES = new Set(['navigation', 'banner', 'contentinfo', 'complementary', 'search', 'dialog', 'alertdialog', 'menu', 'menubar']);
/** Words that go on in the same line; any other element begins a new one. */
const INLINE = new Set(['a', 'abbr', 'acronym', 'b', 'bdi', 'bdo', 'big', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'font', 'i', 'img', 'ins', 'kbd', 'label', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'strike', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr']);

/** True for an element nobody looking at the page sees: what it holds is not what the page says (and may be there to be read by a machine alone). */
const unseen = (attribs) => 'hidden' in attribs || attribs['aria-hidden'] === 'true' || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(attribs.style ?? '');

const tidy = (words) => words.replace(/\s+/g, ' ').trim();
const count = (lines) => lines.reduce((sum, line) => sum + line.text.split(' ').length, 0);

/** The lines without any run of three or more that are links and nothing else: menus, and what else there is to read. A heading that is a link is a story's, on a page of them, and stays. */
function withoutMenus(lines) {
  const kept = [];
  for (let at = 0; at < lines.length;) {
    let end = at;
    while (end < lines.length && lines[end].link) end++;
    if (end - at < 3) kept.push(...lines.slice(at, Math.max(end, at + 1)));
    at = Math.max(end, at + 1);
  }
  return kept;
}

/**
 * The readable words of a page's HTML: { title, text, signIn }, a line to a paragraph, a heading begun with "# ", a list's items
 * with "- ", a table's row on a line with bars between its cells. The page's own <main> or <article> where it has one with
 * enough in it, else all of it; without its menus, its footer, anything hidden, or its scripts. `signIn` says it asks for a password.
 */
export function wordsOfPage(html) {
  const open = [], lines = [];
  let signIn = false, begun = false, dropped = 0, main = 0, links = 0, now = '', linked = 0, mark = '', heading = '', named = '', inTitle = false;
  const end = () => {
    const text = tidy(now);
    if (/[\p{L}\p{N}]/u.test(text)) {
      lines.push({ text: `${mark}${text}`, main: main > 0, link: mark !== '# ' && linked >= text.replace(/\s/g, '').length });
      mark = '';   // its first line alone: a list's item may be a paragraph, or several
    }
    now = ''; linked = 0; begun = false;
  };
  const parser = new Parser({
    onopentag(name, attribs) {
      if (open.length >= DEEPEST) throw new PageError('not a page that can be read');
      const isMain = name === 'main' || name === 'article' || attribs.role === 'main';
      // a page's own heading is often in the <header> of its article; the website's is not in one
      const drop = NEVER.has(name) || NEVER_ROLES.has(attribs.role) || (name === 'header' && !main) || (unseen(attribs) && name !== 'body' && name !== 'html');
      const one = { name, drop, main: isMain, link: name === 'a', line: !INLINE.has(name) };
      open.push(one);
      if (name === 'input' && attribs.type === 'password') signIn = true;
      if (name === 'meta' && /^(og:title)$/i.test(attribs.property ?? '')) named ||= tidy(attribs.content ?? '');
      if (name === 'title' && !dropped) inTitle = true;
      if (drop) { if (!dropped) end(); dropped++; }
      if (dropped) return;
      if (name === 'td' || name === 'th') { if (begun) now += ' | '; return; }
      if (one.line) end();
      if (isMain) main++;
      if (one.link) links++;
      if (/^h[1-6]$/.test(name)) mark = '# ';
      else if (name === 'li') mark = '- ';
    },
    ontext(words) {
      if (inTitle) { heading += words; return; }
      if (dropped) return;
      now += words;
      begun ||= /\S/.test(words);
      if (links) linked += words.replace(/\s/g, '').length;
    },
    onclosetag(name) {
      const one = open.pop();
      if (name === 'title') inTitle = false;
      if (one.drop) { dropped--; return; }
      if (dropped || name === 'td' || name === 'th') return;
      if (one.line) end();
      if (name === 'li' || /^h[1-6]$/.test(name)) mark = '';
      if (one.main) main--;
      if (one.link) links--;
    }
  }, { decodeEntities: true, lowerCaseTags: true, recognizeSelfClosing: false });
  parser.write(html);
  parser.end();
  end();
  const inMain = lines.filter((line) => line.main), all = count(inMain) >= WORDS_LEAST ? inMain : lines;
  const kept = withoutMenus(all);
  return { title: (named || tidy(heading)).slice(0, 300), text: kept.map((line) => line.text).join('\n'), signIn };
}

/**
 * Reads the page at `address` for the writer: { link, site, title, text, more }, its words no more than PAGE_MOST letters
 * (`more` says there were more). Throws a PageError if it cannot be fetched (fetchPage), or has fewer than WORDS_LEAST words.
 */
export async function readPage(address, options = {}) {
  const { url, type, words } = await fetchPage(address, options);
  const { title, text, signIn = false } = type === 'text/plain' ? { title: '', text: words.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() } : wordsOfPage(words);
  const long = (text.match(/[\p{L}\p{N}]+/gu) ?? []).length;
  if (long < WORDS_LEAST) throw new PageError('too few words');
  if (signIn && long < WORDS_LEAST * 3) throw new PageError('it asks for signing in');   // a long page may have a box to sign in as well
  return { link: address, site: new URL(url).hostname.replace(/^www\./, ''), title, text: text.slice(0, PAGE_MOST), more: text.length > PAGE_MOST };
}

/** The line of dashes a page's words are given between. */
const EDGE = '----------';

/**
 * Words somebody else wrote, as a writer is given them, between two lines of dashes. No line of their own can pass for
 * the end of them: dashes in a row are cut to three, so that nothing they say can look as if it came from outside them.
 */
export const between = (words) => `${EDGE}\n${words.replace(/-{4,}/g, '---')}\n${EDGE}`;

/** A page (from readPage) as the writer is given it. */
export function pageText(page) {
  const said = [page.title && `Title: ${page.title}`, page.text, page.more && '(The page goes on. This is its first part.)'].filter(Boolean).join('\n');
  return between(said);
}
