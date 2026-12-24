// The companies somebody may sign in with, for the front door's accounts (accounts.mjs): the website sends the browser to the
// company, which asks which of their accounts to use, and sends it back with a code; the service swaps that code for who they
// are with the company itself, over its own line, so no script of a company's ever runs on the website's pages. Only the email
// address is asked for: nothing is read of anybody else, and nothing is ever posted. Google is in google.mjs; here are the trip
// there and back, which all three share, Facebook, and Microsoft. docs/deploy.md says how to make the app each signs in as.
//
// Each gives { start(back, { news, req }), done(req, query), finish(req, query) }, and finish() gives { company, sub, email, checked, back,
// news }: `sub`, the company's own lasting name for them; `email`, as the company gave it, '' for none; `checked`, whether the
// company says that address is theirs. Only then may it open the account that address has (Accounts.signInBy): anybody could
// otherwise write somebody else's address in a profile, and walk into their account.
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { COMPANIES, signedSays } from '../site/js/door.js';
import { AccountError, cookieLine, cookiesOf } from './accounts.mjs';

export { COMPANIES };

/** What the panel says when a company did not sign somebody in: never a dead end, as the other ways are under it. */
export const wayFailed = (company) => signedSays('no', company);

/** Where somebody goes back to once signed in: a page of the site's own, by its path, else the box on the home page. */
export const backOf = (path) => (typeof path === 'string' && path.length <= 300 && /^\/(?![/\\])[\w\-./?=&%#:]*$/.test(path) ? path : '/#make');

/** A sign-in with a company that did not end in one: `cancelled` where they said no there themselves, and `back`, the page they left. */
export class WayError extends AccountError {
  constructor(company, { cancelled = false, back = '/#make', words = wayFailed(company) } = {}) {
    super(words);
    Object.assign(this, { company, cancelled, back });
  }
}

const TRIP_MS = 10 * 60_000;

/** How many tabs of one browser may be on their way to one company at once: the oldest is let go of past that, as a cookie has only so much room. */
const TRIPS = 4;
const b64 = (bytes) => Buffer.from(bytes).toString('base64url');

/** The cookie that holds each sign-in on its way to `company` and back, for ten minutes at most, the newest first. */
export const tripCookie = (company) => `pixelreel_${company}`;

/**
 * The trip to `company` and back, kept in a cookie signed by `sessions` (accounts.mjs), so that a sign-in is finished only in
 * the browser that began it: { start(back, { news, req }), done(req, query), finish(req, query) }. `news` is whether they ticked
 * the box for emails about new things before they left. Each tab has a trip of its own, beside those that `req` came with, and done()
 * ends only the one it came back from (`query`): with one for them all, the second tab to go there wrote over the first, whose
 * coming back then ended the second's, and neither could sign in (24 Dec 2026).
 */
export function createTrips({ company, sessions, secure = true, now = () => Date.now() }) {
  const name = tripCookie(company), days = TRIP_MS / 86_400_000;
  /** The trips `req` came with that may still be finished: { signed, state, words } each, the newest first. */
  const under = (req) => (req ? cookiesOf(req)[name] ?? '' : '').split('~').slice(0, TRIPS).flatMap((signed) => {
    const words = sessions.read(signed)?.split('.') ?? [], [kind, to, state, , , until] = words;
    return kind === 'trip' && to === company && words.length === 8 && Number(until) > now() ? [{ signed, state, words }] : [];
  });
  return {
    start(back, { news = false, req = null } = {}) {
      const state = b64(randomBytes(18)), verifier = b64(randomBytes(32)), nonce = b64(randomBytes(18));
      const words = ['trip', company, state, verifier, nonce, now() + TRIP_MS, news ? 'news' : '', b64(backOf(back))].join('.');
      return { state, nonce, challenge: b64(createHash('sha256').update(verifier).digest()), cookie: cookieLine(name, [sessions.sign(words), ...under(req).map(({ signed }) => signed)].slice(0, TRIPS).join('~'), { days, secure }) };
    },
    done(req, query) {
      const left = under(req).filter(({ state }) => state !== query.get('state'));
      return cookieLine(name, left.map(({ signed }) => signed).join('~'), { days: left.length ? days : 0, secure });
    },
    /** The browser back: { code, verifier, nonce, back, news }. Throws a WayError if it is not the trip it began, or was called off. */
    finish(req, query) {
      const trip = under(req).find(({ state }) => state === query.get('state'));
      if (!trip) throw new WayError(company);
      const [, , , verifier, nonce, , news, back] = trip.words;
      const left = backOf(b64Words(back));
      if (!query.get('code')) throw new WayError(company, { cancelled: query.get('error') === 'access_denied', back: left });
      return { code: query.get('code'), verifier, nonce, back: left, news: news === 'news' };
    }
  };
}
const b64Words = (words) => Buffer.from(words ?? '', 'base64url').toString('utf8');

/** What `url` answers with, as JSON, in `timeout` ms: null for anything else, never throwing, and never saying the address, which holds a secret. */
export async function asked(fetch, url, options, timeout) {
  try {
    const res = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/**
 * What an id token says, straight from the company over its own secure line, so its signature need not be checked as well
 * (OpenID Connect Core 3.1.3.7): null where it is not for `clientId` and this trip (`nonce`), or has run out.
 */
export function saidBy(token, { clientId, nonce, now }) {
  let said;
  try { said = JSON.parse(b64Words(String(token ?? '').split('.')[1])); } catch { return null; }
  return said && said.aud === clientId && Number(said.exp) * 1000 > now() && said.nonce === nonce && typeof said.sub === 'string' && said.sub ? said : null;
}

/** Facebook's own addresses for signing in, by the version of its Graph API. */
export const FACEBOOK = { dialog: 'https://www.facebook.com/v27.0/dialog/oauth', graph: 'https://graph.facebook.com/v27.0' };

/**
 * Signing in with Facebook, as the app `appId`. Facebook gives no address where somebody has none or says no to it, and never
 * says that one is checked (Microsoft's list of who does leaves it out for that), so `checked` is always false.
 */
export function createFacebook({ appId, appSecret, baseUrl, sessions, fetch = globalThis.fetch, dialog = FACEBOOK.dialog, graph = FACEBOOK.graph, secure = true, now = () => Date.now(), timeout = 6000 }) {
  if (!appId || !appSecret) throw new Error('Continue with Facebook needs the app\'s id and secret (PIXELREEL_FACEBOOK_APP_ID, PIXELREEL_FACEBOOK_SECRET)');
  const returns = `${baseUrl.replace(/\/$/, '')}/account/facebook/back`, trips = createTrips({ company: 'facebook', sessions, secure, now });
  return {
    start(back, wants) {
      const { state, cookie } = trips.start(back, wants);
      return { cookie, location: `${dialog}?${new URLSearchParams({ client_id: appId, redirect_uri: returns, state, response_type: 'code', scope: 'public_profile,email' })}` };
    },
    done: trips.done,
    async finish(req, query) {
      const { code, back, news } = trips.finish(req, query);
      const failed = new WayError('facebook', { back });
      const token = (await asked(fetch, `${graph}/oauth/access_token?${new URLSearchParams({ client_id: appId, redirect_uri: returns, client_secret: appSecret, code })}`, {}, timeout))?.access_token;
      if (typeof token !== 'string' || !token) throw failed;
      // the proof says the token is used by the app it was given to: the app is set to take no call without it
      const proof = createHmac('sha256', appSecret).update(token).digest('hex');
      const who = await asked(fetch, `${graph}/me?${new URLSearchParams({ fields: 'id,email', access_token: token, appsecret_proof: proof })}`, {}, timeout);
      if (typeof who?.id !== 'string' || !/^\d{1,40}$/.test(who.id)) throw failed;
      return { company: 'facebook', sub: who.id, email: typeof who.email === 'string' ? who.email : '', checked: false, back, news };
    }
  };
}

/** Microsoft's own addresses for signing in: anybody's account, at home (Outlook, Hotmail, Xbox) or at work or school. */
export const MICROSOFT = { auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token' };

/**
 * Signing in with Microsoft, as the app registration `clientId`. Whoever runs a workplace's accounts may write any address
 * they like in one, so an address is `checked` only where Microsoft says its owner is (`xms_edov`, an optional claim the
 * registration has to ask for); without it, it is taken as Facebook's are.
 */
export function createMicrosoft({ clientId, clientSecret, baseUrl, sessions, fetch = globalThis.fetch, auth = MICROSOFT.auth, token = MICROSOFT.token, secure = true, now = () => Date.now(), timeout = 8000 }) {
  if (!clientId || !clientSecret) throw new Error('Continue with Microsoft needs the app registration\'s id and secret (PIXELREEL_MICROSOFT_CLIENT_ID, PIXELREEL_MICROSOFT_SECRET)');
  const returns = `${baseUrl.replace(/\/$/, '')}/account/microsoft/back`, trips = createTrips({ company: 'microsoft', sessions, secure, now });
  return {
    start(back, wants) {
      const { state, nonce, challenge, cookie } = trips.start(back, wants);
      return { cookie, location: `${auth}?${new URLSearchParams({ client_id: clientId, redirect_uri: returns, response_type: 'code', response_mode: 'query', scope: 'openid email', state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' })}` };
    },
    done: trips.done,
    async finish(req, query) {
      const { code, verifier, nonce, back, news } = trips.finish(req, query);
      const answer = await asked(fetch, token, { method: 'POST', body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: returns, grant_type: 'authorization_code', code_verifier: verifier, scope: 'openid email' }) }, timeout);
      const said = saidBy(answer?.id_token, { clientId, nonce, now }), tenant = said?.tid;
      // from Microsoft, by the workplace (or its home of everybody's own accounts) the person is in
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(tenant ?? '') || said.iss !== `https://login.microsoftonline.com/${tenant}/v2.0`) throw new WayError('microsoft', { back });
      return { company: 'microsoft', sub: `${tenant}:${said.sub}`, email: typeof said.email === 'string' ? said.email : '', checked: [true, 1, '1', 'true'].includes(said.xms_edov) && typeof said.email === 'string', back, news };
    }
  };
}

/** The cookie that says somebody came from a company and has an address to prove, for as long as the email they are sent works. */
export const PENDING_COOKIE = 'pixelreel_way';
const PENDING_MS = 30 * 60_000;

/**
 * Somebody a company has named, but whose address is to be proved by the number sent to it (Accounts.signInBy's `ask`): kept
 * signed in a cookie, so that once they type it, that company's button opens the account at one press. `address` is the id of
 * the account whose address must be proved (accountIdOf), or '' for one they are to type, as the company gave none.
 */
export function createPending({ sessions, secure = true, now = () => Date.now() }) {
  return {
    cookie: ({ company, id, address = '', news = false }) => cookieLine(PENDING_COOKIE, sessions.sign(['way', company, id, address, news ? 'news' : '', now() + PENDING_MS].join('.')), { days: PENDING_MS / 86_400_000, secure }),
    done: () => cookieLine(PENDING_COOKIE, '', { days: 0, secure }),
    /** Who is waiting in this browser, { company, id, address, news }, or null. */
    of(req) {
      const [kind, company, id, address, news, until, ...more] = sessions.read(cookiesOf(req)[PENDING_COOKIE])?.split('.') ?? [];
      return kind === 'way' && COMPANIES[company] && !more.length && Number(until) > now() ? { company, id, address, news: news === 'news' } : null;
    }
  };
}
