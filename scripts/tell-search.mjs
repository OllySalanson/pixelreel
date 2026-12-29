// Tells the search engines that take IndexNow (Bing, whose list DuckDuckGo uses too, Yandex, Seznam, Naver and Yep) which of the website's pages are new, changed or gone:
// npm run tell-search            says which it would tell of, and tells nobody
// npm run tell-search -- --go    tells them, as a release does once its checks pass (scripts/deploy.mjs)
//
// Google does not take it, and has the site map. It is off until the service has a key (PIXELREEL_INDEXNOW, docs/deploy.md), which it shows at /<key>.txt so that they
// know it is the site that asks. All that is sent is that key and the addresses in the site map, which anybody can read: never a reel somebody made.
//
// They ask to be told only of what has changed (indexnow.org/faq), so what each page said is kept in the store, as a hash of its words, once they have been told.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY } from '../service/site.mjs';
import { steady } from './live-check.mjs';
import { liveSide } from './ready.mjs';

export const TOLD = 'search/told.json';
const ASK = 'https://api.indexnow.org/indexnow', WAIT_MS = 15_000, AT_ONCE = 4;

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
 * again, `gap` ms later: a release waits four minutes on another program just before this, and the connections it had open are dropped meanwhile (29 Dec 2026).
 */
export async function tellSearch({ go = false, side = live, fetch: plain = globalThis.fetch, out = console.log, gap = 5000 } = {}) {
  const fetch = steady((at, how) => plain(at, { ...how, signal: AbortSignal.timeout(WAIT_MS) }), { gap, out });
  const { site, key, store } = side();
  if (!key) { out('Search engines are not told of changes: PIXELREEL_INDEXNOW is not set (docs/deploy.md).'); return true; }
  if (!INDEXNOW_KEY.test(key)) { out('PIXELREEL_INDEXNOW is no key: 8 to 128 letters, numbers and dashes.'); return false; }
  const now = await read(site, fetch), kept = await store.get(TOLD), before = kept ? JSON.parse(kept.toString()).pages : {};
  const changed = Object.keys(now).filter((at) => now[at] !== before[at]), gone = Object.keys(before).filter((at) => !(at in now)), tell = [...changed, ...gone];
  if (!tell.length) { out(`Search engines know all ${Object.keys(now).length} pages as they are.`); return true; }
  out(`${changed.length} of ${Object.keys(now).length} pages new or changed${gone.length ? `, ${gone.length} gone` : ''}${go ? '' : ': nobody was told (--go tells them)'}.`);
  if (!go) { for (const at of tell) out(`  ${at}`); return true; }
  const res = await fetch(ASK, {
    method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: tell })
  });
  // 202 is "received, and the key is yet to be looked at", as the first time is
  if (![200, 202].includes(res.status)) { out(`Search engines were not told: IndexNow answered ${res.status}. The next release tells them.`); return false; }
  await store.put(TOLD, Buffer.from(JSON.stringify({ at: new Date().toISOString(), pages: now })));
  out('Search engines were told.');
  return true;
}

function live() {
  const { env, live: store } = liveSide();
  return { site: env.PIXELREEL_URL?.replace(/\/$/, ''), key: env.PIXELREEL_LISTED === '1' ? env.PIXELREEL_INDEXNOW : null, store };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const odd = process.argv.slice(2).filter((arg) => arg !== '--go');
  if (odd.length) { console.log('npm run tell-search [-- --go]'); process.exitCode = 1; }
  else process.exitCode = await tellSearch({ go: process.argv.includes('--go') }).then((ok) => (ok ? 0 : 1), (err) => { console.log(`Search engines were not told: ${err.message}`); return 1; });
}
