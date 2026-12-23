// A release while somebody waits for their reel. Cloud Run wakes the new copy of the service, sends every visitor to it, and then tells
// the old copy to stop, which has ten seconds. A reel it had begun to write takes thirty, so it was failed, and its visitor told
// to make it again: Olly's was, eight seconds after a release (23 December 2026). Now the old copy hands what is not written by
// then to the new one, which writes it from the start under the same id: its page, waiting on it, never knows.
//
// It goes from the memory of one to the memory of the other, in a request to the site's own address: what a visitor gave may be a
// photo or a letter, which the privacy page says is never kept, so it is never put in the store on the way. Only a copy
// that has the same secret (the store's) can sign for one, and nothing of it is written in the log.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { readBytes } from './body.mjs';

/** Where a copy takes a reel from one that is stopping (POST). */
export const HANDOVER_PATH = '/handed-over';

/** The most one may weigh: what Cloud Run lets a request be. */
const MOST_BYTES = 32 * 1024 * 1024;

/** How long a signature is good for, either way of the clock: the two copies run at once. */
const GOOD_MS = 60_000;

/** How long between tries, where the site did not answer, or a copy that is stopping too did. */
const AGAIN_MS = 300;

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

export class Handover {
  /** @param {{ secret: string, url: string, fetch?: typeof fetch, now?: () => number }} options   `secret` every copy has, and `url` the site's own address */
  constructor({ secret, url, fetch = (...asked) => globalThis.fetch(...asked), now = () => Date.now() }) {
    if (!secret) throw new Error('a hand-over needs a secret both copies have');
    Object.assign(this, { key: createHmac('sha256', secret).update('pixelreel: a reel handed over').digest(), url: `${url.replace(/\/$/, '')}${HANDOVER_PATH}`, fetch, now });
  }

  #sign(at, sum) { return createHmac('sha256', this.key).update(`${at}.${sum}`).digest('hex'); }

  /**
   * Hands `given` ({ id, source, ... }, plain data) to whichever copy answers at the site's address, trying until `until` (a time).
   * True once one has taken it; false where none did, or none there writes reels.
   */
  async give(given, until) {
    const body = Buffer.from(JSON.stringify(given)), sum = digest(body);
    if (body.length > MOST_BYTES) return false;
    while (this.now() < until) {
      const at = this.now();
      try {
        const res = await this.fetch(this.url, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-reel-handover': `${at}.${sum}.${this.#sign(at, sum)}` }, redirect: 'error', signal: AbortSignal.timeout(until - at) });
        await res.arrayBuffer();
        if (res.ok) return true;
        if (res.status === 404 || res.status === 413) return false;   // a copy from before this, or one that writes none
      } catch { /* not reached: again, while there is time */ }
      await new Promise((ok) => { setTimeout(ok, AGAIN_MS); });
    }
    return false;
  }

  /** What another copy hands over in request `req`, or null where it is not from one: its body is read only once its signature is right. */
  async take(req) {
    const [at, sum, signed] = String(req.headers['x-reel-handover'] ?? '').split('.');
    const right = Buffer.from(this.#sign(at, sum)), theirs = Buffer.from(signed ?? '');
    if (right.length !== theirs.length || !timingSafeEqual(right, theirs) || Math.abs(this.now() - Number(at)) > GOOD_MS) { req.resume(); return null; }
    const body = await readBytes(req, MOST_BYTES);
    return body && digest(body) === sum ? JSON.parse(body) : null;
  }
}
