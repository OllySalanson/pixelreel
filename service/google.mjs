// Continue with Google, for the front door's accounts (accounts.mjs). The trip there and back is ways.mjs's, as each company's
// is; only an address Google has checked is taken. docs/deploy.md says how to make the client it signs in as.
import { signedSays } from '../site/js/door.js';
import { asked, createTrips, saidBy, tripCookie, WayError } from './ways.mjs';

export { backOf } from './ways.mjs';

/** Google's own addresses for signing in. */
export const GOOGLE = { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token' };

/** The cookie that holds a sign-in on its way to Google and back, for ten minutes at most. */
export const GOOGLE_COOKIE = tripCookie('google');

/** What the panel says when Google has not checked the address it gave. */
export const GOOGLE_UNCHECKED = signedSays('unchecked', 'google');

/**
 * Signing in with Google, as the OAuth client `clientId` (with `clientSecret`) whose way back is `baseUrl`/account/google/back.
 * `sessions` (accounts.mjs) signs the cookie that holds the trip. `auth` and `token` are Google's addresses, or a stand-in's.
 */
export function createGoogle({ clientId, clientSecret, baseUrl, sessions, fetch = globalThis.fetch, auth = GOOGLE.auth, token = GOOGLE.token, secure = true, now = () => Date.now(), timeout = 8000 }) {
  if (!clientId || !clientSecret) throw new Error('Continue with Google needs the OAuth client\'s id and secret (PIXELREEL_GOOGLE_CLIENT_ID, PIXELREEL_GOOGLE_SECRET)');
  const returns = `${baseUrl.replace(/\/$/, '')}/account/google/back`, trips = createTrips({ company: 'google', sessions, secure, now });
  return {
    /** Where to send the browser, and the cookie that holds the trip: { location, cookie }. `back` is where they go once signed in. */
    start(back, wants) {
      const { state, nonce, challenge, cookie } = trips.start(back, wants);
      return { cookie, location: `${auth}?${new URLSearchParams({ client_id: clientId, redirect_uri: returns, response_type: 'code', scope: 'openid email', state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' })}` };
    },

    /** The cookie that ends the trip. */
    done: trips.done,

    /** The browser back from Google (`query`, the address's search): who they are, as ways.mjs says. Throws a WayError if anything is not as it should be. */
    async finish(req, query) {
      const { code, verifier, nonce, back, news } = trips.finish(req, query);
      const answer = await asked(fetch, token, { method: 'POST', body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: returns, grant_type: 'authorization_code', code_verifier: verifier }) }, timeout);
      const said = saidBy(answer?.id_token, { clientId, nonce, now });
      if (!['https://accounts.google.com', 'accounts.google.com'].includes(said?.iss) || typeof said.email !== 'string') throw new WayError('google', { back });
      if (said.email_verified !== true && said.email_verified !== 'true') throw new WayError('google', { back, words: GOOGLE_UNCHECKED });
      return { company: 'google', sub: said.sub, email: said.email, checked: true, back, news };
    }
  };
}
