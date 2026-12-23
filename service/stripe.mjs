// Stripe, for the till (till.mjs): asked by its web address with the service's key, each request with a time limit of its
// own, and tried once more where no answer came. No script of Stripe's ever runs on the website, and no card number ever
// reaches this service: the visitor types it on Stripe's own page. What is asked and what comes back is as Stripe's
// published description of its API has it (github.com/stripe/openapi) in the version named here, which every request asks for.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export const STRIPE = 'https://api.stripe.com', STRIPE_VERSION = '2026-09-30.endive';

/** How long Stripe is waited for, each try: whoever pressed is looking at the button. */
export const STRIPE_MS = 10_000;

/** How old a message from Stripe may be, in seconds, before it is taken for an old one sent again by somebody else (Stripe's own libraries' five minutes). */
export const HOOK_SECONDS = 300;

/**
 * What Stripe said no to: its `status`, `type` and `code`, and `refused` where the bank refused the card. `unanswered`
 * where nothing says whether it was done. Its message is Stripe's own, for the log, never for the visitor.
 */
export class StripeError extends Error {
  constructor(message, { status = null, type = null, code = null, unanswered = false } = {}) {
    super(message);
    Object.assign(this, { status, type, code, unanswered, refused: status === 402 || type === 'card_error' });
  }
}

/** `value` as Stripe reads a form: { a: { b: 1 }, c: [{ d: 2 }] } is a[b]=1&c[0][d]=2. What is undefined or null is left out. */
export function formOf(value, name = '', form = new URLSearchParams()) {
  for (const [key, one] of Object.entries(value ?? {})) {
    if (one === undefined || one === null) continue;
    const at = name ? `${name}[${key}]` : key;
    if (typeof one === 'object') formOf(one, at, form);
    else form.append(at, String(one));
  }
  return form;
}

/** Whether `key` is one of Stripe's for practice, which takes no real money. */
export const isPractice = (key) => /^[sr]k_test_/.test(String(key ?? ''));

/**
 * Asks Stripe, with the service's `key`: ask(method, path, params, { once }) resolves to what it answers, or throws a
 * StripeError. `once` is an Idempotency-Key: asked again with the same one, Stripe gives the answer it gave the first time,
 * so a press sent twice, or tried again as no answer came, never pays twice. Every POST has one of its own if none is given,
 * which makes trying it again safe; a GET or a DELETE is as safe without.
 */
export function createStripe({ key, fetch = globalThis.fetch, host = STRIPE, ms = STRIPE_MS, wait = (time) => new Promise((done) => { setTimeout(done, time); }) }) {
  async function send(method, path, params, once) {
    const form = formOf(params), query = method === 'GET' && [...form].length ? `?${form}` : '';
    let res;
    try {
      res = await fetch(`${host}/v1/${path}${query}`, {
        method, signal: AbortSignal.timeout(ms),
        headers: { authorization: `Bearer ${key}`, 'stripe-version': STRIPE_VERSION, ...(method === 'POST' ? { 'content-type': 'application/x-www-form-urlencoded', 'idempotency-key': once } : {}) },
        ...(method === 'POST' ? { body: form.toString() } : {})
      });
    } catch (err) {
      throw new StripeError(err?.name === 'TimeoutError' ? `Stripe did not answer in ${ms / 1000} s` : `Stripe could not be reached: ${err?.message}`, { unanswered: true });
    }
    const said = await res.json().catch(() => null);
    if (res.ok && said) return said;
    const error = said?.error ?? {};
    throw new StripeError(`Stripe answered ${res.status}: ${error.message ?? 'nothing that could be read'}`, { status: res.status, type: error.type ?? null, code: error.code ?? null, unanswered: res.ok || res.status >= 500 });
  }
  return async function ask(method, path, params = {}, { once = randomUUID() } = {}) {
    try {
      return await send(method, path, params, once);
    } catch (err) {
      // no answer, or the same key's first request still under way (409), or too many at once (429): once more, a moment later
      if (!(err.unanswered || err.status === 409 || err.status === 429)) throw err;
      await wait(600);
      return send(method, path, params, once);
    }
  };
}

/**
 * The message Stripe sent, from its exact bytes (`raw`) and its Stripe-Signature `header`: parsed, or null unless `secret`
 * (the endpoint's own, whsec_...) signed them, a moment ago. Any of its signatures will do, as it sends two while a secret is changed.
 */
export function signedByStripe(raw, header, secret, now = Date.now()) {
  const parts = String(header ?? '').split(',').map((part) => part.trim().split('=')), at = parts.find(([name]) => name === 't')?.[1];
  if (!secret || !/^\d{1,12}$/.test(at ?? '') || Math.abs(now / 1000 - Number(at)) > HOOK_SECONDS) return null;
  const right = createHmac('sha256', secret).update(`${at}.`).update(raw).digest();
  const good = parts.some(([name, value]) => {
    const given = name === 'v1' && /^[0-9a-f]{64}$/.test(value ?? '') ? Buffer.from(value, 'hex') : null;
    return given !== null && timingSafeEqual(given, right);
  });
  if (!good) return null;
  try { return JSON.parse(raw.toString('utf8')); } catch { return null; }
}
