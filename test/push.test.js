// Alerts sealed and signed as the standards say (service/push.mjs): RFC 8291's own worked example, and a device's own way of opening one.
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createHmac, createPublicKey, randomBytes, verify } from 'node:crypto';
import { describe, it } from 'node:test';
import { deviceOf, push, pushKeys, sealed, signedFor } from '../service/push.mjs';

const un64 = (text) => Buffer.from(text, 'base64url'), hmac = (key, ...parts) => parts.reduce((h, part) => h.update(part), createHmac('sha256', key)).digest();

/** A device as a browser makes one, that can open what is sent to it. */
function phone(host = 'fcm.googleapis.com') {
  const pair = createECDH('prime256v1'), auth = randomBytes(16);
  pair.generateKeys();
  const given = { endpoint: `https://${host}/send/abc`, keys: { p256dh: pair.getPublicKey('base64url'), auth: auth.toString('base64url') } };
  const open = (body) => {
    const salt = body.subarray(0, 16), theirs = body.subarray(21, 21 + body[20]), rest = body.subarray(21 + body[20]), one = Buffer.from([1]);
    const made = hmac(salt, hmac(hmac(auth, pair.computeSecret(theirs)), 'WebPush: info\0', pair.getPublicKey(), theirs, one));
    const opener = createDecipheriv('aes-128-gcm', hmac(made, 'Content-Encoding: aes128gcm\0', one).subarray(0, 16), hmac(made, 'Content-Encoding: nonce\0', one).subarray(0, 12));
    opener.setAuthTag(rest.subarray(-16));
    const words = Buffer.concat([opener.update(rest.subarray(0, -16)), opener.final()]);
    assert.equal(words.at(-1), 2, 'the last of it, as the standard marks it');
    return words.subarray(0, -1).toString();
  };
  return { given, open };
}

describe('an alert to a phone', () => {
  it('is sealed as the standard\'s own worked example is, to the letter', () => {
    const device = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
    const body = sealed('When I grow up, I want to be a watermelon', device, { salt: un64('DGv6ra1nlYgDCS1FRnbzlw'), own: un64('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw') });
    assert.equal(body.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  });

  it('is signed by the site for that push service alone, and for half a day', () => {
    const keys = pushKeys(), at = Date.UTC(2026, 11, 24), header = signedFor('https://web.push.apple.com/abc', { keys, from: 'https://pixelreel.pro', now: at });
    const [, token, key] = /^vapid t=([^,]+), k=(.+)$/.exec(header), [head, claims, signature] = token.split('.'), pub = un64(key);
    assert.equal(key, keys.public);
    assert.deepEqual(JSON.parse(un64(claims)), { aud: 'https://web.push.apple.com', exp: at / 1000 + 12 * 3600, sub: 'https://pixelreel.pro' });
    const checks = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
    assert.ok(verify('sha256', Buffer.from(`${head}.${claims}`), { key: checks, dsaEncoding: 'ieee-p1363' }, un64(signature)));
  });

  it('is opened by the device it is for, and says when that has gone', async () => {
    const { given, open } = phone(), device = deviceOf(given), sent = [], keys = pushKeys(), from = 'https://pixelreel.pro';
    const answers = (status) => async (url, options) => { sent.push({ url, ...options }); return new Response(null, { status }); };
    assert.equal(await push(device, { title: 'A new account' }, { keys, from, fetch: answers(201) }), true);
    assert.equal(sent[0].url, given.endpoint);
    assert.deepEqual(JSON.parse(open(sent[0].body)), { title: 'A new account' });
    assert.equal(sent[0].headers['content-encoding'], 'aes128gcm');
    assert.ok(!sent[0].body.includes('account'), 'nobody between can read it');
    for (const gone of [404, 410]) assert.equal(await push(device, {}, { keys, from, fetch: answers(gone) }), false);
    await assert.rejects(push(device, {}, { keys, from, fetch: answers(500) }), /fcm\.googleapis\.com would not take an alert: 500/);
  });

  it('goes to a browser\'s own push service and nowhere else', () => {
    for (const host of ['fcm.googleapis.com', 'web.push.apple.com', 'updates.push.services.mozilla.com', 'wns2-db5p.notify.windows.com']) assert.ok(deviceOf(phone(host).given), host);
    for (const host of ['example.com', 'fcm.googleapis.com.example.com', '127.0.0.1', 'metadata.google.internal', 'notpush.apple.com', 'fcm.googleapis.com:8443', 'me@fcm.googleapis.com']) assert.equal(deviceOf(phone(host).given), null, host);
    const { given } = phone();
    for (const wrong of [null, {}, { ...given, endpoint: given.endpoint.replace('https', 'http') }, { ...given, keys: {} }, { ...given, keys: { ...given.keys, auth: 'AAAA' } }]) assert.equal(deviceOf(wrong), null);
  });
});
