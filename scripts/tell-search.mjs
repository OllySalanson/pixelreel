// Tells the search engines that take IndexNow (Bing, whose list DuckDuckGo uses too, Yandex, Seznam, Naver and Yep) which of the website's pages are new, changed or gone:
// npm run tell-search            says which it would tell of, and tells nobody
// npm run tell-search -- --go    tells them, as every release does once it is live (scripts/deploy.mjs)
// npm run tell-search -- --log   says when they were told, of which pages, and what was answered
//
// Google does not take it, and has the site map. It is off until the service has a key (PIXELREEL_INDEXNOW, docs/deploy.md), which it shows at /<key>.txt so that they
// know it is the site that asks. All that is sent is that key and the addresses in the site map, which anybody can read: never a reel somebody made.
//
// They ask to be told only of what has changed (indexnow.org/faq), so what each page said is kept in the store, as a hash of its words, once they have been told,
// with the last tellings: one address answers for them all, as each hands on what it hears to the rest.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY } from '../service/site.mjs';
import { steady } from './live-check.mjs';
import { liveSide } from './ready.mjs';

export const TOLD = 'search/told.json';
const ASK = 'https://api.indexnow.org/indexnow', WAIT_MS = 15_000, AT_ONCE = 4, KEEP = 50;
/** What IndexNow's answers mean, where it took what it was told (indexnow.org/documentation). */
const TOOK = { 200: 'received', 202: 'received, and the key is still to be looked at' };

/** What a page says, as a search engine reads it: its title, what it says of itself, and its words, with none of what a release changes by itself (the addresses of its scripts, its code). */
export function wordsOf(html) {
  const about = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
  return `${about} ${html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ')}`.replace(/\s+/g, ' ').trim();
}

const hashOf = (html) => createHash('sha256').update(wordsOf(html)).digest('hex').slice(0, 16);

/** The addresses in a site map, of `site` alone. */
export const pagesIn = (xml, site) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, at]) => at.replaceAll('&amp;', '&')).filter((at) => at === site || at.startsWith(`${site}/`));

/** What each page of `site` says now: { address: hash }. Throws where any cannot be read, as a page missed would be told of as gone. */
async function read(site, fetch) {
  const ask = async (at) => {
    const res = await fetch(at, { redirect: 'manual' });
    if (res.status !== 200) throw new Error(`${at} answered ${res.status}`);
    return res.text();
  };
  const left = pagesIn(await ask(`${site}/sitemap.xml`), site), all = {};
  if (!left.length) throw new Error('the site map has no pages in it');
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let at; (at = left.shift());) all[at] = hashOf(await ask(at)); }));
  return all;
}

/**
 * Tells them, or only says what it would. `side` is the live service's: { site, key, store }. Gives back whether all is well. An ask that does not get through is made
 * again, `gap` ms later, and why it did not is said: at the end of a release the first one failed, for a reason nobody has found (29 Dec 2026).
 */
export async function tellSearch({ go = false, side = live, fetch: plain = globalThis.fetch, out = console.log, gap = 5000 } = {}) {
  const fetch = steady((at, how) => plain(at, { ...how, signal: AbortSignal.timeout(WAIT_MS) }), { gap, out });
  const { site, key, store } = side();
  if (!key) { out('Search engines are not told of changes: PIXELREEL_INDEXNOW is not set (docs/deploy.md).'); return true; }
  if (!INDEXNOW_KEY.test(key)) { out('PIXELREEL_INDEXNOW is no key: 8 to 128 letters, numbers and dashes.'); return false; }
  const now = await read(site, fetch), kept = await store.get(TOLD), { pages: before = {}, told = [] } = kept ? JSON.parse(kept.toString()) : {};
  const changed = Object.keys(now).filter((at) => now[at] !== before[at]), gone = Object.keys(before).filter((at) => !(at in now)), tell = [...changed, ...gone];
  if (!tell.length) { out(`Search engines know all ${Object.keys(now).length} pages as they are.`); return true; }
  out(`${changed.length} of ${Object.keys(now).length} pages new or changed${gone.length ? `, ${gone.length} gone` : ''}${go ? '' : ': nobody was told (--go tells them)'}.`);
  if (!go) { for (const at of tell) out(`  ${at}`); return true; }
  const res = await fetch(ASK, {
    method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: tell })
  });
  if (!TOOK[res.status]) { out(`Search engines were not told: IndexNow answered ${res.status}. The next release tells them.`); return false; }
  const at = new Date().toISOString();
  await store.put(TOLD, Buffer.from(JSON.stringify({ at, pages: now, told: [{ at, answered: res.status, pages: tell }, ...told].slice(0, KEEP) })));
  out(`Search engines were told: ${res.status}, ${TOOK[res.status]}.`);
  return true;
}

/** Says when search engines were told, of which pages, and what was answered, the newest first. */
export async function toldLog({ side = live, out = console.log } = {}) {
  const { store } = side(), kept = await store.get(TOLD);
  if (!kept) { out('Search engines have not been told of anything yet.'); return true; }
  const { at, pages, told = [] } = JSON.parse(kept.toString());
  out(`Last told on ${at}. They know ${Object.keys(pages).length} pages.`);
  for (const one of told) out(`${one.at}  ${one.answered}, ${TOOK[one.answered]}: ${one.pages.length} new, changed or gone\n${one.pages.map((page) => `  ${page}`).join('\n')}`);
  return true;
}

function live() {
  const { env, live: store } = liveSide();
  return { site: env.PIXELREEL_URL?.replace(/\/$/, ''), key: env.PIXELREEL_LISTED === '1' ? env.PIXELREEL_INDEXNOW : null, store };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [how, ...more] = process.argv.slice(2), ways = { '--go': () => tellSearch({ go: true }), '--log': () => toldLog(), undefined: () => tellSearch() };
  if (more.length || !Object.hasOwn(ways, `${how}`)) { console.log('npm run tell-search [-- --go | --log]'); process.exitCode = 1; }
  else process.exitCode = await ways[how]().then((ok) => (ok ? 0 : 1), (err) => { console.log(`${how === '--log' ? 'What they were told could not be read' : 'Search engines were not told'}: ${err.message}`); return 1; });
}
