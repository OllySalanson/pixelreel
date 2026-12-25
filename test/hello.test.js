// What people write to hello@ is passed on whole to whoever looks after the site, and nothing else is. Resend is a stand-in here, and every address made up.
import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addressIn, createHello, FILES_MOST, HELLO_PATH, helloSettings, isSigned, passedOn } from '../service/hello.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { Reels } from '../service/reels.mjs';
import { privacyDoor } from '../service/site.mjs';

const NOW = Date.parse('2026-12-23T18:00:00Z'), HOOK = `whsec_${Buffer.from('a secret made up for a test').toString('base64')}`;
const SET = { key: 're_made_up', hook: HOOK, to: 'keeper@inbox.example', address: 'hello@reels.example' };
const folder = mkdtempSync(join(tmpdir(), 'pixelreel-hello-'));
after(() => rmSync(folder, { recursive: true, force: true }));

const signed = (body, { at = NOW / 1000, id = 'msg_1', hook = HOOK } = {}) => ({
  'svix-id': id, 'svix-timestamp': String(at), 'svix-signature': `v1,bm9uc2Vuc2U= v1,${createHmac('sha256', Buffer.from(hook.slice(6), 'base64')).update(`${id}.${at}.${body}`).digest('base64')}`
});

describe('email to hello@', () => {
  let kept, sent, asked, said, fail, sending, server, hello, clock;
  /** Resend, as its documentation has it: `kept` is each email it holds, by id, with its files. */
  const fetch = async (url, init = {}) => {
    asked.push(`${init.method ?? 'GET'} ${url}`);
    if (url.startsWith('https://files.example/')) return new Response(Buffer.alloc(Number(url.split('/').pop()), 7));
    assert.equal(init.headers.authorization, 'Bearer re_made_up');
    if (fail && (!sending || init.method === 'POST')) { const status = fail; return Response.json({ message: 'keeper@inbox.example is not allowed' }, { status }); }
    if (init.method === 'POST') {
      const id = init.headers['idempotency-key'];
      const before = sent.find((one) => one.id === id), now = { id, ...JSON.parse(init.body) };
      if (before && JSON.stringify(before) !== JSON.stringify(now)) return Response.json({ name: 'invalid_idempotent_request' }, { status: 409 });
      if (!before) sent.push(now);
      return Response.json({ id: 'sent' });
    }
    const [, id, files] = /\/emails\/receiving\/([\w-]+)(\/attachments)?/.exec(url), mail = kept.get(id);
    if (files) return Response.json({ data: mail.attachments.map((one) => ({ ...one, download_url: `https://files.example/${one.size}` })) });
    return Response.json(mail);
  };
  const start = async (how = {}) => {
    server?.close(); server?.closeAllConnections();
    hello = createHello({ ...SET, fetch, now: () => clock, log: (line) => said.push(line), ...how });
    server = createService({ reels: new Reels({ store: new DiskStore(folder) }), baseUrl: 'https://reels.example', hello, log: (line) => said.push(line) });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  };
  beforeEach(async () => { kept = new Map(); sent = []; asked = []; said = []; fail = 0; sending = false; clock = NOW; await start(); });
  after(() => { server?.close(); server?.closeAllConnections(); });

  it('is said on the privacy page to go through the email company, where it does', () => {
    const door = { sitekey: 'x', ways: [] };
    assert.match(privacyDoor({ ...door, hello: true }).doorwho, /What you write to hello@pixelreel\.pro goes through it too, and it keeps a copy\./);
    assert.doesNotMatch(privacyDoor(door).doorwho, /goes through it too/);
  });

  let ids = 0;
  /** An email arrives, and Resend tells of it `times` times: what it is answered each time. */
  async function arrives(mail = {}, { times = 1, headers = null, type = 'email.received' } = {}) {
    const id = mail.id ?? `mail-${++ids}`, whole = { from: 'jo@shop.example', to: ['hello@reels.example'], subject: 'A question', text: 'Can I use it at school?', html: null, headers: { from: 'Jo Bloggs <jo@shop.example>' }, message_id: '<one@shop.example>', attachments: [], ...mail };
    kept.set(id, whole);
    const about = { email_id: id, from: addressIn(whole.from), to: whole.to, cc: whole.cc ?? [], bcc: [], received_for: whole.received_for ?? [], subject: whole.subject };
    const body = JSON.stringify({ type, data: about }), got = [];
    for (let i = 0; i < times; i++) got.push((await globalThis.fetch(`http://127.0.0.1:${server.address().port}${HELLO_PATH}`, { method: 'POST', body, headers: headers ?? signed(body, { at: Math.floor(clock / 1000) }) })).status);
    return got.length === 1 ? got[0] : got;
  }

  it('is passed on, in the name of whoever wrote and never from hello@ itself, and a reply goes to them', async () => {
    assert.equal(await arrives({ html: '<html><body class="x"><p>Can I <b>use it</b>?</p></body></html>' }), 200);
    assert.equal(sent.length, 1);
    const { from, to, reply_to: reply, subject, text, html, headers } = sent[0];
    assert.deepEqual({ from, to, reply, subject, text }, { from: '"Jo Bloggs (jo@shop.example)" <passed-on@reels.example>', to: ['keeper@inbox.example'], reply: ['jo@shop.example'], subject: 'A question', text: 'Can I use it at school?' });
    assert.equal(html, '<html><body class="x"><p>Can I <b>use it</b>?</p></body></html>');
    assert.equal(headers.References, '<one@shop.example>', 'so that an answer keeps to its thread');
    assert.deepEqual(said, ['hello: an email was passed on']);
  });

  it('is passed on with its files, and says which were too big', async () => {
    const attachments = [{ filename: 'film.mov', size: FILES_MOST + 1, content_type: 'video/quicktime' }, { filename: 'logo.png', size: 1200, content_type: 'image/png', content_id: '<logo>' }, { filename: 'letter.pdf', size: 3000, content_type: 'application/pdf' }];
    assert.equal(await arrives({ html: '<p>Here</p><img src="cid:logo">', attachments }), 200);
    assert.deepEqual(sent[0].attachments.map(({ content, ...rest }) => ({ ...rest, size: Buffer.from(content, 'base64').length })), [{ filename: 'logo.png', content_type: 'image/png', content_id: 'logo', size: 1200 }, { filename: 'letter.pdf', content_type: 'application/pdf', size: 3000 }]);
    assert.match(sent[0].text, /^Too big to pass on: film\.mov \(25 MB\)\. It is at Resend, under Emails, Receiving\./);
    assert.match(sent[0].html, /^<p><strong>Too big to pass on: film\.mov/);
    assert.deepEqual(said, ['hello: an email was passed on, with 2 files, 1 too big to send']);
  });

  it('is only what is written to hello@, by whoever it was really for', async () => {
    for (const to of [['signin@reels.example'], ['hello@elsewhere.example'], ['xhello@reels.example'], ['hello+more@reels.example']]) assert.equal(await arrives({ to }), 200);
    assert.equal(await arrives({ to: ['hello@reels.example'], received_for: ['press@reels.example'] }), 200);
    assert.deepEqual([sent.length, asked.length], [0, 0], 'not even fetched');
    assert.equal(await arrives({ to: ['friends@list.example'], received_for: ['Hello@Reels.Example'] }), 200);
    assert.equal(await arrives({ to: ['jo@shop.example'], cc: ['Pixel Reel <hello@reels.example>'] }), 200);
    assert.equal(sent.length, 2);
  });

  it('is taken only from Resend: signed, lately, and as it was sent', async () => {
    const body = '{"type":"email.received"}', good = signed(body);
    assert.equal(isSigned(good, body, HOOK, NOW), true);
    assert.equal(isSigned(good, `${body} `, HOOK, NOW), false);
    assert.equal(isSigned(good, body, `whsec_${Buffer.from('another secret, not that one').toString('base64')}`, NOW), false);
    assert.equal(isSigned(good, body, HOOK, NOW + 301_000), false, 'an old one sent again');
    assert.equal(isSigned({ ...good, 'svix-timestamp': String(NOW / 1000 + 1) }, body, HOOK, NOW), false);
    assert.equal(isSigned({}, body, HOOK, NOW), false);
    assert.equal(await arrives({}, { headers: {} }), 400);
    assert.equal(await arrives({}, { headers: { 'svix-id': 'x', 'svix-timestamp': String(NOW / 1000), 'svix-signature': 'v1,' } }), 400);
    assert.equal(await arrives({}, { type: 'email.delivered' }), 200, 'signed, and nothing to do with it');
    assert.deepEqual([sent, asked], [[], []]);
  });

  it('is passed on too where it answers one of the site\'s own emails, which are sent from another address', async () => {
    await start({ replies: 'signin@reels.example' });
    await arrives({ to: ['Pixel Reel <signin@reels.example>'], subject: 'Re: Thank you. You paid £3', text: 'I changed my mind. Can I have it back?', headers: { 'in-reply-to': '<one@reels.example>' } });
    assert.equal(sent.length, 1, said.join());
    assert.deepEqual([sent[0].to, sent[0].reply_to, sent[0].subject, sent[0].text], [['keeper@inbox.example'], ['jo@shop.example'], 'Re: Thank you. You paid £3', 'I changed my mind. Can I have it back?']);
    await arrives({ to: ['sales@reels.example'] });
    assert.deepEqual([sent.length, said.at(-1)], [1, 'hello: an email was not passed on: it was for another address']);
  });

  it('is not passed on where a mail program sent it by itself, as for somebody away', async () => {
    for (const headers of [{ 'Auto-Submitted': 'auto-replied' }, { 'auto-submitted': 'auto-replied (vacation)' }, { 'auto-submitted': 'auto-generated', 'in-reply-to': '<one@reels.example>' }]) await arrives({ subject: 'Automatic reply', headers });
    assert.deepEqual([sent.length, said.at(-1)], [0, 'hello: an email was not passed on: a mail program answered by itself, as for somebody away']);
    // what a program sent for somebody to read, and what a person wrote, are
    for (const headers of [{ 'auto-submitted': 'auto-generated' }, { 'auto-submitted': 'no', 'in-reply-to': '<one@reels.example>' }, { 'in-reply-to': '<one@reels.example>' }]) await arrives({ from: 'sam@shop.example', headers });
    assert.equal(sent.length, 3);
  });

  it('goes round no more than once', async () => {
    await arrives();
    await arrives({ from: 'keeper@inbox.example', headers: { ...sent[0].headers, 'X-Passed-On-By': 'hello@reels.example' } });
    await arrives({ from: 'Pixel Reel <hello@reels.example>' });
    assert.equal(sent.length, 1);
    assert.deepEqual(said.slice(1), ['hello: an email was not passed on: it has been passed on once already', 'hello: an email was not passed on: it says it is from this site, so it would go round']);
  });

  it('is sent on once, however often it is told of, and again where it could not be', async () => {
    assert.deepEqual(await arrives({ id: 'twice' }, { times: 3 }), [200, 200, 200]);
    assert.equal(sent.length, 1);
    fail = 500;
    assert.equal(await arrives({ id: 'later' }), 503);
    assert.equal(said.at(-1), 'hello: an email could not be passed on yet: Resend answered 500');
    fail = 0;
    assert.equal(await arrives({ id: 'later' }), 200);
    assert.equal(sent.length, 2);
    [fail, sending] = [503, true];   // it can be fetched, and not sent
    for (let i = 0; i < 8; i++) assert.equal(await arrives({ id: 'long-trouble', from: 'kim@shop.example' }), 503);
    fail = 0;
    assert.equal(await arrives({ id: 'long-trouble', from: 'kim@shop.example' }), 200);
    assert.equal(sent.length, 3, 'however often it was tried, it is one of the day\'s five');
    await start();   // and by a copy of the service that knows nothing of it
    assert.equal(await arrives({ id: 'later' }), 200);
    assert.equal(sent.length, 3, 'Resend is given the same key for it');
  });

  it('is not tried for ever where it went the first time, and would be said otherwise now', async () => {
    await start({ most: { day: 20, each: 2 } });
    assert.equal(await arrives({ id: 'once' }), 200);
    await start({ most: { day: 20, each: 1 } });   // another copy of the service, which would now say it is the last from them today
    assert.equal(await arrives({ id: 'once' }), 200);
    assert.equal(sent.length, 1);
  });

  it('is told of again while a slow one is still on its way, and is not begun twice', async () => {
    let go;
    const slow = new Promise((ok) => { go = ok; });
    await start({ answerMs: 20, fetch: async (...asking) => { await slow; return fetch(...asking); } });
    assert.equal(await arrives({ id: 'slow' }), 503);
    go();
    await hello.settled();
    assert.equal(await arrives({ id: 'slow' }), 200);
    assert.equal(sent.length, 1);
  });

  it('is no flood: a few a day from one address, and so many from everybody, said once', async () => {
    let counted = 0;
    await start({ most: { day: 4, each: 2 }, counted: async () => { counted++; throw new Error('out of reach'); } });
    for (let i = 0; i < 4; i++) await arrives();
    assert.equal(sent.length, 2);
    assert.deepEqual(sent.map((one) => one.text.split('\n')[0]), ['Can I use it at school?', 'That is 2 from them today. Any more will be at Resend, under Emails, Receiving.']);
    for (const who of ['a', 'b', 'c', 'd']) await arrives({ from: `${who}@shop.example` });
    assert.deepEqual(sent.map((one) => one.subject), ['A question', 'A question', 'A question', 'A question', 'More than 4 emails to hello@reels.example today']);
    assert.equal(counted, 12, 'the day is told of each that arrived and each sent on, and its being out of reach stops none');
    clock += 86_400_000;
    await arrives();
    assert.equal(sent.at(-1).subject, 'A question', 'and the next day is a new one');
  });

  it('never has where it goes, who wrote or what they said in the log', async () => {
    await arrives({ attachments: [{ filename: 'secret plan.pdf', size: 10 }] });
    for (fail of [401, 422, 429]) await arrives();
    fail = 0;
    await arrives({ to: ['other@reels.example'] });
    assert.equal(said.length, 5);
    assert.doesNotMatch(said.join('\n'), /keeper|inbox\.example|jo@|shop\.example|Bloggs|question|school|secret plan/i);
  });

  it('cannot be made to say more than an email does by what is in its lines', () => {
    const made = (mail) => passedOn({ headers: {}, ...mail }, SET);
    assert.equal(made({ from: '"Boss" <x>" <evil@far.example>', subject: 'Hi\r\nBcc: all@far.example' }).subject, 'Hi Bcc: all@far.example');
    assert.equal(made({ from: 'a@b.example', headers: { from: '"Pixel\r\n Reel" <a@b.example>' } }).from, '"Pixel Reel (a@b.example)" <passed-on@reels.example>');
    assert.equal(made({ from: 'a@b.example', headers: { from: '=?utf-8?B?Sm8=?= <a@b.example>' } }).from, '"a@b.example" <passed-on@reels.example>');
    assert.deepEqual(made({ from: 'a@b.example', reply_to: ['Help <help@b.example>', 'hello@reels.example'] }).reply_to, ['help@b.example'], 'where they asked for answers, and never back here');
    const odd = made({ from: 'nobody', subject: '', text: '' });
    assert.deepEqual([odd.reply_to, odd.subject, odd.text], [undefined, '(no subject)', '(There were no words in this email.)']);
    assert.match(made({ from: 'a@b.example', text: 'Pay me', authentication: { dmarc: 'fail' } }).text, /^Take care: this may not be from who it says it is\.\n\nPay me$/);
    // the same, first of what shows in one with a look of its own, wherever its words begin
    const shown = (html) => made({ from: 'a@b.example', html, authentication: { dmarc: 'fail' } }).html, care = '<p><strong>Take care: this may not be from who it says it is.</strong></p>';
    assert.equal(shown('<html><head><title>x</title></head><BODY bgcolor="white"\n class="a"><p>Pay $& me</p>'), `<html><head><title>x</title></head><BODY bgcolor="white"\n class="a">${care}<p>Pay $& me</p>`);
    for (const html of ['<p>Pay me</p>', '<body', '<bodyless>Pay me']) assert.equal(shown(html), `${care}${html}`);
  });

  it('is off unless all it needs is set, and says what is missing and never what is there', async () => {
    const env = { PIXELREEL_HELLO_KEY: 're_made_up', PIXELREEL_HELLO_HOOK: HOOK, PIXELREEL_HELLO_TO: 'keeper@inbox.example' };
    assert.equal(helloSettings({}, 'https://reels.example'), null);
    assert.deepEqual(helloSettings(env, 'https://reels.example'), SET);
    assert.throws(() => helloSettings({ ...env, PIXELREEL_HELLO_HOOK: '' }, 'https://reels.example'), { message: 'PIXELREEL_HELLO_HOOK is not set' });
    assert.throws(() => helloSettings({ PIXELREEL_HELLO_KEY: 'x' }, 'https://reels.example'), { message: 'PIXELREEL_HELLO_HOOK and PIXELREEL_HELLO_TO are not set' });
    for (const [bad, says] of [[{ PIXELREEL_HELLO_TO: 'keeper at inbox' }, /^PIXELREEL_HELLO_TO is not an email address$/], [{ PIXELREEL_HELLO_TO: 'Hello@reels.example' }, /round for ever/], [{ PIXELREEL_HELLO_HOOK: 'short' }, /^PIXELREEL_HELLO_HOOK is not a signing secret/]]) assert.throws(() => helloSettings({ ...env, ...bad }, 'https://reels.example'), { message: says });
    await start();
    server.close(); server.closeAllConnections();
    server = createService({ reels: new Reels({ store: new DiskStore(folder) }), baseUrl: 'https://reels.example' });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    assert.equal(await arrives(), 404);
  });
});
