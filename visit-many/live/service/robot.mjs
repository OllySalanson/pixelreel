// The robot check (Cloudflare's Turnstile): before the website spends anything on a new reel, or sends a sign-in email,
// the page shows it is a person's browser and not a script. The page runs Cloudflare's widget, which most people never
// see (site/js/door.js), and sends the token it gives; the service asks Cloudflare whether that token is good
// (siteverify) and uses each one once. Turnstile is free, with no limit on checks. docs/service.md, "The front door".
import { createHash, randomUUID } from 'node:crypto';

/** Where the service asks Cloudflare whether a token is good. */
export const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Cloudflare's published test keys, which work on any address and cost nothing: a site key the page uses, and a
 * secret the service uses. Test secrets take only the dummy token that test site keys give.
 */
export const TURNSTILE_TEST = {
  passes: '1x00000000000000000000AA',          // a site key whose widget always passes, and shows
  passesUnseen: '1x00000000000000000000BB',    // one that always passes, unseen
  blocks: '2x00000000000000000000AB',          // one that always fails
  asks: '3x00000000000000000000FF',            // one that always asks the visitor to press it
  secretPasses: '1x0000000000000000000000000000000AA',
  secretFails: '2x0000000000000000000000000000000AA',
  secretSpent: '3x0000000000000000000000000000000AA',
  token: 'XXXX.DUMMY.TOKEN.XXXX'
};

/** True for one of Cloudflare's test secrets, which answer for "example.com" whatever page the check was on. */
export const isTestSecret = (secret) => /^[123]x0{31}AA$/.test(String(secret));

/** True for one of Cloudflare's test site keys (TURNSTILE_TEST), which work on any page and only with a test secret. */
export const isTestSiteKey = (key) => /^[123]x0{20}[A-F]{2}$/.test(String(key));

/** How long Cloudflare says a token is good for. */
const TOKEN_MS = 300_000;

/** The longest token Cloudflare gives. */
export const TOKEN_MOST = 2048;

/** What an action may be called (each check says what it was for: a reel, a sign-in email). */
export const ACTIONS = ['make', 'email'];

/**
 * A robot check with `secret` (Turnstile's secret key). `check(token, { address, action })` resolves to { ok } or
 * { ok: false, why }: `why` is 'none' (no token came), 'again' (this token was used already), 'unreached' (Cloudflare
 * did not answer in `timeout` ms, so nothing is spent: the visitor may try again) or Cloudflare's own error codes.
 * A token is used once: Cloudflare says so of every token it is asked about twice, mostly, and this keeps each it
 * said yes to for as long as it could be good, as two asked at once can both be said yes to. `hostname` is the
 * website's: a token from a check on another site's page is not taken (Cloudflare's test secrets say example.com).
 */
export function createRobotCheck({ secret, hostname = null, fetch = globalThis.fetch, timeout = 5000, now = () => Date.now(), log = () => {} }) {
  if (!secret) throw new Error('the robot check needs Turnstile\'s secret key');
  const used = new Map();   // the hash of each token said yes to, and until when it could be good
  return async (token, { address = null, action = 'make' } = {}) => {
    if (typeof token !== 'string' || !token || token.length > TOKEN_MOST) return { ok: false, why: 'none' };
    const at = now(), mark = createHash('sha256').update(token).digest('base64url');
    for (const [one, until] of used) if (until <= at) used.delete(one);
    if (used.has(mark)) return { ok: false, why: 'again' };
    let answer;
    try {
      const form = new URLSearchParams({ secret, response: token, idempotency_key: randomUUID(), ...(address && address !== 'unknown' ? { remoteip: address } : {}) });
      const res = await fetch(SITEVERIFY, { method: 'POST', body: form, signal: AbortSignal.timeout(timeout) });
      answer = await res.json();
    } catch (err) {
      log(`door: the robot check could not reach Cloudflare: ${err.name === 'TimeoutError' ? `no answer in ${timeout / 1000} s` : err.message}`);
      return { ok: false, why: 'unreached' };
    }
    if (answer?.success !== true) return { ok: false, why: (Array.isArray(answer?.['error-codes']) ? answer['error-codes'] : []).join(' ') || 'failed' };
    // Cloudflare's test keys hand out one dummy token every time (TURNSTILE_TEST.token), so it is never kept as used
    if (!isTestSecret(secret)) used.set(mark, at + TOKEN_MS);
    if (hostname && !(isTestSecret(secret) && answer.hostname === 'example.com') && answer.hostname !== hostname) return { ok: false, why: 'elsewhere' };
    if (answer.action && answer.action !== action) return { ok: false, why: 'other-action' };
    return { ok: true };
  };
}
