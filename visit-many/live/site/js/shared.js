// Things shared to Pixel Reel from a phone's Share menu: Android offers it there once Pixel
// Reel is on the home screen. The phone sends what was shared to /share, where the service
// worker (sw.js) puts it by, on the device, and brings up the home page, with the box
// (/?shared). This hands it to the box there: a link or some words go in it, a file is
// made into a reel, and either way the reel is started at once.
// Nothing that was shared leaves the device unless the box sends it.

import { besideLinks, givenFrom, linksAmong, saysSomething } from './given.js';

/** Where the service worker puts what was shared: the same name as SHARED in sw.js. */
export const SHARED = 'pixelreel-shared-1';

/**
 * What to put in the box for what a phone shared ({ title, text, url }): the link alone for a page, which comes as its link with at
 * most its title beside it; or else all the words, whose links are read too where they are a few (linksIn in service/writer.mjs). A letter shared
 * from a hospital, with the address of its privacy notice at the foot, was thrown away for a reel of the notice (24 Dec 2026). A
 * message that says when to come may be shorter than many a headline, so how many words there are never decides it.
 */
export function sharedWords({ title = '', text = '', url = '' } = {}) {
  const [called, words, address] = [title, text, url].map((one) => String(one ?? '').trim()), all = words.includes(address) ? words : [words, address].filter(Boolean).join('\n');
  const links = linksAmong(all), beside = besideLinks(all);
  return links.length === 1 && (!beside || beside === called.replace(/\s+/g, ' ')) ? links[0] : all || called;
}

/**
 * What was written with a file a phone shared ({ text, url }), for the reel of it to answer: a question about a letter was thrown away, and
 * the reel was of the letter alone (24 Dec 2026). Not its title, which is what the phone calls the file; nor a link with nothing beside
 * it, which is where the picture came from.
 */
export function wordsWith({ text = '', url = '' } = {}) {
  const words = sharedWords({ text, url });
  return saysSomething(besideLinks(words)) ? words : '';
}

/**
 * Takes what was shared out of the store, so that it is handed over once: { words, file }
 * (words may be empty, file may be null), with `more` photos and the names `left` out where several
 * were shared together (givenFrom in given.js), or null if nothing is waiting.
 */
export async function takeShared({ store = caches } = {}) {
  const cache = await store.open(SHARED);
  const said = await cache.match('/shared/words'), files = [];
  await cache.delete('/shared/words');
  for (let path = '/shared/file', sent; (sent = await cache.match(path)); path = `/shared/file-${files.length + 1}`) {
    files.push(new File([await sent.blob()], decodeURIComponent(sent.headers.get('x-file-name') ?? '') || 'shared', { type: sent.headers.get('content-type') ?? '' }));
    await cache.delete(path);
  }
  const words = said ? (files.length ? wordsWith : sharedWords)(await said.json()) : '', given = files.length ? givenFrom({ files, getData: () => '' }) : { file: null };
  return words || given.file ? { words, ...given } : null;
}

/**
 * Call with the box on the home page (startMaking in notes.js), once it is woken: a link or
 * some words go in it, and the reel is made at once, as if Make it were
 * pressed; a file is made into a reel at once, with whatever words came with it.
 */
export async function startShared(notes = null) {
  if (!notes || !new URLSearchParams(location.search).has('shared') || !('caches' in window)) return;
  history.replaceState(null, '', location.pathname);   // so that coming back to the page does not look again
  const given = await takeShared().catch(() => null);
  if (!given) return;
  if (given.file) notes.file(given.file, { ...given, andMake: true });   // `words` among them
  else if (given.words) notes.add(given.words, { andMake: true });
}
