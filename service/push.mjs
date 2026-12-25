// Alerts to a phone or a computer from the site itself: web push, as every browser takes it. A device that said yes gives an
// address at its own maker's push service (Google's for Android, Apple's for an iPhone, Mozilla's for Firefox) and a key; what is
// sent there is sealed so that only that device can read it (RFC 8291), and signed with the site's own key, so that nobody else
// can send to it (RFC 8292). It needs no account with anybody, and costs nothing.
import { createCipheriv, createECDH, createHmac, createPrivateKey, randomBytes, sign } from 'node:crypto';

const b64 = (bytes) => Buffer.from(bytes).toString('base64url'), un64 = (text) => Buffer.from(String(text ?? ''), 'base64url');
const hmac = (key, ...parts) => parts.reduce((h, part) => h.update(part), createHmac('sha256', key)).digest();

/** The push services of the browsers there are: an alert is sent to no other address, whatever a page says a device's is. */
const SERVICES = [/^fcm\.googleapis\.com$/, /^(?:[a-z0-9-]+\.)*push\.apple\.com$/, /^(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^(?:[a-z0-9-]+\.)*notify\.windows\.com$/];

/** How long a push service keeps an alert for a device that is off, in seconds: a day, and a week where it is of money or needs them (`kept`). A phone off for a weekend was never told of a card refused on the Friday (25 Dec 2026). */
const DAY_S = 24 * 3600, KEPT_S = 7 * DAY_S;
/** How long one is given to answer, in ms: nobody waits on it, but the service stays awake until it has. */
const SEND_MS = 10_000;

/** A new pair of keys to sign alerts with: { public, private }, as text. A device is tied to the public one it said yes to. */
export function pushKeys() {
  const pair = createECDH('prime256v1');
  pair.generateKeys();
  return { public: b64(pair.getPublicKey()), private: b64(pair.getPrivateKey()) };
}

/** What a browser says of a device (PushSubscription.toJSON()), as it is kept: { endpoint, p256dh, auth }, or null if it is not one alerts can go to. */
export function deviceOf(given) {
  const { endpoint, keys } = given ?? {};
  let url;
  try { url = new URL(endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || url.port || url.username || !SERVICES.some((service) => service.test(url.hostname)) || url.href.length > 1024) return null;
  const p256dh = un64(keys?.p256dh), auth = un64(keys?.auth);
  return p256dh.length === 65 && p256dh[0] === 4 && auth.length === 16 ? { endpoint: url.href, p256dh: b64(p256dh), auth: b64(auth) } : null;
}

/** `words` sealed for `device`, so that nobody between can read them (RFC 8291). `salt` and `own` (a private key) are for a test: new ones each time. */
export function sealed(words, device, { salt = randomBytes(16), own = null } = {}) {
  const pair = createECDH('prime256v1'), theirs = un64(device.p256dh);
  if (own) pair.setPrivateKey(own); else pair.generateKeys();
  const mine = pair.getPublicKey(), one = Buffer.from([1]);
  const secret = hmac(hmac(un64(device.auth), pair.computeSecret(theirs)), 'WebPush: info\0', theirs, mine, one), made = hmac(salt, secret);
  const cipher = createCipheriv('aes-128-gcm', hmac(made, 'Content-Encoding: aes128gcm\0', one).subarray(0, 16), hmac(made, 'Content-Encoding: nonce\0', one).subarray(0, 12));
  const head = Buffer.alloc(5);
  head.writeUInt32BE(4096);
  head[4] = mine.length;
  return Buffer.concat([salt, head, mine, cipher.update(Buffer.from(words)), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
}

/** The header that says an alert to `endpoint` is from the site at `from` (https), signed with its `keys` (RFC 8292), good for 12 hours. */
export function signedFor(endpoint, { keys, from, now = Date.now() }) {
  const part = (value) => b64(JSON.stringify(value)), pub = un64(keys.public);
  const words = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: from })}`;
  const key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: keys.private, x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) } });
  return `vapid t=${words}.${b64(sign('sha256', Buffer.from(words), { key, dsaEncoding: 'ieee-p1363' }))}, k=${keys.public}`;
}

/**
 * Sends `message` (what site/js/sw.js shows: { title, body, tag, url }; `kept` a week where it must arrive) to `device`, from the site at `from` with its `keys`.
 * Resolves with true once it is taken, or false where the device has turned alerts off, or gone: it is never to be sent to again.
 */
export async function push(device, { kept = false, ...message }, { keys, from, fetch = globalThis.fetch, now = Date.now() }) {
  const res = await fetch(device.endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(SEND_MS), body: sealed(JSON.stringify(message), device),
    headers: { authorization: signedFor(device.endpoint, { keys, from, now }), 'content-type': 'application/octet-stream', 'content-encoding': 'aes128gcm', ttl: String(kept ? KEPT_S : DAY_S), urgency: 'high' }
  });
  await res.arrayBuffer().catch(() => {});
  if (res.status === 404 || res.status === 410) return false;
  if (!res.ok) throw new Error(`${new URL(device.endpoint).hostname} would not take an alert: ${res.status}`);
  return true;
}
