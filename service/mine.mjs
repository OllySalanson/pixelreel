// Your reels, kept with an account: the list a device keeps of the reels somebody made or opened (site/js/mine.js), kept in the
// front door's database too, so that it is on every device they sign in on (site/js/together.js, whose rule puts two lists
// together). A reel somebody made has the key that deletes it, as it has on their device. Forgotten as the account closes.
import { createHash } from 'node:crypto';
import { tidyGone } from '../site/js/mine.js';
import { AT_A_TIME, together } from '../site/js/together.js';

/** The longest message read with reels in it (AT_A_TIME of them, each with the longest title, name and key there may be). */
export const REELS_BYTES = 64 * 1024;

/** A mark that says only whether two lists, or a list and somebody signed in, are one account's. */
export const whoseMark = (id) => createHash('sha256').update(`reels ${id}`).digest('hex').slice(0, 16);

export class AccountReels {
  constructor({ db }) {
    this.db = db;
  }

  /** Account `id`'s reels, as its devices are told them: { of, reels, gone }, `of` whose they are (whoseMark). */
  async of(id) {
    return this.#said(id, (await this.db.get(`reels/${id}`))?.data);
  }

  #said(id, data) {
    return { of: whoseMark(id), reels: data?.reels ?? [], gone: data?.gone ?? [] };
  }

  /** Has account `id`'s list take in what a device `given` knows: { reels, gone }. Gives it as it then is. */
  add(id, given) {
    return this.#join(id, { reels: (Array.isArray(given.reels) ? given.reels : []).slice(0, AT_A_TIME), gone: tidyGone(given.gone).slice(0, AT_A_TIME) });
  }

  /** Takes reel `reel` off account `id`'s list, and so off its devices' as each next asks, unless its maker has asked to keep it there. */
  async takeOff(id, reel, now) {
    const has = (await this.db.get(`reels/${id}`))?.data.reels.find((one) => one.id === reel);
    if (!has?.kept) await this.#join(id, { reels: [], gone: [{ id: reel, at: Math.max(now, has?.made ?? 0, has?.seen ?? 0) }] });
  }

  /** Has account `to`'s list take in the whole of account `from`'s, as one account goes into another (Accounts.prove). */
  async copy(from, to) {
    const found = await this.db.get(`reels/${from}`);
    if (found) await this.#join(to, found.data);
  }

  async #join(id, some) {
    for (let tries = 0; tries < 5; tries++) {
      const found = await this.db.get(`reels/${id}`), next = together(found?.data ?? { reels: [], gone: [] }, some);
      if (found ? await this.db.put(`reels/${id}`, next, { version: found.version }) : await this.db.create(`reels/${id}`, next)) return this.#said(id, next);
    }
    throw new Error('the list of reels kept changing while it was written');
  }

  /** Forgets account `id`'s list, as it closes: the reels themselves, and the lists on its devices, stay as they are. */
  forget(id) {
    return this.db.remove(`reels/${id}`);
  }
}
