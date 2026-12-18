// Continue with Google, for the front door's accounts (accounts.mjs): the website sends the browser to Google, which asks
// the visitor which of their accounts to use, and sends them back with a code; the service swaps that code for who they
// are with Google itself, over its own line, so no Google script ever runs on the website's pages. Only the email address
// is asked for, and only one Google has checked is taken. docs/deploy.md says how to make the client it signs in as.
import { createHash, randomBytes } from 'node:crypto';
import { AccountError, cookieLine, cookiesOf } from './accounts.mjs';

/** Google's own addresses for signing in. */
export const GOOGLE = { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token' };

/** The cookie that holds a sign-in on its way to Google and back, for ten minutes at most. */
export const GOOGLE_COOKIE = 'pixelreel_google';
const TRIP_MS = 10 * 60_000;

/** Where somebody goes back to once signed in: a page of the site's own, by its path, else the box on the home page. */
export const backOf = (path) => (typeof path === 'string' && path.length <= 300 && /^\/(?![/\\])[\w\-./?=&%#:]*$/.test(path) ? path : '/#make');

/** What the box says when Google did not sign them in. */
export const GOOGLE_SAYS = { failed: 'Google did not sign you in. Try again.', unchecked: 'Google has not checked that email address. Use the email link.' };

const b64 = (bytes) => Buffer.from(bytes).toString('base64url');

/**
 * Signing in with Google, as the OAuth client `clientId` (with `clientSecret`) whose way back is `baseUrl`/account/google/back.
 * `sessions` (accounts.mjs) signs the cookie that holds the trip. `auth` and `token` are Google's addresses, or a stand-in's.
 * Gives { start(back), finish(req, query) }.
 */
export function createGoogle({ clientId, clientSecret, baseUrl, sessions, fetch = globalThis.fetch, auth = GOOGLE.auth, token = GOOGLE.token, secure = true, now = () => Date.now(), timeout = 8000 }) {
  if (!clientId || !clientSecret) throw new Error('Continue with Google needs the OAuth client\'s id and secret (PIXELREEL_GOOGLE_CLIENT_ID, PIXELREEL_GOOGLE_SECRET)');
  const returns = `${baseUrl.replace(/\/$/, '')}/account/google/back`;
  return {
    /** Where to send the browser, and the cookie that holds the trip: { location, cookie }. `back` is where they go once signed in. */
    start(back) {
      const state = b64(randomBytes(18)), verifier = b64(randomBytes(32)), nonce = b64(randomBytes(18));
      const trip = sessions.sign([state, verifier, nonce, now() + TRIP_MS, b64(backOf(back))].join('.'));
      const location = `${auth}?${new URLSearchParams({
        client_id: clientId, redirect_uri: returns, response_type: 'code', scope: 'openid email', state, nonce,
        code_challenge: b64(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', prompt: 'select_account'
      })}`;
      return { location, cookie: cookieLine(GOOGLE_COOKIE, trip, { days: TRIP_MS / 86_400_000, secure }) };
    },

    /** The cookie that ends the trip. */
    done: () => cookieLine(GOOGLE_COOKIE, '', { days: 0, secure }),

    /**
     * The browser back from Google (`query`, the address's search): { email, back }, the Google account's checked email
     * address and where to go. Throws an AccountError if anything is not as it should be.
     */
    async finish(req, query) {
      const words = sessions.read(cookiesOf(req)[GOOGLE_COOKIE]);
      const [state, verifier, nonce, until, back] = words?.split('.') ?? [];
      if (!words || Number(until) < now() || query.get('state') !== state || !query.get('code')) throw new AccountError(GOOGLE_SAYS.failed);
      let answer;
      try {
        const res = await fetch(token, {
          method: 'POST', signal: AbortSignal.timeout(timeout),
          body: new URLSearchParams({ code: query.get('code'), client_id: clientId, client_secret: clientSecret, redirect_uri: returns, grant_type: 'authorization_code', code_verifier: verifier })
        });
        answer = res.ok ? await res.json() : null;
      } catch {
        answer = null;
      }
      // the id token came straight from Google over its own secure line, so what it says is Google's: its signature need
      // not be checked as well (OpenID Connect Core 3.1.3.7). It must still be for this client, and this trip.
      let said;
      try { said = JSON.parse(Buffer.from(String(answer?.id_token ?? '').split('.')[1] ?? '', 'base64url').toString('utf8')); } catch { said = null; }
      const fromGoogle = ['https://accounts.google.com', 'accounts.google.com'].includes(said?.iss);
      if (!said || !fromGoogle || said.aud !== clientId || !(Number(said.exp) * 1000 > now()) || said.nonce !== nonce || typeof said.email !== 'string') throw new AccountError(GOOGLE_SAYS.failed);
      if (said.email_verified !== true && said.email_verified !== 'true') throw new AccountError(GOOGLE_SAYS.unchecked);
      return { email: said.email, back: backOf(Buffer.from(back ?? '', 'base64url').toString('utf8')) };
    }
  };
}
