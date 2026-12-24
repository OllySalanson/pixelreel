// The keys to the reels made here, kept by the service's own cookie too (service/keys.mjs): Safari lets go of all that a page's
// scripts keep once somebody has not come for seven days, and with it went the list, and the only way to delete what was made.
// door.js says when: only where there are accounts, as the pages say there are no cookies where there are none.
// It touches no page, so Node can test it.
import { MINE_LEARNT, MINE_TOGETHER, madeHere, readAway, readMine, readWith, writeAway, writeMine, WRITING_TITLE } from './mine.js';

/** The most of them kept so, the newest: as many as go in one cookie, which is 4,096 letters at most. */
export const MOST_KEYS = 60;

/** Where the device keeps what the cookie was last told, { reels, at }: with none of it here, this browser has forgotten, or is new. */
export const KEYS_TOLD = 'pixelreel-keys-told';

/** How long before it is told again with nothing changed, so that somebody who comes now and then never runs out of it. */
export const KEYS_AGAIN_MS = 30 * 86_400_000;

const toldLast = (storage) => { try { return JSON.parse(storage.getItem(KEYS_TOLD) ?? 'null'); } catch { return null; } };

/** The reels made here that no account has, the newest first: [{ id, key, made, away, kept }]. Those an account has are kept with it (together.js). */
export function keysHere(storage) {
  const { ids } = readWith(storage), of = ({ id, key, made, kept }, away) => ({ id, key, made, ...(away ? { away } : kept ? { kept } : {}) });
  return [...readMine(storage).filter((reel) => reel.key && !ids.includes(reel.id)).map((reel) => of(reel, false)), ...readAway(storage).map((reel) => of(reel, true))]
    .sort((a, b) => b.made - a.made).slice(0, MOST_KEYS);
}

/**
 * Puts back what the service gave of `reels` that this browser had forgotten, as it says GET /account's answer is `made`: each on the list, to
 * be called by its own title once that is asked for (freshTitles), and kept where its maker had pressed Keep it, or it would be taken off again for
 * what it is about (putAway); or on no list, as it was. Not where the browser has forgotten nothing: one
 * taken off here since stays off. Says whether anything came back, and has the page draw its lists again.
 */
export function bringBack(storage, reels = []) {
  if (!storage || toldLast(storage)) return false;
  const lost = reels.filter(({ id }) => !madeHere(storage, id));
  if (!lost.length) return false;
  const away = lost.filter((reel) => reel.away), listed = new Map(readMine(storage).map((reel) => [reel.id, reel]));
  if (away.length) writeAway(storage, [...away, ...readAway(storage)]);
  for (const { id, key, made, away: off, kept } of lost) {   // one opened again since is there with no key, as if somebody had been sent it
    if (off) listed.delete(id);
    else listed.set(id, { title: WRITING_TITLE, ...listed.get(id), id, key, made, ...(kept ? { kept } : {}) });
  }
  if (!writeMine(storage, [...listed.values()])) return false;
  globalThis.document?.dispatchEvent?.(new Event(MINE_LEARNT));
  globalThis.dispatchEvent?.(new Event(MINE_TOGETHER));
  return true;
}

/** Tells the service what the list here holds now, if that has changed since it was last told, or it is time to again. `ask` is fetch, or a stand-in. */
export async function keepKeys(storage, { ask = globalThis.fetch, now = Date.now() } = {}) {
  if (!storage) return;
  const reels = keysHere(storage), as = reels.map(({ id, away, kept }) => (away ? `-${id}` : kept ? `+${id}` : id)).join(), last = toldLast(storage);
  if (last ? last.reels === as && now - last.at < KEYS_AGAIN_MS && last.at <= now : !reels.length) return;
  try {
    const res = await ask('/account/keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reels, ...(last ? {} : { first: true }) }), keepalive: true });
    if (!res.ok) return;
    if (!last) bringBack(storage, (await res.json()).made);
    storage.setItem(KEYS_TOLD, JSON.stringify({ reels: as, at: now }));
  } catch { /* told on the next page */ }
}
