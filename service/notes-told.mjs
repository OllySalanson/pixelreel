// The emails of Message in a Bottle go by a clock: once ten minutes have passed with no more notes, whoever looks after the site
// is told which came, and whoever left one what came of it. Where the service's processor stops between requests (keep-awake.mjs)
// its clock stops too, and such an email would wait for the next visitor, which by night may be hours. So the service stays
// awake while one is about to go, from the note, or from its start where the copy before left one waiting. That is about 11
// minutes for each lot of notes.
import { asItIs } from './keep-awake.mjs';

/** Where what waits to be told is kept: { notes, added, last }, its notes gone once it is. */
const WAITING = /^bottles\/(?:news|arrived)\/.+\.json$/;

/** Only for an email due within this long, or as lately: one sent an hour after the last (`gap`) is not waited for, nor one that somebody turned off never gets. */
const SOON_MS = 15 * 60_000;

/** `store`, for createBottle, with `during` (KeepAwake) told of each email from the note it is about until it has gone. `quiet` and `gap` are createBottle's own. */
export function untilTold(store, during, { quiet = 10 * 60_000, gap = 3600_000, now = () => Date.now(), log = () => {} } = {}) {
  if (during === asItIs) return store;
  const going = new Map();
  const look = (file, body) => {
    going.get(file)?.();   // gone, or more notes came, and it waits for ten minutes from them
    going.delete(file);
    const { notes = [], added = 0, last = null } = JSON.parse(String(body ?? '{}')), due = Math.max(added + quiet, (last ?? -Infinity) + gap);
    if (notes.length && Math.abs(due - now()) < SOON_MS) during('an email about notes', new Promise((gone) => { going.set(file, gone); }));
  };
  const left = async () => {
    for (const folder of ['bottles/news', 'bottles/arrived']) for (const file of await store.list(folder)) if (WAITING.test(file)) look(file, await store.get(file));
  };
  during('an email about notes', left().catch((err) => log(`bottle: whether an email about notes was waiting could not be read: ${err.message}`)));
  return new Proxy(store, {
    get(target, name) {
      const value = Reflect.get(target, name, target);
      if (name === 'put') return async (file, body, ...more) => { await value.call(target, file, body, ...more); if (WAITING.test(file)) look(file, body); };
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
}
